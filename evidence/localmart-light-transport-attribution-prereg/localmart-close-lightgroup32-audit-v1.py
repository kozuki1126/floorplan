#!/usr/bin/env python3
"""Independent linear light-group closure/ROI attribution, no image synthesis or relighting."""
import pathlib,sys,json,hashlib,collections,importlib.util,math
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
D,PROC,O=map(P,sys.argv[1:]);assert not O.exists()
r={'terminal':'HOLD_LOCALMART_LIGHTGROUP32_ATTRIBUTION','scope':'four source groups and raw Combined, attribution-only linear float diagnostics (not pure Monte Carlo noise), no group AGX/synthesized image/filter/relight or product admission','rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False}
def rgb(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def inspect(z):
 p=D/z['file'];assert p.is_file()and p.stat().st_size==z['bytes']and H(p)==z['sha256'];return p
try:
 q=json.loads((D/'receipt.json').read_text());t=q['transportScope'];assert q['driverSHA']=='7b16cc14b490060bfdc1e5519ce74e45bd3e5b5e41029c854d2eab4c57f7cd67';assert q['terminal']=='LOCALMART_LIGHTGROUP32_CAPTURE_REVIEW_PENDING'and len(q['frames'])==1 and q['frames'][0]['phase']=='TRANSPORT32'
 assert not any(q[k]for k in ('nativeAdmission','rendererAdmission','videoAdmission','qualityAdmission'))
 refp=P('/tmp/localmart-close-minbounce32-A0-v1');assert H(refp/'receipt.json')==t['priorMin0ReceiptSHA']=='4752236871b827cb8b5d95e22d5e5e74b73ed2cc2cb90853b3a4c86bd5343e09';ref=json.loads((refp/'receipt.json').read_text())
 for k in ('planSHA','import','cameraProof','lighting','profile','sourceGeometryUnchanged','actorScope'):assert q[k]==ref[k],('non-target source mismatch',k)
 s0,s1=q['stockScope'],ref['stockScope'];assert {k:v for k,v in s0.items()if k!='phaseRows'}=={k:v for k,v in s1.items()if k!='phaseRows'}
 p0,p1=s0['phaseRows'],s1['phaseRows'];assert len(p0)==len(p1)==1 and p0[0]['phase']=='TRANSPORT32' and p1[0]['phase']=='B32'and {k:v for k,v in p0[0].items()if k!='phase'}=={k:v for k,v in p1[0].items()if k!='phase'}
 assert q['cameraOnlyScope']['phaseCameraSignatures'][0]['signature']==ref['cameraOnlyScope']['phaseCameraSignatures'][0]['signature']
 assert t['samplerPreimage']==t['samplerActual']==t['originalSampler']==ref['rrStudyScope']['samplerActual'] and t['fixed32Cfg']==ref['rrStudyScope']['fixed32Cfg']
 orig=t['originalSampler'];actual=t['attributionSampler'];assert orig['samples']==32 and orig['minLightBounces']==0 and not orig['adaptive'] and not orig['guiding'] and not orig['denoise'] and orig['seed']==17 and not orig['compositor']and not orig['compositing']
 assert {k:v for k,v in orig.items()if k not in ('compositor','compositing')}=={k:v for k,v in actual.items()if k not in ('compositor','compositing')} and actual['compositor'] and actual['compositing']
 assert t['nativeLightTransportUnchanged']and t['noFilterNoRelight']and t['noSourceRelight']and t['noFilter']and t['privateOutputOnly']and t['allGeometryLightCameraExact']and t['privateAttributionRestored']and t['noBlendSaved']and t['stockDigestInitial']==t['stockDigestFinal']
 names=['SOURCE_XFX12','EXTERNAL_RIG3','NEUTRAL_WORLD','MESH_EMISSION'];assert t['groupNames']==names
 rows=t['groupAssignments'];assert len({x['object']for x in rows})==len(rows)
 lights={k:[x for x in rows if x['group']==k]for k in names[:2]};assert [len(lights[k])for k in names[:2]]==[12,3]
 sig=ref['stockScope']['sourceActorSignature'];assert {(x['object'],x['owner'])for x in lights[names[0]]}=={(x['name'],x['sourceOwnerId'])for x in sig} and all(x['type']=='LIGHT'and not x['stockOnly']for xs in lights.values()for x in xs)
 assert {x['object']for x in lights[names[1]]}=={x['id']for x in ref['lighting']['areaLights']}and all(x['owner'] is None for x in lights[names[1]])
 mesh=[x for x in rows if x['group']==names[3]];assert all(x['type']=='MESH'for x in mesh)
 native=[x for x in mesh if not x['stockOnly']];stock=[x for x in mesh if x['stockOnly']]
 assert len(native)==ref['import']['nodeCount']and collections.Counter(x['owner']for x in native)==collections.Counter(x['owner']for x in ref['import']['nodes'])
 assert len(stock)==18 and collections.Counter(x['owner']for x in stock)==collections.Counter({x['ownerFixtureId']:3 for x in ref['stockScope']['actualRows']})
 assert len(rows)==len(native)+len(stock)+15 and all(x['group']in (names[0],names[1],names[3])for x in rows)
 assert t['groupCounts']=={names[0]:12,names[1]:3,names[2]:1,names[3]:len(mesh)}
 wo=t['world'];assert wo['group']==names[2]and wo['color']==[float(np.float32(.65))]*3+[1.]and wo['strength']==float(np.float32(.45))
 assert len({x['name']for x in t['meshEmissionInventory']})==len(t['meshEmissionInventory'])
 sockets=[{'socket':'Image','role':'Combined','channels':'RGBA'}]+[{'socket':'Combined_'+n,'role':n,'channels':'RGB'}for n in names];assert t['passSockets']==sockets
 assert [{k:v for k,v in z.items()if k in ('socket','role','channels')}for z in t['outputs']]==sockets
 assert len(list(D.glob('*.exr')))==5
 # Original historical decoded gate retained explicitly distinct from numerical attribution.
 p32=P('/tmp/localmart-close-cold-actual-v2/B-LOCALMART-cold-bank-close.png');assert H(p32)==t['baselineImageSHA']=='e2fe9a6eb52cd3827de739049202d9757b72469c2f903b16a96c21cbbc308c2e'
 f=q['frames'][0];actualPNG=D/f['file'];assert H(actualPNG)==f['sha256'];a,b=rgb(p32),rgb(actualPNG);assert hashlib.sha256(a.tobytes()).hexdigest()=='d8cced5e7696440a9e35c37f4ba4669a46f16372b9761d175581cf0bf135da7c'and hashlib.sha256(b.tobytes()).hexdigest()==f['decodedRGBSHA'];diff=np.abs(a.astype(np.int16)-b.astype(np.int16));ex=bool(np.array_equal(a,b))
 assert ex==t['historicalDecodedExact']and t['historicalPresentationGate']==('PASS_EXACT'if ex else'HOLD_HISTORICAL_DECODED_DIFFERENCE_SEPARATE')
 r['historicalPresentationGate']={'exact':ex,'status':t['historicalPresentationGate'],'changedPixels':int(diff.any(2).sum()),'maxAbsDN':int(diff.max()),'meanAbsDN':float(diff.mean())}
 mon=json.loads((PROC/'rss-summary.json').read_text());assert mon['terminal']=='PROCESS_RSS_MEASURED_ONLY'and mon['exitCode']==0 and mon['stopReason']is None
 r['process']={'renderSecondsObserved':f['secondsObserved'],'wholeChildSeconds':mon['elapsedS'],'ruMaxRSSChildrenKiB':mon['ruMaxRSSChildrenKiB'],'maxObservedVmHWMKiB':mon['maxObservedVmHWMKiB'],'maxSampleRSSKiB':mon['maxSampleRSSKiB'],'minAvailableKiB':mon['minAvailableKiB'],'noEfficiencyClaim':True}
 r['receiptSHA']=H(D/'receipt.json');r['processReceiptSHA']=H(PROC/'rss-summary.json')
 # Existing independently verified generic FLOAT32 EXR reader, no colour conversion.
 ep=P('/tmp/cafe-p0-guide-source-plan/exr32.py');assert H(ep)=='8f54653e519204a24ef7115f8eac0ab92af944b47b464b1edad14429082b0fd1'
 spec=importlib.util.spec_from_file_location('exact_scanline_float_exr',ep);m=importlib.util.module_from_spec(spec);sys.dont_write_bytecode=True;spec.loader.exec_module(m)
 arr={};diag=[];alpha=None
 for z in t['outputs']:
  v,meta=m.read(inspect(z),z['channels']);v=np.ascontiguousarray(v,dtype='<f4')
  assert v.shape==(360,640,len(z['channels']))and meta['float32']and meta['compression']==3 and np.isfinite(v).all()
  if z['role']=='Combined':alpha=v[:,:,3].copy();v=v[:,:,:3]
  arr[z['role']]=np.ascontiguousarray(v);diag.append({'role':z['role'],'floatSHA':hashlib.sha256(arr[z['role']].tobytes()).hexdigest(),'min':float(v.min()),'max':float(v.max()),'negativeComponents':int((v<0).sum()),'meta':meta})
 r['actualFloatPasses']=diag;assert alpha is not None and np.all(alpha==1),'Combined alpha exactly opaque'
 assert all(x['negativeComponents']==0 for x in diag),'nonnegative raw radiance hypothesis failed'
 c=arr['Combined'].astype(np.float64);g=np.stack([arr[n].astype(np.float64)for n in names]);total=g.sum(axis=0);res=np.abs(total-c)
 # Predeclared numerical hypothesis only, not actual per-path summation proof.
 u=2**-24;count=32*32+4;gamma=count*u/(1-count*u);bound=2*gamma*np.maximum(total,np.abs(c))+np.finfo(np.float32).tiny
 mask=res>bound
 r['linearClosure']={'sumOrder':'float64 numerical only, no image written','gammaCountConservativeHypothesis':count,'factor':2*gamma,'minAbsoluteBound':float(np.finfo(np.float32).tiny),'maxAbs':float(res.max()),'meanAbs':float(res.mean()),'outsideComponents':int(mask.sum()),'outsidePixels':int(mask.any(2).sum()),'totalComponents':int(res.size),'pass':not bool(mask.any()),'exactAlphaOpaque':True}
 assert not mask.any(),'linear group sum closure outside predeclared f32 error hypothesis'
 roi=P('/tmp/localmart-close-96-rois.json');assert H(roi)=='4a6d7a96f23a61d2004fcf89f955a8b37f1784c20d29a5ccb6d705c9752e6d76';rows0=json.loads(roi.read_text())['selectedFlatRegions']
 w=np.array([.2126,.7152,.0722]);lg=g@w;lc=c@w
 rows=[]
 for z in rows0:
  x,y,X,Y=z['boxXYXY'];gg=lg[:,y:Y,x:X];cc=lc[y:Y,x:X];means=gg.mean(axis=(1,2));cm=float(cc.mean());assert cm>0
  def delta(v):return np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()]
  ds=np.stack([delta(v)for v in gg]);dt=delta(cc);cent=ds-ds.mean(axis=1,keepdims=True);ct=dt-dt.mean();var=float(np.mean(ct*ct));assert var>0
  cov=cent@cent.T/cent.shape[1];cvt=cent@ct/cent.shape[1];fractions=cvt/var
  rows.append({'owner':z['owner'],'boxXYXY':z['boxXYXY'],'linearCombinedMean':cm,'combinedAdjacentAbsMedian':float(np.median(np.abs(dt))),'combinedAdjacentCenteredVariance':var,'groupOrder':names,'groupCovarianceMatrix':cov.tolist(),'groupCovarianceSumOverCombinedVariance':float(cov.sum()/var),'groupCovarianceShareSum':float(fractions.sum()),'groups':[{'group':n,'linearMean':float(means[i]),'linearMeanShare':float(means[i]/cm),'adjacentAbsMedian':float(np.median(np.abs(ds[i]))),'signedCovarianceShareWithCombined':float(fractions[i])}for i,n in enumerate(names)]})
 r['sourcePlaneROIAttribution']=rows
 r['terminal']='PASS_LOCALMART_LIGHTGROUP32_LINEAR_ATTRIBUTION_ONLY'
except Exception as e:r['error']=repr(e)
O.write_text(json.dumps(r,ensure_ascii=False,indent=2,default=lambda x:x.item() if isinstance(x,np.generic)else(_ for _ in ()).throw(TypeError(type(x).__name__)))+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].startswith('PASS')else 2)
