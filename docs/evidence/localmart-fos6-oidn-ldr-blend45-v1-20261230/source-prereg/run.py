"""Source-bound fixed historical FOS6 stocked 204 RGB LDR postprocessing; root-only actual."""
from pathlib import Path as P
import json,hashlib,os,sys,shutil,subprocess,time,resource,numpy as np
from PIL import Image
D=P('/tmp/fos6-inner204-material-v1');W=P('/tmp/fos6-oidn-ldr-blend45-v1');O=W/'actual';V=P('/workspace/scratch/ccdb7c42ce26');H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h,p;return b
def png(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def hp(a):return float(np.std(a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4))
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():assert mem()>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2
def pfm(p,v):
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n'+v[::-1].astype('<f4').tobytes())
def read(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF'and f.readline().split()==[b'640',b'360']and float(f.readline())==-1.
  a=np.frombuffer(f.read(),dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all();return a
def edge(y,s):
 axis=s['axis'];sign=s['sign'];coords=s['coords'];p=np.mean([[y[r+d*sign,c]if axis=='v'else y[r,c+d*sign]for d in range(-6,6)]for r,c in coords],axis=0);con=float(p[:3].mean()-p[-3:].mean());pol=1 if con>0 else -1;assert abs(con)>10 and pol==s['A0']['polarity'];f=(p-p[-3:].mean())/con
 def cross(t):
  ids=[i for i in range(len(f)-1)if f[i]>=t and f[i+1]<t];assert ids;i=min(ids,key=lambda i:abs(i-5.5));return float(i-6+(f[i]-t)/(f[i]-f[i+1]))
 mid=cross(.5);width=cross(.1)-cross(.9);assert width>0;return dict(contrastDN=abs(con),polarity=pol,positionPx=mid,widthPx=width,profileDN=p.tolist())
def main():
 assert sys.argv[1:]==['root-authorized-fos6-oidn-ldr-blend45-v1']and len(os.sched_getaffinity(0))==1 and not O.exists();guard()
 src=D/'historical-stock-B-receipt.json';r=json.loads(exact(src,'ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f'));assert r['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING'and r['profile']=={'resolution':[640,360],'samples':32}and r['merchScope']['actualSelectedInnerInstances']==204 and not r['nativeAdmission']and r['sourceGeometryUnchanged']
 baseline=D/'historical-stock-B.png';historical=exact(baseline,'392b4d051095739571f83c9c806f4569c9c2789efd3c53fd4c347fcc88770e01');a=png(baseline);assert H(a.tobytes())=='c02dc29fbbebc1b767b6deb9373722e9ff6d925c3d8b9d304c7fb9d0637c43ea'
 roi=json.loads(exact(W/'roi.json','44ed125e28ff45f8a1afece768632478c82cc498289c136cc81eb275c48ee425'));assert roi['sourceReceiptSHA']==H(src.read_bytes()) and roi['sourcePNGSHA']==H(historical);assert len(roi['rectangles'])==7 and len(roi['edges'])==2
 exact(W/'roi.py','4599b9ddf39fa83c94932a186de4c66286715e6ee5dd962230a44889643bc60c')
 m=np.empty((90,160),object)
 for x,y,_,_,owner,_ in r['merchScope']['grid4']:m[y//4,x//4]=owner
 for s in roi['rectangles']:
  x,y,X,Y=s['box'];z=m[y//4:Y//4,x//4:X//4];assert z.size==s['gridPoints']and np.all(z==s['owner'])
 Y0=a.astype(float)@np.array([.2126,.7152,.0722]);assert all(edge(Y0,s)==s['A0']for s in roi['edges'])
 binary=P('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux');rest=P('/tmp/oidn-v2.5.1-isolated/restoration-receipt.json')
 rr=json.loads(exact(rest,'78aeb2f248e332ca552e5eacff0f8f79201cf627b1225ac8c10cd0065c81461d'));assert rr['all56ManifestEntriesExact']and rr['noFilter']and '[--ldr color.pfm] [--srgb]' in rr['help']
 doc=exact(binary/'doc/README.md','410e567b58c1b7e097e88e5a8a6d8fb57049fd02ee7ef937860b456219230cc8');assert b'(LDR only)' in doc
 exe=binary/'bin/oidnDenoise';exact(exe,'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c')
 exact(binary/'lib/libOpenImageDenoise.so.2.5.1','8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79')
 exact(binary/'lib/libOpenImageDenoise_core.so.2.5.1','34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e')
 exact(binary/'lib/libOpenImageDenoise_device_cpu.so.2.5.1','9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11')
 exact(binary/'lib/libtbb.so.12.19','2c1fcbc65a33771a5e02a201734774252528e10f57cef9e2f902fe209c0319e1')
 O.mkdir();q={'terminal':'HOLD_FOS6_EXTERNAL_OIDN_LDR_BLEND45_LOCAL','sourceActualPNG':True,'sourceActualHistoricalStock204':True,'sourceImageSHA':H(historical),'sourceReceiptSHA':H(src.read_bytes()),'fixedROI_SHA':H((W/'roi.json').read_bytes()),'noRender':True,'A0A1ImmutableCopiesNotRerenders':True,'LDRDisplayDomainOnly':True,'sRGBTransferInterpretation':'Blender AgX SDR PNG convention; no HDR or physical radiance reconstruction','sceneLinearRadiometryNotMeasured':True,'noGuides':True,'noClamp':True,'fixedUniformFilterWeight':.45,'noAdditionalToneTransform':True,'wholeVisualAdmission':False,'videoAdmission':False,'sourceMaterialOrNativeMutation':False};g={}
 try:
  for k in ('A0','A1'):shutil.copyfile(baseline,O/(k+'.png'))
  d=a.astype(np.float32)/np.float32(255);pfm(O/'A0.pfm',d);shutil.copyfile(O/'A0.pfm',O/'A1.pfm')
  g['A0A1OriginalBytesAndPFMExact']=all((O/(k+'.png')).read_bytes()==historical and np.array_equal(read(O/(k+'.pfm')),d)for k in ('A0','A1'));g['HistoricalSourcePointsAndBaselineProfilesExact']=True
  cmd=[str(exe),'-d','cpu','-f','RT','--ldr',str(O/'A0.pfm'),'--srgb','-o',str(O/'filtered.pfm'),'--threads','1','--affinity','0','-q','high'];guard();start=time.monotonic();pre=mem();trace=[]
  with (O/'oidn.log').open('xb')as log:
   proc=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT)
   while proc.poll()is None:
    try:rss=int(next(z.split()[1]for z in (P('/proc')/str(proc.pid)/'status').read_text().splitlines()if z.startswith('VmRSS:')))
    except (FileNotFoundError,StopIteration,ProcessLookupError):rss=0
    trace.append([mem(),rss]);
    if trace[-1][0]<3145728:proc.terminate();proc.wait();raise RuntimeError('memory floor')
    time.sleep(.05)
  sec=time.monotonic()-start;assert proc.returncode==0 and trace
  f=read(O/'filtered.pfm');q.update(command=cmd,filterWallSeconds=sec,trace=trace,hostAvailableBeforeKiB=pre,minimumHostAvailableKiB=min(x[0]for x in trace),childHwmKiB=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,childObservedRSSKiB=max(x[1]for x in trace),parentHwmKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,filterFloatRange=[float(f.min()),float(f.max())],filterFloatSHA=H(f.tobytes()))
  g['FilterLDRRangeNoClamp']=f.min()>=0 and f.max()<=1;assert g['FilterLDRRangeNoClamp'];assert not np.array_equal(f,d)
  guard();b=(d.astype(np.float64)*.55+f.astype(np.float64)*.45).astype(np.float32);assert b.min()>=0 and b.max()<=1 and np.isfinite(b).all();pfm(O/'B45.pfm',b);assert np.array_equal(read(O/'B45.pfm'),b);Image.fromarray(np.rint(b*255).astype(np.uint8),mode='RGB').save(O/'B45.png');B=png(O/'B45.png')
  g['UniformFloatAndNearestQuantizationExact']=np.array_equal(B,np.rint(b*255).astype(np.uint8))and not np.array_equal(B,a)and not np.array_equal(B,np.rint(f*255).astype(np.uint8))
  g['ResourceTraceAndWall']=q['minimumHostAvailableKiB']>=3145728 and pre>=4500000 and mem()>=4500000 and sec<=30 and (q['parentHwmKiB']+q['childHwmKiB'])<=524288 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2
  YB=B.astype(float)@np.array([.2126,.7152,.0722]);ro={}
  for s in roi['rectangles']:
   k=s['name'];x,y,X,Y=s['box'];aa=Y0[y:Y,x:X];bb=YB[y:Y,x:X];n0,n1=hp(aa),hp(bb);assert n0>0;md=float(bb.mean()-aa.mean());med=float(np.median(bb)-np.median(aa));g[k+'HPResidualReduction35pct']=n1<=.65*n0;g[k+'DisplayMeanWithin3DN']=abs(md)<=3;g[k+'DisplayMedianWithin5DN']=abs(med)<=5;ro[k]={**s,'beforeHP':n0,'afterHP':n1,'residualReduction':1-n1/n0,'displayMeanDeltaDN':md,'displayMedianDeltaDN':med}
  q['roi']=ro;ed={}
  for s in roi['edges']:
   k=s['kind'];aa=s['A0'];bb=edge(YB,s);ratio=bb['contrastDN']/aa['contrastDN'];shift=abs(bb['positionPx']-aa['positionPx']);width=bb['widthPx']-aa['widthPx'];g[k+'Contrast85to115pct']=.85<=ratio<=1.15;g[k+'ShiftMax0p75Px']=shift<=.75;g[k+'WidthGrowthMax0p5Px']=width<=.5;ed[k]={'A0':aa,'B':bb,'sourceSupport':s['sourceSupport'],'contrastRetention':ratio,'shiftPx':shift,'widthGrowthPx':width}
  q['edges']=ed;delta=np.mean(B.astype(float)-a.astype(float),axis=(0,1));clip0=float(np.mean(np.max(a,axis=2)>=250));clip1=float(np.mean(np.max(B,axis=2)>=250));g['GlobalRGBChannelMeansWithin3DN']=np.max(abs(delta))<=3;g['GlobalNearWhiteClipIncreaseAtMost0p1PercentagePoint']=clip1-clip0<=.001;q.update(globalRgbChannelMeanDeltaDN=delta.tolist(),globalNearWhiteClipFractions=[clip0,clip1],blendFloatSHA=H(b.tobytes()))
  g['OriginalUnchanged']=baseline.read_bytes()==historical and H(src.read_bytes())==q['sourceReceiptSHA']
 except Exception as e:g['CompleteActualSourceComparison']=False;q['failure']=str(e)
 q['raw']={p.name:dict(sha256=H(p.read_bytes()),bytes=p.stat().st_size)for p in O.iterdir()if p.is_file()};q['gates']={k:bool(v)for k,v in g.items()};ok=bool(g)and all(q['gates'].values());q['terminal']='FOS6_EXTERNAL_OIDN_LDR_BLEND45_LOCAL_METRICS_PASS_PENDING_VISUAL_REVIEW'if ok else'HOLD_FOS6_EXTERNAL_OIDN_LDR_BLEND45_LOCAL'
 with (O/'receipt.json').open('x')as f:json.dump(q,f,indent=2,allow_nan=False);f.write('\n')
 print(q['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
