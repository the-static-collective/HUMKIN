import unittest,numpy as np
from recurrence import scan
def fixture(mode='repeat'):
 rng=np.random.default_rng(71);N=120
 a=rng.uniform(.01,.9,(N,8));a/=a.sum(axis=1)[:,None]
 p=rng.uniform(.01,.9,(N,12));p/=p.sum(axis=1)[:,None]
 db=rng.uniform(-30,-5,N);cent=rng.uniform(100,2000,N);flux=rng.uniform(0,.4,N)
 if mode=='repeat':
  for v in (a,p,db,cent,flux):v[70:94]=v[10:34]
 elif mode=='constant':
  for v in (a,p,db,cent,flux):v[:]=v[0]
 elif mode=='scramble':
  perm=rng.permutation(24)
  for v in (a,p,db,cent,flux):v[70:94]=v[10+perm]
 return {'schema':'humkin.deep-listener/v1','source':{'sha256':'0'*64},'coverage':{'decoded_seconds':N*5},'windows':[dict(start=i*5,end=i*5+5,rms_db=float(db[i]),centroid_hz=float(cent[i]),bands=a[i].tolist(),flux=float(flux[i]),pitch_class_power=p[i].tolist()) for i in range(N)]}
class Recurrence(unittest.TestCase):
 def test_repeat(self):
  a=scan(fixture());self.assertTrue(any(x['a_start']==50 and x['b_start']==350 and x['scale_seconds']==120 for x in a['matches']),a)
 def test_constant(self):self.assertEqual(scan(fixture('constant'))['matches'],[])
 def test_scramble(self):self.assertFalse(any(abs(x['a_start']-50)<15 and abs(x['b_start']-350)<15 and x['scale_seconds']==120 for x in scan(fixture('scramble'))['matches']))
 def test_no_overlap(self):
  for x in scan(fixture())['matches']:self.assertLess(x['a_end'],x['b_start'])
 def test_deterministic(self):self.assertEqual(scan(fixture()),scan(fixture()))
 def test_gap(self):
  r=fixture();del r['windows'][4]
  with self.assertRaises(ValueError):scan(r)
 def test_nonclaim(self):self.assertTrue(all(x['status']=='MACHINE_CANDIDATE' for x in scan(fixture())['matches']))
if __name__=='__main__':unittest.main()
