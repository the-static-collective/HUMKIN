"""Whole-recording repeated-sequence discovery on Deep Listener v1 receipts.
No note reconstruction; ranks coarse profiles and tests temporal order.
"""
import argparse,hashlib,json,math
from pathlib import Path
import numpy as np

def load_report(path):
 b=Path(path).read_bytes();r=json.loads(b)
 if r.get('schema')!='humkin.deep-listener/v1':raise ValueError('Expected a Deep Listener 001 receipt.')
 return r,hashlib.sha256(b).hexdigest()

def matrices(w):
 a=np.array([[x['rms_db']/15,x['centroid_hz']/400,*x['bands'],x['flux']] for x in w],dtype=np.float64)
 p=np.array([x['pitch_class_power'] for x in w],dtype=np.float64)
 if not np.isfinite(a).all() or not np.isfinite(p).all():raise ValueError('Invalid features')
 def dist(x):
  q=np.sum(x*x,axis=1)
  return np.sqrt(np.maximum(0,q[:,None]+q[None,:]-2*x@x.T))
 return dist(a),dist(p)

def scan(r,source_receipt_sha256=None,scales=(8,15,24),max_results=12):
 if r.get('schema')!='humkin.deep-listener/v1':raise ValueError('Unsupported schema')
 raw=r['windows'];w=[x for x in raw if abs(x['end']-x['start']-5)<.0001]
 if len(w)>1500:raise ValueError('This exact all-pairs scanner supports up to 125 minutes. Longer recordings need tiled comparisons.')
 if any(abs(x['start']-5*i)>.0001 for i,x in enumerate(w)):raise ValueError('Missing or non-contiguous analysis windows')
 if len(w)<20:return {'schema':'humkin.recurrence-atlas/v1','status':'INSUFFICIENT_COVERAGE','source_sha256':r['source']['sha256'],'matches':[]}
 a,p=matrices(w);out=[]
 rng=np.random.default_rng(42)
 for n in sorted(set(scales),reverse=True):
  if not 4<=n<=60:raise ValueError('Unsupported scale')
  m=len(w)-n+1
  if m<=n+4:continue
  da=sum(a[k:k+m,k:k+m] for k in range(n))/n
  dp=sum(p[k:k+m,k:k+m] for k in range(n))/n
  i,j=np.triu_indices(m,n+4)
  ad=da[i,j];pd=dp[i,j]
  am=float(np.median(ad));pm=float(np.median(pd))
  if am<1e-9 or pm<1e-9:continue
  joint=ad/am+pd/pm
  chosen=[]
  for k in np.argsort(joint):
   x,y=int(i[k]),int(j[k]);av,pv=float(ad[k]),float(pd[k])
   ar=float(np.mean(ad<=av));pr=float(np.mean(pd<=pv))
   if ar>.01 or pr>.01:continue
   if any(abs(x-u)<n//2 and abs(y-v)<n//2 for u,v in chosen):continue
   if np.mean([q['rms_db'] for q in w[x:x+n]])<-55 or np.mean([q['rms_db'] for q in w[y:y+n]])<-55:continue
   l=np.arange(n);perms=[rng.permutation(n) for _ in range(100)]
   ab=float(np.median([np.mean(a[x+l,y+h]) for h in perms]));pb=float(np.median([np.mean(p[x+l,y+h]) for h in perms]))
   aa=1-av/max(ab,1e-9);pa=1-pv/max(pb,1e-9)
   # At least 10% improvement with actual ordering in each lens.
   # This is a discriminating control, not a corrected statistical p-value.
   if min(aa,pa)<.10:continue
   chosen.append((x,y))
   out.append(dict(scale_seconds=n*5,a_start=x*5,b_start=y*5,a_end=(x+n)*5,b_end=(y+n)*5,acoustic_distance=round(av,6),pitch_profile_distance=round(pv,6),acoustic_fraction_rank=round(ar,7),pitch_fraction_rank=round(pr,7),same_scale_candidates=len(i),order_advantage_acoustic=round(aa,4),order_advantage_pitch=round(pa,4),status='MACHINE_CANDIDATE'))
   if len(chosen)>=max_results:break
 # Keep the strongest longer-span discovery per overlapping pair. An offset match
 # at a smaller scale is not another independent discovery.
 kept=[]
 for q in out:
  if any(abs(q['a_start']-v['a_start'])<v['scale_seconds']/2 and abs(q['b_start']-v['b_start'])<v['scale_seconds']/2 for v in kept):continue
  kept.append(q)
 return {'schema':'humkin.recurrence-atlas/v1','status':'CANDIDATES_ONLY','source_sha256':r['source']['sha256'],'source_receipt_sha256':source_receipt_sha256,'five_second_windows':len(w),'duration_seconds':r['coverage']['decoded_seconds'],'scales_seconds':[n*5 for n in scales],'matches':kept,'interpretive_limits':['Coarse acoustic and pitch-class measurements, not a transcription.','Both lenses must rank within the closest 1% for scale and beat ordered-vs-shuffled control by 10%.','Overlapping candidates and scales are dependent; ranks are not probabilities.','A machine candidate needs human listening to establish musical meaning.']}

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('receipt');p.add_argument('-o','--output',required=True);a=p.parse_args()
 r,sha=load_report(a.receipt);Path(a.output).write_text(json.dumps(scan(r,sha),indent=2));print('Saved recurrence atlas.')
