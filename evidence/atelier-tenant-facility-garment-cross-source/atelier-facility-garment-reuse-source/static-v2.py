"""Actual prior source verification only: separate hypothetical facility and existing CG1 garment replay; no native creation or render."""
import pathlib,hashlib,json,struct,importlib.util
import numpy as np
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();T=P('/tmp')
oldN=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json');oldG=T/'atelier-offline-raw-industry-b-1255/offline-diagnostic.glb';N=T/'atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json';G=T/'atelier-facility-raw-ref/offline-diagnostic.glb';cmp=T/'atelier-facility-raw-source/compare-facility-raw.py';src=T/'atelier-v2-authority-B-diagnostic-source/static.py';A=T/'atelier-garment-cg1-source';B=T/'atelier-facility-same-camera-actual'
pins={oldN:'c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17',oldG:'c07742095ba1539a58b85712ef97e92606bb48203386c43e628712ff3eccc22b',N:'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0',G:'044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba',cmp:'8b455d89a9f19bda41b5388a87b6a07f024efa0d8db311a4aae4e9441f0b9741',src:'3f6bdba3dc32c6f7eac5780f0e959201f2b7981651bf530cc2ee2a3153bd46f6',T/'atelier-facility-raw-compare.log':'9178fcbf7c52e5e61c3c87d32c95e225890490512eb4de2b5ec61b568ea20310',A/'mesh-data.json':'229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98',A/'mesh-audit.json':'886841d06cdff9a083db6ed236bbdf249515c8dde8c25d0a0c26edcc6538fbb1',A/'actual.json':'92d39fb5af4f77e7cc7b0a8969044c04e5dc7b391bc3a43597612e75718e2152',B/'receipt.json':'c58c40992785ddc2d2af7b971744f6bb8288ff870edf9f6d0d45ae0828b683a3',B/'interior-side-and-sales.png':'44769b23cb764d4bfb7ff1d77d768148159a13d7302de074f9e1a96e2f4f9687'}
for p,h in pins.items():assert H(p)==h,p
old=json.loads(oldN.read_bytes());new=json.loads(N.read_bytes());p=new['project'];c=p['tenantContext'];assert oldN!=N and oldG!=G
assert {k for k in old if old[k]!=new[k]}=={'project','fixtures','walls','ceilings'}
assert len(old['fixtures'])==len(new['fixtures'])==13 and len(new['ceilings'])==1 and len(old['ceilings'])==0
assert c['heightLimits'][0]['maxFlM'] is None and c['utilityHandoffs'][0]['capacity'] is None and c['commonAreas'][0]['evidence']['state']=='reference'
oldf={q['id']:q for q in old['fixtures']};newf={q['id']:q for q in new['fixtures']};changed={k for k in oldf if oldf[k]!=newf[k]};assert changed=={'fx-atelier-mirror'}
racks=[x for x in oldf if oldf[x].get('assetPresetId')=='storeexpress-61-818-91-2-black-min1160'];assert len(racks)==5 and all(oldf[x]==newf[x]for x in racks)
spec=importlib.util.spec_from_file_location('Raw',cmp);rr=importlib.util.module_from_spec(spec);spec.loader.exec_module(rr);ra=rr.Raw(oldG);rb=rr.Raw(G);fa=ra.fixtures();fb=rb.fixtures();assert all(fa[x]==fb[x]for x in racks) and {x for x in fa if fa[x]!=fb[x]}==changed
def load(r):
 def acc(i):
  a=r.j['accessors'][i];v=r.j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];sz=dt.itemsize*k
  return np.ndarray((a['count'],k),dtype=dt,buffer=r.bin,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',sz),dt.itemsize)).copy()
 ts=[];ids=[];rows=[]
 for i,n in enumerate(r.nodes):
  if 'mesh'not in n:continue
  props={};o=i
  while True:
   for k,v in r.nodes[o].get('extras',{}).items():props.setdefault(k,v)
   if o not in r.parent:break
   o=r.parent[o]
  owner=props.get('selectableId')or props.get('facadeElementId')or props.get('facadeRole')or n.get('name','')
  for q in r.j['meshes'][n['mesh']]['primitives']:
   if q.get('mode',4)!=4:continue
   v=acc(q['attributes']['POSITION']).astype(float);m=np.array(r.world(i)).reshape(4,4);v=v@m[:3,:3].T+m[:3,3];v=v[:,[0,2,1]];v[:,1]*=-1;ii=acc(q['indices']).ravel().reshape(-1,3)if 'indices'in q else np.arange(len(v)).reshape(-1,3)
   ts.append(v[ii]);ids.extend([len(rows)]*len(ii));rows.append({'owner':owner,'node':i,'name':n.get('name',''),'props':{k:props[k]for k in ('selectableType','selectableId','facadeElementId','facadeRole','facadeEdgeId','sourceOpeningId','exteriorShellSolid','shellEdgeIndex','shellSegmentRole','footprintSlab','footprintRegionId')if k in props}})
 return np.concatenate(ts),np.asarray(ids),rows
a,ai,ar=load(ra);b,bi,br=load(rb);assert len(a)==47576 and len(b)==47624
ia=next(i for i,q in enumerate(ar)if q['owner']=='fx-atelier-left2'and q['name']=='Material_batch_Black_powder_coated_slim_steel_pipe');ib=next(i for i,q in enumerate(br)if q['owner']=='fx-atelier-left2'and q['name']=='Material_batch_Black_powder_coated_slim_steel_pipe');assert np.array_equal(a[ai==ia],b[bi==ib])
spec2=importlib.util.spec_from_file_location('rays',src);st=importlib.util.module_from_spec(spec2);spec2.loader.exec_module(st)
pr=json.loads((A/'actual.json').read_bytes());mm=json.loads((A/'mesh-data.json').read_bytes());assert len(mm['objects'])==16
bmin=b.min(1);bmax=b.max(1);support=[];clear=[]
for q in pr['candidateProps']:
 x,y,_=q['positionWorldM']
 for e,d,w in zip(([x,y,5.39],[x,y,5.30],[x,y-.065,5.345],[x,y+.065,5.345]),((0,0,-1),(0,0,1),(0,1,0),(0,-1,0)),q['barFourWitnesses']):
  h=st.ray(b,bi,br,np.array(e),np.array(d));assert h and h['owner']==w['owner']and h['name']==w['name']and np.linalg.norm(np.array(h['pointM'])-np.array(w['pointM']))<=2e-6
  support.append(h)
for q in mm['objects']:
 a0,b0=np.array(q['boundsM']);ix=np.all(bmax>a0+.000002,axis=1)&np.all(bmin<b0-.000002,axis=1)
 foreign=int((ix&(bi!=ib)).sum());bar=int((ix&(bi==ib)).sum());assert foreign==0 and (q['name'].endswith('_hook')or bar==0)
 clear.append({'name':q['name'],'nonBarAabbIntersections':foreign,'sameExactBarAabbIntersections':bar})
# Old external reference rig center-ray occlusion from garment center; not flux or lux.
rr0=json.loads((B/'receipt.json').read_bytes());rig=rr0['settings']['lights'];occ=[]
for q in pr['candidateProps']:
 lo,hi=np.array(q['garmentEnvelopeM']);e=(lo+hi)/2
 for l in rig:
  v=np.array(l['location'])-e;hit=st.ray(b,bi,br,e,v);blocked=bool(hit and hit['distanceM']<np.linalg.norm(v)-.002)
  occ.append({'id':q['presentationId'],'priorIllustrativeLight':l['name'],'centerRayBlocked':blocked,'sourceFirstHit':hit})
# Candidate fixture centers are hypotheses below authored fictional passive ceiling.
# Six uncommitted planning stations, no source fixture placement. Existing registered general light not accent light.
stations=[(2300,4300),(6100,4300),(2300,6100),(6100,6100),(1500,8700),(6900,8700)]
xc=p['frontage']/2;yc=p['depth']/2;assert (xc,yc)==(4.2,5.4)
halls=[]
for x,y in stations:
 xw=x/1000-xc;yw=yc-y/1000;e=np.array([xw,yw,6.89]);hit=st.ray(b,bi,br,e,np.array([0,0,1]))
 assert hit and hit['owner']=='ceiling-atelier-facility-fitout-reference'and abs(hit['pointM'][2]-6.94)<=2e-5
 halls.append({'planCenterMm':[x,y],'referenceModel':'panasonic-xfx450denle9','nominalMm':[1250,230,50],'referenceBottomFLMm':2690,'referenceTopFLMm':2740,'orientationDeg':0,'sourceCeilingRay':hit,'nativeFixtureCreated':False,'physicalMount':None,'actualPowerLuxIES':None})
out={'terminal':'PASS_ATELIER_DISTINCT_FICTIONAL_FACILITY_GARMENT_REUSE_SOURCE_ONLY','sourcePins':{str(p):h for p,h in pins.items()},'oldSourceMutated':False,'newSourceMutated':False,'existingDistinctFacilityNativeReference':True,'existingWallCeilingSource':{'newWallIds':[x['id']for x in new['walls']if x['id']not in {y['id']for y in old['walls']}],'ceilingId':new['ceilings'][0]['id'],'ceilingFLMm':2740,'ceilingThicknessMm':60,'mirrorOnlySourceFixtureChange':'-120mm x','actualFacilityEvidenceUnknown':True,'sharedCorridorUnknown':True},'rackIdsExact':racks,'allFiveRawSubtreesExact':True,'barTrianglePositionsExact':True,'sourceBarTriangles':len(a[ai==ia]),'sourceBarOwnerRays16':support,'CG1RecipeNonBarAabbClear':clear,'oldPhysicalSupportHOLD':True,'priorLightCenterRayDiagnostic':occ,'priorLightCenterRayBlockedCount':sum(x['centerRayBlocked']for x in occ),'futureReferenceLightStationHypotheses':halls,'proposedNativeLightCountCommitted':0,'proposedPriceCommittedYen':0,'formalPhotometryAdmission':False,'actualRender':False,'qualityAdmission':False,'noNativeChanges':True}
print(json.dumps(out,indent=2,ensure_ascii=False))
