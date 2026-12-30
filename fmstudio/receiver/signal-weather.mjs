// Port of Android FractalSignalPattern + WarmStaticBed, PR #56.
// Independent noise bus: never route remote HLS/MP3 through Web Audio.
const STEP = 2 / (1 + Math.sqrt(5)), BEAT = 60000 / 92;
const fract = x => x - Math.floor(x);
const unsigned = x => BigInt.asUintN(64, x);
const clamp = x => Math.min(1, Math.max(0, x));
function mandelbrot(cx, cy) {
  let x = 0, y = 0;
  for (let i = 0; i < 48; i++) {
    const next = x*x - y*y + cx;
    y = 2*x*y + cy; x = next;
    const m = x*x + y*y;
    if (m > 4) return clamp((i + 1 - Math.log(Math.log(Math.sqrt(m))) / Math.log(2)) / 48);
  }
  return 1;
}
export class FractalSignalPattern {
  constructor(seed) {
    let x = unsigned(BigInt(seed));
    x = unsigned((x ^ (x >> 30n)) * 0xbf58476d1ce4e5b9n);
    x = unsigned((x ^ (x >> 27n)) * 0x94d049bb133111ebn);
    x ^= x >> 31n;
    this.phaseX = Number(x >> 11n) / 2**53;
    x ^= 0x9e3779b97f4a7c15n;
    x = unsigned((x ^ (x >> 30n)) * 0xbf58476d1ce4e5b9n);
    x ^= x >> 27n;
    this.phaseY = Number(x >> 11n) / 2**53;
    this.step = 0;
  }
  next() {
    const x = fract(this.phaseX + ++this.step * STEP);
    const y = fract(this.phaseY + this.step * STEP * STEP);
    const escape = mandelbrot(-1.9 + 2.6*x, -1.2 + 2.4*y);
    const drift = fract(.58*x + .25*y + .17*escape + .09*Math.sin(this.step*STEP*Math.PI));
    return {delayMs: Math.round(Math.round((10000+24000*drift)/BEAT)*BEAT),
      depth: Math.fround(.08+.14*(.55*escape+.45*y)),
      durationMs: Math.round(280+360*(.50*escape+.50*x))};
  }
}
const ease = x => Math.fround(clamp(x)**2*(3-2*clamp(x)));
export function envelope(p) {
  if (p <= 0 || p >= 1) return 0;
  return p < .20 ? ease(p/.20) : p < .38 ? 1 : Math.fround(1-ease((p-.38)/.62));
}
export function staticBuffer(ctx, random = Math.random) {
  const rate = 22050, frames = Math.round(rate*240/92)*8;
  const buffer = ctx.createBuffer(2, frames, rate);
  const gain = (.004+Math.pow(.378,1.35)*.085)*.958;
  for (let c=0;c<2;c++) {
    const data=buffer.getChannelData(c);
    let colored=0,smooth=0,low=0;
    for (let i=0;i<frames;i++) {
      const white=random()*2-1;
      colored=colored*.96+white*.04;
      smooth=smooth*.62+(white*.58+colored*.8)*.38;
      low=low*.997+smooth*.003;
      data[i]=(smooth-low)*gain*(1+.115*Math.sin(2*Math.PI*i*92/240/rate));
    }
  }
  return buffer;
}
export function createSignalWeather(audio, {
  seed = BigInt(Date.now()) ^ BigInt(Math.floor(Math.random()*2**32)),
  Context = globalThis.AudioContext || globalThis.webkitAudioContext,
  now = () => performance.now(), schedule = setTimeout, cancel = clearTimeout
} = {}) {
  const pattern = new FractalSignalPattern(seed);
  let ctx, bed, noise, split, output, straight, cross, timer, running=false, enabled=true, volume=1, amount=0;
  function levels(n=0, depth=0) {
    amount=depth*n;
    try { audio.volume=volume*(1-amount); } catch {}
    if (output) {
      output.gain.value=running && !audio.muted ? volume : 0;
      straight.forEach(g=>g.gain.value=1-n*.5);
      cross.forEach(g=>g.gain.value=n*.5);
    }
  }
  function unlock() {
    if (!Context) return;
    try {
      if (!ctx) {
        ctx=new Context();
        noise=staticBuffer(ctx);
        split=ctx.createChannelSplitter(2); const merge=ctx.createChannelMerger(2);
        output=ctx.createGain(); output.gain.value=0;
        straight=[ctx.createGain(),ctx.createGain()];
        cross=[ctx.createGain(),ctx.createGain()];
        for (let i=0;i<2;i++) {
          split.connect(straight[i],i); straight[i].connect(merge,0,i);
          split.connect(cross[i],i); cross[i].connect(merge,0,1-i);
        }
        merge.connect(output); output.connect(ctx.destination); levels();
      }
      Promise.resolve(ctx.resume()).catch(()=>{});
    } catch { /* Playback is never contingent on optional synthesized air. */ }
  }
  function stop() {
    running=false; cancel(timer); levels();
    if(bed){try{bed.stop();bed.disconnect()}catch{}bed=null;}
  }
  function next() {
    const cue=pattern.next();
    const deadline=now()+cue.delayMs;
    timer=schedule(()=>{
      if (!running) return;
      // Never replay missed dips in a burst after the browser resumes.
      if (now()-deadline>cue.durationMs) return next();
      const start=now();
      function tick() {
        if (!running) return;
        const p=(now()-start)/cue.durationMs;
        levels(envelope(p),cue.depth);
        if (p<1) timer=schedule(tick,25);
        else next();
      }
      tick();
    },cue.delayMs);
  }
  function sync(on) {
    if (!on || !enabled || audio.paused) return stop();
    if (running) return;
    running=true; levels();
    if(ctx&&noise&&split){try{bed=ctx.createBufferSource();bed.buffer=noise;bed.loop=true;bed.connect(split);bed.start()}catch{}}
    next();
  }
  return {unlock,sync,stop,setVolume(v){volume=clamp(v);try{audio.volume=volume*(1-amount)}catch{}
      if(output) output.gain.value=running&&!audio.muted?volume:0;},
    setEnabled(v){enabled=!!v;if(!enabled)stop();}};
}
