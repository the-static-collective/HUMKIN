// Mathematical port of HUMKIN FractalSignalPattern, exact source in donor-lock.json.
// Visual use is new; Java/JS numerical parity is not yet independently tested.
const STEP=2/(1+Math.sqrt(5)), BEAT=60000/92;
const u=x=>BigInt.asUintN(64,x), fract=x=>x-Math.floor(x);
function escape(cx,cy){let x=0,y=0;for(let i=0;i<48;i++){const nx=x*x-y*y+cx;y=2*x*y+cy;x=nx;const m=x*x+y*y;if(m>4)return Math.min(1,Math.max(0,(i+1-Math.log(Math.log(Math.sqrt(m)))/Math.log(2))/48));}return 1;}
export function cues(seed,count){
 if(!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(count)||count<1||count>500)throw Error('Invalid cue bounds');
 let b=BigInt(seed);b=u((b^(b>>30n))*0xbf58476d1ce4e5b9n);b=u((b^(b>>27n))*0x94d049bb133111ebn);b^=b>>31n;
 const px=Number(b>>11n)/2**53;b^=0x9e3779b97f4a7c15n;b=u((b^(b>>30n))*0xbf58476d1ce4e5b9n);b^=b>>27n;const py=Number(b>>11n)/2**53;
 return Array.from({length:count},(_,i)=>{const s=i+1,x=fract(px+s*STEP),y=fract(py+s*STEP*STEP),e=escape(-1.9+2.6*x,-1.2+2.4*y),d=fract(.58*x+.25*y+.17*e+.09*Math.sin(s*STEP*Math.PI));return {x,y,escape:e,delayMs:Math.round(Math.round((10000+24000*d)/BEAT)*BEAT),durationMs:Math.round(280+360*(.5*e+.5*x)),depth:Math.fround(.08+.14*(.55*e+.45*y))};});
}
export function envelope(p){if(p<=0||p>=1)return 0;const ease=x=>Math.fround(x*x*(3-2*x));return p<.20?ease(p/.20):p<.38?1:Math.fround(1-ease((p-.38)/.62));}
