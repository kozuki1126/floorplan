"""Fresh-process measured comparison on existing EXR (not a renderer)."""
import sys,time,resource,json,importlib.util,hashlib
from pathlib import Path as P
import numpy as np
D=P('/tmp/atelier-streamed-exr-memory-source-v1');mode=sys.argv[1];source=P(sys.argv[2]);out=P(sys.argv[3]);w,h,n=map(int,sys.argv[4:7]);assert mode in ('full','stream')
start=time.monotonic();startRss=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
def mod(p,name):
 s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
if mode=='full':
 parser=mod(D/'reference-full.py','full');a,header=parser.decode(source.read_bytes(),(w,h));rgb=np.stack([a['ViewLayer.Combined.'+c]for c in 'RGB'],axis=-1);raw=a['ViewLayer.Debug Sample Count.X'].astype(float)*n;count=np.rint(raw).astype(np.int16);assert np.max(abs(raw-count))<=1e-4
 out.mkdir(parents=True,exist_ok=False);np.save(out/'combined-rgb.npy',rgb,allow_pickle=False);np.save(out/'sample-count.npy',count,allow_pickle=False)
 result={'combinedSHA256':hashlib.sha256((out/'combined-rgb.npy').read_bytes()).hexdigest(),'sampleCountSHA256':hashlib.sha256((out/'sample-count.npy').read_bytes()).hexdigest(),'histogram':[(int(k),int(v))for k,v in zip(*np.unique(count,return_counts=True))]}
else:
 parser=mod(D/'stream-exr.py','stream');result=parser.extract_combined_count(source,out,(w,h),n)
result.update({'mode':mode,'input':str(source),'size':[w,h],'peakRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'initialPeakRssKiB':startRss,'seconds':time.monotonic()-start,'rendererInvoked':False})
print(json.dumps(result,indent=2))
