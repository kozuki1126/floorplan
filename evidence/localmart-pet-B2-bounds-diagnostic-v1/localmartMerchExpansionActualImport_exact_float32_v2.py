#!/usr/bin/env python3
"""Independent LOCAL MART merchandise CG reference import V2, exact source double + float32 PET bound oracle.
Initial original and instrumented bounds HOLD retained; no tolerance/placement change.
Existing eight actors, source, camera and XFX12 rig immutable; no renderer or physical stock/support claims."""
import bpy,sys,pathlib,json,hashlib,math,importlib.util,argparse,struct
from mathutils import Vector,Matrix
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
OLD_DRIVER='8d23e5a8f1e9499dec1dc7b5064b31e04a8d3f39ff17adacca1e288339aeed14'
OLD_IMPORT='9fe0f6df5f67903e18e6d7145638b3d24f70313f1c05907ee0a4f1f38046bd9e'
OLD_RENDER='fc20212f74631316f6ef2607c39083f1b41f6e45ecbd7bd48341cbcb05b38d37'
PLAN='7e2d8ece98bbd6a82a5cfc5cb6a61540303b8c60dba547491e3bbdbbfb28d6a5'
PET='da3f85fc6e19c6a02cedc9e38991c180349c9e163393d9f7f5f27997d5eda60b'
PET_RAW='742b93e9c9c1614c569879b2458d63e64034a1902fa57bc92662612b57a286b4'
INITIAL_B2_HOLD='d74dd0e24cb334bd4968ff1d9e1f24fb8424de5d2bd3137329431cda81fa0f2d'
INSTRUMENTED_B2_HOLD='1421549102bb5e77ff10d5d8c47236fa25054e34e248618dcf85fa99b10f3b12'
PET_ROLES={'neutral_pet_clear_exterior_proxy':(1436,(.85,.88,.88,.3),.22,'BLENDED'),'neutral_cap_milky_matte_proxy':(668,(.76,.77,.75,1),.44,'DITHERED')}
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):b=p.read_bytes();need(H(b)==h,'exact SHA '+str(p));return b
def obj(p,h):return json.loads(read(p,h))
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def vec(v):return list(map(float,v))
def box_mesh(o):
 w=[o.matrix_world@v.co for v in o.data.vertices]
 return [min(v[k]for v in w)for k in range(3)]+[max(v[k]for v in w)for k in range(3)]
def combined_box(objects):
 w=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
 return [min(v[k]for v in w)for k in range(3)]+[max(v[k]for v in w)for k in range(3)]
def matrix(o):return [float(x)for row in o.matrix_world for x in row]
def same(a,b,e=.02):return len(a)==len(b)and all(abs(x-y)<=e for x,y in zip(a,b))
def proxyrow(o):return {'id':o['cgReferenceId'],'posM':vec(o.location),'rotationRad':vec(o.rotation_euler),'shape':o.data.shape,'sizeM':[float(o.data.size),float(o.data.size_y)],'energyIllustrativeW':float(o.data.energy),'linearColor':vec(o.data.color)}
def lightrow(o):return {'name':o.name,'locationM':vec(o.location),'rotationRad':vec(o.rotation_euler),'powerW':float(o.data.energy),'sizeM':float(o.data.size),'shape':o.data.shape,'colorLinear':vec(o.data.color)}
def f32(x):return struct.unpack('<f',struct.pack('<f',float(x)))[0]
def raw_pet_bounds(raw,translation,source_translation):
 # Independent exact GLB POSITION decode, source nodes identity and axis
 # conversion X,-Z,Y. No imported mesh data is used to produce predictions.
 n,kind=struct.unpack_from('<II',raw,12);need(kind==0x4e4f534a,'raw PET JSON');j=json.loads(raw[20:20+n]);ln,bt=struct.unpack_from('<II',raw,20+n);need(bt==0x004e4942 and len(raw)==28+n+ln,'raw PET BIN');buf=raw[28+n:];rows={};all_local=[];all_world=[];all_double=[];t=[f32(x)for x in translation]
 for node in j['nodes']:
  need(set(node)=={'extras','mesh','name'}and node['name']in PET_ROLES,'raw identity PET node');m=j['meshes'][node['mesh']];need(len(m['primitives'])==1,'raw one PET role primitive');p=m['primitives'][0];a=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];need(a['componentType']==5126 and a['type']=='VEC3' and v['buffer']==0 and not a.get('sparse')and not a.get('normalized',False),'raw PET POSITION layout');off=v.get('byteOffset',0)+a.get('byteOffset',0);step=v.get('byteStride',12);need(step>=12 and off+(a['count']-1)*step+12<=len(buf),'raw PET POSITION bounds');local=[]
  for i in range(a['count']):
   x,y,z=struct.unpack_from('<3f',buf,off+i*step);local.append([x,-z,y])
  float_world=[[f32(v[k]+t[k])for k in range(3)]for v in local];double_world=[[v[k]+source_translation[k]for k in range(3)]for v in local];bounds=lambda vs:[min(v[k]for v in vs)for k in range(3)]+[max(v[k]for v in vs)for k in range(3)]
  rows[node['name']]={'positionCount':len(local),'localBoundsM':bounds(local),'predictedFloat32WorldBoundsM':bounds(float_world),'sourceDoubleWorldBoundsM':bounds(double_world)};all_local.extend(local);all_world.extend(float_world);all_double.extend(double_world)
 need(set(rows)==set(PET_ROLES),'raw exact PET role roster');return {'rawRoleRows':rows,'float32TranslationM':t,'sourceTranslationDoubleM':source_translation,'actualTranslationDoubleBeforeF32M':translation,'rawLocalBoundsM':bounds(all_local),'predictedFloat32WorldBoundsM':bounds(all_world),'sourceDoubleWorldBoundsM':bounds(all_double)}
def diagnostic_bounds(a,q,group,bb,base):
 # Source plan double arithmetic and actual Blender float32 arithmetic are
 # separate exact identities. Preserve the original failed comparison as a
 # diagnostic, never widen its tolerance or alter source placement.
 center=q['centerMmFL'];tn=[(center[0]-5400)/1000,(4800-center[1])/1000,center[2]/1000];source_t=[center[0]/1000-5.4,4.8-center[1]/1000,center[2]/1000];raw=raw_pet_bounds(read(a.pet,PET),tn,source_t);expected=q['worldBoundsM'];pred=raw['predictedFloat32WorldBoundsM'];rr=[]
 for o in group:
  v=[vec(v.co)for v in o.data.vertices];local=[min(x[k]for x in v)for k in range(3)]+[max(x[k]for x in v)for k in range(3)];role=o['cgPetRole'];rr.append({'object':o.name,'role':role,'actualLocalBoundsM':local,'rawLocalBoundsM':raw['rawRoleRows'][role]['localBoundsM'],'actualLocalBoundsExact':local==raw['rawRoleRows'][role]['localBoundsM'],'actualMatrixWorld':matrix(o),'actualWorldBoundsM':box_mesh(o),'predictedFloat32WorldBoundsM':raw['rawRoleRows'][role]['predictedFloat32WorldBoundsM'],'actualWorldBoundsFloat32Exact':box_mesh(o)==raw['rawRoleRows'][role]['predictedFloat32WorldBoundsM']})
 return {'id':q['id'],'expectedWorldBoundsM':expected,'actualWorldBoundsM':bb,'actualMinusExpectedM':[x-y for x,y in zip(bb,expected)],'maxActualExpectedDeltaM':max(abs(x-y)for x,y in zip(bb,expected)),'originalBoundM':.0000002,'originalGatePass':same(bb,expected,.0000002),'rawPrediction':raw,'actualVectorTranslationM':vec(base.xyz(center)),'actualMinusPredictedFloat32M':[x-y for x,y in zip(bb,pred)],'actualWorldBoundsFloat32Exact':bb==pred,'sourceDoubleMatchesPlanExact':raw['sourceDoubleWorldBoundsM']==expected,'roleRows':rr,'scope':'exact source-domain separation only; original comparison retained as diagnostic; no tolerance increase or placement change'}
def load_scene(a,r):
 need(bpy.app.version_string=='4.3.2','exact Blender')
 if a.branch=='B2-upper-PET-six':
  need(a.initialB2Hold is not None and a.instrumentedB2Hold is not None,'original B2 HOLD lineage required');initial=obj(a.initialB2Hold,INITIAL_B2_HOLD);instrumented=obj(a.instrumentedB2Hold,INSTRUMENTED_B2_HOLD);d=instrumented['petWorldBoundsDiagnostic'];need(initial['terminal']==instrumented['terminal']=='HOLD'and initial['error']==instrumented['error']=='actual PET world bounds CG-neutral-pet-upper-1' and len(d)==1 and d[0]['originalGatePass']is False and d[0]['actualWorldBoundsFloat32Exact']is True and all(x['actualLocalBoundsExact']and x['actualWorldBoundsFloat32Exact']for x in d[0]['roleRows']),'prior actual float32 diagnosis exact');r['priorBoundsHolds']={'originalSha256':INITIAL_B2_HOLD,'instrumentedSha256':INSTRUMENTED_B2_HOLD,'originalGateBoundM':.0000002,'originalObservedDeltaM':d[0]['maxActualExpectedDeltaM'],'originalGateRemainsFalse':True,'actualPredictedFloat32DeltaM':d[0]['actualMinusPredictedFloat32M']}
 prior=obj(a.priorMerchImport,OLD_IMPORT);priorRender=obj(a.priorMerchRender,OLD_RENDER);plan=obj(a.expansion,PLAN);read(a.pet,PET);petRaw=obj(a.petRaw,PET_RAW)
 need(prior['terminal']=='PASS_LOCALMART_MERCH1_ACTOR_IMPORT_AND_REFRIGERATION_CAMERA_REFERENCE_ONLY'and prior['directFirstHitCount']==1976 and priorRender['terminal']=='PASS_LOCAL_MERCH1_ACTOR_VISIBILITY_ONLY_WHOLE_VISUAL_HOLD'and priorRender['a0a1DecodedRgbExact'],'actual prior A eight source/visibility')
 need(plan['terminal']=='LOCALMART_MERCH_EXPANSION_INDEPENDENT_RAW_REFERENCE_PLAN_ONLY' and plan['priorMerchActualImportSha']==OLD_IMPORT and plan['priorMerchActualRenderSha']==OLD_RENDER and plan['petSha']==PET and petRaw['terminal']=='PASS_RAW_NEUTRAL_CAPPED_PET_CG_ONLY_NOT_PRODUCT_OR_PLACED' and petRaw['results'][0]['sha256']==PET,'exact independent branches and raw PET asset')
 old=mod('oldImport',a.merchDriver,OLD_DRIVER);oldProof={'terminal':'HOLD','scope':prior['scope']}
 scene,source,xfx,oldActors,base,refs,oldPrior,shot,lr,lights,proxies,cam,oldProof=old.load_scene(a,oldProof);oldProof['terminal']=prior['terminal'];need(oldProof==prior,'fresh exact prior full MERCH1 import/camera/dense pixel witness')
 branch=next(q for q in plan['branches']if q['id']==a.branch);spec=branch['newActors'];canBranch=a.branch=='B1-adjacent-can-rows';need(len(spec)==(16 if canBranch else 6) and all(q['type']==('neutral-can'if canBranch else 'neutral-pet')for q in spec),'one explicit independent new branch')
 frozenSource=base.digest(source);frozenXfx=base.digest(xfx);frozenOld=base.digest(oldActors);frozenSourceSupplemental=old.extra_fingerprint(source+xfx);frozenOldSupplemental=old.extra_fingerprint(oldActors)
 need(frozenSource==prior['sourceFingerprint'] and frozenXfx==prior['xfxFingerprint'] and frozenOld==prior['actorFingerprint'] and frozenSourceSupplemental==prior['sourceSupplementalFingerprint'] and frozenOldSupplemental==prior['actorSupplementalFingerprint'],'exact old source/actor/normal/UV/image fingerprints')
 prevObjs=source+xfx+oldActors;pre,preRole,nt=old.make_tree(prevObjs,base,oldActors);need(nt==110286,'baseline triangle count')
 # All source/actor triangle AABBs in actual world space, no decorative support inference.
 triBoxes=[]
 for o in prevObjs:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();wp=[o.matrix_world@v.co for v in o.data.vertices]
  for t in o.data.loop_triangles:
   pts=[wp[i]for i in t.vertices];triBoxes.append(([min(v[k]for v in pts)for k in range(3)],[max(v[k]for v in pts)for k in range(3)]))
 need(len(triBoxes)==110286,'actual A triangle AABB witness count')
 placement=[]
 for q in spec:
  xx,yy,z=q['centerMmFL'];height=q['heightMm'];lo,hi=q['worldBoundsM'][:3],q['worldBoundsM'][3:];count=sum(all(min(hi[k],t[1][k])-max(lo[k],t[0][k])>1e-5 for k in range(3))for t in triBoxes);need(count==0,'no positive open-volume actual triangle AABB overlap '+q['id'])
  rays=[]
  for s in q['placement']['sourceShelfRays']:
   dx,dy=s['offsetMm'];e=base.xyz([xx+dx,yy+dy,z+height+.01]);down=old.actual_hit(pre,preRole,base,e,Vector((0,0,-1)));up=old.actual_hit(pre,preRole,base,e,Vector((0,0,1)))
   for k,g in [('down',down),('up',up)]:
    exp=s[k];need(g and g['role']['sourceId']==q['owner'] and g['role']['sourceProps'].get('importedAssetVerifiedSha256')=='69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f'and same(g['pointMmFL'],exp['planMmFL'])and abs(g['distanceMm']-exp['distanceMm'])<=.02,'actual source shelf/overhead role/point '+q['id']+' '+k)
    if k=='down':need(g['role']['object'].startswith('Batch_trim'),'source authored physical shelf observed only')
   rays.append({'offsetMm':s['offsetMm'],'down':down,'up':up})
  placement.append({'id':q['id'],'positiveOpenVolumeTriangleAabbOverlap':count,'rays':rays,'supportStatus':'excluded-reference-only'})
 r['placement']=placement
 # Old neutral can copies reuse existing single actual mesh/material. PET imports only two verified role meshes and six copies share them.
 new=[];rows=[]
 if canBranch:
  master=oldActors[0];need(len({o.data for o in oldActors})==1 and len({o.material_slots[0].material for o in oldActors})==1,'exact old shared can mesh/material')
  for q in spec:
   o=master.copy();scene.collection.objects.link(o);o.name=q['id'];o['cgReferenceId']=q['id'];o['cgOnly']=True;o.matrix_world=Matrix.Translation(base.xyz(q['centerMmFL']));bpy.context.view_layer.update()
   need(o.data==master.data and o.material_slots[0].material==master.material_slots[0].material and same(box_mesh(o),q['worldBoundsM'],.0000002),'exact shared can transform/actual bounds')
   o.data.calc_loop_triangles();need(len(o.data.loop_triangles)==860,'same actual can mesh triangles')
   new.append(o);rows.append({'id':q['id'],'objects':[o.name],'boundsM':box_mesh(o),'triangles':860,'matrix':matrix(o),'sharedOldCanData':True})
  need(len({o.data for o in oldActors+new})==1,'all 24 same source mesh only')
 else:
  b=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(a.pet));bpy.context.view_layer.update();masters=[o for o in scene.objects if o not in b];need(len(masters)==2 and all(o.type=='MESH' and o.parent is None for o in masters),'two exact isolated PET imported mesh roles')
  mats={}
  for o in masters:
   need(o.name in PET_ROLES and o.get('referenceId')=='neutral-pet-dia60-h184-capped-art-only-v1'and len(o.material_slots)==1 and same(matrix(o),[float(x)for r0 in Matrix.Identity(4)for x in r0],1e-7),'exact PET off raw imported role/identity')
   tri,rgba,rough,surface=PET_ROLES[o.name];o.data.calc_loop_triangles();need(len(o.data.loop_triangles)==tri,'exact role triangle count')
   m=o.material_slots[0].material;bs=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1 and m.name==o.name and m.surface_render_method==surface,'exact actual source alpha behavior, no fake opacity')
   bs=bs[0];need(not any(bs.inputs[k].is_linked for k in ('Base Color','Metallic','Roughness','Alpha','Emission Strength')) and same(vec(bs.inputs['Base Color'].default_value)[:3],rgba[:3],1e-6) and abs(float(bs.inputs['Alpha'].default_value)-rgba[3])<1e-6 and abs(float(bs.inputs['Roughness'].default_value)-rough)<1e-6 and float(bs.inputs['Metallic'].default_value)==0 and float(bs.inputs['Emission Strength'].default_value)==0,'PET actual source material, alpha and non-emission exact')
   o['cgPetRole']=o.name;mats[o.name]={'triangles':tri,'alpha':float(bs.inputs['Alpha'].default_value),'roughness':float(bs.inputs['Roughness'].default_value),'surfaceRenderMethod':m.surface_render_method,'emission':0}
  need(set(mats)==set(PET_ROLES),'exact PET source roles')
  for i,q in enumerate(spec):
   group=[]
   for m in masters:
    o=m if i==0 else m.copy()
    if i:scene.collection.objects.link(o)
    role=m['cgPetRole'];o.name=q['id']+'__'+role;o['cgReferenceId']=q['id'];o['cgOnly']=True;o.matrix_world=Matrix.Translation(base.xyz(q['centerMmFL']));group.append(o)
   bpy.context.view_layer.update();bb=combined_box(group);witness=diagnostic_bounds(a,q,group,bb,base);r.setdefault('petWorldBoundsDiagnostic',[]).append(witness)
   t=witness['rawPrediction']['float32TranslationM'];expected_matrix=[1.,0.,0.,t[0],0.,1.,0.,t[1],0.,0.,1.,t[2],0.,0.,0.,1.]
   # No relaxed numerical tolerance: exact canonical design bounds from raw
   # source doubles AND exact actual f32 world bounds and per-role matrices.
   need(witness['sourceDoubleMatchesPlanExact'] and witness['actualVectorTranslationM']==t and witness['actualWorldBoundsFloat32Exact'] and all(x['actualLocalBoundsExact']and x['actualWorldBoundsFloat32Exact']and x['actualMatrixWorld']==expected_matrix for x in witness['roleRows']),'exact source-double / float32 PET world identity '+q['id'])
   new.extend(group);rows.append({'id':q['id'],'objects':[o.name for o in group],'boundsM':bb,'triangles':2104,'matrix':matrix(group[0]),'sourceRoleMaterials':mats,'sharedPETData':True})
  for role in PET_ROLES:need(len({o.data for o in new if o['cgPetRole']==role})==1,'six exact shared PET source role meshes')
 need(len(new)==(16 if canBranch else 12),'independent actual actor object count');r['newActorRows']=rows
 # Actor open-volume overlap exact between all old/new source envelope boxes; geometric reference only.
 boxes=[(q['id'],q['worldBoundsM'])for q in plan['baselineActors']+spec]
 need(all(not all(min(a[3+k],b[3+k])-max(a[k],b[k])>1e-5 for k in range(3))for i,(_,a)in enumerate(boxes)for _,b in boxes[i+1:]),'old/new independent envelopes nonoverlap')
 post,postRole,n=old.make_tree(prevObjs+new,base,oldActors+new);need(n==branch['combinedTriangles'],'exact branch total triangles')
 eye=base.xyz(shot['eyeMm']);target=base.xyz(shot['targetMm']);f=(target-eye).normalized();right=f.cross(Vector((0,0,1))).normalized();up=right.cross(f).normalized();hh=36/(2*28);vv=hh*360/640
 def project(p):
  d=Vector(p)-eye;z=d.dot(f);need(z>.1,'actor vertex positive camera depth');return [320*(1+d.dot(right)/(hh*z)),180*(1-d.dot(up)/(vv*z))]
 def pixelhit(tree,role,x,y):
  d=f+right*((x+.5)/320-1)*hh+up*(1-(y+.5)/180)*vv;return old.actual_hit(tree,role,base,eye,d)
 def dense(group,actorId,owner=None):
  ps=[project(o.matrix_world@v.co)for o in group for v in o.data.vertices];lo=[min(q[k]for q in ps)for k in (0,1)];hi=[max(q[k]for q in ps)for k in(0,1)]
  need(lo[0]>0 and lo[1]>0 and hi[0]<640 and hi[1]<360,'full actor projected source image')
  pixels=[];roles={}
  for y in range(math.floor(lo[1]),math.ceil(hi[1])+1):
   for x in range(math.floor(lo[0]),math.ceil(hi[0])+1):
    g=pixelhit(post,postRole,x,y)
    if g and g['role'].get('actorId')==actorId:
     if owner:
      prev=pixelhit(pre,preRole,x,y);need(prev and prev['role']['sourceId']==owner,'visible actor pixel replaces only own source cabinet '+actorId+' '+str((x,y,prev)))
      k=g['role']['object'];roles[k]=roles.get(k,0)+1
     pixels.append([x,y])
  return {'actorId':actorId,'bboxPx':[lo,hi],'firstHitPixels':pixels,'count':len(pixels)},roles
 oldMasks=[]
 for o,p in zip(oldActors,prior['canDirectFirstHitMasks']):
  mask,_=dense([o],p['actorId']);need(mask==p,'exact dense first-hit mask all old existing actors '+p['actorId']);oldMasks.append(mask)
 focal=[];denseMasks=[]
 for q in spec:
  group=[o for o in new if o['cgReferenceId']==q['id']];rays=[]
  for z in q['camera']['rays']:
   g=old.actual_hit(post,postRole,base,eye,base.xyz(z['aimMmFL'])-eye);exp=z['actualFirstHit'];need(g and g['role'].get('actorId')==q['id'] and same(g['pointMmFL'],exp['planMmFL'])and abs(g['distanceMm']-exp['distanceMm'])<=.02,'all five actual raw focal actor rays exact '+q['id']);rays.append(g)
  focal.append({'id':q['id'],'rays':rays})
  m,roleCounts=dense(group,q['id'],q['owner']);need(m['count']>=30,'prior exact actor visibility minimum30 '+q['id'])
  if not canBranch:need(set(roleCounts)==set(o.name for o in group),'both PET body and cap visible geometric first hits '+q['id'])
  m['firstHitObjectCounts']=roleCounts;denseMasks.append(m)
 r['oldEightDenseMasksExact']=True;r['newActorFocalRays']=focal;r['newActorDenseMasks']=denseMasks
 need(len(set(tuple(x)for m in denseMasks for x in m['firstHitPixels']))==sum(m['count']for m in denseMasks),'new masks nonoverlap')
 need(not set(tuple(x)for m in denseMasks for x in m['firstHitPixels'])&set(tuple(x)for m in oldMasks for x in m['firstHitPixels']),'old/new masks nonoverlap')
 # Camera geometry probes on old eight baseline and new branch exactly preserved.
 cameraV2=obj(a.cameraV2,old.CAM_V2);ca=base.probes(shot,cameraV2['gates'],pre,preRole);cb=base.probes(shot,cameraV2['gates'],post,postRole);need(ca==cb and cb['pass'],'existing camera near/target witness exact')
 # Predeclared non-target masks from previous actual, no new actor overlap.
 controls=priorRender['fixedControls'];need(all(not any(tuple(s['pixelXY'])in set(tuple(x)for m in denseMasks for x in m['firstHitPixels'])for s in q['samples'])for q in controls),'prior actual controls no new mask overlap')
 need(base.digest(source)==frozenSource and base.digest(xfx)==frozenXfx and base.digest(oldActors)==frozenOld and old.extra_fingerprint(source+xfx)==frozenSourceSupplemental and old.extra_fingerprint(oldActors)==frozenOldSupplemental,'all pre-existing source/actor geometry material normals UV images exact')
 need([lightrow(o)for o in lights]==prior['oldLights'] and [proxyrow(o)for o in proxies]==prior['referenceLights']and len([o for o in scene.objects if o.type=='LIGHT'])==15,'prior actual illumination exact; no new light')
 need(vec(cam.matrix_world.translation)==prior['actualCamera']['locationM']and vec(cam.rotation_quaternion)==prior['actualCamera']['quaternionWXYZ']and cam.data.lens==shot['lensMm'],'prior actual camera pose exact')
 r.update({'branch':a.branch,'sourceFingerprint':frozenSource,'xfxFingerprint':frozenXfx,'oldActorFingerprint':frozenOld,'sourceSupplementalFingerprint':frozenSourceSupplemental,'oldActorSupplementalFingerprint':frozenOldSupplemental,'newActorFingerprint':base.digest(new),'newActorSupplementalFingerprint':old.extra_fingerprint(new),'sourceRawSha':prior['sourceRawSha'],'sourcePlanSha':PLAN,'priorMerchImportSha':OLD_IMPORT,'priorMerchRenderSha':OLD_RENDER,'combinedTriangles':n,'newDirectFirstHitCount':sum(m['count']for m in denseMasks),'priorOldDirectFirstHitCount':1976,'cameraProof':cb,'actualCamera':prior['actualCamera'],'oldLights':prior['oldLights'],'referenceLights':prior['referenceLights'],'settings':prior['settings'],'fixedControlsUnchanged':controls,'rendererAdmission':False,'nativeAdmission':False,'supportAdmission':False,'rendered':False})
 return scene,source,xfx,oldActors,new,base,old,prior,shot,lr,lights,proxies,cam,r
def parser():
 p=argparse.ArgumentParser()
 for k in ('raw','asset','actors','masks','prior','plan','nearest','base','importDriver','staticReceipt','xfxLightReceipt','xfxRender','merchManifest','can','canRaw','cameraV2','cameraV2Static','cameraV2Actual','out','priorMerchImport','priorMerchRender','expansion','pet','petRaw','merchDriver'):p.add_argument('--'+k,type=P,required=True)
 p.add_argument('--branch',choices=['B1-adjacent-can-rows','B2-upper-PET-six'],required=True);p.add_argument('--initialB2Hold',type=P);p.add_argument('--instrumentedB2Hold',type=P);return p
def main():
 a=parser().parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output')
 r={'terminal':'HOLD','scope':'independent actual CG-only merchandising branch import and geometry/visibility witness, no native stock/price/support/cooling/optical/installation or render certification','branch':a.branch}
 try:load_scene(a,r);r['terminal']='PASS_LOCALMART_MERCH_EXPANSION_V2_EXACT_FLOAT32_GEOMETRY_VISIBILITY_REFERENCE_ONLY'if a.branch=='B2-upper-PET-six'else 'PASS_LOCALMART_MERCH_EXPANSION_ACTUAL_GEOMETRY_VISIBILITY_REFERENCE_ONLY'
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
