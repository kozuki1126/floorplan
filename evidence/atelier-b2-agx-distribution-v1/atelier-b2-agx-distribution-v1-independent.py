"""B2 display-only distribution test independent audit; no rendering."""
from pathlib import Path as P
import hashlib,json,importlib.util,numpy as np
from PIL import Image
O=P('/tmp/atelier-b2-agx-distribution-v1-actual');D=P('/tmp/atelier-b2-frame4-full96-v1-actual');H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h;return b
def png(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def source(arm,cap):
 v=next(x for x in cap['frames']if x['arm']==arm);p=D/v['exrFile'];exact(p,v['exrSHA']);src=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');exact(src,'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494');sp=importlib.util.spec_from_file_location('stream',src);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);a=np.empty((360,640,3),np.float32)
 def cb(row,b):a[row:row+len(b)]=b.transpose(0,2,1)
 head=m.stream(p,(640,360),list('RGB'),cb);assert set(head['channels'])==set('RGB')and head['dataWindow']==head['displayWindow']==[0,0,639,359]and np.isfinite(a).all()and a.min()>=0;return a
def main():
 out=O/'independent.json';assert not out.exists();r={'terminal':'HOLD_B2_AGX_DISTRIBUTION_DISPLAY_ONLY','priorB2HOLDUnchanged':True,'noRender':True,'wholeQualityAdmission':False,'radiometricConvergenceProved':False};g={}
 try:
  cap=json.loads(exact(D/'receipt.json','ae7d0b33bb59dafe29ae587e1276d2b2a7aed81d08df82e2fad99f3db53f64e9'));old=json.loads(exact(D/'independent.json','399eacd0830e44a879141a4d45c0500a0bd872dbdffa0a19cbda3d3a5a00d5f0'));assert old['terminal']=='HOLD_B2_FRAME4_FULL96_LOCAL_QUALITY'
  a=json.loads((O/'receipt.json').read_bytes());assert a['terminal']=='CAPTURED_B2_AGX_DISTRIBUTION_DISPLAY_ONLY_PENDING_INDEPENDENT'and a['priorB2HOLD']and a['noRender']and a['sourceUnchanged']and a['roiFull640']==[300,230,340,270]
  w=json.loads(exact(P('/tmp/atelier-w1-frame0-guides96-v1-actual/display-A0.json'),'9bdd7b643e7b4894373864950f225d7b9b6a90ed2f284a7355cc22adb22b4841'));g['PriorW1ExactDisplayConfigOnlyResolutionChanged']=a['config']=={**w['config'],'resolution':[640,360]}
  frames={v['name']:v for v in a['frames']};names=('A0-replay','B96-replay','A0-floor-mean-patch','B96-floor-mean-patch','A1-replay');assert list(frames)==list(names)
  z=np.load(D/'b2-frame4-hi-owners.npz',allow_pickle=False);exact(D/'b2-frame4-hi-owners.npz',cap['hiMaskSHA']);m=z['owner'];roles=z['roles'].tolist();g['FloorOwnerPureAll1600']=np.all(m[230:270,300:340]==roles.index('Shell_Floor')+1)
  arrays={k:source(k,cap)for k in ('A0','B96','A1')};assert arrays['A0'].tobytes()==arrays['A1'].tobytes()
  imgs={};native={}
  for name,v in frames.items():
   arm=v['sourceArm'];p=O/(name+'.png');assert len(exact(p,v['pngSHA']))==v['pngBytes']and v['floatRoundtripExact']and v['outsidePatchFloatExact'];imgs[name]=png(p)
   x=arrays[arm];assert H(x.tobytes())==v['sourceFloatSHA']==old['raw'][arm]['floatSHA'];mean=x[230:270,300:340].astype(float).mean((0,1));assert np.array_equal(mean,np.array(v['roiRawMeanRGB']))
   if v['patch']:
    x=x.copy();x[230:270,300:340]=mean.astype(np.float32);assert np.array_equal(np.array(v['roiInputMeanRGB']),mean.astype(np.float32).astype(float))
   assert H(x.tobytes())==v['inputFloatSHA']
  g['ActualRawAndConstructedPatchFloatShaAllExact']=True
  for arm in ('A0','B96','A1'):
   n=next(v for v in cap['frames']if v['arm']==arm);p=D/n['file'];exact(p,n['sha256']);native[arm]=png(p)
  g['A0A1ReplayDecodedExact']=np.array_equal(imgs['A0-replay'],imgs['A1-replay'])
  differences={}
  for arm in ('A0','B96','A1'):
   d=np.abs(native[arm].astype(np.int16)-imgs[arm+'-replay'].astype(np.int16));g[arm+'NativeReplayMax2DN']=int(d.max())<=2;differences[arm]={'maxDN':int(d.max()),'differentPixels':int(np.any(d>0,axis=2).sum()),'nativeDecodeExact':not np.any(d)}
  mask=np.ones((360,640),bool);mask[230:270,300:340]=False
  g['A0PatchOutsideDecodedExact']=np.array_equal(imgs['A0-replay'][mask],imgs['A0-floor-mean-patch'][mask]);g['B96PatchOutsideDecodedExact']=np.array_equal(imgs['B96-replay'][mask],imgs['B96-floor-mean-patch'][mask])
  y=lambda x:float((x[230:270,300:340].astype(float)@np.array([.2126,.7152,.0722])).mean())
  nA,nB=y(native['A0']),y(native['B96']);aA,aB=y(imgs['A0-replay']),y(imgs['B96-replay']);cA,cB=y(imgs['A0-floor-mean-patch']),y(imgs['B96-floor-mean-patch'])
  nativeDelta=nB-nA;replayDelta=aB-aA;constDelta=cB-cA;distGapDelta=(aB-cB)-(aA-cA)
  assert abs(replayDelta-constDelta-distGapDelta)<1e-9
  g['ReplayFloorMeanDeltaMatchesNativeWithin1DN']=abs(replayDelta-nativeDelta)<=1
  g['ConstantMeanRGBPatchDisplayDeltaAtMost2DN']=abs(constDelta)<=2
  g['DistributionGapSameSignAndAtLeast80pctOfRawDelta']=replayDelta>0 and distGapDelta>=.8*replayDelta
  r.update(nativeReplayDifferences=differences,roiMeanDisplayDN={'native32':nA,'native96':nB,'replayRaw32':aA,'replayRaw96':aB,'meanRGBPatch32':cA,'meanRGBPatch96':cB},decomposition={'native32To96DeltaDN':nativeDelta,'sameReplayRawDeltaDN':replayDelta,'mappedMeanRGBDeltaDN':constDelta,'distributionMappingGap32DN':aA-cA,'distributionMappingGap96DN':aB-cB,'distributionGapDeltaDN':distGapDelta,'distributionFractionOfReplayDelta':distGapDelta/replayDelta if replayDelta else None,'arithmeticClosureExact':True},scope='Exact same AgX pipeline decomposition for these two observed RGB pixel distributions only; not proof of true radiometric convergence, rendering sampling causation, denoiser validity, new scene or whole quality.')
 except Exception as e:g['strictAuditComplete']=False;r['failure']=str(e)
 g={k:bool(v)for k,v in g.items()};r['gates']=g;ok=bool(g)and all(g.values());r['terminal']='B2_AGX_OBSERVED_DISTRIBUTION_MAPPING_DECOMPOSITION_PASS_ONLY'if ok else'HOLD_B2_AGX_DISTRIBUTION_DISPLAY_ONLY'
 with out.open('x')as f:json.dump(r,f,indent=2,ensure_ascii=False,allow_nan=False);f.write('\n')
 print(r['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
