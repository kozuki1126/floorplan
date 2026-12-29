"""Root-authorized external OIDN2.5.1 LDR + uniform45% generalization on genuine East34 V5 frames2/8.
No new render, no guides/ROI weights/clamp/adaptive tuning, no video or temporal claim."""
from pathlib import Path as P
import json,hashlib,os,sys,shutil,subprocess,time,resource,numpy as np
from PIL import Image
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');S=P('/tmp/east34-entry-source-v1');H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=P(p).read_bytes();assert H(b)==h,p;return b
def png(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def hp(a):return float(np.std(a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4))
def measure_edge(y,row):
 coords=row['coords'];offs=row['offsets'];axis=row['axis'];n=row['nSide']
 p=np.mean([[y[r+(d if axis=='v'else 0),c+(d if axis=='h'else 0)]for d in offs]for r,c in coords],axis=0);p=p[::-1]if row['reverse']else p;contrast=float(p[:n].mean()-p[-n:].mean());assert contrast>10,('contrast_unmeasurable',contrast)
 f=(p-p[-n:].mean())/contrast
 def cross(t):
  ids=[i for i in range(len(f)-1)if f[i]>=t and f[i+1]<t];assert ids,('missing_crossing',t)
  i=min(ids,key=lambda i:abs(offs[i]+.5));return float(offs[i]+(f[i]-t)/(f[i]-f[i+1]))
 pos=cross(.5);w=cross(.1)-cross(.9);assert w>0,('nonpositive_width',w)
 return {'contrastDN':contrast,'positionPx':pos,'widthPx':w,'profileDN':p.tolist(),'sourceSupport':len(coords)}
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():assert mem()>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2,('RESOURCE_HOLD',mem())
def pfm(p,v):
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n'+v[::-1].astype('<f4').tobytes())
def read(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'640',b'360'] and float(f.readline())==-1.
  a=np.frombuffer(f.read(),dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all();return a
def srgb_linear(v):return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def main():
 assert len(sys.argv)==3 and sys.argv[1]=='root-authorized-east34-exterior-entrance-oidn45-v1'and sys.argv[2]in('2','8')and len(os.sched_getaffinity(0))==1
 i=int(sys.argv[2]);O=V/('external-oidn32-ldr-blend45-generalization-v1-frame'+str(i));assert not O.exists()
 preP=S/'oidn45-exterior-entrance-prereg.json';preSha='4db79ac1df53e719da7a31fd476ec78e5a0300f1c9b3b9041ea1bc2573321883';pre=json.loads(exact(preP,preSha));p=pre['frames'][str(i)]
 assert pre['filter']['uniformWeight']==.45 and pre['thresholds']['targetHPResidualReductionAtLeast']==.35
 # Prior interior full filter HOLD and fixed45 local PASS remain intact; never use interior outputs for these held-out frames.
 priorFull=V/'external-oidn32-ldr-v1/receipt.json';prior45=V/'external-oidn32-ldr-blend45-v1/receipt.json';r0=json.loads(exact(priorFull,pre['priorInteriorFullLDRHoldSHA']));r45=json.loads(exact(prior45,pre['priorInterior45ReceiptSHA']))
 assert r0['terminal']=='HOLD_EAST34_EXTERNAL_OIDN32_LDR_LOCAL'and r45['terminal']=='EAST34_EXTERNAL_OIDN32_LDR_BLEND45_LOCAL_METRICS_PASS_PENDING_MANUAL_REVIEW'and len(r45['gates'])==38 and all(r45['gates'].values())
 baseline=V/p['dir']/p['png'];cap=baseline.parent/'receipt.json';old=json.loads(exact(cap,p['receiptSHA']));historical=exact(baseline,p['pngSHA']);a=png(baseline);assert H(a.tobytes())==p['decodedRGBSHA']==old['frames'][0]['decodedRgbSHA256']
 assert old['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'and old['frames'][0]['frameIndex']==i and old['settings'][2:6]==[32,17,False,False]and old['settings'][-4:]==['AgX','None',0.,1.]and old['snapshotReadOnlyExact']and old['freshPostRenderSourceCameraRigExact']
 snap=V/'materialized-scene/east34-accepted-v5.blend';assert H(snap.read_bytes())==old['snapshotSHA']=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3'
 M=S/'actual-static-v3/anchor-masks.npz';exact(M,pre['historicalV3OwnerMaskSHA']);z=np.load(M,allow_pickle=False);m=z['owner'+str(i)];feat=z['feature'+str(i)];names=z['ownerNames'].tolist();assert m.shape==feat.shape==(360,640)and len(names)==p['maskOwnerCount']==229
 # Exact same external binaries and documented LDR/sRGB interpretation as previous interior actual.
 binary=P('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux');rest=P('/tmp/oidn-v2.5.1-isolated/restoration-receipt.json');rr=json.loads(exact(rest,'78aeb2f248e332ca552e5eacff0f8f79201cf627b1225ac8c10cd0065c81461d'));assert rr['all56ManifestEntriesExact']and rr['noFilter']and '[--ldr color.pfm] [--srgb]'in rr['help']
 assert b'(LDR only)'in exact(binary/'doc/README.md','410e567b58c1b7e097e88e5a8a6d8fb57049fd02ee7ef937860b456219230cc8')
 exe=binary/'bin/oidnDenoise';exact(exe,'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c');exact(binary/'lib/libOpenImageDenoise.so.2.5.1','8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79');exact(binary/'lib/libOpenImageDenoise_core.so.2.5.1','34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e');exact(binary/'lib/libOpenImageDenoise_device_cpu.so.2.5.1','9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11');exact(binary/'lib/libtbb.so.12.19','2c1fcbc65a33771a5e02a201734774252528e10f57cef9e2f902fe209c0319e1')
 O.mkdir();q={'terminal':'HOLD_EAST34_OIDN45_EXTERIOR_ENTRANCE_GENERALIZATION_LOCAL','frameIndex':i,'scope':'Exactly fixed 45% external-filtered float +55% original, postprocessed display-domain SDR LDR. No render/scene-linear/HDR/optical/physical/noise-isolated/video/temporal/whole-visual claim. Historical V3 owner masks only fixed source overlay, not new geometry or opacity.','preregSHA':preSha,'baselinePngSHA':p['pngSHA'],'captureReceiptSHA':p['receiptSHA'],'historicalV3OwnerMaskSHA':pre['historicalV3OwnerMaskSHA'],'priorInterior45ReceiptSHA':pre['priorInterior45ReceiptSHA'],'priorInteriorFullHoldSHA':pre['priorInteriorFullLDRHoldSHA'],'fixedUniformFilterWeight':.45,'noRender':True,'noGuides':True,'noClampOrToneChange':True,'noAdaptiveOrROIWeights':True,'noROISelectionAfterFilter':True,'A0A1ImmutableAliasesNotRerenders':True,'videoAdmission':False,'wholeVisualAdmission':False};g={};put=lambda:None
 try:
  Y0=a.astype(float)@np.array([.2126,.7152,.0722]);rois=p['rois'];edges=p['edges']
  for row in rois:
   x,y,X,Y=row['box'];om=m if row['selector']=='owner'else feat;v=Y0[y:Y,x:X];assert v.size==row['pixels']and np.all(om[y:Y,x:X]==row['id']) and (names[row['id']]==row['ownerName'] if row['selector']=='owner'else True)
   assert abs(hp(v)-row['baselineHP'])<1e-9 and abs(v.mean()-row['baselineMeanDN'])<1e-9 and abs(np.median(v)-row['baselineMedianDN'])<1e-9
  glyph=p['glyphProtection'];gm=None
  if glyph:
   x,y,X,Y=glyph['box'];gm=np.zeros(m.shape,bool);gm[y:Y,x:X]=np.isin(m[y:Y,x:X],glyph['ownerIds']);assert int(gm.sum())==glyph['pixels'] and abs(Y0[gm].mean()-glyph['baselineMeanDN'])<1e-9 and abs(np.median(Y0[gm])-glyph['baselineMedianDN'])<1e-9
  for e in edges:
   e0=measure_edge(Y0,e);assert e0['sourceSupport']==e['baseline']['sourceSupport'] and all(abs(e0[k]-e['baseline'][k])<1e-9 for k in ('contrastDN','positionPx','widthPx'))and np.allclose(e0['profileDN'],e['baseline']['profileDN'],rtol=0,atol=1e-9)
  g['PredeclaredPureROIAndBaselineEdgesExact']=True
  guard()
  for k in ('A0','A1'):
   shutil.copyfile(baseline,O/(k+'.png'));assert (O/(k+'.png')).read_bytes()==historical
  d=a.astype(np.float32)/np.float32(255);pfm(O/'A0.pfm',d);shutil.copyfile(O/'A0.pfm',O/'A1.pfm')
  g['A0A1OriginalBytesAndPFMExact']=all((O/(k+'.png')).read_bytes()==historical and np.array_equal(read(O/(k+'.pfm')),d)for k in ('A0','A1'))and np.array_equal(np.rint(read(O/'A0.pfm')*255).astype(np.uint8),a)
  g['HistoricalSourceOwnerMaskExact']=True
  cmd=[str(exe),'-d','cpu','-f','RT','--ldr',str(O/'A0.pfm'),'--srgb','-o',str(O/'B-full.pfm'),'--threads','1','--affinity','0','-q','high']
  guard();start=time.monotonic();preMem=mem();trace=[]
  with (O/'oidn.log').open('xb')as log:
   proc=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT)
   while proc.poll()is None:
    try:stat=(P('/proc')/str(proc.pid)/'status').read_text();rss=int(next(x.split()[1]for x in stat.splitlines()if x.startswith('VmRSS:')))
    except (FileNotFoundError,StopIteration,ProcessLookupError):rss=0
    trace.append([mem(),rss])
    if trace[-1][0]<3145728:proc.terminate();proc.wait();raise RuntimeError('memory floor')
    time.sleep(.05)
  sec=time.monotonic()-start;assert proc.returncode==0 and trace
  f=read(O/'B-full.pfm');q.update(command=cmd,filterWallSeconds=sec,trace=trace,hostAvailableBeforeKiB=preMem,minimumHostAvailableKiB=min(x[0]for x in trace),childHwmKiB=resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,childObservedRSSKiB=max(x[1]for x in trace),parentHwmKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,outputRawFilterFloatRange=[float(f.min()),float(f.max())],outputRawFilterFloatSHA=H(f.tobytes()))
  g['ExternalFullLDRRangeNoClamp']=f.min()>=0 and f.max()<=1;assert g['ExternalFullLDRRangeNoClamp']and not np.array_equal(d,f),'full filter out of range or unchanged'
  g['FilterResourceTraceAndMin']=q['minimumHostAvailableKiB']>=3145728 and preMem>=4500000
  g['FilterWallAtMost30Seconds']=sec<=30
  g['SeparateProcessPeakSumAtMost512MiB']=(q['childHwmKiB']+q['parentHwmKiB'])<=524288
  # Uniform45 exactly, same formula as interior actual PASS. No output-dependent blending.
  guard();t=time.monotonic();blendPre=mem();b=(d.astype(np.float64)*.55+f.astype(np.float64)*.45).astype(np.float32)
  g['UniformBlendLDRRangeNoClamp']=np.isfinite(b).all()and b.min()>=0 and b.max()<=1;assert g['UniformBlendLDRRangeNoClamp']
  pfm(O/'B45.pfm',b);assert np.array_equal(read(O/'B45.pfm'),b);Image.fromarray(np.rint(b*255).astype(np.uint8),mode='RGB').save(O/'B45.png');bt=time.monotonic()-t
  B=png(O/'B45.png');g['FixedUniformFloatAndNearestQuantizationExact']=np.array_equal(B,np.rint(b*255).astype(np.uint8))and not np.array_equal(B,a)and not np.array_equal(B,np.rint(f*255).astype(np.uint8))
  g['BlendResourcePreAndPostAndWall']=blendPre>=4500000 and mem()>=4500000 and bt<=30 and resource.getrusage(resource.RUSAGE_SELF).ru_maxrss<=524288
  q.update(blendWallSeconds=bt,blendMemBeforeKiB=blendPre,blendMemAfterKiB=mem(),blendParentHwmKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,blendFloatSHA=H(b.tobytes()))
  Y1=B.astype(float)@np.array([.2126,.7152,.0722]);linear0=srgb_linear(a.astype(float)/255.)@np.array([.2126,.7152,.0722]);linear1=srgb_linear(B.astype(float)/255.)@np.array([.2126,.7152,.0722])
  roi={}
  for row in rois:
   k=row['name'];x,y,X,Y=row['box'];u=Y0[y:Y,x:X];v=Y1[y:Y,x:X];n0=hp(u);n1=hp(v);mu=float(v.mean()-u.mean());md=float(np.median(v)-np.median(u));ca=int(np.sum(np.max(a[y:Y,x:X],axis=2)>=250));cb=int(np.sum(np.max(B[y:Y,x:X],axis=2)>=250))
   g[k+'DisplayMeanWithin3DN']=abs(mu)<=3;g[k+'DisplayMedianWithin5DN']=abs(md)<=5;g[k+'NearWhiteClipNoIncrease']=cb<=ca
   if row['requireHP35']:g[k+'HPResidualReduction35pct']=n0>0 and n1<=.65*n0
   roi[k]={**row,'afterHP':n1,'residualReduction':float(1-n1/n0)if n0>0 else None,'meanDeltaDN':mu,'medianDeltaDN':md,'baselineNearWhiteCount':ca,'blendNearWhiteCount':cb,'displayLinearMeanRelativeDeltaInformational':float(linear1[y:Y,x:X].mean()/linear0[y:Y,x:X].mean()-1)}
  glyphResults=None
  if gm is not None:
   u=Y0[gm];v=Y1[gm];mu=float(v.mean()-u.mean());md=float(np.median(v)-np.median(u));ca=int(np.sum(np.max(a[gm],axis=1)>=250));cb=int(np.sum(np.max(B[gm],axis=1)>=250));g['GlyphDisplayMeanWithin3DN']=abs(mu)<=3;g['GlyphDisplayMedianWithin5DN']=abs(md)<=5;g['GlyphClipNoIncrease']=cb<=ca;glyphResults={**glyph,'meanDeltaDN':mu,'medianDeltaDN':md,'baseClipCount':ca,'blendClipCount':cb}
  er={}
  for e in edges:
   k=e['name'];oldE=measure_edge(Y0,e)
   try:
    newE=measure_edge(Y1,e);ratio=newE['contrastDN']/oldE['contrastDN'];shift=abs(newE['positionPx']-oldE['positionPx']);width=newE['widthPx']-oldE['widthPx'];g[k+'Contrast85to115pct']=.85<=ratio<=1.15;g[k+'ShiftMax0p75Px']=shift<=.75;g[k+'WidthGrowthMax0p5Px']=width<=.5;er[k]={'A0':oldE,'B45':newE,'contrastRetention':ratio,'shiftPx':shift,'widthGrowthPx':width}
   except Exception as ex:
    g[k+'Contrast85to115pct']=False;g[k+'ShiftMax0p75Px']=False;g[k+'WidthGrowthMax0p5Px']=False;er[k]={'A0':oldE,'B45':'UNMEASURABLE_HOLD','error':str(ex)}
  rgbDelta=(B.astype(float)-a.astype(float)).mean(axis=(0,1));g['GlobalRGBChannelMeansWithin3DN']=np.max(abs(rgbDelta))<=3;ca=int(np.sum(np.max(a,axis=2)>=250));cb=int(np.sum(np.max(B,axis=2)>=250));g['GlobalNearWhiteClipNoIncrease']=cb<=ca
  g['PriorInteriorHoldsAndActualSourceUnchanged']=H(priorFull.read_bytes())==pre['priorInteriorFullLDRHoldSHA']and H(prior45.read_bytes())==pre['priorInterior45ReceiptSHA']and H(M.read_bytes())==pre['historicalV3OwnerMaskSHA']and H(snap.read_bytes())==old['snapshotSHA']and baseline.read_bytes()==historical and H(cap.read_bytes())==p['receiptSHA']and H(preP.read_bytes())==preSha and (O/'A0.png').read_bytes()==(O/'A1.png').read_bytes()==historical and (O/'A0.pfm').read_bytes()==(O/'A1.pfm').read_bytes()
  q.update(roi=roi,glyphProtection=glyphResults,edges=er,globalRgbChannelMeanDeltaDN=rgbDelta.tolist(),globalMaxChannelNearWhiteCounts={'A0':ca,'B45':cb},neutralHPInformational='neutral sky/site/plinth/signBand HP is descriptive, not a gate; only predeclared noisy glass and both leaf interior rectangles require HP reduction≥35%.')
 except Exception as e:g['CompleteActualSourceAndComparisonAudit']=False;q['failure']=repr(e)
 q['raw']={p.name:{'sha256':H(p.read_bytes()),'bytes':p.stat().st_size}for p in O.iterdir()if p.is_file()}
 g={k:bool(v)for k,v in g.items()};q['gates']=g;ok=bool(g)and all(g.values());q['terminal']='EAST34_OIDN45_EXTERIOR_ENTRANCE_GENERALIZATION_LOCAL_METRICS_PASS_PENDING_MANUAL_REVIEW'if ok else'HOLD_EAST34_OIDN45_EXTERIOR_ENTRANCE_GENERALIZATION_LOCAL'
 with (O/'receipt.json').open('x')as f:json.dump(q,f,indent=2,allow_nan=False);f.write('\n')
 print(q['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
