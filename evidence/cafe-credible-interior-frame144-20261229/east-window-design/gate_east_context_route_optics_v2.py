#!/usr/bin/env python3
"""Actual new East Court source import/context/route/straight aperture optics preflight, NO render."""
import argparse,collections,hashlib,importlib.util,json,math,struct,sys
from pathlib import Path
sys.dont_write_bytecode=True
import bpy,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from io_scene_gltf2.blender.imp.node import BlenderNode
P=Path
BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
RAW='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30'
PRIVATE='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'
IMPORT_SHA='8828628be834d462b9e3ac809442495f100315b0845dbfdd96225fb7707420bd'
NATIVE='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
CANON='b480b2f91876006363c8f63d7dba8a4609c5b667fcc5d5ad8ba26cd94f66da3a'
SIDE='26b5ccd490472162aa82f595dc62570b3de95455e0730266c925025531dd40b0'
BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
CONT='f739fed2386b8047232cc97e0990d34eece63965dd828f629c8686f9b067bbf3'
FRAME_METHOD='2139598adeb5156f86aedede707523cb6aa50fc1d12518e72fcd0abdfcbf35a4'
IMPORT_METHOD='c9a518df450646fe769df154f336d3fa95db7499f3ceede683e65f400d8affe9'
CONTEXT_METHOD='a41e16711397a02e16f0b4b010a20dacefd30259091dd583295b45653ea780ff'
PRECISION_METHOD='812a3d56586f620074688d28dd77dd5868f33c69ed602a412363c95be7721226'
PRECISION_RECEIPT='e8da3d54d39f635dffed484c109cfc06fcd43f1bb1ca87d9cc1882f22ac26ed1'
PRECISION_DIAGNOSTIC='f6236233dcca1f42c50c7b69fa9c6841d700c44d99878f516f36c7b6fd8e60fd'
ORIGINAL_V1_HOLD='b547f23c4d420584a2c0dbe9e5ee1491a525ed93ab16ebf668a5b4c711f720c9'
OLD_MATH='c91f3e31fcba6aaec51d03ff8409e9c59a0fe997b901d1393e086ba15a194bff'
TARGET_RAYS='8ef8cbb88a264bbab973bdf39032faf16181d1e8fee3c2c11599e866b75d83da'
OLD_IMG='fed1dde8b148274424d4aaac1c268cdc010cf7652965454fe1d908d81bb41919'
OPENING_RECEIPT='cde8e124a204d3e2b7bfd9066a9d42383f533d185449331edd65d8c41cdf9576'
APERTURE_RECEIPT='85e97c6ad733fab95b7dd2dc67762b08301f9c3a6be1eb13e1aa0dc7e3fa571e'
NONTARGET_RECEIPT='a7dca81030f71e9fda46516251d2b4a217f4f1054fcbe7cf1bb7dc6d06a2f812'
PINS={'walkthrough_camera_math_v1.py':'276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386','walkthrough_package_preflight_v1.py':'d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892','walkthrough_frame_ledger_v1.py':'32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'}
IDS=[f'opening-fictional-cafe-east-court-v1-fixed-{i:02}'for i in range(1,7)]
DOOR='opening-fictional-cafe-morning-light-entry';TABLES=['fixture-fictional-cafe-morning-light-seat1-t','fixture-fictional-cafe-morning-light-seat3-t']
SERVICES=['fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference'];SAMPLES=[0,48,95,96,144,191,192,228,263]
FLAGS={'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'qualityAdmission':False,'opticalTransmissionAdmission':False,'audio':'none','video':'none'}
def sha(b):return hashlib.sha256(b).hexdigest()
def canon(v):return json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 x=Path(p).read_bytes();need(sha(x)==h,'pin '+str(p));return x
def module(p,h):
 exact(p,h);spec=importlib.util.spec_from_file_location('exact_'+p.stem,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def jd(p,h):return json.loads(exact(p,h))
def raw_groups(j,buf,adapter):
 ns=j['nodes'];parents={ch:i for i,n in enumerate(ns)for ch in n.get('children',[])};wm={};groups={};allv=[]
 def world(i):
  if i not in wm:
   n=ns[i];need(not any(k in n for k in ('translation','rotation','scale')),'matrix only');m=np.array(n.get('matrix',np.eye(4).flatten())).reshape(4,4).T;wm[i]=world(parents[i])@m if i in parents else m
  return wm[i]
 def prop(i,k):
  while True:
   e=ns[i].get('extras',{})
   if k in e:return e[k]
   if i not in parents:return None
   i=parents[i]
 cache={}
 for i,n in enumerate(ns):
  if 'mesh'not in n:continue
  m=n['mesh']
  if m not in cache:
   pts=[]
   for p in j['meshes'][m]['primitives']:
    if p.get('mode',4)==1:continue
    need(p.get('mode',4)==4,'triangle mode')
    pts.extend(struct.unpack('<3f',v)for v in adapter.entries(j,buf,p['attributes']['POSITION']))
   cache[m]=np.array(pts,dtype=np.float64)
  p=cache[m]
  if not len(p):continue
  q=(world(i)@np.c_[p,np.ones(len(p))].T).T[:,:3];q=q[:,[0,2,1]];q[:,1]*=-1;allv.append(q)
  id=prop(i,'selectableId')or prop(i,'sourceOpeningId')or prop(i,'sourceWallId')
  if id:groups.setdefault(id,[]).append(q)
  if prop(i,'facadeRole')in ('signage-glyph','signage-glyph-return','sign-band','sign-reveal'):groups.setdefault('source-signage',[]).append(q)
 groups={k:np.concatenate(v,axis=0)for k,v in groups.items()};groups['all-source-mesh-envelope']=np.concatenate(allv,axis=0);return groups
def raw_project(v,p):
 eye=np.array(p['blenderEyeM']);f=np.array(p['blenderForward']);u=np.array(p['blenderUp']);r=np.cross(f,u);d=v-eye;z=d@f
 need(np.min(z)>p['lens']['nearClipM'],'raw target behind camera')
 hf=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
 xy=np.column_stack((.5+.5*(d@r)/(z*hf),.5-.5*(d@u)/(z*vf)));return [xy.min(0).tolist(),xy.max(0).tolist()]
def bbox(obj):
 q=np.array([tuple(obj.matrix_world@v.co)for v in obj.data.vertices]);q=q[:,[0,2,1]];q[:,2]*=-1;return q.min(0),q.max(0)
def material_probe(imported,base,opening):
 pane={};controls=[]
 for row in opening['b']['east']:
  id=row['id'];want=row['pane'];ls=[]
  for o in imported:
   if o.type!='MESH' or base.object_role(o)['sourceId']!=id:continue
   lo,hi=bbox(o)
   if np.max(np.abs(lo-np.array(want['min'])))<=1e-6 and np.max(np.abs(hi-np.array(want['max'])))<=1e-6:ls.append(o)
  need(len(ls)==1,'actual pane world bounds '+id);o=ls[0];need(len(o.material_slots)==1 and len(o.data.polygons)==12,'actual pane primitive')
  m=o.material_slots[0].material;need(m is not None and m.use_nodes,'actual native pane material nodes');n=[x for x in m.node_tree.nodes if x.bl_idname=='ShaderNodeBsdfPrincipled'];need(len(n)==1,'native glass Principled')
  p=n[0];tr=p.inputs.get('Transmission Weight');al=p.inputs.get('Alpha')
  need(tr is not None and al is not None,'transmission and alpha input')
  rawtr=want['material']['extensions']['KHR_materials_transmission']['transmissionFactor'];rawal=want['material']['pbrMetallicRoughness']['baseColorFactor'][3]
  check=not tr.is_linked and not al.is_linked and abs(tr.default_value-rawtr)<=1e-6 and abs(al.default_value-rawal)<=1e-6
  controls.append({'openingId':id,'object':o.name,'materialName':m.name,'rawTransmission':rawtr,'rawAlpha':rawal,'actualTransmission':float(tr.default_value),'actualAlpha':float(al.default_value),'linked':{'transmission':tr.is_linked,'alpha':al.is_linked},'actualDirectInputsMatch':bool(check),'surfaceMethod':str(getattr(m,'surface_render_method','unknown')),'nodeTypes':[x.bl_idname for x in m.node_tree.nodes]})
  pane[o.name]=id
 return pane,controls
def geometry(objects,base,pane):
 vertices=[];tris=[];roles=[];maptri=[]
 for o in objects:
  if o.type!='MESH':continue
  need(not o.hide_render,'hidden source')
  o.data.calc_loop_triangles();r=base.object_role(o)
  if o.get('presentationContextOnly')is True:r={'object':o.name,'ancestorNames':[o.name],'sourceProps':{'presentationContextOnly':True,'sourceRole':o['sourceRole'],'contextClassification':o['contextClassification']},'role':'fictional-context','sourceId':o['sourceRole']}
  if o.name in pane:r={**r,'nativePaneSourceId':pane[o.name]}
  idx=len(roles);roles.append(r);start=len(vertices);vertices.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices)
  for tri in o.data.loop_triangles:tris.append(tuple(start+k for k in tri.vertices));maptri.append(idx)
 tree=BVHTree.FromPolygons(vertices,tris,all_triangles=True)
 def role(i):return roles[maptri[i]]if i is not None and 0<=i<len(maptri)else None
 return tree,role,len(tris),len(roles)
def optics(p,old_img,siteB,roleB,base,pane):
 # Predeclared 12 historical 3x3 coordinates, camera pose rows are independently new-pinned and exact old framing.
 eye=Vector(p['blenderEyeM']);f=Vector(p['blenderForward']).normalized();u=Vector(p['blenderUp']).normalized();r=f.cross(u).normalized()
 hf=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
 patches=[];qual=[]
 for row in old_img['native1280SourceMasks']['window-control']:
  x,y=row['pixelXY'];samples=[]
  for yy in range(y-1,y+2):
   for xx in range(x-1,x+2):
    ray=(f+r*((xx+.5)/640-1)*hf+u*(1-(yy+.5)/360)*vf).normalized()
    h=base.hit_summary(siteB.ray_cast(eye,ray,100),roleB)
    id=h['role'].get('nativePaneSourceId')if h else None;second=None;third=None
    if id in IDS:
     pt=Vector(h['pointM']);h2=base.hit_summary(siteB.ray_cast(pt+ray*2e-5,ray,100-h['distanceM']),roleB);second=h2
     if h2 and h2['role'].get('nativePaneSourceId')==id and h2['distanceM']>2e-5:
      pt2=Vector(h2['pointM']);third=base.hit_summary(siteB.ray_cast(pt2+ray*2e-5,ray,100-h['distanceM']-h2['distanceM']),roleB)
    role=third['role']['sourceId']if third and third['role']['role']=='fictional-context'and third['role']['sourceProps']['contextClassification']=='new-court'else None
    samples.append({'pixel':[xx,yy],'first':h,'exit':second,'next':third,'nativePaneId':id,'firstNewCourtRole':role})
  good=all(s['nativePaneId']in IDS and s['firstNewCourtRole']in ('court-east-low-wall-v1','court-east-screen-v1')for s in samples)and len({(s['nativePaneId'],s['firstNewCourtRole'])for s in samples})==1
  patches.append({'center':[x,y],'samples':samples,'completeQualified':good})
  if good:qual.append({'center':[x,y],'pane':samples[0]['nativePaneId'],'contextRole':samples[0]['firstNewCourtRole']})
 need(len(patches)==12 and sum(len(x['samples'])for x in patches)==108,'fixed old control coordinate roster')
 return {'scope':'actual imported finite straight surface continuation, not physical refracted/transmitted light or image visibility','patches':patches,'qualified':qual,'qualifiedPaneIds':sorted({q['pane']for q in qual}),'qualifiedNewContextRoles':sorted({q['contextRole']for q in qual}),'pass':len({q['pane']for q in qual})>=2 and len({q['contextRole']for q in qual})>=2}
def main():
 ap=argparse.ArgumentParser()
 for k in ('scripts-root','native','canonical','sidecar','raw','private','import-receipt','import-method','context-method','geometry-helper','continuous-helper','frame-helper','site3','site3-actual','court-source','opening-receipt','aperture-receipt','nontarget-receipt','old-math','old-target-rays','old-frame144','precision-method','precision-receipt','precision-diagnostic','original-v1-hold','out'):ap.add_argument('--'+k,type=P,required=True)
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists()and not a.out.is_symlink(),'fresh result');r={'terminal':'HOLD_EAST_COURT_COMBINED_PREFLIGHT_V2','scope':'independent actual scene route/context and straight ray optics preflight, no render, original V1 HOLD retained',**FLAGS};restore=None;original_fp=None
 try:
  need(bpy.app.version_string=='4.3.2'and sha(P(bpy.app.binary_path).read_bytes())==BINARY,'Blender binary')
  for f,h in PINS.items():exact(a.scripts_root/f,h)
  sys.path.insert(0,str(a.scripts_root));import walkthrough_camera_math_v1 as c
  base=module(a.geometry_helper,BASE);continuous=module(a.continuous_helper,CONT);methods=module(a.frame_helper,FRAME_METHOD);audit=module(a.import_method,IMPORT_METHOD);ctx=module(a.context_method,CONTEXT_METHOD)
  need(base.MARGIN==continuous.MARGIN==.23 and base.NEAR==continuous.NEAR==.35 and continuous.STEP==.05,'prior method thresholds exact')
  nr=exact(a.native,NATIVE);cr=exact(a.canonical,CANON);sr=exact(a.sidecar,SIDE);doc=json.loads(nr);plan=json.loads(sr)
  poses=c.audit(nr,cr,sr,NATIVE,CANON,SIDE);old=jd(a.old_math,OLD_MATH);frames=poses['frames']
  need(frames==old['frames']and poses['poseSetSha256']!=old['poseSetSha256']and poses['identity']['source']['projectId']=='fictional-cafe-morning-light-east-court-v1','fresh new source pose identity and unchanged pose geometry')
  need(len(frames)==264 and [q['index']for q in frames if q['firstFrameOfShot']]==[0,96,192] and frames[96]['transitionAtFirstFrame']=={'kind':'hard-cut','reason':'closed-door-reference','openingId':DOOR}and frames[192]['transitionAtFirstFrame']=={'kind':'hard-cut','reason':'editorial'},'hard-cut source')
  r['cameraSource']={'sidecarSha':SIDE,'poseSetSha256':poses['poseSetSha256'],'framesSha256':poses['framesSha256'],'oldPoseRowsExact':True,'newSource':poses['identity']['source']}
  raw=exact(a.raw,RAW);private=exact(a.private,PRIVATE);j,buf=audit.raw.decode(raw);d,proof=audit.raw.build(raw);need(d==private and proof['allDirectedAttributesAndMaterialsExact'],'private exact')
  ir=jd(a.import_receipt,IMPORT_SHA);need(ir['terminal']=='EAST_COURT_DIRECTED_IMPORT_GEOMETRY_PASS_ONLY'and ir['rawSourceSha256']==RAW and ir['privateDerivativeSha256']==PRIVATE and ir['B']==189990 and ir['restoredFaces']==64,'actual import receipt')
  o=jd(a.opening_receipt,OPENING_RECEIPT);ar=jd(a.aperture_receipt,APERTURE_RECEIPT);nt=jd(a.nontarget_receipt,NONTARGET_RECEIPT)
  need(o['terminal']=='EAST_COURT_RAW_OPENING_GEOMETRY_ONLY'and o['b']['glbSha']==RAW and o['newSixOwnedNativePanes']and ar['terminal']=='EAST_COURT_FINITE_APERTURE_RAY_GEOMETRY_ONLY'and ar['sourceGlbSha256']==RAW and len(ar['positive54'])==54 and len(ar['negative17'])==17 and nt['terminal']=='EAST_COURT_FIXTURE_CEILING_RAW_NON_TARGET_PASS_ONLY'and nt['bSha']==RAW and len(nt['exact35Subtrees'])==35,'actual source controls')
  original=BlenderNode.create_object;mapping={}
  def capture(g,vnode_id):
   obj=original(g,vnode_id)
   if isinstance(vnode_id,int):need(vnode_id not in mapping,'duplicate importer source node');mapping[vnode_id]=obj
   return obj
  BlenderNode.create_object=staticmethod(capture)
  try:actual=audit.imported(a.private,j)
  finally:BlenderNode.create_object=staticmethod(original)
  refs={x['node']:x for x in ir['rows']};lines={x['node']:x for x in ir['lineRows']};need(set(actual)==set(refs)|set(lines),'import exact roster')
  for i,x in actual.items():
   if i in lines:need(audit.digest(x['edges'])==lines[i]['B']==lines[i]['rawEndpointSha256']and x['materialSource']==lines[i]['materialSource'],'line exact')
   else:need(audit.digest(x['faces'])==refs[i]['B']and audit.digest(x['positions'])==refs[i]['rawDirectedPosition']and x['materialSource']==refs[i]['materialSource'],'actual directed exact')
  del actual;imported=list(bpy.context.scene.objects);original_fp=base.digest(imported)
  oldhold=jd(a.original_v1_hold,ORIGINAL_V1_HOLD);need(oldhold['terminal']=='HOLD_EAST_COURT_COMBINED_PREFLIGHT'and oldhold['error']=='actual pane world bounds opening-fictional-cafe-east-court-v1-fixed-04','original V1 HOLD retained')
  precision=module(a.precision_method,PRECISION_METHOD);pr=jd(a.precision_receipt,PRECISION_RECEIPT);exact(a.precision_diagnostic,PRECISION_DIAGNOSTIC);need(pr['terminal']=='EAST_COURT_PRIVATE_PANE_PRECISION_A0_B_A1_PASS_ONLY'and pr['A1FullFingerprintExact'],'exact independent precision actual PASS')
  pc,restore=precision.apply(imported,base,j,buf,audit.raw,mapping,a.precision_diagnostic,a.opening_receipt);r['privatePanePrecision']=pc
  need(pc==pr['candidate']and restore is not None and original_fp==pc['originalSourceFingerprint'],'fresh exact same private correction independent actual repeat')
  fingerprint=base.digest(imported);need(fingerprint==pc['newEvaluatedFingerprint'],'corrected source fingerprint')
  need(not any(x.type in ('LIGHT','CAMERA')for x in imported),'no source light/camera invention')
  pane,mat=material_probe(imported,base,o);r['actualGlassMaterialReadback']=mat;need(len(pane)==6,'six actual panes')
  nativeB,roleN,ntcount,nobjects=geometry(imported,base,pane);need(ntcount==189990 and nobjects==978,'native B actual surface roster')
  oldsite,newsite,ctxr=ctx.realize(imported,base,a.site3,a.site3_actual,a.court_source);r['context']=ctxr
  siteA,roleA,ta,oa=geometry(imported+oldsite,base,pane);siteB,roleB,tb,ob=geometry(imported+oldsite+newsite,base,pane)
  need(ta==190080 and tb==190800 and oa==984 and ob==987,'actual context role counts')
  coords,elev=c.native_context(doc,plan)
  routes={}
  for name,tree,role in [('native-only',nativeB,roleN),('prior-site',siteA,roleA),('new-court',siteB,roleB)]:
   fr=methods.frame_probe264(base,frames,tree,role);ct=continuous.sampled_40hz(c,doc,plan,coords,elev,tree,role,base)
   ok=fr['frames']==264 and fr['nearFrustumProbes']==1320 and not fr['issues']and ct['samples']==443 and ct['segments']==440 and ct['nearFrustumProbes']==2215 and ct['issueCount']==0
   routes[name]={'frame24':fr,'continuous40':ct,'pass':ok}
  r['routes']=routes
  # Fresh B independent raw vertex projection and actual native-only (not context) source targets.
  rawg=raw_groups(j,buf,audit.raw);groups={};allv=[];seen=set();leaf=[]
  for obj in imported:
   if obj.type!='MESH':continue
   obj.data.calc_loop_triangles()
   if not obj.data.loop_triangles:continue
   rr=base.object_role(obj);vv=[obj.matrix_world@x.co for x in obj.data.vertices];allv.extend(vv);id=rr['sourceId']
   if rr['sourceProps'].get('importedAssetVerifiedSha256'):seen.add(id)
   if id:groups.setdefault(id,[]).extend(vv)
   if rr['sourceProps'].get('facadeRole')in ('signage-glyph','signage-glyph-return','sign-band','sign-reveal'):groups.setdefault('source-signage',[]).extend(vv)
   if id==DOOR and rr['sourceProps'].get('openingDoorLeaf')is True:leaf.append(rr)
  groups['all-source-mesh-envelope']=allv
  need(seen=={f['id']for f in doc['fixtures']}and len(seen)==34 and len(leaf)==2 and {x['sourceProps']['leafIndex']for x in leaf}=={0,1},'source fixture/door roster')
  projected=[]
  for i in SAMPLES:
   targets=['all-source-mesh-envelope','source-signage']if i<96 else TABLES if i<192 else SERVICES
   for id in targets:
    rawbox=raw_project(rawg[id],frames[i]);act=methods.actual_project(groups[id],frames[i]);delta=max(abs(x-y)for a,b in zip(rawbox,act)for x,y in zip(a,b));w=act[1][0]-act[0][0]
    ok=delta<=1e-5 and all(0<=q<=1 for p in act for q in p) and ((.70<=w<=.90)if id=='all-source-mesh-envelope'else(.20<=w<=.35)if id in SERVICES else True)
    projected.append({'frame':i,'target':id,'rawB':rawbox,'actualB':act,'delta':delta,'pass':ok})
  r['projected18']=projected
  targets=jd(a.old_target_rays,TARGET_RAYS);hits=[]
  for row in targets['rows']:
   i=row['frame'];eye=Vector(frames[i]['blenderEyeM'])
   for sample in row['samples']:
    q=Vector(sample['sourcePointM']);d=q-eye;rawhit=sample['firstHit'];need(sample['inFrame']and sample['targetFirstHit']and rawhit['sourceId']==row['targetId'],'fixed raw target witness')
    per={}
    for n,tree,role in [('native',nativeB,roleN),('new-court',siteB,roleB)]:
     h=base.hit_summary(tree.ray_cast(eye,d.normalized(),d.length+.03),role)
     per[n]={'hit':h,'pass':bool(h and h['role']['sourceId']==row['targetId']and abs(h['distanceM']-rawhit['distanceM'])<=2e-5 and (Vector(h['pointM'])-Vector(rawhit['pointM'])).length<=2e-5)}
    hits.append({'frame':i,'target':row['targetId'],'referencePoint':sample['sourcePointM'],'rawHistoricalTargetControl':rawhit,'actualNewSource':per})
  r['target60']=hits;doors=[]
  for x in (.15,.95):
   h=base.hit_summary(siteB.ray_cast(Vector((x,-6.15,1.62)),Vector((0,1,0)),.8),roleB);doors.append(h)
  doorok=all(h and h['role']['sourceId']==DOOR and h['role']['sourceProps'].get('openingDoorLeaf')is True for h in doors)and {h['role']['sourceProps']['leafIndex']for h in doors}=={0,1};r['closedDoor']={'hit':doors,'pass':doorok}
  opt=optics(frames[144],jd(a.old_frame144,OLD_IMG),siteB,roleB,base,pane);r['straightOpticsPreflight']=opt
  need(base.digest(imported)==fingerprint==ctxr['sourceFingerprint'] and base.digest(oldsite)==ctxr['oldContextFingerprint']and base.digest(newsite)==ctxr['newContextFingerprint'],'actual imported/context no mutation')
  need(not any(x.type in ('LIGHT','CAMERA')for x in bpy.context.scene.objects),'no added light or camera')
  exact(a.raw,RAW);exact(a.private,PRIVATE);exact(a.native,NATIVE);exact(a.sidecar,SIDE)
  r['gates']={'allRouteScopes':all(x['pass']for x in routes.values()),'projected18':len(projected)==18 and all(x['pass']for x in projected),'fixed60targetsNativeAndCombined':len(hits)==60 and all(all(q['pass']for q in x['actualNewSource'].values())for x in hits),'closedDoor':doorok,'nativeGlassActualRawInputs':all(x['actualDirectInputsMatch']for x in mat),'straightOpticalPreflight':opt['pass'],'sourceContextExact':True}
  r['terminal']='EAST_COURT_COMBINED_ROUTE_AND_STRAIGHT_OPTICS_PREFLIGHT_V2_ONLY'if all(r['gates'].values())else'HOLD_EAST_COURT_COMBINED_PREFLIGHT_V2'
 except Exception as e:r['error']=str(e)
 finally:
  if restore is not None:
   try:
    restore();need(base.digest(imported)==original_fp,'A1 rollback source exact');r['privatePanePrecisionA1FullFingerprintExact']=True
   except Exception as e:r['rollbackError']=str(e);r['terminal']='HOLD_EAST_COURT_COMBINED_PREFLIGHT_V2'
 with a.out.open('x')as f:json.dump(r,f,indent=2,ensure_ascii=False,allow_nan=False);f.write('\n')
 print(r['terminal']);return 0 if r['terminal']=='EAST_COURT_COMBINED_ROUTE_AND_STRAIGHT_OPTICS_PREFLIGHT_V2_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
