#!/usr/bin/env python3
"""LOCAL MART strict source-bound three fixed camera BVH diagnostics. No render/camera objects/video."""
import argparse,collections,hashlib,json,math,pathlib,struct,sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
RAW='5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b'
NATIVE='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'
CANON='71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068'
COMPARE='9afb121e86441ee0f8bff17e35a37f5cd31f13ac58a3c86001ea245b6090833d'
PLAN='f9af0904c1b9f4ec08b28a14254bbab3e80e83b5fd93179e4fde0a904466160d'
PHASE0='217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34'
def H(b):return hashlib.sha256(b).hexdigest()
def need(v,msg):
 if not v:raise ValueError(msg)
def read(p,h):
 need(p.is_file() and not p.is_symlink(),'input regular '+str(p));b=p.read_bytes();need(H(b)==h,'input SHA mismatch '+str(p));return b
def vec(x):return [float(v) for v in x]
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

def xyz(p):
 x,y,z=p
 return Vector(((x-5400)/1000,(4800-y)/1000,z/1000))
def raw_opening(raw):
 l=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+l]);nodes=j['nodes'];roots=[(i,n) for i,n in enumerate(nodes) if n.get('extras',{}).get('selectableId')=='opening-mart-entry' and 'mesh' not in n];need(len(roots)==1,'one raw entry root')
 i,n=roots[0];leaves=[dict(index=k,**nodes[k]['extras']) for k in n.get('children',[]) if nodes[k].get('extras',{}).get('openingDoorLeaf') is True];need(sorted(x['leafIndex']for x in leaves)==[0,1] and all(x['sliding']is True for x in leaves),'two raw sliding leaf nodes')
 return {'sourceId':'opening-mart-entry','rawRootNode':i,'rawLeafNodes':leaves,'scope':'static source geometry only; no operation or physical passage proof'}
def probes(shot,plan,bvh,role):
 eye=xyz(shot['eyeMm']);target=xyz(shot['targetMm']);f=(target-eye).normalized();right=f.cross(Vector((0,0,1))).normalized();up=right.cross(f).normalized();lens=shot['lensMm'];h=plan['sensorWidthMm']/(2*lens);v=h*plan['aspect'][1]/plan['aspect'][0]
 nearest=hit_summary(bvh.find_nearest(eye),role);margin=nearest is not None and nearest['distanceM']>=plan['eyeMarginMm']/1000;fr=[]
 for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  d=(f+right*(x*h)+up*(y*v)).normalized();hit=hit_summary(bvh.ray_cast(eye,d,plan['nearFrustumProbeMm']/1000),role);fr.append({'direction':[x,y],'hit':hit})
 targetRows=[];step=plan['targetRayHalfOffsetMm']/1000
 for x,y in [(0,0),(-1,0),(1,0),(0,-1),(0,1)]:
  goal=target+right*(x*step)+up*(y*step);d=goal-eye;hit=hit_summary(bvh.ray_cast(eye,d.normalized(),d.length+.25),role);match=bool(hit and hit['role'] and hit['role'].get('sourceId')==shot['targetFixtureId']);targetRows.append({'offsetMm':[x*plan['targetRayHalfOffsetMm'],y*plan['targetRayHalfOffsetMm']],'aimM':vec(goal),'firstHit':hit,'targetMatch':match})
 gates={'eyeMargin':margin,'nearFrustumClear':all(x['hit'] is None for x in fr),'centerTarget':targetRows[0]['targetMatch'],'targetHits':sum(x['targetMatch'] for x in targetRows)>=plan['targetHitsMinimumOf5']}
 return {'id':shot['id'],'eyeBlenderM':vec(eye),'targetBlenderM':vec(target),'forward':vec(f),'up':vec(up),'right':vec(right),'lensMm':lens,'hFovDegrees':math.degrees(2*math.atan(h)),'vFovDegrees':math.degrees(2*math.atan(v)),'nearest':nearest,'nearFrustum':fr,'targetRays':targetRows,'targetHitCount':sum(x['targetMatch'] for x in targetRows),'gates':gates,'pass':all(gates.values())}
def fixture_role_triangles(objects):
 d=collections.Counter();actual={}
 for o in objects:
  if o.type!='MESH':continue
  z=object_role(o);fid=z['sourceId'];p=z['sourceProps']
  if p.get('selectableType')=='fixture' and p.get('importedAssetVerifiedSha256'):
   o.data.calc_loop_triangles();d[fid]+=len(o.data.loop_triangles);actual.setdefault(fid,set()).add(p['importedAssetVerifiedSha256'])
 return dict(sorted(d.items())),{k:sorted(v)for k,v in sorted(actual.items())}
def main():
 p=argparse.ArgumentParser();p.add_argument('--raw',type=pathlib.Path,required=True);p.add_argument('--native',type=pathlib.Path,required=True);p.add_argument('--canonical',type=pathlib.Path,required=True);p.add_argument('--compare',type=pathlib.Path,required=True);p.add_argument('--phase0',type=pathlib.Path,required=True);p.add_argument('--plan',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output')
 result={'terminal':'HOLD','scope':'fixed camera static source geometry only, no actual render/collision/human access/operation/egress/visual certification','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 try:
  raw=read(a.raw,RAW);native=json.loads(read(a.native,NATIVE));canonical=read(a.canonical,CANON);comp=json.loads(read(a.compare,COMPARE));p0=json.loads(read(a.phase0,PHASE0));plan=json.loads(read(a.plan,PLAN))
  need(comp['terminal']=='LOCALMART_RAW_A0_A1_STATIC_REFERENCE_PASS_ONLY' and comp['wholeGlbByteExact'] and comp['workerReceiptByteExactExceptDeclaredArmManifest'] and all(v['rawSha']==RAW and v['rawFixtureTriangles']==46066 for v in comp['arms'].values()),'raw comparator lineage')
  need(native['project']['id']=='fiction-localmart' and len(native['fixtures'])==21 and len(native['ceilings'])==0 and native['project']['frontage']==10.8 and native['project']['depth']==9.6 and p0['canonicalSha']==CANON and p0['importPass']==21,'native exact geometry')
  entry=next(x for x in native['openings'] if x['id']=='opening-mart-entry');need(entry['operation']=='sliding' and entry['kind']=='door' and entry['leafCount']==2 and entry['width']==2.4 and entry['height']==2.25 and plan['entryTransition']['reason']=='closed-door-reference','source hard-cut entry')
  result['source']={'rawSha':RAW,'nativeSha':NATIVE,'canonicalSha':CANON,'planSha':PLAN,'compareSha':COMPARE,'phase0ReceiptSha':PHASE0}
  result['entry']=raw_opening(raw)
  bvh,role,tri,meshCount,imported=init_bvh(a.raw);before=digest(imported);rtri,rids=fixture_role_triangles(imported);expected={x['id']:x for x in p0['importRows']};need(set(rtri)==set(expected),'Blender imported fixture role IDs')
  result['import']={'totalImportedTriangles':tri,'meshObjects':meshCount,'fixtureRoleTriangles':rtri,'fixtureRoleSourceSha':rids,'geometryMaterialFingerprint':before,'rawSourceFixtureTriangles':46066,'scope':'Blender independent imported geometry representation; total scene geometry may differ from raw encoding'}
  need(all(rids[k]==[expected[k]['assetSha']] and rtri[k]==expected[k]['rootEvidence']['triangles'] for k in expected),'Blender fixture role triangulated geometry matches source')
  result['shots']=[probes(s,plan,bvh,role)for s in plan['shots']];result['geometryMaterialUnchanged']=digest(imported)==before;need(result['geometryMaterialUnchanged'],'source imported geometry/material changed')
  result['gates']={'rawSource':True,'fixtureRoleIdentityAndTriangles':True,'entryClosedReferenceHardCut':True,'fixedCameraCount':len(result['shots'])==3,'allFixedProbes':all(s['pass']for s in result['shots'])}
  need(all(result['gates'].values()),'fixed camera static probe gate');result['terminal']='LOCALMART_FIXED_CAMERA_STATIC_PROBES_PASS_ONLY'
 except Exception as e:result['error']=str(e)
 a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'terminal':result['terminal'],'error':result.get('error'),'scope':result['scope']}));return 0 if result['terminal']=='LOCALMART_FIXED_CAMERA_STATIC_PROBES_PASS_ONLY' else 2
if __name__=='__main__':sys.exit(main())
