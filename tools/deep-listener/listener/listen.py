"""Whole recording, local, read-only. Acoustic observations are not semantic recognition."""
import argparse,hashlib,json,math,os,subprocess,sys,time,webbrowser
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parent
SR=22050; HOP=2205; GROUP=50; MAX_SECONDS=24*3600
def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1<<20),b''):h.update(b)
 return h.hexdigest()
def native(p,*args):
 return json.loads(subprocess.check_output(['node',str(ROOT/'native.mjs'),str(p),*args],timeout=1800))
def read_audio(p):
 # Mono waveform analysis, every decoded sample, never a remote URL or preview.
 cmd=['ffmpeg','-nostdin','-v','error','-xerror','-protocol_whitelist','file,pipe','-i',str(p),'-map','0:a:0','-vn','-sn','-dn','-ac','1','-ar',str(SR),'-f','f32le','-']
 proc=subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
 freq=np.fft.rfftfreq(HOP,1/SR); window=np.hanning(HOP)
 band_edges=[0,100,250,500,1000,2000,4000,8000,SR/2+1]
 bands=[(freq>=a)&(freq<b) for a,b in zip(band_edges,band_edges[1:])]
 rows=[]; group=[]; samples=0; last=None; pulses=[]; onsets=[]; previous_rms=0.
 chroma_bins=np.zeros(len(freq),dtype=int);valid=(freq>=80)&(freq<=2000);chroma_bins[valid]=np.rint(69+12*np.log2(freq[valid]/440)).astype(int)%12
 def flush():
  if not group:return
  a=np.array(group); end=samples/SR; start=end-sum(a[:,0])/SR
  # group columns samples, mean square, peak, centroid, flux, 8 relative frequency band powers
  groupspectrum=np.mean(a[:,5:13],axis=0)
  db=10*np.log10(max(1e-12,np.average(a[:,1],weights=a[:,0])))
  rows.append(dict(start=round(start,6),end=round(end,6),rms_db=round(float(db),2),peak=round(float(max(a[:,2])),5),centroid_hz=round(float(np.average(a[:,3],weights=np.maximum(a[:,1],1e-12))),1),flux=round(float(np.mean(a[:,4])),5),bands=[round(float(t),5) for t in groupspectrum],silence_fraction=round(float(np.mean(a[:,1]<1e-7)),3),pitch_class_power=[round(float(v),5) for v in np.mean(a[:,13:25],axis=0)]))
  group.clear()
 try:
  while True:
   raw=proc.stdout.read(HOP*4)
   if not raw:break
   if len(raw)%4:raise ValueError('Truncated PCM')
   x=np.frombuffer(raw,dtype='<f4');n=len(x);samples+=n
   if samples>SR*MAX_SECONDS:raise ValueError('24 hour limit exceeded')
   if not np.isfinite(x).all():raise ValueError('Invalid audio samples')
   pad=np.pad(x,(0,HOP-n));power=abs(np.fft.rfft(pad*window))**2
   total=float(power.sum());norm=power/max(total,1e-18)
   centroid=float((freq*norm).sum())
   flux=float(np.maximum(norm-last,0).sum()) if last is not None else 0.
   last=norm
   rms=float(np.sqrt(np.mean(x*x)));onsets.append(max(0.,rms-previous_rms)+flux*.2);previous_rms=rms
   chroma=np.bincount(chroma_bins[valid],weights=norm[valid],minlength=12);chroma=chroma/max(1e-12,chroma.sum())
   group.append([n,rms*rms,float(np.max(abs(x))),centroid,flux,*[float(norm[b].sum()) for b in bands],*chroma])
   if len(onsets)==300:
    y=np.array(onsets);y-=y.mean();den=float(y@y);lags=range(3,16);values=[float(y[k:]@y[:-k])/max(1e-12,den) for k in lags];ix=int(np.argmax(values));
    if den>1e-5 and values[ix]>.35:pulses.append(dict(start=round(samples/SR-30,3),end=round(samples/SR,3),bpm_candidate=round(600/list(lags)[ix],1),correlation=round(values[ix],3),kind='coarse periodicity; half/double aliases possible'))
    onsets.clear()
   if len(group)==GROUP:flush()
  flush()
  if proc.wait()!=0:raise ValueError('Decoder failed; no full coverage claim')
 finally:
  if proc.poll() is None:proc.kill();proc.wait()
  proc.stdout.close()
 if not samples:raise ValueError('No decoded samples')
 return samples,rows,pulses
def summarize(rows,duration):
 a=np.array([[r['rms_db']/35,r['centroid_hz']/2500,*r['bands'],r['flux']] for r in rows])
 changes=[]
 for i in range(2,len(rows)-1):
  delta=float(np.linalg.norm(np.mean(a[i:i+2],axis=0)-np.mean(a[i-2:i],axis=0)))
  changes.append((delta,i))
 picks=[]
 for score,i in sorted(changes,reverse=True):
  if score<.18 or any(abs(i-j)<3 for j in picks):continue
  picks.append(i)
  if len(picks)>=min(30,max(3,math.ceil(duration/90))):break
 landmarks=[dict(time=rows[i]['start'],score=round(next(s for s,j in changes if j==i),3),kind='acoustic change candidate') for i in sorted(picks)]
 cuts=[0,*sorted(picks),len(rows)];chapters=[]
 for i,j in zip(cuts,cuts[1:]):
  seg=rows[i:j]; vec=np.mean(a[i:j],axis=0)
  chapters.append(dict(start=seg[0]['start'],end=seg[-1]['end'],rms_db=round(float(np.mean([r['rms_db'] for r in seg])),1),centroid_hz=round(float(np.mean([r['centroid_hz'] for r in seg])),1),features=vec.tolist()))
 echoes=[]
 for i,c in enumerate(chapters):
  for j,d in enumerate(chapters[:max(0,i-1)]):
   dist=float(np.linalg.norm(np.array(c['features'])-np.array(d['features'])))
   if dist<0.20 and c['rms_db']>-65 and d['rms_db']>-65:echoes.append(dict(a=d['start'],b=c['start'],distance=round(dist,3),kind='similar broad acoustic texture; not proven motif'))
 return landmarks,chapters,sorted(echoes,key=lambda x:x['distance'])[:15]
def analyze(p,include_native=True):
 p=p.resolve(strict=True)
 if not p.is_file() or p.stat().st_size>16*(1<<30):raise ValueError('Select local media under 16 GiB')
 if p.suffix.lower() not in ('.wav','.mp3','.flac','.ogg','.opus','.m4a','.aac','.aif','.aiff','.wma','.mp4','.webm','.mkv'):raise ValueError('Unsupported local audio/media extension')
 before=digest(p);t=time.monotonic()
 samples,rows,pulses=read_audio(p);duration=round(samples/SR,6)
 landmarks,chapters,echoes=summarize(rows,duration)
 donor=native(p) if include_native else None
 if digest(p)!=before or (donor and donor['sha256']!=before):raise ValueError('File changed during listening')
 coverage={'decoded_samples':samples,'sample_rate_hz':SR,'decoded_seconds':duration,'continuous_from':0,'continuous_to':duration,'windows':len(rows),'gaps_in_decoded_stream':0,'native_metadata_duration':donor['duration'] if donor else None}
 coverage['duration_disagreement']=bool(donor and abs(donor['duration']-duration)>max(.5,duration*.001))
 return {'schema':'humkin.deep-listener/v1','source':{'name':p.name,'sha256':before,'size':p.stat().st_size},'coverage':coverage,'windows':rows,'pulse_candidates':pulses,'changes':landmarks,'chapters':chapters,'echoes':echoes,'toaster':donor,'limits':['Full decoded mono audio, not a claim about unheard time in an original longer recording.','Acoustic estimates, not lyrics, genre, exact chords, meter, cultural origins or emotional facts.','Similar spectral envelopes are not proof of thematic recurrence.','Native Toaster form is a timing guide; it can force sections.'], 'elapsed_seconds':round(time.monotonic()-t,2)}
def render(report,path):
 template=(ROOT/'report.html').read_text();safe=json.dumps(report,ensure_ascii=True,separators=(',',':')).replace('<','\\u003c')
 path.write_text(template.replace('/*REPORT*/null',safe),encoding='utf-8')
def main():
 a=argparse.ArgumentParser();a.add_argument('files',nargs='*');a.add_argument('--output',type=Path);a.add_argument('--no-open',action='store_true');a.add_argument('--window',nargs=2,type=int,metavar=('START_MS','END_MS'));a.add_argument('--no-native',action='store_true');opts=a.parse_args()
 if not opts.files:
  from tkinter import Tk,filedialog
  root=Tk();root.withdraw();opts.files=list(filedialog.askopenfilenames(title='Choose local recordings to listen to'));root.destroy()
 if not opts.files:return
 out=opts.output or (Path.home()/'Static-Listening');out.mkdir(exist_ok=True,parents=True)
 album=[]
 for f in opts.files:
  p=Path(f)
  if opts.window:
   p=p.resolve(strict=True)
   if p.stat().st_size>128*(1<<20):raise ValueError('Native focused window reader is limited to 128 MiB in this release')
   report=native(p,'window',*map(str,opts.window));(out/'focused-witness.json').write_text(json.dumps(report,indent=2));print('Prepared two independent listening prompts; no model called.');continue
  print('Listening to the whole file:',p.name,flush=True);r=analyze(p,not opts.no_native)
  name=p.stem+'-'+r['source']['sha256'][:10];j=out/(name+'.json');html=out/(name+'.html');j.write_text(json.dumps(r,indent=2),encoding='utf-8');render(r,html)
  print('Decoded',r['coverage']['decoded_seconds'],'seconds in',r['elapsed_seconds'],'s; report',html,flush=True)
  album.append({'name':r['source']['name'],'sha256':r['source']['sha256'],'duration':r['coverage']['decoded_seconds'],'report':html.name,'chapters':len(r['chapters']),'start_db':r['windows'][0]['rms_db'],'end_db':r['windows'][-1]['rms_db']})
  if not opts.no_open and len(opts.files)==1:webbrowser.open(html.resolve().as_uri())
 if len(album)>1:
  import html as markup
  clock=0;parts=[]
  for row in album:
   parts.append(f'<li><a href="{markup.escape(row["report"],quote=True)}">{markup.escape(row["name"])}</a> · elapsed {clock:.1f}s · decoded {row["duration"]:.1f}s · {row["chapters"]} chapters · {row["start_db"]} → {row["end_db"]} dB</li>');clock+=row['duration']
  f=out/'album-journey.html';f.write_text('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{background:#10191c;color:#f3e9d0;font:18px system-ui;padding:24px;line-height:2}a{color:#7bd9b0}</style><h1>Album journey</h1><p>'+str(round(clock,1))+' decoded seconds · selected order (not assumed musical narrative).</p><ol>'+''.join(parts)+'</ol>',encoding='utf-8');(out/'album-journey.json').write_text(json.dumps({'schema':'humkin.album-listening/v1','decoded_seconds':clock,'tracks':album},indent=2),encoding='utf-8')
  if not opts.no_open:webbrowser.open(f.resolve().as_uri())
if __name__=='__main__':main()
