"""Independent East34 V5 frame14 integrated OIDN fixed32 ABA actual audit."""
from pathlib import Path as P
import json,hashlib,importlib.util,numpy as np
from PIL import Image
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');O=V/'external-oidn32-v1';H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h,p;return b
def png(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def exr(p):
 src=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');exact(src,'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494');s=importlib.util.spec_from_file_location('m',src);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);v=np.empty((360,640,3),np.float32)
 def cb(row,b):v[row:row+len(b)]=b.transpose(0,2,1)
 h=m.stream(p,(640,360),list('RGB'),cb);assert set(h['channels'])==set('RGB')and h['dataWindow']==h['displayWindow']==[0,0,639,359]and np.isfinite(v).all();return v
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
def pfm(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'640',b'360'] and float(f.readline())==-1.
  a=np.frombuffer(f.read(),dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all()and a.min()>=0;return a
def main():
 dest=O/'independent.json';assert not dest.exists()
 q={'terminal':'HOLD_EAST34_EXTERNAL_OIDN32_LOCAL','wholeVisualAdmission':False,'nativeMutation':False,'physicalAdmission':False,'videoAdmission':False,'guideValidityIndependentlyProved':False,'priorV1AndMugiAndW1HOLDUnchanged':True,'A1IsImmutableCopyNotRerender':True};g={}
 try:
  old=json.loads(exact(V/'render-14/receipt.json','ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6'))
  exact(V/'render-14/anchor-14.png','bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6');historical=png(V/'render-14/anchor-14.png')
  M=P('/tmp/east34-entry-source-v1/actual-static-v3/anchor-masks.npz');exact(M,'91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb');z=np.load(M,allow_pickle=False);m=z['owner14'];names=z['ownerNames'].tolist()
  assert m.shape==(360,640)and names[13]=='Shell_Floor'and names[224]=='wall-fictional-cafe-service-redesign-kitchen-front'and names[163]=='ceiling-fictional-cafe-P0-service-reference-v1'and names[195]=='fixture-fictional-cafe-morning-light-seat1-t'and names[187]=='fixture-fictional-cafe-morning-light-seat0-c0s'
  g['HistoricalSourceOwnerMaskExact']=True
  r=json.loads((O/'A0/receipt.json').read_bytes());f=r['frames'][0];cfg=old['settings'];assert r['terminal']=='CAPTURED_EAST34_V5_EXTERNAL_OIDN32_V1_ARM_PENDING_INDEPENDENT'and cfg[2:6]==[32,17,False,False]
  g['FreshA0UnchangedRenderSettings']=r['baseSettings']==r['settings']==r['armSettings']==cfg and r['compiledOIDN']is False and not r['onlyDenoiseFlagChange']
  g['FreshA0ExactSourceCameraRigSnapshot']=all(r[k]==old[k]for k in ('historicalStaticReceiptSHA','historicalStaticMaskSHA','materializationReceiptSHA','snapshotSHA','snapshotBytes','actualFixedFrameIndex','actualTriangleRoster','snapshotPackedImageCount','combinedSourceFingerprint','sourceSupplementalFingerprint','sourceFingerprint','priorContextFingerprint','newContextFingerprint','rig','world','cameraTransforms','selectedCamera','entryTransition'))and all(r[k]for k in ('freshLoadedSourceCameraRigExact','freshPreRenderSourceCameraRigExact','freshPostRenderSourceCameraRigExact','snapshotReadOnlyExact','snapshotPackedImageClosureExact','all18CameraTransformsExact'))and not r['nativeMutation']and not r['wholeVisualAdmission']
  for k in ('resourceAtFreshOpen','resourceBeforeRender'):
   w=r[k];assert w['MemAvailableKiB']>=4500000 and min(w['tmpFreeBytes'],w['stageFreeBytes'])>=300*1024**2
  g['FreshA0ResourceTracePreAndMinExact']=len(r['memoryTrace'])>=3 and r['minimumActualMemAvailableKiB']==min(x['MemAvailableKiB']for x in r['memoryTrace'])and r['minimumActualMemAvailableKiB']>=3145728
  p=O/'A0'/f['file'];exact(p,f['rawSHA256']);g['FreshA0HistoricalDecodedExact']=png(p).tobytes()==historical.tobytes()and H(historical.tobytes())=='423fe59567ec1543c3276f286e080b216a1f5084efaa264a0b7a46fa58d55105'
  ep=O/'A0'/f['exrFile'];exact(ep,f['exrSHA256']);raw=exr(ep)
  fr=json.loads((O/'filter/receipt.json').read_bytes());dr=json.loads((O/'display/receipt.json').read_bytes());assert fr['terminal']=='CAPTURED_EAST34_EXTERNAL_OIDN32_FILTER_PENDING_DISPLAY'and dr['terminal']=='CAPTURED_EAST34_EXTERNAL_OIDN32_DISPLAY_PENDING_AUDIT'
  for n,h in fr['raw'].items():exact(O/'filter'/n,h)
  F={k:pfm(O/'filter'/(k+'.pfm'))for k in ('A0','B','A1')};g['SourceHDRFloatExactA0A1Copies']=np.array_equal(F['A0'],raw)and np.array_equal(F['A1'],raw)and fr['sourceExrSHA']==f['exrSHA256']and fr['sourceFloatSHA']==H(raw.tobytes()) and fr['filteredFloatSHA']==H(F['B'].tobytes()) and not np.array_equal(F['B'],raw)
  g['BeautyOnlyNoGuideOrScale']=fr['guidesUsed']is False and fr['inputScaleOverride']is False and fr['sceneHDRUnclamped'] is True and fr['A1IsImmutableCopyNotRerender'] is True and not any(x in fr['command'] for x in ('--alb','--nrm','--is','--input_scale','--srgb','--ldr'))
  g['HistoricalA1RawCopyExact']=(O/'filter/A1-historical.png').read_bytes()==(V/'render-14/anchor-14.png').read_bytes()
  D={}
  for item in dr['frames']:
   k=item['arm'];pp=O/'display'/(k+'.png');exact(pp,item['pngSHA']);assert item['roundtripExact']and item['floatSHA']==H(F[k].tobytes());D[k]=png(pp)
  g['A0A1DisplayReplayExact']=D['A0'].tobytes()==D['A1'].tobytes()
  g['A0ReplayMax2DN']=np.max(abs(D['A0'].astype(int)-historical.astype(int)))<=2
  g['NoRenderDisplay']=dr['noRender']is True and dr['snapshotSHA']==old['snapshotSHA']
  g['FilterResourceFloor']=fr['hostAvailableBeforeKiB']>=4500000 and fr['minimumHostAvailableKiB']>=3145728 and fr['minimumHostAvailableKiB']==min(x[0]for x in fr['trace'])
  assert all(bool(x)for x in g.values()),'source/replay/actual gate HOLD'
  L={'A0':historical,'B':D['B'],'A1':historical}
  Y={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in L.items()};Vv={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in F.items()};ro={}
  specs=[('floor',(250,260,370,320),13,7200),('wall',(90,125,180,185),224,5400),('ceiling',(120,15,210,55),163,3600),('farFloor',(230,230,420,255),13,4750)]
  for k,box,owner,count in specs:
   x,y,X,Yy=box;mask=m[y:Yy,x:X];g[k+'ExactPureOwner']=mask.size==count and np.all(mask==owner);a,b=[Y[t][y:Yy,x:X]for t in('A0','B')];f,z0=[Vv[t][y:Yy,x:X]for t in('A0','B')];n0,n1=hp(a),hp(b);assert n0>0
   delta=float(b.mean()-a.mean());med=float(np.median(b)-np.median(a));lm=float(z0.mean()/f.mean()-1)
   g[k+'HPResidualReduction35pct']=n1<=.65*n0;g[k+'DisplayMeanWithin3DN']=abs(delta)<=3;g[k+'DisplayMedianWithin5DN']=abs(med)<=5;g[k+'FilteredLinearMeanWithin5pct']=abs(lm)<=.05
   ro[k]={'box':box,'pixels':count,'owner':names[owner],'beforeHP':n0,'afterHP':n1,'residualReduction':1-n1/n0,'displayMeanDeltaDN':delta,'displayMedianDeltaDN':med,'filteredLinearMeanRelativeDelta':lm,'sRGBLumaP05P50P95A0':np.quantile(a,[.05,.5,.95]).tolist(),'sRGBLumaP05P50P95B':np.quantile(b,[.05,.5,.95]).tolist()}
  box=(240,0,390,30);x,y,X,Yy=box;g['HotspotExactPureOwner']=m[y:Yy,x:X].size==4500 and np.all(m[y:Yy,x:X]==163);a,b=[Y[t][y:Yy,x:X]for t in('A0','B')];f,z0=[Vv[t][y:Yy,x:X]for t in('A0','B')];hot={'box':box,'meanDeltaDN':float(b.mean()-a.mean()),'medianDeltaDN':float(np.median(b)-np.median(a)),'p95DeltaDN':float(np.quantile(b,.95)-np.quantile(a,.95)),'filteredLinearMeanRelativeDelta':float(z0.mean()/f.mean()-1)}
  g['HotspotMeanWithin2DN']=abs(hot['meanDeltaDN'])<=2;g['HotspotMedianWithin3DN']=abs(hot['medianDeltaDN'])<=3;g['HotspotP95Within3DN']=abs(hot['p95DeltaDN'])<=3;g['HotspotLinearMeanWithin5pct']=abs(hot['filteredLinearMeanRelativeDelta'])<=.05
  rgbDelta=np.mean(L['B'].astype(float)-L['A0'].astype(float),axis=(0,1));g['GlobalRGBChannelMeansWithin3DN']=np.max(abs(rgbDelta))<=3
  clip={k:float(np.mean(np.max(v,axis=2)>=250))for k,v in L.items()};g['GlobalNearWhiteClipIncreaseAtMost0p1PercentagePoint']=clip['B']-clip['A0']<=.001
  ed={}
  for k,s in edges(m).items():
   a,b=edge(Y['A0'],s),edge(Y['B'],s);ratio=b['contrastDN']/a['contrastDN'];shift=abs(b['positionPx']-a['positionPx']);width=b['widthPx']-a['widthPx']
   g[k+'Contrast85to115pct']=.85<=ratio<=1.15;g[k+'ShiftMax0p75Px']=shift<=.75;g[k+'WidthGrowthMax0p5Px']=width<=.5;ed[k]={'A0':a,'B':b,'contrastRetention':ratio,'shiftPx':shift,'widthGrowthPx':width}
  # Same numerical cost limits as integrated test; measured postprocess overhead
  # includes both process peak absolute and all display saves, excludes source fresh control only.
  t=f['renderSeconds'];extra=fr['filterSeconds']+sum(x['saveSeconds']for x in dr['frames']);p=max(r['peakProcessRssKiB'],r['processHighWaterKiB']);peak=max(fr['observedChildPeakRSSKiB'],fr['childResourceHWMKiB'],*[x['processHwmKiB']for x in dr['frames']])
  g['RenderPlusPostprocessTimeAtMost1p25x']=t+extra<=1.25*t;g['PostprocessPeakRSSAtMost1p25xAnd128MiBExtra']=peak<=1.25*p and peak-p<=131072
  q.update(roi=ro,hotspot=hot,edges=ed,globalRgbChannelMeanDeltaDN=rgbDelta.tolist(),globalNearWhiteClipFractions=clip,cost={'freshRenderSeconds':t,'postprocessFilterAndSaveSeconds':extra,'combinedRatioExcludingProcessStartup':(t+extra)/t,'freshPeakRSSKiB':p,'postprocessSeparatePeakRSSKiB':peak,'memoryNotSimultaneousOrSavingsClaim':True},scope='Fixed frame14 only. HDR beauty-only external OIDN output; A1 immutable input copy, not independent render. No raw convergence, no whole AAA/video or physical admission.')
 except Exception as e:g['CompleteActualSourceAndComparisonAudit']=False;q['failure']=str(e)
 g={k:bool(v)for k,v in g.items()};q['gates']=g;ok=bool(g)and all(g.values());q['terminal']='EAST34_EXTERNAL_OIDN32_LOCAL_METRICS_PASS_PENDING_MANUAL_REVIEW'if ok else'HOLD_EAST34_EXTERNAL_OIDN32_LOCAL'
 with dest.open('x')as f:json.dump(q,f,indent=2,allow_nan=False);f.write('\n')
 print(q['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
