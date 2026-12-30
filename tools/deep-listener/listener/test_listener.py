import unittest,tempfile,wave,hashlib,json,sys,os
from pathlib import Path
import numpy as np
from listen import analyze,render,native,digest
class Listener(unittest.TestCase):
 @classmethod
 def setUpClass(c):
  c.tmp=tempfile.TemporaryDirectory();c.p=Path(c.tmp.name)/'diagnostic-32-min.wav';sr=8000;t=np.arange(sr)/sr
  with wave.open(str(c.p),'wb') as w:
   w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr)
   rng=np.random.default_rng(71)
   for i in range(1920):
    # Signal-analysis control, not a musical work: constant low test tone,
    # late high-band noise, then a return to the initial test tone.
    x=.035*np.sin(2*np.pi*150*t) if i<960 or i>=1440 else .35*rng.normal(0,.3,sr)
    w.writeframes(np.clip(x*32767,-32768,32767).astype('<i2').tobytes())
  c.sha=digest(c.p);c.r=analyze(c.p)
  if os.getenv('PROOF_DIR'):
   out=Path(os.environ['PROOF_DIR']);out.mkdir(exist_ok=True);(out/'proof.json').write_text(json.dumps(c.r));render(c.r,out/'proof.html')
 @classmethod
 def tearDownClass(c):c.tmp.cleanup()
 def test_whole_eof(self):
  self.assertEqual(self.r['coverage']['decoded_samples'],1920*22050);self.assertEqual(self.r['windows'][-1]['end'],1920);self.assertFalse(self.r['coverage']['duration_disagreement'])
 def test_late_change(self):
  times=[x['time'] for x in self.r['changes']]
  self.assertTrue(any(abs(t-960)<=10 for t in times),times);self.assertTrue(any(abs(t-1440)<=10 for t in times),times)
 def test_return(self):
  self.assertTrue(any(x['a']<960 and x['b']>=1430 for x in self.r['echoes']),self.r['echoes']);self.assertTrue(all(x['a']<x['b'] for x in self.r['echoes']))
 def test_native(self):
  self.assertEqual(len(self.r['toaster']['energySamples']),1920);self.assertEqual(self.r['toaster']['sha256'],self.sha);self.assertEqual(self.r['toaster']['field']['authority'],'testimony-only')
 def test_source_unchanged(self):self.assertEqual(digest(self.p),self.sha)
 def test_window(self):
  w=native(self.p,'window','960000','962000');self.assertEqual(w['source'],self.sha);self.assertEqual(len(w['packets']),2);self.assertEqual(w['status'],'PREPARED_NOT_HEARD_BY_MODELS')
 def test_invalid(self):
  p=Path(self.tmp.name)/'bad.wav';p.write_text('not audio')
  with self.assertRaises(ValueError):analyze(p,False)
 def test_report(self):
  p=Path(self.tmp.name)/'test.html';render(self.r,p)
  self.assertIn(self.sha,p.read_text());self.assertNotIn('/*REPORT*/null',p.read_text())
if __name__=='__main__':unittest.main()
