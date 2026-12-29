"""Independent fixed96 min-light-bounces2 crop audit; no render or filter."""
import pathlib,json,hashlib,importlib.util,numpy as np
from PIL import Image
P=pathlib.Path;O=P('/tmp/localmart-min-bounce2-crop-v1-actual');PR=P('/tmp/localmart-fos-next-outer-v1/actual-triad')
H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):
 b=p.read_bytes();assert H(b)==h;return b
def readpng(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(200,135);return np.asarray(im)
def count_exr(p,cap):
 sp=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');exact(sp,'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494');a=importlib.util.spec_from_file_location('stream',sp);m=importlib.util.module_from_spec(a);a.loader.exec_module(m)
 names=['ViewLayer.Combined.'+c for c in 'RGBA']+['ViewLayer.Debug Sample Count.X'];v=np.empty((135,200,5),np.float32)
 def cb(row,block):v[row:row+len(block)]=block.transpose(0,2,1)
 head=m.stream(p,(200,135),names,cb);assert set(head['channels'])==set(names)and head['dataWindow']==head['displayWindow']==[0,0,199,134]
 assert np.isfinite(v).all()and np.all(v[:,:,:3]>=0)and np.all(v[:,:,3]==1)
 raw=v[:,:,4].astype(float)*cap;count=np.rint(raw);assert np.max(abs(raw-count))<=1e-4 and np.all(count==cap)
 return np.ascontiguousarray(v[:,:,:3]),count.astype('<i2')
def hp(a):
 y=a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4
 return float(np.std(y))
def edge(v,coords):
 d=np.arange(-7,8);q=np.array([[v[y,x+j]for j in d]for y,x in coords]).mean(0)
 contrast=float(q[:4].mean()-q[-4:].mean());assert contrast>=10;p=(q-q[-4:].mean())/contrast
 def cross(t):
  ids=[i for i in range(3,11)if p[i]>=t and p[i+1]<t];assert ids
  i=min(ids,key=lambda j:abs(d[j]+.5));return float(d[i]+(p[i]-t)/(p[i]-p[i+1]))
 pos=cross(.5);width=cross(.1)-cross(.9);assert width>0
 return {'contrastDN':contrast,'positionPx':pos,'widthPx':width}
def main():
 out=O/'independent.json';assert not out.exists();r={'terminal':'HOLD_LOCAL_MART_MIN_BOUNCE2_CROP_GATE','qualityAdmission':False,'wholeVisualAdmission':False,'videoAdmission':False,'nativeMutation':False};g={}
 try:
  cap=json.loads((O/'min-bounce-receipt.json').read_bytes())
  assert cap['terminal']=='CAPTURED_LOCAL_MART_MIN_BOUNCE2_CROP_V1_PENDING_INDEPENDENT'and cap['sourceTriangles']==110778 and cap['sourceStaticSHA']=='f762f55c5ec09310871c151f1b17989c35456144b6b3e15766551eb8ae5d09d1'and cap['sourceMaskSHA']=='96d2482755d29f30fbfc49c96deeeec25b264ca152127bb1a358bf00282b69f9'and cap['cropXYXY']==[400,90,600,225]and cap['sampleSequence']==[32,96,96,96]and cap['minBounceSequence']==[0,0,2,0]and cap['adaptiveDisabled']and cap['transportMaxBounceUnchanged'] and not cap['nativeMutation']
  exact(PR/'triad-receipt.json','b474b24d43aaeb31984544d92b4ae8cd7687dc7b642be0980019d8468c424d95');exact(PR/'B.png','42278f0fef030e3385a0a3dd5bc7245d53a7dd34d0695cf5458b86901a517241')
  z=np.load(O/'owners640.npz',allow_pickle=False);exact(O/'owners640.npz',cap['sourceMaskSHA']);m=z['candidate'];roles=z['roles'].tolist();owner=m[90:225,400:600];assert H(owner.tobytes())==cap['ownerCropRawSHA']=='669b3cf0de792530e6a9ad7523c5b26c25b12e2a8fffdb75b302c832c51971ca'and not np.any(owner==0)
  frames=cap['frames'];assert [x['arm']for x in frames]==['H32','A0','B-min2','A1']and [x['samplesMax']for x in frames]==[32,96,96,96]and [x['minLightBounces']for x in frames]==[0,0,2,0]and all(x['sameRenderResult']and x['adaptiveDisabled']and x['exactStateRestored']and x['stateDigest']==cap['stateDigest']for x in frames)
  raw={};f32={};ims={};counts={}
  for x in frames:
   k=x['arm'];p=O/x['file'];e=O/x['exrFile'];assert len(exact(p,x['sha256']))==x['bytes']and len(exact(e,x['exrSHA']))==x['exrBytes'];ims[k]=readpng(p);f32[k],counts[k]=count_exr(e,x['samplesMax']);assert H(f32[k].tobytes())==x['actualCountPass']['floatRGBSHA']and H(counts[k].tobytes())==x['actualCountPass']['integerCountRawSHA']
   raw[k]={'PNG':x['sha256'],'EXR':x['exrSHA'],'floatRGBSHA':H(f32[k].tobytes()),'sampleCountSHA':H(counts[k].tobytes())}
  g['allActualCountPassesExactFixedSamples']=True
  g['A0A1DecodedExact']=np.array_equal(ims['A0'],ims['A1']);g['A0A1FloatExact']=f32['A0'].tobytes()==f32['A1'].tobytes();g['A0A1CountExact']=counts['A0'].tobytes()==counts['A1'].tobytes()
  with Image.open(PR/'B.png')as im:hist=np.asarray(im.convert('RGB'))[90:225,400:600]
  histdiff=np.max(np.abs(hist.astype(np.int16)-ims['H32'].astype(np.int16)),axis=2)
  Y={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in ims.items()}
  F={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in f32.items()}
  roi={}
  for name,box,role in [('shelfBack',(476,92,500,112),'fx-mart-gondola1-2'),('tanFront',(540,180,563,193),'CG_ONLY_FOS6_PROP_fx-mart-gondola1-2_-1_1200_1_4'),('blueFront',(477,150,492,166),'CG_ONLY_FOS6_PROP_fx-mart-gondola1-2_-1_1200_1_3')]:
   x0,y0,x1,y1=box;g[name+'SameSourceOwnerPure']=np.all(m[y0:y1,x0:x1]==roles.index(role)+1);x0-=400;x1-=400;y0-=90;y1-=90
   a,b,h=[Y[k][y0:y1,x0:x1]for k in ('A0','B-min2','H32')];aa,bb=[F[k][y0:y1,x0:x1]for k in ('A0','B-min2')];na,nb,nh=hp(a),hp(b),hp(h);assert na>0 and nh>0
   dn=float(b.mean()-a.mean());lm=float(abs(bb.mean()-aa.mean())/max(abs(aa.mean()),1e-30));ld=float(abs(np.median(bb)-np.median(aa))/max(abs(np.median(aa)),1e-30))
   g[name+'NoiseReductionVsA0AtLeast15pct']=nb<=.85*na;g[name+'NoiseReductionVsH32AtLeast30pct']=nb<=.70*nh;g[name+'MeanDeltaDN5']=abs(dn)<=5;g[name+'LinearMean5pct']=lm<=.05;g[name+'LinearMedian10pct']=ld<=.1
   roi[name]={'fullBox':box,'role':role,'H32HpStdDN':nh,'A0HpStdDN':na,'BHpStdDN':nb,'ratioVsA0':nb/na,'ratioVsH32':nb/nh,'meanDeltaDN':dn,'linearMeanRelativeAbs':lm,'linearMedianRelativeAbs':ld}
  shelf=roles.index('fx-mart-gondola1-2')+1;blue=roles.index('CG_ONLY_FOS6_PROP_fx-mart-gondola1-2_-1_1200_1_2')+1;coords=[]
  for yy in range(100,225):
   xs=np.where(m[yy]==blue)[0]
   if len(xs):
    xx=int(xs[0])
    if xx-7>=400 and xx+7<600 and np.all(m[yy,xx-4:xx]==shelf)and np.all(m[yy,xx:xx+4]==blue):coords.append((yy-90,xx-400))
  g['edge55SourceRowsExact']= len(coords)==55
  edges={}
  try:
   ea,eb=edge(Y['A0'],coords),edge(Y['B-min2'],coords);cr=eb['contrastDN']/ea['contrastDN'];shift=abs(eb['positionPx']-ea['positionPx']);growth=eb['widthPx']-ea['widthPx']
   g['edgeContrast80to125']=.8<=cr<=1.25;g['edgeShiftAtMost1px']=shift<=1;g['edgeWidthGrowthAtMostQuarterPx']=growth<=.25
   edges={'A0':ea,'B':eb,'contrastRatio':cr,'shiftPx':shift,'widthGrowthPx':growth,'sourceRows':len(coords)}
  except Exception as e:g['edgeMeasurable']=False;edges={'failure':str(e),'sourceRows':len(coords)}
  h,a,b,a1=frames
  g['preArm4GiB']=all(x['memAvailableBeforeKiB']>=4194304 for x in frames);g['duringArm3GiB']=all(x['memAvailableMinKiB']>=3145728 for x in frames)
  renderBase=(a['renderSeconds']+a1['renderSeconds'])/2;captureBase=(a['captureSeconds']+a1['captureSeconds'])/2;rssBound=max(a['rssPeakKiB']*1.15,a['rssPeakKiB']+131072)
  g['BRenderCostAtMost1p25x']=b['renderSeconds']<=1.25*renderBase;g['BCaptureCostAtMost1p25x']=b['captureSeconds']<=1.25*captureBase;g['BRssBound']=b['rssPeakKiB']<=rssBound;g['A1RssRetentionBound']=a1['rssBeforeKiB']<=rssBound
  r.update(raw=raw,roi=roi,edge=edges,historicalFullB32CropParityDiagnostic={'maxDeltaDN':int(histdiff.max()),'diffPixels':int(np.sum(histdiff>0)),'notGate':True},cost={'renderRatio':b['renderSeconds']/renderBase,'captureRatio':b['captureSeconds']/captureBase,'rssRatioVsA0':b['rssPeakKiB']/a['rssPeakKiB'],'perArm':{x['arm']:{k:x[k]for k in ('renderSeconds','captureSeconds','rssPeakKiB','memAvailableMinKiB')}for x in frames}},sourceScope='Local exact same-camera 200x135 physical crop only; H32 and fixed96 controls; spatial HP texture proxy, not temporal noise. No whole CG/video/native quality admission.')
 except Exception as e:g['strictSourceOrPassAuditComplete']=False;r['failure']=str(e)
 g={k:bool(v)for k,v in g.items()};r['gates']=g;ok=bool(g)and all(g.values());r['terminal']='LOCAL_MART_MIN_BOUNCE2_CROP_LOCAL_NOISE_PASS_ONLY'if ok else'HOLD_LOCAL_MART_MIN_BOUNCE2_CROP_GATE'
 with out.open('x')as f:json.dump(r,f,ensure_ascii=False,indent=2,allow_nan=False);f.write('\n')
 print(r['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
