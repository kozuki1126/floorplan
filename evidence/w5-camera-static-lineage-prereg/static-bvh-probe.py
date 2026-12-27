#!/usr/bin/env python3
"""Blender import + BVHTree static geometry only; no camera objects, render, video or audio.
blender -b -t 1 --python-exit-code 23 --python script.py -- --arm W1|W5 ...
"""
import argparse,collections,hashlib,importlib.util,json,math,pathlib,struct,sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
W1='b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a'
W5='6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87'
NATIVE='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
CANON='540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098'
SIDECAR='5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5'
RAW='ee4bc13ae9d6b50a60a7fb0672c6869b7431007a33883d04d02ada3246f6d975'
W5REPORT='35cd1fdce7f9d9287f0f662883019608368745c6351ae584f030296f98684700'
PATH_SHA='d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c'
MATH_SHA='276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386'
PREFLIGHT_SHA='d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892'
LEDGER_SHA='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
POSE_SHA='c5a476416dea7b7e18318b65b546c2c7ee976ff10abfa284a9075cae75c7a982'
FRAMES_SHA='7b161b8397ccce2834ad442a638278602d82b5a1d75eff0bf9dbe40b84c1e5a8'
RETAINED_SIG='ea3ddc9c97927bd21fdafbd3f5887a3d19aa6a89ec9a165f3d1c633b9b859f24'
RADIUS=.20;MARGIN=.23;STEP=.05;NEAR=.35
DIRECTIONS=[(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]
def H(b):return hashlib.sha256(b).hexdigest()
def read(p,expected):
 b=p.read_bytes();need(H(b)==expected,'input SHA mismatch: '+p.name);return b
def need(v,msg):
 if not v:raise ValueError(msg)
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def vec(x):return [float(v)for v in x]
def object_role(o):
 # Imported custom extras/ancestor identity, not name-based inference of a
 # real material or body accessibility. Names retained for visual follow-up.
 chain=[];cur=o;props={}
 keys=['selectableType','selectableId','facadeRole','sourceOpeningId','sourceWallId','openingDoorLeaf','leafIndex','zoneId','presentationSurface','importedAssetVerifiedSha256']
 while cur is not None:
  chain.append(cur.name)
  for k in keys:
   if k in cur and k not in props:
    v=cur[k]
    if isinstance(v,(str,int,float,bool)):props[k]=v
  cur=cur.parent
 return {'object':o.name,'ancestorNames':chain,'sourceProps':props,'role':str(props.get('selectableType',props.get('facadeRole','unclassified'))),'sourceId':props.get('selectableId',props.get('sourceOpeningId',props.get('sourceWallId')))}
def digest(imported):
 # Same geometry/material imported fingerprint as historical draft recipe.
 h=hashlib.sha256()
 for o in sorted(imported,key=lambda x:x.name):
  h.update(o.name.encode());h.update(o.type.encode());h.update(struct.pack('<16d',*(v for row in o.matrix_world for v in row)));h.update(str(o.hide_render).encode())
  if o.type=='MESH':
   h.update(o.data.name.encode());h.update(str(len(o.data.vertices)).encode());h.update(str(len(o.data.polygons)).encode())
   for v in o.data.vertices:h.update(struct.pack('<3d',*v.co))
   for poly in o.data.polygons:h.update(struct.pack('<II',poly.material_index,len(poly.vertices)));h.update(struct.pack('<'+'I'*len(poly.vertices),*poly.vertices))
   for s in o.material_slots:h.update((s.material.name if s.material else '').encode())
 for mat in sorted({s.material for o in imported if o.type=='MESH'for s in o.material_slots if s.material},key=lambda x:x.name):
  h.update(mat.name.encode());h.update(bytes([mat.use_nodes]))
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda x:x.name):
    h.update((node.name+'|'+node.bl_idname).encode())
    for s in node.inputs:
     if hasattr(s,'default_value'):
      v=s.default_value;h.update(str(tuple(v)if hasattr(v,'__len__')and not isinstance(v,str)else v).encode())
    if getattr(node,'image',None):h.update(node.image.name.encode())
   for l in sorted(mat.node_tree.links,key=lambda x:(x.from_node.name,x.from_socket.name,x.to_node.name,x.to_socket.name)):h.update((l.from_node.name+'|'+l.from_socket.name+'|'+l.to_node.name+'|'+l.to_socket.name).encode())
 return h.hexdigest()
def init_bvh(path):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(path))
 bpy.context.view_layer.update();imported=list(bpy.context.scene.objects)
 need(any(o.type=='MESH'for o in imported)and not any(o.type in {'LIGHT','CAMERA'}for o in imported),'source object roster')
 verts=[];tris=[];tri_role=[];roles=[]
 for o in imported:
  if o.type!='MESH':continue
  need(not o.hide_render,'hidden mesh')
  idx=len(roles);roles.append(object_role(o));start=len(verts);mesh=o.data;mesh.calc_loop_triangles()
  verts.extend(tuple(o.matrix_world@v.co)for v in mesh.vertices)
  for tri in mesh.loop_triangles:
   tris.append(tuple(start+i for i in tri.vertices));tri_role.append(idx)
 need(verts and tris,'empty source mesh')
 bvh=BVHTree.FromPolygons(verts,tris,all_triangles=True)
 def role(i):
  return roles[tri_role[i]]if i is not None and 0<=i<len(tri_role)else None
 return bvh,role,len(tris),len(roles),imported
def hit_summary(hit,role):
 if hit[0]is None:return None
 return {'pointM':vec(hit[0]),'distanceM':float(hit[3]),'role':role(hit[2])}
def legacy_probe(old,bvh,role):
 # Identical old algorithm and thresholds, but collect errors instead of
 # aborting before the complete static evidence is recorded.
 nearest=math.inf;minimum_forward=math.inf;segments=0;probes=0;maxstep=0.;mincase=None;forwardcase=None;issues=[];counts=collections.Counter()
 def issue(kind,detail):
  counts[kind]+=1
  if len(issues)<100:issues.append({'kind':kind,**detail})
 for shot in old.obstruction_samples():
  for a,b in zip(shot,shot[1:]):
   x,y=Vector(a['blenderXYZm']),Vector(b['blenderXYZm']);length=(y-x).length;maxstep=max(maxstep,length)
   if length>STEP:issue('step-too-large',{'time':a['seconds'],'lengthM':length})
   if length>0:
    h=bvh.ray_cast(x,(y-x).normalized(),length)
    if h[0]is not None:issue('continuous-segment-hit',{'from':a['seconds'],'to':b['seconds'],'hit':hit_summary(h,role)})
   segments+=1
  for s in shot:
   pos=Vector(s['blenderXYZm']);target=Vector(s['blenderTargetXYZm']);h=bvh.find_nearest(pos)
   if h[0]is None:issue('nearest-missing',{'time':s['seconds']})
   else:
    if h[3]<nearest:nearest=h[3];mincase={'time':s['seconds'],'shot':s['shot'],'hit':hit_summary(h,role)}
    if h[3]<MARGIN:issue('eye-margin',{'time':s['seconds'],'hit':hit_summary(h,role)})
   forward=(target-pos).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward).normalized()
   for x,y in DIRECTIONS:
    direction=(forward+right*(x*math.tan(math.radians(old.H_FOV)/2))+up*(y*math.tan(math.radians(old.V_FOV)/2))).normalized();h=bvh.ray_cast(pos,direction,NEAR);probes+=1
    if h[0]is not None:issue('near-frustum-hit',{'time':s['seconds'],'direction':[x,y],'hit':hit_summary(h,role)})
   h=bvh.ray_cast(pos,forward,100)
   if h[0]is not None and h[3]<minimum_forward:minimum_forward=h[3];forwardcase={'time':s['seconds'],'shot':s['shot'],'hit':hit_summary(h,role)}
 return {'segments':segments,'nearFrustumProbes':probes,'minEyeToMeshSurfaceM':nearest if math.isfinite(nearest)else None,'minForwardHitM':minimum_forward if math.isfinite(minimum_forward)else None,'maxSegmentM':maxstep,'issues':dict(counts),'firstIssues':issues,'nearestWitness':mincase,'forwardWitness':forwardcase}
def frame_probe(poses,bvh,role):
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
 return {'frames':len(poses),'nearFrustumProbes':near,'issues':dict(counts),'firstIssues':first_issues,'shotSummary':shotstats,'selectedFrames':[samples[i]for i in [0,119,120,311]],'allFrameWitnesses':samples}
def main():
 p=argparse.ArgumentParser();p.add_argument('--arm',choices=['W1','W5'],required=True);p.add_argument('--lineage',type=pathlib.Path,required=True);p.add_argument('--w5-directory',type=pathlib.Path,required=True);p.add_argument('--math-dir',type=pathlib.Path,required=True);p.add_argument('--input-dir',type=pathlib.Path,required=True);p.add_argument('--raw-comparison',type=pathlib.Path,required=True);p.add_argument('--raw-comparison-sha256',required=True);p.add_argument('--w1-receipt-sha256',required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
 need(not a.out.exists(),'fresh output required')
 result={'terminal':'HOLD','arm':a.arm,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'scope':'historical raw geometry static only; source camera math only; not actual camera rendering, no human/door operation/egress certification'}
 try:
  rawcomp=json.loads(read(a.raw_comparison,a.raw_comparison_sha256))
  need(rawcomp['terminal']=='RAW_GEOMETRY_EXACT_EXCEPT_DISCLOSED_PLANNING_ROWS'and rawcomp['W1']['retainedNodeSignatureSHA']==rawcomp['W5']['retainedNodeSignatureSHA']==RETAINED_SIG and rawcomp['W1']['sha256']==W1 and rawcomp['W5']['sha256']==W5 and rawcomp['doorRawExact']is True,'raw lineage comparator')
  native=read(a.lineage/'cafe-native.floorplan.json',NATIVE);canon=read(a.input_dir/'cafe-canonical-source.json',CANON);side=read(a.input_dir/'cafe-walkthrough-plan-v1.json',SIDECAR)
  oldraw=json.loads(read(a.lineage/'W1-raw-receipt.json',RAW));oldreceipt=json.loads(read(a.lineage/'W1-walkthrough-receipt.json',a.w1_receipt_sha256));head=oldreceipt['header'];old=head['cameraBvh']
  need(head['glbSHA']==W1 and head['projectSHA']==NATIVE and head['rawReceiptSHA']==RAW and oldraw['glbSha256']==W1 and head['pathRecipeSHA']==PATH_SHA,'old receipt lineage')
  report5=json.loads(read(a.lineage/'W5-320-actual-report.json',W5REPORT))
  need(report5['terminal']=='HOLD'and report5['sourceCanonicalSHA']==CANON and report5['arms']['B']['directEvidence']['include-registered']['sha256']==W5,'W5 historical direct source')
  for n,h in [('walkthrough_camera_math_v1.py',MATH_SHA),('walkthrough_package_preflight_v1.py',PREFLIGHT_SHA),('walkthrough_frame_ledger_v1.py',LEDGER_SHA),('old-cafe-path.py',PATH_SHA)]:read(a.math_dir/n,h)
  sys.path.insert(0,str(a.math_dir))
  import walkthrough_camera_math_v1 as cm
  spec=importlib.util.spec_from_file_location('reviewed_old_cafe_path',a.math_dir/'old-cafe-path.py');path=importlib.util.module_from_spec(spec);spec.loader.exec_module(path)
  # Never feed old failed package into job mode. Exact original sidecar only.
  poses=cm.audit(native,canon,side,NATIVE,CANON,SIDECAR)
  need(poses['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION'and poses['poseSetSha256']==POSE_SHA and poses['framesSha256']==FRAMES_SHA and len(poses['frames'])==312,'source math receipt')
  max_pos=0.;max_dir=0.
  for row in poses['frames']:
   s=path.camera(row['index']/24);max_pos=max(max_pos,cm.norm(cm.sub(row['blenderEyeM'],s['blenderXYZm'])));max_dir=max(max_dir,cm.norm(cm.sub(row['blenderForward'],cm.unit(cm.sub(s['blenderTargetXYZm'],s['blenderXYZm']),'old-target'))))
  need(max_pos<=1e-10 and max_dir<=1e-10,'old/new source path math')
  plan=json.loads(side);need(all(len(s['position']['keys'])==2 for s in plan['shots']),'continuous path requires single straight spatial segment per shot')
  # The old 40Hz spatial straight-segment polyline is a witness for the same
  # authored position track; sample exact rational new source at those times
  # (old exterior endpoint is CUT-1e-10, never across the cut).
  from fractions import Fraction
  doc=json.loads(native);max40=0.;max40dir=0.;count40=0
  for si,samples in enumerate(path.obstruction_samples()):
   shot=plan['shots'][si];start=0 if si==0 else 5
   for sample in samples:
    t=Fraction(str(sample['seconds']))-start
    pos=cm.sample_track(shot['position'],t);g=cm.gltf_point(pos['xMm'],pos['yMm'],shot['eyeHeightMm'],9,11.5,0)
    if shot['aim']['kind']=='target':
     target=cm.sample_track(shot['aim']['track'],t);gt=cm.gltf_point(target['xMm'],target['yMm'],target['flMm'],9,11.5,0);forward=cm.unit(cm.sub(gt,g),'target')
    else:
     yaw=math.radians(float(cm.sample_track(shot['aim']['yaw'],t)['degrees']));pitch=math.radians(float(cm.sample_track(shot['aim']['pitch'],t)['degrees']));forward=(math.sin(yaw)*math.cos(pitch),math.sin(pitch),-math.cos(yaw)*math.cos(pitch))
    max40=max(max40,cm.norm(cm.sub(cm.blender_vec(g),sample['blenderXYZm'])));max40dir=max(max40dir,cm.norm(cm.sub(cm.blender_vec(forward),cm.unit(cm.sub(sample['blenderTargetXYZm'],sample['blenderXYZm']),'old-target'))));count40+=1
  need(count40==522 and max40<=1e-10 and max40dir<=1e-10,'old 40Hz vs source sidecar math')
  glb=a.lineage/'W1-corrected.glb'if a.arm=='W1'else a.w5_directory/'direct-include-registered.glb'
  expected=W1 if a.arm=='W1'else W5;read(glb,expected)
  bvh,role,tri,mesh_count,imported=init_bvh(glb)
  initial=digest(imported)
  legacy=legacy_probe(path,bvh,role);frames=frame_probe(poses['frames'],bvh,role)
  final=digest(imported)
  need(initial==final and H(glb.read_bytes())==expected,'source mutation')
  expected_tri=186976 if a.arm=='W1'else 186954
  numeric_match={k:legacy[k]==old[k]for k in ('segments','nearFrustumProbes','minEyeToMeshSurfaceM','minForwardHitM')}
  historical_exact=a.arm=='W1'and bpy.app.version_string==head['renderer']and tri==old['meshTriangles']and all(numeric_match.values())and initial==head['sourceFingerprint']
  # Raw 64 face-count difference is measured separately; expected W5 imported
  # count assumes same retained import behavior, and must not be silently waived.
  import_expected=tri==expected_tri
  passed=not legacy['issues']and not frames['issues']and legacy['segments']==520 and legacy['nearFrustumProbes']==2610 and frames['frames']==312 and frames['nearFrustumProbes']==1560 and import_expected
  result.update({'terminal':'STATIC_GEOMETRY_CAMERA_PROBES_PASS_ONLY'if passed and (a.arm!='W1'or historical_exact)else 'HOLD_STATIC_OR_HISTORICAL_REPRODUCTION','glbSha256':expected,'blenderVersion':bpy.app.version_string,'historicalVersion':head['renderer'],'meshTriangles':tri,'expectedImportedTriangles':expected_tri,'importedTriangleCountMatch':import_expected,'meshObjects':mesh_count,'importedFingerprintBefore':initial,'importedFingerprintAfter':final,'historicalW1Fingerprint':head['sourceFingerprint'],'historicalW1ExactReproduction':historical_exact if a.arm=='W1'else None,'W1OldNumericEquality':numeric_match if a.arm=='W1'else None,'oldW1Bvh':old,'rawRetainedSignatureSHA':RETAINED_SIG,'sourceCameraPoseSetSHA':POSE_SHA,'sourceCanonicalSHA':CANON,'originalSidecarSHA':SIDECAR,'sourceMathMatch':{'actual312MaxPositionM':max_pos,'actual312MaxForwardUnit':max_dir,'old40HzSamples':count40,'old40HzMaxPositionM':max40,'old40HzMaxForwardUnit':max40dir},'legacy40Hz':legacy,'current24fps':frames,'cut':{'timeSeconds':5,'frameIndex':120,'closedDoorSourceId':plan['shots'][1]['transition']['openingId'],'outsideLastEyeYmm':poses['frames'][119]['planEyeMmFL'][1],'insideFirstEyeYmm':poses['frames'][120]['planEyeMmFL'][1],'frontHostPlaneYmm':11500,'crossCutSegmentTested':False,'scope':'hard-cut discontinuity only; no physical door passage or pose claim'},'thresholds':{'cameraRadiusM':RADIUS,'sampleMarginM':MARGIN,'maxStepM':STEP,'nearFrustumRayLengthM':NEAR,'actualCameraClipStartM':.05,'samples':'centre+4 corners; not complete frustum nor human clearance'}})
 except Exception as e:result['failure']=str(e)
 a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print('STATIC_CAMERA_TERMINAL',result['terminal'],a.out)
 return 0 if result['terminal']=='STATIC_GEOMETRY_CAMERA_PROBES_PASS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
