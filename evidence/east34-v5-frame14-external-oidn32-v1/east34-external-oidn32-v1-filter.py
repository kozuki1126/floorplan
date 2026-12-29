"""Root-only external OIDN HDR beauty-only; no guides, no scene edits."""
from pathlib import Path as P
import json,hashlib,importlib.util,numpy as np,shutil,subprocess,os,time,resource
from PIL import Image
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');O=V/'external-oidn32-v1'
H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h,p;return b
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():assert mem()>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2
def pfm(p,v):
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n'+v[::-1].astype('<f4').tobytes())
def read(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'640',b'360'] and float(f.readline())==-1.
  a=np.frombuffer(f.read(),dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all()and a.min()>=0;return a
def exr(p):
 src=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');exact(src,'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494');s=importlib.util.spec_from_file_location('m',src);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);v=np.empty((360,640,3),np.float32)
 def cb(row,b):v[row:row+len(b)]=b.transpose(0,2,1)
 h=m.stream(p,(640,360),list('RGB'),cb);assert set(h['channels'])==set('RGB')and h['dataWindow']==h['displayWindow']==[0,0,639,359]and np.isfinite(v).all()and v.min()>=0;return v
def main():
 guard();assert len(os.sched_getaffinity(0))==1
 old=V/'denoise32-v1/A0/receipt.json';v1=json.loads(exact(old,'6a8c97c6248c1ba33f347cc268b06d8a36f0d512568753049be858058f1b14dc'));assert v1['terminal']=='HOLD_EAST34_V5_DENOISE32_V1_ARM'and not v1['frames']
 baseline=V/'render-14/anchor-14.png';historical=exact(baseline,'bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6')
 a=O/'A0';receipt=json.loads((a/'receipt.json').read_bytes());assert receipt['terminal']=='CAPTURED_EAST34_V5_EXTERNAL_OIDN32_V1_ARM_PENDING_INDEPENDENT'and len(receipt['frames'])==1 and receipt['compiledOIDN'] is False
 f=receipt['frames'][0];p=a/f['file'];exact(p,f['rawSHA256']);assert f['decodedRgbSHA256']=='423fe59567ec1543c3276f286e080b216a1f5084efaa264a0b7a46fa58d55105'
 with Image.open(p)as x,Image.open(baseline)as y:assert x.mode==y.mode=='RGB'and x.size==y.size==(640,360)and x.tobytes()==y.tobytes()
 ep=a/f['exrFile'];exact(ep,f['exrSHA256']);v=exr(ep)
 binary=P('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux');rest=P('/tmp/oidn-v2.5.1-isolated/restoration-receipt.json')
 rr=json.loads(exact(rest,'78aeb2f248e332ca552e5eacff0f8f79201cf627b1225ac8c10cd0065c81461d'));assert rr['all56ManifestEntriesExact']and rr['noFilter']
 exe=binary/'bin/oidnDenoise';exact(exe,'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c')
 exact(binary/'lib/libOpenImageDenoise.so.2.5.1','8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79')
 exact(binary/'lib/libOpenImageDenoise_core.so.2.5.1','34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e')
 exact(binary/'lib/libtbb.so.12.19','2c1fcbc65a33771a5e02a201734774252528e10f57cef9e2f902fe209c0319e1')
 exact(binary/'lib/libOpenImageDenoise_device_cpu.so.2.5.1','9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11')
 d=O/'filter';assert not d.exists();d.mkdir();q={'terminal':'HOLD_EAST34_EXTERNAL_OIDN32_FILTER','guidesUsed':False,'inputScaleOverride':False,'sceneHDRUnclamped':True,'A0HistoricalDecodedExact':True,'A1IsImmutableCopyNotRerender':True}
 def save():(d/'receipt.json').write_text(json.dumps(q,indent=2,allow_nan=False)+'\n')
 try:
  pfm(d/'A0.pfm',v);assert np.array_equal(v,read(d/'A0.pfm'));shutil.copyfile(d/'A0.pfm',d/'A1.pfm');shutil.copyfile(baseline,d/'A1-historical.png')
  assert (d/'A0.pfm').read_bytes()==(d/'A1.pfm').read_bytes()and (d/'A1-historical.png').read_bytes()==historical
  cmd=[str(exe),'-d','cpu','-f','RT','--hdr',str(d/'A0.pfm'),'-o',str(d/'B.pfm'),'--threads','1','--affinity','0','-q','high']
  guard();before=mem();t=time.monotonic()
  with (d/'oidn.log').open('xb')as log:
   proc=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT);trace=[]
   while proc.poll()is None:
    try:
     st=P('/proc')/str(proc.pid)/'status';pstat=st.read_text();rss=int(next(z.split()[1]for z in pstat.splitlines()if z.startswith('VmRSS:')))
    except (FileNotFoundError,StopIteration,ProcessLookupError):rss=0
    trace.append([mem(),rss])
    if trace[-1][0]<3145728:proc.terminate();proc.wait();raise RuntimeError('memory floor')
    time.sleep(.05)
  sec=time.monotonic()-t;assert proc.returncode==0 and trace
  b=read(d/'B.pfm');assert not np.array_equal(b,v);guard()
  q.update(terminal='CAPTURED_EAST34_EXTERNAL_OIDN32_FILTER_PENDING_DISPLAY',command=cmd,filterSeconds=sec,hostAvailableBeforeKiB=before,minimumHostAvailableKiB=min(x[0]for x in trace),observedChildPeakRSSKiB=max(x[1]for x in trace),childResourceHWMKiB=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,trace=trace,sourceExrSHA=f['exrSHA256'],sourceFloatSHA=H(v.tobytes()),filteredFloatSHA=H(b.tobytes()),raw={p.name:H(p.read_bytes())for p in d.iterdir()if p.is_file()})
 finally:save()
if __name__=='__main__':main()
