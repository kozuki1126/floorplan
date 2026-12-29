"""Read-only apparel classification and source-bound anonymous garment CG candidate. No Blender, generated geometry, native edits or commercial claim."""
import pathlib,hashlib,json,csv,importlib.util,math
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();T=P('/tmp');R=P('/tmp/combined-dirty-idb-1315-private');N=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json')
src=T/'atelier-v2-authority-B-diagnostic-source/static.py'
pins={N:'c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17',T/'atelier-offline-raw-industry-b-1255/offline-diagnostic.glb':'c07742095ba1539a58b85712ef97e92606bb48203386c43e628712ff3eccc22b',T/'atelier-offline-raw-industry-b-1255/receipt.json':'7be0bd06baff584ed6a16c9de91ca638757b4d10d54e6e9deaec488369c960f2',T/'atelier-industry-1255-B-stills/receipt.json':'237c8205b75e8e1722ac466e08747be91b496c902fbeac5e500241b8f64d07db',T/'atelier-industry-1255-B-stills/interior-side-and-sales.png':'181edba0025163ff67ab8b76ed0f11c0f8d56af112ca82af72638d55b36ebe3d',T/'atelier-industry-1255-B-raw-requalification.json':'9eee20bfde63420aedf12eb4d3a491f9ae4421ffb03ca829e8cf6838dbccbbbd',src:'3f6bdba3dc32c6f7eac5780f0e959201f2b7981651bf530cc2ee2a3153bd46f6',R/'assets/catalog/asset-ledger.csv':'000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369',R/'assets/catalog/business-asset-backlog.csv':'06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0',R/'src/data/fixtureAssets.ts':'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2'}
for p,h in pins.items():assert H(p.read_bytes())==h,p
d=json.loads(N.read_bytes());raw=json.loads((T/'atelier-offline-raw-industry-b-1255/receipt.json').read_bytes());rr=json.loads((T/'atelier-industry-1255-B-stills/receipt.json').read_bytes());assert len(d['fixtures'])==13 and raw['nativeSha']==pins[N] and rr['source']['glb']==raw['output']['fileSha']
with (R/'assets/catalog/asset-ledger.csv').open(newline='')as f:ledger=list(csv.DictReader(f))
with (R/'assets/catalog/business-asset-backlog.csv').open(newline='')as f:backlog=list(csv.DictReader(f))
sku='61-818-91-2';rackid='storeexpress-61-818-91-2-black-min1160';host='fx-atelier-left2';b43=next(x for x in backlog if x['backlog_id']=='BL-043');assert b43['candidate_model']=='61-827-8-3'and b43['model_status']=='blender_candidate_visual_hold'and b43['integration_status']=='raw_candidate_visual_hold_not_integrated'
unknownArchive=R/b43['candidate_archive'];assert H(unknownArchive.read_bytes())==b43['candidate_sha256']
rack=next(x for x in ledger if x['preset_id']==rackid);assert rack['preset_model']==sku and rack['model_revision']=='0.1.2' and not any(x['preset_model']=='61-827-8-3'for x in ledger)
basket='storeexpress-61-778-61-2-black-net-basket-three-tier';brow=next(x for x in ledger if x['preset_id']==basket);assert not any(x.get('assetPresetId')==basket for x in d['fixtures'])
placed=[x for x in d['fixtures']if x.get('assetPresetId')==rackid];assert len(placed)==5 and all(x['model']==sku and [x['width'],x['depth'],x['height']]==[1.25,.47,1.16]for x in placed)
assert all(next(z for z in raw['fixtureRows']if z['id']==x['id'])['triangleCount']==5088 for x in placed)
cat=(R/'src/data/fixtureAssets.ts').read_text();assert cat.count('ハンガーラック')==1 and 'マネキン'not in cat and 'トルソー'not in cat
spec=importlib.util.spec_from_file_location('exact_old_same_raw',src);st=importlib.util.module_from_spec(spec);spec.loader.exec_module(st);tri,ids,rows,_=st.load();assert len(tri)==47576
hostRows=[x for x in rows if x['owner']==host];lo=np.min([x['worldBounds'][0]for x in hostRows],0);hi=np.max([x['worldBounds'][1]for x in hostRows],0);cx,cy=(lo+hi)[:2]/2
assert np.max(abs(np.array([lo,hi])-np.array([[-3.2,-.97,4.2],[-1.95,-.5,5.36]])))<2e-5
shot=rr['cameraProof'][1];assert shot['id']=='interior-side-and-sales'and shot['lens']==24
eye=np.array(shot['cameraWorldM']);aim=np.array(shot['aimWorldM']);f,rt,u=st.basis(eye,aim);sx=.75;sy=sx*9/16
def proj(p):
 q=np.asarray(p)-eye;z=np.dot(q,f);return [float(320*(1+np.dot(q,rt)/(sx*z))),float(180*(1-np.dot(q,u)/(sy*z)))]
def slab(e,v,lo,hi):
 # segment vs other garment bounding envelope, conservative occlusion.
 a=0.;b=1.
 for k in range(3):
  if abs(v[k])<1e-12:
   if not lo[k]<=e[k]<=hi[k]:return False
  else:
   s=(lo[k]-e[k])/v[k];t=(hi[k]-e[k])/v[k];a=max(a,min(s,t));b=min(b,max(s,t))
  if a>b:return False
 return a<.99999 and b>0
candidate=[]
for i,(off,width,height,thick,color,style) in enumerate([(-.36,.39,.59,.05,'#C9C0AE','short-sleeve-top'),(-.12,.43,.65,.055,'#54646A','long-sleeve-top'),(.12,.40,.61,.05,'#AE826A','short-jacket'),(.36,.42,.63,.05,'#E0D8C9','long-sleeve-top')]):
 x=cx+off;z=5.29;bl=np.array([x-thick/2,cy-width/2,z-height]);bh=np.array([x+thick/2,cy+width/2,z]);q={'presentationId':f'CG_ONLY_ATELIER_GARMENT_{i+1}','hostId':host,'sourceSku':None,'stockCountContribution':0,'positionWorldM':[float(x),float(cy),5.345],'garmentEnvelopeM':[bl.tolist(),bh.tolist()],'shapeIntent':style,'colorSrgb':color,'hook':{'wireRadiusM':.0015,'centerlineRadiusM':.0115,'innerRadiusM':.010,'centerZRelativeToBarM':-.001,'topInnerContactM':5.354,'plane':'YZ; open arc (not structural assembly validation)'},'hangerShoulderSpanM':width-.02,'modelGenerated':False};candidate.append(q)
mlo=tri.min(1);mhi=tri.max(1);witness=[]
for q in candidate:
 x,yy,_=q['positionWorldM'];forbidden=[]
 for e,dd,expected in [([x,yy,5.39],[0,0,-1],5.354),([x,yy,5.30],[0,0,1],5.336),([x,yy-.065,5.345],[0,1,0],yy-.009),([x,yy+.065,5.345],[0,-1,0],yy+.009)]:
  hit=st.ray(tri,ids,rows,np.array(e),np.array(dd));axis=2 if dd[2] else 1
  assert hit['owner']==host and hit['node']==93 and hit['name']=='Material_batch_Black_powder_coated_slim_steel_pipe'and abs(hit['pointM'][axis]-expected)<2e-6
  forbidden.append(hit)
 q['barFourWitnesses']=forbidden
 a,b=np.array(q['garmentEnvelopeM']);assert np.all(a>lo)and np.all(b<hi)
 overlaps=(np.all(mhi>a+.0002,axis=1)&np.all(mlo<b-.0002,axis=1));assert not overlaps.any()
 q['sourceGarmentBodyAabbOverlap']=0
 for other in candidate:
  if other is q:continue
  c,e=np.array(other['garmentEnvelopeM']);assert not np.all(np.minimum(b,e)>np.maximum(a,c))
 corners=np.array([[x0,y,z0]for x0 in (a[0],b[0])for y in (a[1],b[1])for z0 in (a[2],b[2])]);uv=np.array([proj(p)for p in corners]);q['projectedBoundsNoOcclusionPx']=[uv.min(0).tolist(),uv.max(0).tolist()]
 clear=[]
 # Positive x face is camera-facing (eye.x>host.x); conservative AABB occlusion.
 for yf in (.2,.5,.8):
  for zf in (.25,.55,.80):
   p=np.array([b[0],a[1]+yf*(b[1]-a[1]),a[2]+zf*(b[2]-a[2])]);v=p-eye;dist=np.linalg.norm(v);hit=st.ray(tri,ids,rows,eye,v)
   otherBlocked=any(slab(eye,v,*np.array(o['garmentEnvelopeM']))for o in candidate if o is not q)
   rawClear=hit is None or hit['distanceM']>=dist-2e-5
   if rawClear and not otherBlocked:clear.append({'pointM':p.tolist(),'projectedPx':proj(p)})
 q['clearSourceAndOtherBodySamples']=clear
 q['candidateFullFrame5pxMargin']=bool(np.all(uv.min(0)>=5)and np.all(uv.max(0)<=np.array([635,355])))
gate={'registered5RackSourceExact':True,'unregisteredBL043ArchiveExact':True,'registeredUnplacedBasketDistinct':True,'actualBar16OwnerRaysExact':True,'bodySourceAabbNonoverlap':True,'fullFrameAllFour':all(q['candidateFullFrame5pxMargin']for q in candidate),'eachAtLeastTwoClearSamples':all(len(q['clearSourceAndOtherBodySamples'])>=2 for q in candidate)}
o={'terminal':'PASS_ATELIER_ONE_RACK_GARMENT_PROPOSAL_STATIC_ONLY'if all(gate.values())else'HOLD_ATELIER_GARMENT_STATIC_COMPOSITION','gates':gate,'sourcePins':{str(k):v for k,v in pins.items()},'sourceFixtureCount':13,'sourceRawTriangles':len(tri),'sourceRackCount':5,'sourceRackTriangleCountEach':5088,'unregisteredGeneratedBL043':{'sku':'61-827-8-3','archive':b43['candidate_archive'],'archiveSHA':b43['candidate_sha256'],'sizeMm':[900,400,1500],'visual':'HOLD','modelGenerated':True,'registered':False,'repurposeAutomatic':False},'registeredUnplacedAlternative':{'sku':brow['preset_model'],'presetId':basket,'sizeMm':[320,345,900],'samplePlacementCount':0,'useDemandUnknown':True,'supportUnknown':True,'notAutoPlaced':True},'registeredPlacedBare':{'sku':sku,'presetId':rackid,'placedIds':[x['id']for x in placed],'rawPresent':True,'garmentsPresent':False,'missingRenderLink':False},'selectedHost':host,'hostBoundsWorldM':[lo.tolist(),hi.tolist()],'sourceBarCenterWorldM':[float(cx),float(cy),5.345],'rawBarDiameterM':.018,'candidateProps':candidate,'camera':shot['id'],'newModelsGenerated':False,'rendered':False,'nativeSourceModified':False,'physicalSupportVerified':False,'stockContribution':0,'priceContribution':0,'wholeQualityAdmission':False}
print(json.dumps(o,indent=2,ensure_ascii=False));raise SystemExit(0 if all(gate.values())else 2)
