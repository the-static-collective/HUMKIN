#!/usr/bin/env python3
"""Extend the exact Deep Listener workflow: select local music, keep its original
receipts, then regenerate the offline Single Seeker. Never fetch or copy audio."""
import argparse, sys, json, subprocess, webbrowser
from pathlib import Path
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'listener'))
import listen
def main():
 p=argparse.ArgumentParser(description='Add local recordings to the HUMKIN Single Seeker')
 p.add_argument('files',nargs='*');p.add_argument('--workspace',type=Path,default=Path.home()/'Static-Listening'/'Single-Seeker');p.add_argument('--public-catalog',type=Path);p.add_argument('--no-open',action='store_true');a=p.parse_args()
 if not a.files:
  try:
   from tkinter import Tk,filedialog
   root=Tk();root.withdraw();a.files=list(filedialog.askopenfilenames(title='Add local songs to Single Seeker',filetypes=[('Audio','*.mp3 *.wav *.flac *.m4a *.ogg *.opus *.aac'),('All files','*.*')]));root.destroy()
  except Exception: raise SystemExit('Select files by passing their paths to seek.py, or open the included Single Seeker HTML.')
 if not a.files:return
 if len(a.files)>256:raise SystemExit('Work in batches of at most 256 explicitly selected local files.')
 work=a.workspace.resolve();reports=work/'receipts';reports.mkdir(parents=True,exist_ok=True)
 seen={}
 for prior in reports.glob('*.json'):
  try:
   r=json.loads(prior.read_text(encoding='utf-8'));c=r.get('coverage',{})
   if r.get('schema')=='humkin.deep-listener/v1' and not c.get('duration_disagreement') and c.get('gaps_in_decoded_stream')==0:seen[r['source']['sha256']]=prior
  except (OSError,KeyError,ValueError):continue
 failures=[]
 for f in a.files:
  try:
   source=Path(f).resolve(strict=True);h=listen.digest(source)
   if h in seen:print('Already measured:',source.name);continue
   print('Listening to the whole recording:',source.name,flush=True);row=listen.analyze(source,True)
   if row['coverage']['duration_disagreement']:raise ValueError('Duration disagreement; held for review')
   dest=reports/(source.stem+'-'+row['source']['sha256'][:10]+'.json')
   if dest.exists():raise ValueError('Receipt path already exists')
   dest.write_text(json.dumps(row,indent=2)+'\n',encoding='utf-8')
   listen.render(row,dest.with_suffix('.html'))
   seen[h]=dest
   print('Decoded',row['coverage']['decoded_seconds'],'seconds in',row['elapsed_seconds'],'s')
  except Exception as e:failures.append((Path(f).name,str(e)));print('HOLD:',Path(f).name,str(e),file=sys.stderr)
 out=work/'catalog.json';public=a.public_catalog or work/'public-catalog-snapshot.json'
 cmd=['node',str(ROOT/'compile.cjs'),str(reports),str(out)]
 if public.is_file():cmd.append(str(public))
 subprocess.run(cmd,check=True)
 html=work/'HUMKIN-Single-Seeker.html';subprocess.run(['node',str(ROOT/'render.cjs'),str(out),str(html)],check=True)
 print('Open',html)
 if failures:print('Not admitted:',len(failures))
 if not a.no_open:webbrowser.open(html.as_uri())
if __name__=='__main__':main()
