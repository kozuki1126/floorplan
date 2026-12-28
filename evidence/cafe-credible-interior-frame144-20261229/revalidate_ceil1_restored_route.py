#!/usr/bin/env python3
"""Fresh 264-frame V3 source collision/finite framing reference only. No render/encoding."""
import argparse,collections,hashlib,importlib.util,inspect,json,math,sys
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
BASE48='8de6dd01650d761aa727d260fbaa6db205c41876d6f0c6508a3547681943a5e6';OLD48='8fd49147ba6ee31573f98fbaed7a0d22b7de7f6c452a7f377f1b7ba4217b8a01';SIDECAR='1c325791f08d82dbeec158993df0aa45e2cbec2a6859853bc0cd8cc4e04f2795';POSESET='d4e605ad44b842ae9af4fc62a5c88e060686c82fd25edd785ee75d93a9dded22';MATH='c91f3e31fcba6aaec51d03ff8409e9c59a0fe997b901d1393e086ba15a194bff';SOURCE='24f964bf7468d8e8e976bca9f2d189f0460e272942cccf5162a9ced342a08da7';PROJECTION='784a255b967f7cc27871bc226d1fb7e2b04e14add9f2084e71720b774648db2b';RAYS='8ef8cbb88a264bbab973bdf39032faf16181d1e8fee3c2c11599e866b75d83da';SAMPLES=[0,48,95,96,144,191,192,228,263];TABLES=['fixture-fictional-cafe-morning-light-seat1-t','fixture-fictional-cafe-morning-light-seat3-t'];SERVICES=['fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference'];DOOR='opening-fictional-cafe-morning-light-entry';HOLD='HOLD_INVERSE_WINDING_AND_LINE_RENDER_SEMANTICS';FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'audio':'none','video':'none'}
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def need(ok,why):
 if not ok:raise ValueError(why)
def exact(p,h):
 b=p.read_bytes();need(sha(b)==h,'input-sha:'+p.name);return b
def module(p):
 exact(p,BASE48);s=importlib.util.spec_from_file_location('exact_xfx3_static48_v2',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def frame_probe264(base,poses,bvh,role):
 MARGIN=base.MARGIN;NEAR=base.NEAR;DIRECTIONS=base.DIRECTIONS;hit_summary=base.hit_summary
 # Exact source-derived 24fps frames; additional independent finite ray/eye
 # diagnostics. Old continuous segment gate remains separate at 40Hz.
 near=0;counts=collections.Counter();samples=[];first_issues=[];shotstats={}
 for row in poses:
  pos=Vector(row['blenderEyeM']);f=Vector(row['blenderForward']).normalized();u=Vector(row['blenderUp']).normalized();r=f.cross(u).normalized();lens=row['lens'];hf=math.tan(math.radians(lens['horizontalFovDeg'])/2);vf=math.tan(math.radians(lens['verticalFovDeg'])/2)
  h=bvh.find_nearest(pos);eye=hit_summary(h,role)
  if eye is None or eye['distanceM']<MARGIN:
   counts['eye-margin']+=1
   if len(first_issues)<100:first_issues.append({'kind':'eye-margin','frame':row['index'],'hit':eye})
  bad=[]
  for x,y in DIRECTIONS:
   ray=(f+r*(x*hf)+u*(y*vf)).normalized();q=bvh.ray_cast(pos,ray,NEAR);near+=1
   if q[0]is not None:bad.append({'direction':[x,y],'hit':hit_summary(q,role)});counts['near-frustum-hit']+=1
  if bad and len(first_issues)<100:first_issues.append({'kind':'near-frustum-hit','frame':row['index'],'hits':bad})
  front=hit_summary(bvh.ray_cast(pos,f,100),role)
  shot=row['shotId'];st=shotstats.setdefault(shot,{'frames':0,'forwardRoleCounts':{},'minEyeM':None,'minForwardM':None,'maxForwardM':None,'targetBeforeAimCount':0,'noForwardHitCount':0})
  st['frames']+=1
  if eye is not None:st['minEyeM']=eye['distanceM']if st['minEyeM']is None else min(st['minEyeM'],eye['distanceM'])
  before_target=None
  if front:
   fm=front['distanceM'];st['minForwardM']=fm if st['minForwardM']is None else min(st['minForwardM'],fm);st['maxForwardM']=fm if st['maxForwardM']is None else max(st['maxForwardM'],fm)
   key=front['role']['role']+'|'+str(front['role']['sourceId']);st['forwardRoleCounts'][key]=st['forwardRoleCounts'].get(key,0)+1
   if row['aim']['kind']=='target':
    distance=(Vector(row['aim']['blenderTargetM'])-pos).length;before_target=fm<distance-1e-5
    if before_target:st['targetBeforeAimCount']+=1
  else:st['noForwardHitCount']+=1
  samples.append({'index':row['index'],'shotId':shot,'eyeMarginM':eye['distanceM']if eye else None,'firstForwardHit':front,'nearFrustumHitCount':len(bad),'firstSurfaceBeforeTarget':before_target})
 return {'frames':len(poses),'nearFrustumProbes':near,'issues':dict(counts),'firstIssues':first_issues,'shotSummary':shotstats,'selectedFrames':[samples[i]for i in [0,48,95,96,144,191,192,228,263]],'allFrameWitnesses':samples}

def actual_project(vertices,p):
 eye=Vector(p['blenderEyeM']);f=Vector(p['blenderForward']).normalized();u=Vector(p['blenderUp']).normalized();r=f.cross(u).normalized();hf=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(p['lens']['verticalFovDeg'])/2);xy=[]
 for v in vertices:
  d=v-eye;z=d.dot(f);need(z>p['lens']['nearClipM'],'target-vertex-behind-camera');xy.append((.5+.5*d.dot(r)/(z*hf),.5-.5*d.dot(u)/(z*vf)))
 return [[min(x[0]for x in xy),min(x[1]for x in xy)],[max(x[0]for x in xy),max(x[1]for x in xy)]]
def restored_bvh(a,g,base):
 p=Path(__file__).resolve().with_name("audit_ceil1_private_import.py")
 exact(p,"e13d0674e015245da4fd970c6cf96df09cbef11320d6b893e55c32888cfa7e73")
 spec=importlib.util.spec_from_file_location("exact_ceil1_private_import",p);audit=importlib.util.module_from_spec(spec);spec.loader.exec_module(audit)
 original=exact(a.scene,g.SCENE);j,buf=audit.raw.decode(original)
 private=exact(a.private_scene,a.expected_private_sha);regen,rawproof=audit.raw.build(original)
 need(regen==private and rawproof["allDirectedAttributesAndMaterialsExact"] and rawproof["rawLineSegments"]==36,"private-raw-lineage")
 prior=json.loads(exact(a.directed_import_receipt,a.expected_import_receipt_sha));need(prior["terminal"]=="CEIL1_DIRECTED_IMPORT_GEOMETRY_PASS_ONLY" and prior["rawSourceSha256"]==g.SCENE and prior["privateDerivativeSha256"]==a.expected_private_sha and prior["A"]==191222 and prior["B"]==191286 and prior["restoredFaces"]==64 and prior["lineSegments"]==36,"directed-import-receipt")
 actual=audit.imported(a.private_scene,j);refs={x["node"]:x for x in prior["rows"]};lines={x["node"]:x for x in prior["lineRows"]}
 need(set(actual)==set(refs)|set(lines),"directed-node-roster")
 for i,x in actual.items():
  if i in lines:
   need(audit.digest(x["edges"])==lines[i]["B"]==lines[i]["rawEndpointSha256"] and x["materialSource"]==lines[i]["materialSource"],"line-recheck")
  else:
   need(audit.digest(x["faces"])==refs[i]["B"] and audit.digest(x["positions"])==refs[i]["rawDirectedPosition"] and x["materialSource"]==refs[i]["materialSource"],"directed-recheck")
 del actual
 imported=list(bpy.context.scene.objects);verts=[];tris=[];tri_role=[];roles=[]
 for obj in imported:
  if obj.type!="MESH":continue
  need(not obj.hide_render,"hidden-source");mesh=obj.data;mesh.calc_loop_triangles();idx=len(roles);roles.append(base.object_role(obj));start=len(verts)
  verts.extend(tuple(obj.matrix_world@v.co)for v in mesh.vertices)
  for tri in mesh.loop_triangles:tris.append(tuple(start+i for i in tri.vertices));tri_role.append(idx)
 bvh=BVHTree.FromPolygons(verts,tris,all_triangles=True)
 def role(i):return roles[tri_role[i]]if i is not None and 0<=i<len(tri_role)else None
 return bvh,role,len(tris),len(roles),imported
def static_gate(a,g):
 c,base,continuous,doc,old_plan,old_pose,lineage,refs=g.inputs(a);old=json.loads(exact(a.old48_static,OLD48));need(old['terminal']=='XFX3_CURRENT48_STATIC_COLLISION_V2_PASS_ONLY' and old['source']['sidecarSha256']==g.SIDECAR and old['source']['sceneSha256']==g.SCENE and old['visualFidelity']==HOLD,'old48-separate-reference')
 # Fresh camera recipe, not replacement of old48 or old312 identity.
 side=exact(a.cinematic_sidecar,SIDECAR);plan=json.loads(side);source=json.loads(exact(a.cinematic_source_receipt,SOURCE));need(source['terminal']=='SOURCE_ONLY_XFX3_CINEMATIC_11S_CURRENT_NOT_ADMITTED' and source['newSidecarSha256']==SIDECAR and source['pins']['scene']==g.SCENE and source['plannedFrames']==264 and source['oldFrozen312Stale']is True,'new-plan-source')
 poses=c.audit(exact(a.native,g.NATIVE),exact(a.canonical,g.CANON),side,g.NATIVE,g.CANON,SIDECAR);need(canonical(poses)==canonical(json.loads(exact(a.cinematic_math,MATH))) and poses['poseSetSha256']==POSESET and poses['identity']['frameCount']==264,'new-camera-math')
 frames=poses['frames'];need(len(frames)==264 and frames[0]['transitionAtFirstFrame']=={'kind':'start'} and frames[96]['transitionAtFirstFrame']=={'kind':'hard-cut','reason':'closed-door-reference','openingId':DOOR} and frames[192]['transitionAtFirstFrame']=={'kind':'hard-cut','reason':'editorial'} and [r['index']for r in frames if r['firstFrameOfShot']]==[0,96,192],'explicit-hard-cuts')
 projection=json.loads(exact(a.raw_projection,PROJECTION));rawrays=json.loads(exact(a.raw_rays,RAYS));need(projection['sceneSha256']==rawrays['sourceSceneSha256']==g.SCENE and projection['poseReceiptSha256']==rawrays['poseReceiptSha256']==MATH and projection['sampleFrames']==SAMPLES and len(rawrays['rows'])==12,'source-framing-proofs')
 # Actual full independent import and immutable face/line lineage. 36 line
 # segments are not triangle surfaces and may differ in rendered semantics.
 bvh,role,triangles,mesh_objects,imported=restored_bvh(a,g,base);fp=base.digest(imported);need(triangles==191286 and mesh_objects==1086,'fresh-restored-import-lineage')
 all_vertices=[];groups={};seen=set();lines=[];triangle_meshes=0;leaf=[]
 for o in imported:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();n=len(o.data.loop_triangles);r=base.object_role(o);props=r['sourceProps'];id=r['sourceId']
  if props.get('importedAssetVerifiedSha256'):seen.add(id)
  if not n:lines.append({'object':o.name,'edges':len(o.data.edges),'sourceRole':r});continue
  triangle_meshes+=1;vv=[o.matrix_world@v.co for v in o.data.vertices];all_vertices.extend(vv)
  if id:groups.setdefault(id,[]).extend(vv)
  if props.get('facadeRole')in ('signage-glyph','signage-glyph-return','sign-band','sign-reveal'):groups.setdefault('source-signage',[]).extend(vv)
  if id==DOOR and props.get('openingDoorLeaf')is True:leaf.append(r)
 need(triangle_meshes==1083 and sorted(x['edges']for x in lines)==[12,12,12] and seen=={f['id']for f in doc['fixtures']} and len(seen)==34 and len(leaf)==2 and {r['sourceProps']['leafIndex']for r in leaf}=={0,1},'source-roster')
 need(all(k in groups for k in TABLES+SERVICES+['source-signage']),'framing-role-roster');groups['all-source-mesh-envelope']=all_vertices
 # Exact inherited per-frame camera checks, summary indices alone adapted.
 old_func=inspect.getsource(g.frame_probe48);expected=old_func.replace('def frame_probe48(base,poses,bvh,role):','def frame_probe264(base,poses,bvh,role):').replace('[0,23,24,25,47]','[0,48,95,96,144,191,192,228,263]');need(inspect.getsource(frame_probe264)==expected,'frame-probe-only-summary-delta')
 fr=frame_probe264(base,frames,bvh,role);coords,elev=c.native_context(doc,plan);cont=continuous.sampled_40hz(c,doc,plan,coords,elev,bvh,role,base)
 # Actual source projected bounds at the nine authored comparison frames;
 # do not count partially cropped foreground tables as fully visible.
 proj=[];bad=[]
 for row in projection['rows']:
  i=row['frame'];targets=['all-source-mesh-envelope','source-signage']if i<96 else TABLES if i<192 else SERVICES
  for k in targets:
   raw=row['sourceVertexProjection'][k];need(raw['allInside']is True and raw['inViewFraction']==1.0,'raw-target-framing')
   box=actual_project(groups[k],frames[i]);delta=max(abs(x-y)for u,v in zip(box,raw['bboxNormalized'])for x,y in zip(u,v));all_inside=all(0<=x<=1 for pair in box for x in pair);w=box[1][0]-box[0][0];width_ok=(.70<=w<=.90)if k=='all-source-mesh-envelope' else (.20<=w<=.35)if k in SERVICES else True
   z={'frame':i,'target':k,'actualProjectedBoundsNormalized':box,'rawProjectedBoundsNormalized':raw['bboxNormalized'],'maxAbsNormalizedDrift':delta,'allInside':all_inside,'widthFraction':w,'widthGate':width_ok,'scope':'projected source geometry, not pixel visibility'};proj.append(z)
   if delta>1e-5 or not all_inside or not width_ok:bad.append({'kind':'projected-target','frame':i,'target':k})
 # Actual double-sided surface first-hit recomputation at exactly the 60
 # original raw finite sample points, all fixed before import. Raw-to-actual
 # hit position/distance drift bound uses prior XFX3 source-role EPS 2e-5 m.
 hits=[]
 for row in rawrays['rows']:
  i=row['frame'];p=frames[i];need(row['targetId']in (TABLES if 96<=i<192 else SERVICES) and len(row['samples'])==5 and row['targetFirstHitCount']==5,'raw-target-ray-roster');eye=Vector(p['blenderEyeM'])
  for sample in row['samples']:
   q=Vector(sample['sourcePointM']);d=q-eye;rawhit=sample['firstHit'];need(sample['inFrame']and sample['targetFirstHit']and rawhit['sourceId']==row['targetId'],'raw-ray-admission');h=base.hit_summary(bvh.ray_cast(eye,d.normalized(),d.length+.03),role);deltaD=abs(h['distanceM']-rawhit['distanceM'])if h else None;deltaP=(Vector(h['pointM'])-Vector(rawhit['pointM'])).length if h else None;ok=bool(h and h['role']['sourceId']==row['targetId'] and deltaD<=2e-5 and deltaP<=2e-5);hits.append({'frame':i,'targetId':row['targetId'],'sourcePointM':sample['sourcePointM'],'rawFirstHit':rawhit,'actualFirstHit':h,'distanceDriftM':deltaD,'pointDriftM':deltaP,'ok':ok});
   if not ok:bad.append({'kind':'finite-target-ray','frame':i,'target':row['targetId']})
 need(len(hits)==60 and len(proj)==18,'framing-witness-count')
 doors=[]
 for x in (.15,.95):
  h=base.hit_summary(bvh.ray_cast(Vector((x,-6.15,1.62)),Vector((0,1,0)),.8),role);doors.append({'originM':[x,-6.15,1.62],'hit':h})
 doorok=all(x['hit']and x['hit']['role']['sourceId']==DOOR and x['hit']['role']['sourceProps'].get('openingDoorLeaf')is True for x in doors)and {x['hit']['role']['sourceProps']['leafIndex']for x in doors}=={0,1};need(base.digest(imported)==fp and g.hashfile(a.scene)==g.SCENE,'source-mutated');g.inputs(a);exact(a.cinematic_sidecar,SIDECAR);exact(a.cinematic_math,MATH)
 # Independent old A comparison; existing thresholds unchanged.
 hist=json.loads(exact(a.prior264_static,"5142d1e470f6c4be168580bb4b8a45c43f80709b5d397820c0385f4d6e39c645"))
 need(hist["terminal"]=="XFX3_CINEMATIC264_STATIC_FRAMING_REFERENCE_PASS_ONLY" and hist["actualTriangleCount"]==191222 and hist["source"]["sceneSha256"]==g.SCENE,"prior264-A")
 oldframes=hist["frame24"]["allFrameWitnesses"];newframes=fr["allFrameWitnesses"];need(len(oldframes)==len(newframes)==264,"A/B-frame-count")
 deltas=[]
 for x,y in zip(oldframes,newframes):
  need(all(x[k]==y[k]for k in ("index","shotId","nearFrustumHitCount","firstSurfaceBeforeTarget")),"A/B-frame-source")
  deltas.append(abs(x["eyeMarginM"]-y["eyeMarginM"]))
  u,v=x["firstForwardHit"],y["firstForwardHit"];need((u is None)==(v is None),"A/B-hit-presence")
  if u:
   need(u["role"]==v["role"],"A/B-hit-source-role")
   deltas.extend([abs(u["distanceM"]-v["distanceM"]),math.dist(u["pointM"],v["pointM"])])
 deltas.extend(abs(hist["continuous40"][k]-cont[k])for k in ("minEyeM","maxSegmentM"))
 need(max(deltas)<=1e-5,"A/B-witness-drift")
 exact(a.private_scene,a.expected_private_sha);exact(a.directed_import_receipt,a.expected_import_receipt_sha)
 ok=fr['frames']==264 and fr['nearFrustumProbes']==1320 and not fr['issues']and cont['samples']==443 and cont['segments']==440 and cont['nearFrustumProbes']==2215 and cont['issueCount']==0 and doorok and not bad
 out={'terminal':'CEIL1_RESTORED_CINEMATIC264_STATIC_PASS_ONLY'if ok else 'HOLD_CEIL1_RESTORED_CINEMATIC264_STATIC','scope':'new current source camera BVH and finite 60 target surface rays + nine frame projected bounds; not all-pixel visibility, glass/backface rendering, physical circulation, electrical or visual quality admission','source':{'sceneSha256':g.SCENE,'nativeSha256':g.NATIVE,'canonicalSha256':g.CANON,'sidecarSha256':SIDECAR,'poseSetSha256':POSESET,'mathReceiptSha256':MATH,'sourceReceiptSha256':SOURCE,'rawProjectionSha256':PROJECTION,'rawRaysSha256':RAYS,'prior48StaticSeparateSha256':OLD48,'modeAwareLineageSha256':g.LINEAGE,'prior48DriverSha256':BASE48},'driverSha256':g.hashfile(Path(__file__)),'blenderVersion':bpy.app.version_string,'blenderBinarySha256':g.BINARY,'importedFingerprint':fp,'privateDerivativeSha256':a.expected_private_sha,'directedImportReceiptSha256':a.expected_import_receipt_sha,'maxABWitnessDeltaM':max(deltas),'ABWitnessCapM':1e-5,'continuousWitnessShaExact':cont['witnessSha256']==hist['continuous40']['witnessSha256'],'visualFidelity':'HOLD_LINE_RENDER_SEMANTICS_AND_WHOLE_QUALITY; directed triangles restored only; prior HOLD retained','rawTriangleCount':191286,'actualTriangleCount':triangles,'lineMeshCount':len(lines),'lineEdges':lines,'fixtureCount':len(seen),'thresholds':{'sampleMarginM':.23,'nearFrustumM':.35,'maxSegmentM':.05,'targetRayRawActualDriftM':2e-5,'projectionNormalizedDrift':1e-5},'frame24':fr,'continuous40':cont,'actualProjectedBounds':proj,'actualFiniteTargetRays':hits,'framingIssues':bad,'closedDoor':{'leafObjects':leaf,'rays':doors,'actualClosedLeafGate':doorok,'hardCutAtFrame96':True,'editorialCutAt192':True,'crossCutInterpolatedSegments':0},**FLAGS};return out,base,imported,poses

def main():
 raw=sys.argv[sys.argv.index('--')+1:];need('--prior48-gate'in raw,'prior48-gate');g=module(Path(raw[raw.index('--prior48-gate')+1]));p=argparse.ArgumentParser();p.add_argument('--prior48-gate',type=Path,required=True);g.add_args(p)
 for k in ('old48-static','cinematic-sidecar','cinematic-math','cinematic-source-receipt','raw-projection','raw-rays','out'):p.add_argument('--'+k,type=Path,required=True)
 for k in ("private-scene","directed-import-receipt","prior264-static"):p.add_argument("--"+k,type=Path,required=True)
 p.add_argument("--expected-private-sha",required=True);p.add_argument("--expected-import-receipt-sha",required=True)
 a=p.parse_args(raw);need(not a.out.exists()and not a.out.is_symlink(),'fresh-output')
 try:out,*_=static_gate(a,g)
 except Exception as e:out={'terminal':'HOLD_XFX3_CINEMATIC264_STATIC_INPUT_OR_GEOMETRY','issue':str(e),'visualFidelity':HOLD,**FLAGS}
 with a.out.open('x',encoding='utf8')as f:json.dump(out,f,indent=2,ensure_ascii=False,allow_nan=False);f.write('\n')
 print(out['terminal']);return 0 if out['terminal']=='CEIL1_RESTORED_CINEMATIC264_STATIC_PASS_ONLY'else 2

if __name__=='__main__':raise SystemExit(main())
