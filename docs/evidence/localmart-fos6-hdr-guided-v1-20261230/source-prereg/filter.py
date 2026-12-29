"""Root-only independent beauty-only C and genuine noisy-guide B from one approved HDR input. No alpha blend."""
from pathlib import Path as P
import json,hashlib,os,sys,shutil,time,subprocess,resource,numpy as np
D=P('/tmp/fos6-hdr-guided-v1/actual');Q=D/'qualified';V=P('/workspace/scratch/ccdb7c42ce26');H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h,p;return b
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():assert mem()>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2
def read(p):
 b=p.read_bytes();assert b.startswith(b'PF\n640 360\n-1.0\n');a=np.frombuffer(b[16:],dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all()and a.min()>=0;return a
def main():
 assert sys.argv[1:]==['root-authorized-fos6-hdr-guided-v1']and len(os.sched_getaffinity(0))==1;guard();r=json.loads((Q/'receipt.json').read_bytes());assert r['terminal']=='PASS_FOS6_GENUINE_HDR_GUIDE_INPUTS_ONLY'and all(r['gates'].values())and r['noFilterApplied']
 for n,m in r['inputPFM'].items():assert len(exact(Q/n,m['sha256']))==m['bytes']
 binary=P('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux');rest=P('/tmp/oidn-v2.5.1-isolated/restoration-receipt.json')
 rr=json.loads(exact(rest,'78aeb2f248e332ca552e5eacff0f8f79201cf627b1225ac8c10cd0065c81461d'));assert rr['all56ManifestEntriesExact']and rr['noFilter']
 exe=binary/'bin/oidnDenoise';exact(exe,'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c')
 exact(binary/'lib/libOpenImageDenoise.so.2.5.1','8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79')
 exact(binary/'lib/libOpenImageDenoise_core.so.2.5.1','34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e')
 exact(binary/'lib/libtbb.so.12.19','2c1fcbc65a33771a5e02a201734774252528e10f57cef9e2f902fe209c0319e1')
 exact(binary/'lib/libOpenImageDenoise_device_cpu.so.2.5.1','9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11')
 out=D/'filtered';assert not out.exists();out.mkdir();q={'terminal':'HOLD_FOS6_HDR_GUIDED_FILTER','qualificationSHA':H((Q/'receipt.json').read_bytes()),'noAlphaBlend':True,'sceneLinearHDR':True,'cleanAuxFalse':True,'outputs':{}};ref=read(Q/'beauty.pfm')
 try:
  for arm in ('C','B'):
   p=out/(arm+'.pfm');cmd=[str(exe),'-d','cpu','-f','RT','--hdr',str(Q/'beauty.pfm')]
   if arm=='B':cmd+=['--alb',str(Q/'albedo.pfm'),'--nrm',str(Q/'normal.pfm')]
   cmd+=['-o',str(p),'--threads','1','--affinity','0','-q','high'];guard();t=time.monotonic();trace=[];before=mem()
   with (out/(arm+'.log')).open('xb')as log:
    proc=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT)
    while proc.poll()is None:
     try:rss=int(next(z.split()[1]for z in (P('/proc')/str(proc.pid)/'status').read_text().splitlines()if z.startswith('VmRSS:')))
     except (FileNotFoundError,StopIteration,ProcessLookupError):rss=0
     trace.append([mem(),rss]);
     if trace[-1][0]<3145728:proc.terminate();proc.wait();raise RuntimeError('memory floor')
     time.sleep(.05)
   sec=time.monotonic()-t;assert proc.returncode==0 and trace;v=read(p);assert not np.array_equal(v,ref);guard();hh=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss;ph=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss;assert sec<=30 and hh+ph<=524288
   q['outputs'][arm]=dict(command=cmd,wall=sec,trace=trace,hostBefore=before,childHWM=hh,parentHWM=ph,floatSHA=H(v.tobytes()),pfmSHA=H(p.read_bytes()),min=float(v.min()),max=float(v.max()))
  assert not np.array_equal(read(out/'C.pfm'),read(out/'B.pfm'));q['terminal']='CAPTURED_FOS6_HDR_GUIDED_AND_BEAUTY_ONLY_FILTERS_PENDING_DISPLAY'
 except Exception as e:q['error']=repr(e)
 finally:(out/'receipt.json').write_text(json.dumps(q,indent=2,allow_nan=False)+'\n')
 print(q['terminal']);return 0 if q['terminal'].startswith('CAPTURED_')else 2
if __name__=='__main__':raise SystemExit(main())
