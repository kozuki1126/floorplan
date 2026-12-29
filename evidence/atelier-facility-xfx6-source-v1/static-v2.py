"""Pure source candidate and independently transformed registered OFF geometry, no actual app or Blender."""
import pathlib,json,hashlib,copy,struct,importlib.util,collections
import numpy as np
P=pathlib.Path;D=P(__file__).parent;T=P('/tmp');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();R=T/'combined-dirty-idb-1315-private'
N=T/'atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json';G=T/'atelier-facility-raw-ref/offline-diagnostic.glb';cmp=T/'atelier-facility-raw-source/compare-facility-raw.py';rs=T/'atelier-v2-authority-B-diagnostic-source/static.py'
reuse=T/'atelier-facility-garment-reuse-source/actual-v2.json';prior=T/'localmart-xfx12-industry-1255.floorplan.json';actorPrior=T/'localmart-xfx12-actor-plan-v2.json';near=R/'src/assets/builtin/panasonic-xfx450denle9-v0.1.1-near.glb';far=R/'src/assets/builtin/panasonic-xfx450denle9-v0.1.1-far.glb';garment=T/'atelier-garment-cg1-source/mesh-data.json'
pins={N:'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0',G:'044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba',cmp:'8b455d89a9f19bda41b5388a87b6a07f024efa0d8db311a4aae4e9441f0b9741',rs:'3f6bdba3dc32c6f7eac5780f0e959201f2b7981651bf530cc2ee2a3153bd46f6',reuse:'9e0de002dd04319b94986cc8eeccec20aae1f678c52ba5c73d95517b8874b0bd',prior:'29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',actorPrior:'f51b341a57096f7065be31a6d2a7fad782aa27b0755f4dab1c5dd36e54a0f094',near:'319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e',far:'511f5db82dc68101dfbaa260c5af926756f63278817f0c997686ef683bdbe4c9',garment:'229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98',R/'src/lib/fixturePlacement.ts':'fa76545635a18c5a1e03800e0ec31c0a0b7f599ae927a3630a36330ff20eb599',R/'src/data/fixtureAssets.ts':'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2',R/'src/lib/verifiedImportRegistry.ts':'ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'}
for p,h in pins.items():assert H(p)==h,p
pre=json.loads((D/'prereg-v2.json').read_bytes());source=json.loads(N.read_bytes());old=json.loads(prior.read_bytes());r0=json.loads(reuse.read_bytes());assert r0['terminal']=='PASS_ATELIER_DISTINCT_FICTIONAL_FACILITY_GARMENT_REUSE_SOURCE_ONLY'and len(source['fixtures'])==13 and len(source['ceilings'])==1
c=source['ceilings'][0];lev=source['levels'][0];assert c['elevation']==2.74 and c['thickness']==.06 and [c['width'],c['depth']]==[8.4,10.8] and lev['elevation']==4.2 and lev['height']==2.8 and source['project']['tenantContext']['utilityHandoffs'][0]['capacity'] is None and source['project']['tenantContext']['heightLimits'][0]['maxFlM'] is None
assert all(x.get('assetPresetId')!=pre['referenceModel']for x in source['fixtures'])
template=next(x for x in old['fixtures']if x.get('assetPresetId')==pre['referenceModel']);tt=next(x for x in old['fixtureTypes']if x['id']==template['fixtureTypeId']);aa=next(x for x in old['assets']if x['id']==tt['assetModelId']);assert aa['byteLength']==near.stat().st_size==71212
assert [template[k]for k in ('width','depth','height','placementMode','rotation')]==[1.25,.23,.05,'ceiling',0]and 'unitCostYen'not in template
typeId='type-fictional-atelier-facility-xfx6-reference-v1';nt=copy.deepcopy(tt);nt['id']=typeId
candidate=copy.deepcopy(source);candidate['assets'].append(copy.deepcopy(aa));candidate['fixtureTypes'].append(nt)
rows=[]
for st in pre['stations']:
 x,y=st['centerPlanMm'];f=copy.deepcopy(template);f.update(id='fixture-fictional-atelier-facility-xfx6-'+st['role'],fixtureTypeId=typeId,x=(x-625)/1000,y=(y-115)/1000,rotation=0)
 candidate['fixtures'].append(f)
 box=[x-625,y-115,x+625,y+115];assert 0<box[0]<box[2]<8400 and 0<box[1]<box[3]<9900
 rows.append({'role':st['role'],'fixtureId':f['id'],'planCenterMm':[x,y],'fullFootprintMm':box,'nativeAnchorXYm':[f['x'],f['y']],'fullFootprintInsideSingleAuthoredCeiling':True,'clearOfUnknownFrontHeightBand':True})
for i,a in enumerate(rows):
 for b in rows[:i]:
  q,r=a['fullFootprintMm'],b['fullFootprintMm'];assert not(min(q[2],r[2])>max(q[0],r[0])and min(q[3],r[3])>max(q[1],r[1]))
assert len(candidate['fixtures'])==19 and len(candidate['assets'])==len(source['assets'])+1 and len(candidate['fixtureTypes'])==len(source['fixtureTypes'])+1 and {k for k in source if source[k]!=candidate[k]}=={'assets','fixtures','fixtureTypes'}
canon=lambda d:(json.dumps(d,ensure_ascii=False,sort_keys=True,indent=2)+'\n').encode()
assert canon(source)==N.read_bytes();rollback=copy.deepcopy(candidate)
for k in ('assets','fixtures','fixtureTypes'):rollback[k]=rollback[k][:len(source[k])]
assert canon(rollback)==N.read_bytes()
# Pure raw triangle/readback of the actual existing source and registered Near.
sp=importlib.util.spec_from_file_location('raw',cmp);raw=importlib.util.module_from_spec(sp);sp.loader.exec_module(raw);rr=raw.Raw(G);sm=raw.Raw(near)
sp2=importlib.util.spec_from_file_location('rays',rs);ray=importlib.util.module_from_spec(sp2);sp2.loader.exec_module(ray)
def load(r,model=False):
 def acc(i):
  a=r.j['accessors'][i];v=r.j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];sz=dt.itemsize*k
  return np.ndarray((a['count'],k),dtype=dt,buffer=r.bin,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',sz),dt.itemsize)).copy()
 ts=[];ii=[];rw=[]
 for i,n in enumerate(r.nodes):
  if 'mesh'not in n:continue
  props={};o=i
  while True:
   for k,v in r.nodes[o].get('extras',{}).items():props.setdefault(k,v)
   if o not in r.parent:break
   o=r.parent[o]
  own=n.get('name','')if model else props.get('selectableId')or props.get('facadeElementId')or props.get('facadeRole')or n.get('name','')
  for q in r.j['meshes'][n['mesh']]['primitives']:
   if q.get('mode',4)!=4:continue
   v=acc(q['attributes']['POSITION']).astype(float);m=np.array(r.world(i)).reshape(4,4);v=v@m[:3,:3].T+m[:3,3];v=v[:,[0,2,1]];v[:,1]*=-1;ix=acc(q['indices']).ravel().reshape(-1,3)if 'indices'in q else np.arange(len(v)).reshape(-1,3)
   ts.append(v[ix]);ii.extend([len(rw)]*len(ix));rw.append({'owner':own,'node':i,'name':n.get('name',''),'props':props})
 return np.concatenate(ts),np.asarray(ii),rw
tr,ids,srows=load(rr);mt,mi,mrows=load(sm,True);assert len(tr)==47624 and len(mt)==1392 and len(mrows)==3
assert np.max(abs(np.array([mt.min((0,1)),mt.max((0,1))])-np.array([[-.625,-.115,0],[.625,.115,.05]])))<=2e-7
assert all(not q.get('emissiveFactor') and 'extensions'not in q for q in sm.j['materials'])
mn,mx=tr.min(1),tr.max(1);allT=[tr];allI=[ids];allRows=list(srows);worldLightRows=[]
for q in rows:
 x,y=q['planCenterMm'];o=np.array([x/1000-4.2,5.4-y/1000,6.89]);tf=mt+o
 a,b=tf.min((0,1)),tf.max((0,1));assert abs(a[2]-6.89)<2e-7 and abs(b[2]-6.94)<2e-7
 rawix=np.all(mx>a+.000002,axis=1)&np.all(mn<b-.000002,axis=1);assert not rawix.any()
 for delta in pre['ceilingWitnessOffsetMm']:
  e=o+np.array([delta[0]/1000,-delta[1]/1000,0]);hit=ray.ray(tr,ids,srows,e,np.array([0,0,1]));assert hit and hit['owner']==c['id']and abs(hit['pointM'][2]-6.94)<=2e-6
  q.setdefault('fullCeilingCoverWitnesses',[]).append(hit)
 tops=[]
 for dx,dy in pre['actualModelHousingTopWitnessOffsetsMm']:
  e=o+np.array([dx/1000,dy/1000,.055]);h=ray.ray(tf,mi,mrows,e,np.array([0,0,-1]));assert h and h['name']=='Material batch White powder-coated steel housing'and abs(h['pointM'][2]-6.94)<=2e-6
  tops.append(h)
 center=ray.ray(tf,mi,mrows,o+np.array([0,0,.055]),np.array([0,0,-1]));assert center and center['name']=='Material batch Neutral gray end seam and mounting detail' and abs(center['pointM'][2]-6.9175)<=2e-6
 q['originalCenterSocketRecessDiagnostic']=center
 q['actualModelTopContactWitnesses']=tops;q['transformedNearBoundsM']=[a.tolist(),b.tolist()];q['sourceAabbVolumeIntersectionCount']=0
 for j,z in enumerate(mrows):allRows.append({'owner':q['fixtureId'],'node':z['node'],'name':z['name'],'props':z['props']})
 allT.append(tf);allI.append(mi+len(allRows)-len(mrows));worldLightRows.append((q,o))
# Existing CG1 source recipe is included only to prove receiver rays in separate rendering plan.
g=json.loads(garment.read_bytes());assert g['triangleCount']==3760
for x in g['objects']:
 t=np.asarray(x['verticesM'])[np.asarray(x['triangles'])];allI.append(np.full(len(t),len(allRows),dtype=ids.dtype));allT.append(t);allRows.append({'owner':x['name'],'name':x['name'],'node':-1,'props':{}})
ttt=np.concatenate(allT);iii=np.concatenate(allI);assert len(ttt)==47624+6*1392+3760
priora=json.loads(actorPrior.read_bytes());assert all(x['sizeM']==pre['cgAnalyticSizeM']and x['illustrativeEnergyW']==36 and x['colorRGB']==[1,1,1]for x in priora['xfxActors'])
actors=[]
for q,o in worldLightRows:
 w=[]
 for dx in pre['diffuserOffsetsMm']:
  e=o+np.array([dx/1000,0,-.001]);up=ray.ray(ttt,iii,allRows,e,np.array([0,0,1]));down=ray.ray(ttt,iii,allRows,e,np.array([0,0,-1]))
  assert up and up['owner']==q['fixtureId']and up['name']=='Material batch Milky polycarbonate inactive diffuser'and abs(up['pointM'][2]-6.89)<=2e-6
  assert down is not None
  w.append({'offsetMm':dx,'positionWorldM':e.tolist(),'up':up,'down':down})
 actors.append({'sourceOwnerId':q['fixtureId'],'centerWorldM':(o+[0,0,-.001]).tolist(),'sizeM':pre['cgAnalyticSizeM'],'rotationDeg':0,'illustrativeEnergyW':36,'colorRGB':[1,1,1],'witnesses':w,'sourceLightOFF':True})
nb=canon(candidate);(D/'candidate-private-native-v2.floorplan.json').write_bytes(nb)
receipt={'terminal':'PASS_ATELIER_FACILITY_XFX6_OFF_NATIVE_PROPOSAL_SOURCE_ONLY','sourcePins':{str(p):h for p,h in pins.items()},'preRegSHA':H(D/'prereg-v2.json'),'candidateNativeSHA':hashlib.sha256(nb).hexdigest(),'sourceOriginalExactRollback':True,'newSourceNativeFileOnly':True,'oldSourceMutation':False,'existingFixtureCount':13,'candidateFixtureCount':19,'addedFixtureCount':6,'existingAssetRosterUnchanged':True,'newAssetExactRegisteredNearSHA':H(near),'newAssetNearTri':1392,'expectedCandidateActualRawTri':55976,'candidateRawActualExecuted':False,'existingFixtureOthersExactSource':True,'geometryRows':rows,'newCgActorsSeparate':actors,'actorReferenceTotalUnits':216,'cgActorsNativeEmissionNone':True,'rawSourceCeilingCoverRays':30,'modelTopContactRays':18,'originalCenterRecessDiagnosticRays':6,'actorUpDownSourceRays':36,'actualRawFixturePlacementAdmission':False,'sourceMountPhysicalVerified':False,'actualEnergyLuxIES':None,'actualElectricalCapacity':None,'quantityCommitted':0,'budgetEffectYen':0,'priceAdmitted':False,'rendererAdmission':False,'wholeVisualAdmission':False}
print(json.dumps(receipt,ensure_ascii=False,indent=2))
