"""Independent full raw fixed96 reference qualification; no historical quality parity."""
import numpy as np,json,hashlib,importlib.util
from pathlib import Path as P
from PIL import Image
D=P('/tmp/atelier-u4-96-reference-source-v1');O=P('/tmp/atelier-u4-96-reference-actual-v1')
sp=importlib.util.spec_from_file_location('stream',D/'stream-exr.py');s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s)
def need(v,m):
 if not v:raise ValueError(m)
def main():
 r=json.loads((O/'receipt.json').read_text());need(r['terminal']=='CAPTURED_U4_RIGHT1_FIXED96_REFERENCE_PENDING_INDEPENDENT','actual96 capture')
 need(r['referencePolicy']=={'fixedSamples':96,'seed':17,'CPUThreads':1,'denoise':False,'adaptive':False,'sampleCountPass':True,'sameRight1U4Source':True,'referenceOnly':True},'reference policy')
 need(r['maskSHA']==s.file_sha(O/'U4-B-owners.npz')=='bd5b960e5ea5c1c61593de7fafce7c701e8674aa4361489d5fa93c150f8674c7','exact U4 source owner')
 need(r['right1StaticProof']['candidateOwnerDigest']=='54373f1f09932c507583febd1eae998a2830061051447f41a98a69e45b7d53e2','exact dense owner source')
 png=O/'U4-B.png';exr=O/'U4-reference96.exr';need(s.file_sha(png)==r['frames'][0]['sha256']and s.file_sha(exr)==r['referenceEXR']['sha256'],'actual capture hashes')
 im=Image.open(png);need(im.mode=='RGB'and im.size==(640,360),'full frame')
 names=['ViewLayer.Combined.'+c for c in 'RGBA']+['ViewLayer.Debug Sample Count.X'];a=np.empty((360,640,3),np.float32);n=0
 def cb(y,b):
  nonlocal n
  need(np.all(b[:,3,:]==1)and np.all(b[:,4,:]==1)and b[:,:3,:].min()>=0,'opaque/normalized fixed96/nonnegative HDR')
  a[y:y+len(b)]=b[:,:3,:].transpose(0,2,1);n+=len(b)*640
 h=s.stream(exr,(640,360),names,cb);need(set(h['channels'])==set(names)and n==230400 and h['dataWindow']==h['displayWindow']==[0,0,639,359],'full exact 5ch FLOAT ZIP')
 p=O/'reference96.pfm';b=np.ascontiguousarray(a[::-1],dtype='<f4').tobytes()
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n');f.write(b)
 need(p.read_bytes()==b'PF\n640 360\n-1.0\n'+b,'PFM exact reversed rows')
 return {'terminal':'PASS_INDEPENDENT_U4_RIGHT1_FIXED96_RAW_REFERENCE_ONLY','rawSHA':s.file_sha(exr),'renderPNGSHA':s.file_sha(png),'ownerNPZSHA':r['maskSHA'],'pfmSHA':s.file_sha(p),'fixedCount96Pixels':n,'rawTopOriginSHA':hashlib.sha256(a.tobytes()).hexdigest(),'range':[float(a.min()),float(a.max())],'noQualityAdmission':True}
if __name__=='__main__':
 try:q=main();print(json.dumps(q,indent=2));raise SystemExit(0)
 except Exception as e:print(json.dumps({'terminal':'HOLD_FIXED96_REFERENCE_RAW','failure':str(e)}));raise SystemExit(2)
