"""Source-bound offline EXR diagnostic derivative adapter; never admits a renderer/frame/video."""
import argparse,json,hashlib,sys,importlib.util,resource,time,os,stat
from pathlib import Path as P
import numpy as np
D=P(__file__).resolve().parent
def need(x,m):
 if not x:raise ValueError(m)
def sha_file(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
def regular(p):
 need(p.is_file()and not p.is_symlink()and stat.S_ISREG(p.stat().st_mode),'regular source file')
def mod(path,name):
 s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def main():
 p=argparse.ArgumentParser();p.add_argument('--frame-receipt',type=P,required=True);p.add_argument('--frame-receipt-sha',required=True);p.add_argument('--exr',type=P,required=True);p.add_argument('--exr-sha',required=True);p.add_argument('--width',type=int,required=True);p.add_argument('--height',type=int,required=True);p.add_argument('--max-samples',type=int,required=True);p.add_argument('--out',type=P,required=True);p.add_argument('--backend',choices=('stream','full-reference'),default='stream');a=p.parse_args()
 need(not a.out.exists()and not a.out.is_symlink(),'fresh derivative output')
 regular(a.frame_receipt);regular(a.exr);need(sha_file(a.frame_receipt)==a.frame_receipt_sha and sha_file(a.exr)==a.exr_sha,'exact existing source hashes')
 r=json.loads(a.frame_receipt.read_bytes());need(r.get('terminal')=='CAPTURED_ATELIER_ADAPTIVE_192_PENDING_INDEPENDENT','explicit supported captured-frame diagnostic schema only')
 need(r['multiEXR']['sha256']==a.exr_sha and r['multiEXR']['file']==a.exr.name and r['multiEXR']['sameRender'] and len(r['frames'])==1 and r['frames'][0]['samples']==a.max_samples,'exact same-render source relationship')
 need(not r['nativeMutation']and not r['wholeVisualAdmission']and not r['videoAdmission'],'diagnostic source only')
 need((a.width,a.height)==(640,360),'current source receipt dimension contract; future high-res capture schema separate')
 need(1<=a.max_samples<=4096,'bounded sample max')
 start=time.monotonic()
 stream=mod(D/'stream-exr.py','stream')
 with a.exr.open('rb')as f:header=stream.parse(f,(a.width,a.height))
 need(set(header['channels'])==set(r['multiEXR']['expectedChannels'])and len(header['channels'])==5,'explicit supported five channel profile before derivative output')
 if a.backend=='stream':
  result=stream.extract_combined_count(a.exr,a.out,(a.width,a.height),a.max_samples)
 else:
  # Explicit comparison-only fallback, never automatic, restricted small profile.
  need(a.width*a.height<=640*360,'reference fallback bounded small image only')
  ref=mod(D/'reference-full.py','ref');v,h=ref.decode(a.exr.read_bytes(),(a.width,a.height));need(set(v)==set(r['multiEXR']['expectedChannels'])and len(v)==5,'explicit supported five channels')
  rgb=np.stack([v['ViewLayer.Combined.'+c]for c in'RGB'],axis=-1);raw=v['ViewLayer.Debug Sample Count.X'].astype(float)*a.max_samples;n=np.rint(raw);need(np.max(abs(raw-n))<=1e-4 and n.min()>=0 and n.max()<=a.max_samples,'expected count')
  count=n.astype(np.int16);a.out.mkdir(exist_ok=False);np.save(a.out/'combined-rgb.npy',rgb,allow_pickle=False);np.save(a.out/'sample-count.npy',count,allow_pickle=False)
  result={'header':h,'combinedSHA256':sha_file(a.out/'combined-rgb.npy'),'sampleCountSHA256':sha_file(a.out/'sample-count.npy'),'histogram':[(int(k),int(n))for k,n in zip(*np.unique(count,return_counts=True))]}
 need(set(result['header']['channels'])==set(r['multiEXR']['expectedChannels'])and len(result['header']['channels'])==5,'explicit supported five channel profile')
 out={'terminal':'PASS_STREAMED_EXR_DERIVATIVE_ONLY'if a.backend=='stream'else'PASS_FULL_REFERENCE_EXR_DERIVATIVE_ONLY','scope':'captured-frame diagnostic only; no accepted CG package/job/frame admission','backend':a.backend,'sourceReceiptSHA256':a.frame_receipt_sha,'sourceEXRSHA256':a.exr_sha,'sourceRawSHA':r['rawSHA'],'sourceNativeSHA':r['nativeSHA'],'sourceFrame':r['frames'][0]['arm'],'result':result,'peakRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'seconds':time.monotonic()-start,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
 receipt=a.out/'receipt.json';need(not receipt.exists(),'fresh receipt');receipt.write_text(json.dumps(out,indent=2,allow_nan=False)+'\n');print(json.dumps(out,indent=2,allow_nan=False))
if __name__=='__main__':
 try:main()
 except Exception as e:print(json.dumps({'terminal':'HOLD_EXR_DERIVATIVE_STRUCTURE','error':str(e),'rendererAdmission':False,'videoAdmission':False}));sys.exit(2)
