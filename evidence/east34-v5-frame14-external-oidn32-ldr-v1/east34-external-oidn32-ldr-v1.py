"""Independent East34 V5 frame14 integrated OIDN fixed32 ABA actual audit."""
from pathlib import Path as P
import json,hashlib,os,sys,shutil,subprocess,time,resource,numpy as np
from PIL import Image
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');O=V/'external-oidn32-ldr-v1';H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h,p;return b
def png(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def hp(a):return float(np.std(a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4))
def edges(m):
 # Geometry-only deterministic source support; no image input.
 table=[];chair=[]
 for x in range(15,600):
  for y in range(100,330):
   if np.all(m[y:y+4,x]==195)and np.all(np.isin(m[y-4:y,x],[13,224])):table.append((y,x));break
 for y in range(180,340):
  for x in range(15,620):
   if np.all(m[y,x:x+3]==187)and np.all(m[y,x-3:x]==13):chair.append((y,x));break
 assert len(table)==25 and len(chair)==61
 return {'rightTableTop':(table,np.arange(-4,4),3,'vertical'),'leftChairSilhouette':(chair,np.arange(-3,3),2,'horizontal')}
def edge(y,s):
 coords,offs,n,axis=s
 p=np.mean([[y[r+d,c]if axis=='vertical'else y[r,c+d]for d in offs]for r,c in coords],axis=0);contrast=float(p[:n].mean()-p[-n:].mean());assert contrast>10
 f=(p-p[-n:].mean())/contrast
 def cross(t):
  ids=[i for i in range(len(f)-1)if f[i]>=t and f[i+1]<t];assert ids;i=min(ids,key=lambda i:abs(offs[i]+.5));return float(offs[i]+(f[i]-t)/(f[i]-f[i+1]))
 mid=cross(.5);width=cross(.1)-cross(.9);assert width>0
 return {'contrastDN':contrast,'positionPx':mid,'widthPx':width,'profileDN':p.tolist(),'sourceSupport':len(coords)}
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():assert mem()>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2
def pfm(p,v):
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n'+v[::-1].astype('<f4').tobytes())
def read(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'640',b'360'] and float(f.readline())==-1.
  a=np.frombuffer(f.read(),dtype='<f4').reshape(360,640,3)[::-1].copy()
  assert np.isfinite(a).all();return a
def srgb_linear(v):return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def main():
 assert sys.argv[1:]==['root-authorized-east34-external-oidn32-ldr-v1']and len(os.sched_getaffinity(0))==1 and not O.exists()
 guard()
 old=json.loads(exact(V/'render-14/receipt.json','ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6'));assert old['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'and old['settings'][2:6]==[32,17,False,False]and old['settings'][-4:]==['AgX','None',0.,1.]
 snap=V/'materialized-scene/east34-accepted-v5.blend';assert H(snap.read_bytes())=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3'
 baseline=V/'render-14/anchor-14.png';historical=exact(baseline,'bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6');a=png(baseline);assert H(a.tobytes())=='423fe59567ec1543c3276f286e080b216a1f5084efaa264a0b7a46fa58d55105'
 v1=json.loads(exact(V/'denoise32-v1/A0/receipt.json','6a8c97c6248c1ba33f347cc268b06d8a36f0d512568753049be858058f1b14dc'));assert v1['terminal']=='HOLD_EAST34_V5_DENOISE32_V1_ARM'and not v1['frames']
 binary=P('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux');rest=P('/tmp/oidn-v2.5.1-isolated/restoration-receipt.json')
 rr=json.loads(exact(rest,'78aeb2f248e332ca552e5eacff0f8f79201cf627b1225ac8c10cd0065c81461d'));assert rr['all56ManifestEntriesExact']and rr['noFilter']and '[--ldr color.pfm] [--srgb]' in rr['help']
 doc=exact(binary/'doc/README.md','410e567b58c1b7e097e88e5a8a6d8fb57049fd02ee7ef937860b456219230cc8');assert b'(LDR only)' in doc
 exe=binary/'bin/oidnDenoise';exact(exe,'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c')
 exact(binary/'lib/libOpenImageDenoise.so.2.5.1','8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79')
 exact(binary/'lib/libOpenImageDenoise_core.so.2.5.1','34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e')
 exact(binary/'lib/libOpenImageDenoise_device_cpu.so.2.5.1','9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11')
 exact(binary/'lib/libtbb.so.12.19','2c1fcbc65a33771a5e02a201734774252528e10f57cef9e2f902fe209c0319e1')
 M=P('/tmp/east34-entry-source-v1/actual-static-v3/anchor-masks.npz');exact(M,'91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb');z=np.load(M,allow_pickle=False);m=z['owner14'];names=z['ownerNames'].tolist()
 assert m.shape==(360,640)and names[13]=='Shell_Floor'and names[224]=='wall-fictional-cafe-service-redesign-kitchen-front'and names[163]=='ceiling-fictional-cafe-P0-service-reference-v1'and names[195]=='fixture-fictional-cafe-morning-light-seat1-t'and names[187]=='fixture-fictional-cafe-morning-light-seat0-c0s'
 O.mkdir();q={'terminal':'HOLD_EAST34_EXTERNAL_OIDN32_LDR_LOCAL','sourceActualPNG':True,'noRender':True,'A0A1ImmutableCopiesNotRerenders':True,'LDRDisplayDomainOnly':True,'sRGBTransferInterpretation':'Blender AgX SDR PNG convention; original PNG has no explicit sRGB chunk; no HDR or physical radiance reconstruction','sceneLinearRadiometryNotMeasured':True,'noGuides':True,'noClamp':True,'noAdditionalToneTransform':True,'wholeVisualAdmission':False,'videoAdmission':False,'priorIntegratedAndHDRSeparate':True,'priorMugiW1HOLDUnchanged':True};g={}
 try:
  for k in ('A0','A1'):
   p=O/(k+'.png');shutil.copyfile(baseline,p);assert p.read_bytes()==historical
  d=a.astype(np.float32)/np.float32(255);pfm(O/'A0.pfm',d);shutil.copyfile(O/'A0.pfm',O/'A1.pfm')
  g['A0A1OriginalBytesAndPFMExact']=all((O/(k+'.png')).read_bytes()==historical and np.array_equal(read(O/(k+'.pfm')),d)for k in ('A0','A1'))and np.array_equal(np.rint(read(O/'A0.pfm')*255).astype(np.uint8),a)
  g['HistoricalSourceOwnerMaskExact']=True
  cmd=[str(exe),'-d','cpu','-f','RT','--ldr',str(O/'A0.pfm'),'--srgb','-o',str(O/'B.pfm'),'--threads','1','--affinity','0','-q','high']
  guard();start=time.monotonic();pre=mem();trace=[]
  with (O/'oidn.log').open('xb')as log:
   proc=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT)
   while proc.poll()is None:
    try:
     st=P('/proc')/str(proc.pid)/'status';pstat=st.read_text();rss=int(next(z.split()[1]for z in pstat.splitlines()if z.startswith('VmRSS:')))
    except (FileNotFoundError,StopIteration,ProcessLookupError):rss=0
    trace.append([mem(),rss])
    if trace[-1][0]<3145728:proc.terminate();proc.wait();raise RuntimeError('memory floor')
    time.sleep(.05)
  sec=time.monotonic()-start;assert proc.returncode==0 and trace
  b=read(O/'B.pfm');q.update(command=cmd,filterWallSeconds=sec,trace=trace,hostAvailableBeforeKiB=pre,minimumHostAvailableKiB=min(x[0]for x in trace),childHwmKiB=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,childObservedRSSKiB=max(x[1]for x in trace),parentHwmKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,outputFloatRange=[float(b.min()),float(b.max())],outputFloatSHA=H(b.tobytes()))
  g['OutputLDRRangeNoClamp']=b.min()>=0 and b.max()<=1
  assert g['OutputLDRRangeNoClamp'],'external LDR outside [0,1]; no clamp or PNG reconstruction'
  assert not np.array_equal(b,d);Image.fromarray(np.rint(b*255).astype(np.uint8),mode='RGB').save(O/'B.png')
  L={k:png(O/(k+'.png'))for k in ('A0','B','A1')}
  g['OutputPNGExactNearestQuantization']=np.array_equal(L['B'],np.rint(b*255).astype(np.uint8))and not np.array_equal(L['B'],a)
  g['ResourceTraceAndMin']=q['minimumHostAvailableKiB']>=3145728 and pre>=4500000
  assert all(bool(x)for x in g.values()),'source/actual gate HOLD'
  Y={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in L.items()};Vv={k:srgb_linear(v.astype(float)/255.)@np.array([.2126,.7152,.0722])for k,v in L.items()};ro={}
  specs=[('floor',(250,260,370,320),13,7200),('wall',(90,125,180,185),224,5400),('ceiling',(120,15,210,55),163,3600),('farFloor',(230,230,420,255),13,4750)]
  for k,box,owner,count in specs:
   x,y,X,Yy=box;mask=m[y:Yy,x:X];g[k+'ExactPureOwner']=mask.size==count and np.all(mask==owner);a,b=[Y[t][y:Yy,x:X]for t in('A0','B')];f,z0=[Vv[t][y:Yy,x:X]for t in('A0','B')];n0,n1=hp(a),hp(b);assert n0>0
   delta=float(b.mean()-a.mean());med=float(np.median(b)-np.median(a));lm=float(z0.mean()/f.mean()-1)
   g[k+'HPResidualReduction35pct']=n1<=.65*n0;g[k+'DisplayMeanWithin3DN']=abs(delta)<=3;g[k+'DisplayMedianWithin5DN']=abs(med)<=5
   ro[k]={'box':box,'pixels':count,'owner':names[owner],'beforeHP':n0,'afterHP':n1,'residualReduction':1-n1/n0,'displayMeanDeltaDN':delta,'displayMedianDeltaDN':med,'displayLinearMeanRelativeDeltaInformational':lm,'sRGBLumaP05P50P95A0':np.quantile(a,[.05,.5,.95]).tolist(),'sRGBLumaP05P50P95B':np.quantile(b,[.05,.5,.95]).tolist()}
  box=(240,0,390,30);x,y,X,Yy=box;g['HotspotExactPureOwner']=m[y:Yy,x:X].size==4500 and np.all(m[y:Yy,x:X]==163);a,b=[Y[t][y:Yy,x:X]for t in('A0','B')];f,z0=[Vv[t][y:Yy,x:X]for t in('A0','B')];hot={'box':box,'meanDeltaDN':float(b.mean()-a.mean()),'medianDeltaDN':float(np.median(b)-np.median(a)),'p95DeltaDN':float(np.quantile(b,.95)-np.quantile(a,.95)),'displayLinearMeanRelativeDeltaInformational':float(z0.mean()/f.mean()-1)}
  g['HotspotMeanWithin2DN']=abs(hot['meanDeltaDN'])<=2;g['HotspotMedianWithin3DN']=abs(hot['medianDeltaDN'])<=3;g['HotspotP95Within3DN']=abs(hot['p95DeltaDN'])<=3
  rgbDelta=np.mean(L['B'].astype(float)-L['A0'].astype(float),axis=(0,1));g['GlobalRGBChannelMeansWithin3DN']=np.max(abs(rgbDelta))<=3
  clip={k:float(np.mean(np.max(v,axis=2)>=250))for k,v in L.items()};g['GlobalNearWhiteClipIncreaseAtMost0p1PercentagePoint']=clip['B']-clip['A0']<=.001
  ed={}
  for k,s in edges(m).items():
   a,b=edge(Y['A0'],s),edge(Y['B'],s);ratio=b['contrastDN']/a['contrastDN'];shift=abs(b['positionPx']-a['positionPx']);width=b['widthPx']-a['widthPx']
   g[k+'Contrast85to115pct']=.85<=ratio<=1.15;g[k+'ShiftMax0p75Px']=shift<=.75;g[k+'WidthGrowthMax0p5Px']=width<=.5;ed[k]={'A0':a,'B':b,'contrastRetention':ratio,'shiftPx':shift,'widthGrowthPx':width}
  q.update(roi=ro,hotspot=hot,edges=ed,globalRgbChannelMeanDeltaDN=rgbDelta.tolist(),globalNearWhiteClipFractions=clip,scope='Fixed actual 640x360 frame14 postprocessed sRGB LDR; source scene-linear gates not evaluated, no HDR claim. Display-linear means informational only. Not a render speed or memory savings claim.')
  # Standalone postprocessing budget separate from render memory.
  g['FilterWallAtMost30Seconds']=sec<=30
  g['SeparateProcessPeakSumAtMost512MiB']=(q['childHwmKiB']+q['parentHwmKiB'])<=524288
  g['SourceSnapshotAndOriginalPNGUnchanged']=H(snap.read_bytes())==old['snapshotSHA']and baseline.read_bytes()==historical
 except Exception as e:g['CompleteActualSourceAndComparisonAudit']=False;q['failure']=str(e)
 q['raw']={p.name:{'sha256':H(p.read_bytes()),'bytes':p.stat().st_size}for p in O.iterdir()if p.is_file()}
 g={k:bool(v)for k,v in g.items()};q['gates']=g;ok=bool(g)and all(g.values());q['terminal']='EAST34_EXTERNAL_OIDN32_LDR_LOCAL_METRICS_PASS_PENDING_MANUAL_REVIEW'if ok else'HOLD_EAST34_EXTERNAL_OIDN32_LDR_LOCAL'
 with (O/'receipt.json').open('x')as f:json.dump(q,f,indent=2,allow_nan=False);f.write('\n')
 print(q['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
