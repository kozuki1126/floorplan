"""N180 independent E composition fixed A0/B/A1 after explicit route and restored import permit, not video/quality."""
import sys,hashlib,json,pathlib,importlib.util,math,time,struct,collections
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.dont_write_bytecode=True
P=pathlib.Path
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def exact(p,h):assert sha(p)==h,('input SHA',str(p));return json.loads(p.read_text())
def load(n,p,h):
 assert sha(p)==h
 spec=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def canon(v):return json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=False)
def h(v):return hashlib.sha256(canon(v).encode()).hexdigest()
def chunks(p):
 b=p.read_bytes();i=8;out=[]
 while i<len(b):
  n,k=struct.unpack_from('>I4s',b,i);out.append((k,b[i+8:i+8+n]));i+=12+n
 assert i==len(b);return out
a0,bp,route,imp,permit,out=map(P,sys.argv[sys.argv.index('--')+1:]);assert not out.exists()
assert bpy.app.version_string=='4.3.2' and sha(P(bpy.app.binary_path))=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
assert sha(a0)=='53f97f966f79e120da14a54c94ea6d3b676e07988eada0f6c7cc5a08ca3e72ab'
routej=json.loads(route.read_text());bj=json.loads(imp.read_text());pj=json.loads(permit.read_text())
assert routej['terminal']=='N180_FIXED_CAMERA_ROUTE_GEOMETRY_ONLY_NOT_OPERATION_OR_RENDER' and routej['primaryE']=='PASS_E_GEOMETRIC_CAMERA_ONLY'
assert bj['terminal']=='CEIL1_DIRECTED_IMPORT_GEOMETRY_PASS_ONLY' and bj['rawSourceSha256']=='d27032d6fa8dbd3d5fb9d6dd5827b1c20da0a20a62bc6aa8ac060f4aec16ac7e'
assert bj['privateDerivativeSha256']==sha(bp) and (bj['A'],bj['B'],bj['restoredFaces'],bj['lineSegments'])==(191222,191286,64,36)
profile={'width':640,'height':360,'samples':32,'seed':17,'threads':1,'device':'CPU','denoise':False,'lensMm':28}
assert pj=={'action':'N180-private-E-one-shot-A0-B-A1','driverSha256':sha(P(__file__)),'sourceA':sha(a0),'sourceB':sha(bp),'routeSha256':sha(route),'importReceiptSha256':sha(imp),'profile':profile}
hist=exact(P('/tmp/ceil1-frame144-private-v1/receipt.json'),'fed1dde8b148274424d4aaac1c268cdc010cf7652965454fe1d908d81bb41919')
oldimp=exact(P('/tmp/ceil1-directed-private-v1/import-receipt.json'),'0ce597dde8f011667171b73ecf0a72fb680950daf609386ca7d51bc27835d2f1')
assert oldimp['privateDerivativeSha256']==sha(a0) and oldimp['B']==191286
adj=load('adj',P('/tmp/cafe-xfx3-static-48-v1/xfx3_adjacent23_25_diagnostic.py'),'fe9fcfc7cbfdc5c1d3bcc799bc35ed3ecd523f28e7ca1c24ac3768c612daae24')
light=load('light',P('/tmp/cafe-frame144-light-reference/render-lighting-v2.py'),'f3c85627be7165d4a074ca0e81b1455c1f680f41fc09e30eb0a05d771dc46811')
pf=exact(P('/tmp/cafe-frame144-light-reference/source-preflight.receipt.json'),light.PREFLIGHT)
audit=load('audit',P('/tmp/n180-directed-source/audit_ceil1_private_import.py'),'5c5e9e115203b7501c2c6a413d3132a29f31bd1e2896b95d8aee232ca6921a5b')
from io_scene_gltf2.blender.imp.node import BlenderNode
from io_scene_gltf2.blender.imp import mesh as importer_mesh
import io_scene_gltf2.blender.imp.node as importer_node
assert sha(P(importer_node.__file__))==audit.PINS['node'] and sha(P(importer_mesh.__file__))==audit.PINS['mesh']
proof=exact(P('/tmp/ceil1-n180-raw-triplet-v1.json'),'115dda77f721d1c15f32692f9a816e53b08ac80fed126dd35277d459a34e16cf')
assert proof['BSHA']==bj['rawSourceSha256']
# Fixed camera coordinates are plan meters. Only private E shot, not prior movie.
eye=(5.75,2.15,1.62);target=(5.75,.55,.92)
def bl(q):return Vector((q[0]-4.5,5.75-q[1],q[2]))
for arm in ('A0','B'):
 z=routej[arm]['shots']['E'];assert z['eyePlanM']==list(eye) and z['targetPlanM']==list(target) and z['lensMm']==28 and z['route']['pass']
assert routej['B']['shots']['E']['eligibleForSeparateRestoredRender']
flags={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'audio':'none','video':'none'}
out.mkdir();rp=out/'receipt.json';report={'terminal':'HOLD_N180_E_UNFINISHED','profile':profile,'permitSha256':sha(permit),'routeSha256':sha(route),'importReceiptSha256':sha(imp),'frames':[],**flags}
def save():adj.receipt(rp,report)
save()
def mesh_sig(rows):return {str(i):{'local':audit.digest(r['faces']) if 'faces'in r else audit.digest(r['edges']),'matrix':r['matrix'],'material':r['materialSource'],'mesh':r['mesh']}for i,r in rows.items()}
def capture_import(path):
 j,_=audit.raw.decode(path.read_bytes())
 m={};base=BlenderNode.create_object
 def hook(gltf,ni):
  obj=base(gltf,ni)
  if isinstance(ni,int):assert ni not in m;m[ni]=obj
  return obj
 BlenderNode.create_object=staticmethod(hook)
 try:rows=audit.imported(path,j)
 finally:BlenderNode.create_object=staticmethod(base)
 assert len(m)==len(j['nodes'])==1245 and len(rows)==1086
 assert sum(sum(r['positions'].values())for r in rows.values()if 'positions'in r)==191286
 assert sum(sum(r['edges'].values())for r in rows.values()if 'edges'in r)==36
 return j,m,rows
def state(j,m):
 rows={}
 for i,o in m.items():
  if o.type!='MESH':continue
  n=j['nodes'][i];f,e=audit.read_mesh(o.data)
  rows[i]=(audit.digest(f),audit.digest(audit.edge_counter(o.data)) if n['mesh']in audit.raw.LINE_NODES.values() else None,tuple(map(tuple,o.matrix_world)),tuple(s.material.name for s in o.material_slots))
 return h(rows),light.supplemental(m.values())
def actual_b_rays(j,m):
 # Full restored triangle scene, no line pseudo-surface. Source raw and route gates already exact.
 verts=[];tris=[];node_ids=[]
 for i,o in m.items():
  if o.type!='MESH':continue
  d=o.data;d.calc_loop_triangles();off=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in d.vertices)
  tris.extend(tuple(off+k for k in t.vertices)for t in d.loop_triangles);node_ids.extend([i]*len(d.loop_triangles))
 assert len(tris)==191286
 bv=BVHTree.FromPolygons(verts,tris,all_triangles=True)
 outrows=[]
 for w in routej['B']['shots']['E']['witnesses']:
  p=bl(w['aimPointPlanM']);o=bl(eye);delta=p-o;dist=delta.length
  hit=bv.ray_cast(o,delta.normalized(),dist+1e-6);assert hit[0]is not None
  actualNode=node_ids[hit[2]];expected=[r[1]for r in w['fullSceneFirstHits']]
  assert actualNode in expected and abs(hit[3]-dist)<=1e-6,('actual restored marker first',w['fixture'],actualNode,expected,hit[3],dist)
  outrows.append({'fixture':w['fixture'],'role':w['role'],'actualNode':actualNode,'distanceM':hit[3],'sourceWitnessDistanceM':dist})
 return outrows
def setup(scene):
 scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
 lights=[adj.oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))]
 proxy=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))]
 new=[light.new_light(scene,q,adj)for q in pf['newVirtualLights']]
 def rig():return {'world':[.65,.65,.65,.45],'lights':[adj.oldrecord(z)for z in lights],'proxies':[adj.proxyrecord(z)for z in proxy],'new':[light.light_row(z,q,adj)for z,q in zip(new,pf['newVirtualLights'])]}
 assert rig()==hist['configuration']['referenceRig'] and len(lights)+len(proxy)+len(new)==14
 adj.configure(scene)
 d=bpy.data.cameras.new('N180 E fixed');cam=bpy.data.objects.new(d.name,d);scene.collection.objects.link(cam);scene.camera=cam;d.type='PERSP';d.lens=28;d.sensor_fit='HORIZONTAL';d.sensor_width=36;d.sensor_height=36*360/640;d.clip_start=.02;d.clip_end=1000;cam.location=bl(eye);cam.rotation_mode='QUATERNION';cam.rotation_quaternion=(bl(target)-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update()
 assert scene.render.resolution_x==640 and scene.render.resolution_y==360 and scene.cycles.samples==32 and scene.cycles.seed==17 and scene.render.threads==1 and not scene.cycles.use_denoising
 return cam,rig
targets=set(proof['targetRootDiffs']);past=None;previous=None;sigA=None;fingerA=None;pngA=None;aIdat=None
try:
 for arm,path in [('A0',a0),('B',bp),('A1',a0)]:
  j,m,rows=capture_import(path);sig=mesh_sig(rows);del rows
  roots={i for i,n in enumerate(j['nodes'])if n.get('extras',{}).get('selectableId','').removeprefix('fixture-fictional-cafe-morning-light-')in targets and n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
  assert len(roots)==6
  affected=set()
  def visit(i):
   if 'mesh'in j['nodes'][i]:affected.add(str(i))
   for q in j['nodes'][i].get('children',[]):visit(q)
  for i in roots:visit(i)
  if arm=='A0':sigA=sig
  elif arm=='B':
   assert set(sig)==set(sigA)
   assert all({k:v for k,v in sig[i].items()if k!='matrix'}=={k:v for k,v in sigA[i].items()if k!='matrix'} for i in sig)
   assert {i for i in sig if sig[i]['matrix']!=sigA[i]['matrix']}==affected
   report['actualBFixedCameraRays']=actual_b_rays(j,m)
  else:assert sig==sigA
  scene=bpy.context.scene;cam,rig=setup(scene);before=state(j,m);camera=tuple(map(tuple,cam.matrix_world));rigbefore=rig()
  if arm=='A0':fingerA=before;report['sourceA0Fingerprint']=before
  elif arm=='B':assert before[1]==fingerA[1]
  else:assert before==fingerA
  png=out/(arm+'.png');scene.render.filepath=str(png);t=time.monotonic()
  bpy.ops.render.render(write_still=True)
  assert state(j,m)==before and camera==tuple(map(tuple,cam.matrix_world)) and rig()==rigbefore and sum(o.type=='LIGHT'for o in scene.objects)==14
  b=png.read_bytes();decoded=adj.decode_rgb(b);idat=b''.join(v for k,v in chunks(png)if k==b'IDAT')
  assert len(decoded)==640*360*3
  row={'arm':arm,'sourceSha':sha(path),'pngSha':sha(png),'decodedSha':hashlib.sha256(decoded).hexdigest(),'idatSha':hashlib.sha256(idat).hexdigest(),'sourceFingerprint':before,'cameraMatrix':camera,'lightRigSha':h(rigbefore),'seconds':time.monotonic()-t}
  if arm=='A0':pngA=decoded;aIdat=idat;previous=row
  elif arm=='B':assert row['cameraMatrix']==previous['cameraMatrix'] and row['lightRigSha']==previous['lightRigSha'] and decoded!=pngA
  else:assert decoded==pngA and idat==aIdat and row['cameraMatrix']==previous['cameraMatrix'] and row['lightRigSha']==previous['lightRigSha']
  report['frames'].append(row);save()
 report['terminal']='PASS_N180_E_FIXED_COMPOSITION_RAW_ONLY_VISUAL_REVIEW_PENDING';save();print(report['terminal'])
except Exception as e:
 report['terminal']='HOLD_N180_E_ACTUAL_GATE';report['error']=repr(e);save();raise
