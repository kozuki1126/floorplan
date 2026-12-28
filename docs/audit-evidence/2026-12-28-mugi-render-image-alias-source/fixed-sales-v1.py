"""RIMG1 separate fixed prior sales camera requalification; no native/ordinary writes.
All arms pin actual CG BL039 raw source and isolated image-index alias derivative."""
import bpy,sys,pathlib,json,hashlib,math,time,struct
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
A=P('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb')
B=P('/tmp/mugi-render-image-alias-actual-v1/private-render-image-alias.glb')
PINS={'A0':'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','B':'ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e','A1':'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'}
C=P('/tmp/mugi-current1255-sales-composition-actual/receipt.json')
R=P('/tmp/mugi-current1255-sales-render-actual/receipt.json')
I=P('/tmp/mugi-render-image-alias-actual-v3/compare.json')
X=P('/tmp/mugi-render-image-alias-actual-v3/external-compare.json')
assert H(A)==PINS['A0']and H(B)==PINS['B']
assert H(C)=='db8a6fc00cb923aacdf36ce9e6d1c9dcd98a9ec1d7ecc3207da4a067a975ec15'and H(R)=='dadcf6c5d98782bf5a0b12c9a187c8cb1f5ced1f03c4337f2de494d161f5138d'
assert H(I)=='ca75563800cc65457bbac0f99dc18ba036ba911dc789b3d9d29aadbf1b3f0bfc'and H(X)=='9ba49201dcce866f9495cc06592e6966e9ebb103c86c2dd4329c60fb03979b77'
c=json.loads(C.read_text());r=json.loads(R.read_text());i=json.loads(I.read_text());x=json.loads(X.read_text())
assert i['terminal']=='PASS_RENDER_IMAGE_ALIAS_ACTUAL_IMPORT_LOCAL_MEMORY_ONLY' and x['terminal']=='PASS_EXTERNAL_AND_INTERNAL_LOCAL_MEMORY_ONLY' and i['actualGeometryMaterialPixelsExact']
assert i['imageObjects']==[365,16,365] and i['textureNodeSlots']==543
assert c['sourceGLBSHA']==r['sourceGLBSHA']=='8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a'
pose=c['frames'][0]['pose'];assert c['frames'][0]['role']=='A0' and pose==c['frames'][2]['pose'] and pose['eyePlanM']==[1.2,12.1,1.62]and pose['aimPlanM']==[5.2,9.1,1.15]and pose['lensMm']==24.0
assert len(r['priorRig'])==3 and len(r['perLightSourceAndRayProof'])==12
W,Ht=640,360;LENS=24.;SENSOR=36.
EYE=Vector(pose['blenderEyeM']);AIM=Vector(pose['blenderTargetM']);F=(AIM-EYE).normalized();RT=F.cross(Vector((0,0,1))).normalized();UP=RT.cross(F).normalized();TAN=SENSOR/(2*LENS)
TARGETS=['fixture-fictional-bakery-mugi-20261227-'+s for s in ('bread-b','bread-c','cash')]
def owner(o):
 while o:
  if 'selectableId'in o:return o['selectableId']
  o=o.parent
 return '__anonymous_architecture__'
def load(arm):
 path=B if arm=='B'else A;assert H(path)==PINS[arm]
 bpy.ops.wm.read_factory_settings(use_empty=True);existing={im.as_pointer()for im in bpy.data.images}
 assert bpy.ops.import_scene.gltf(filepath=str(path))=={'FINISHED'}
 bpy.context.view_layer.update();scene=bpy.context.scene
 assert not any(o.type in ('LIGHT','CAMERA') for o in scene.objects)
 assert len([im for im in bpy.data.images if im.as_pointer()not in existing])==(16 if arm=='B'else 365)
 verts=[];tri=[];owners=[];dh=hashlib.sha256();materials=set()
 for o in sorted(scene.objects,key=lambda q:q.name):
  if o.type!='MESH':continue
  assert not o.hide_render
  me=o.data;me.calc_loop_triangles()
  if not me.loop_triangles:continue
  dh.update(repr((o.name,owner(o),tuple(v for row in o.matrix_world for v in row),tuple(m.material.name if m.material else None for m in o.material_slots))).encode())
  for v in me.vertices:dh.update(struct.pack('<3d',*v.co))
  for pol in me.polygons:dh.update(repr((tuple(pol.vertices),pol.material_index)).encode())
  off=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in me.vertices)
  for t in me.loop_triangles:tri.append(tuple(off+k for k in t.vertices));owners.append(owner(o))
 assert len(tri)==102162
 bv=BVHTree.FromPolygons(verts,tri,all_triangles=True);near=bv.find_nearest(EYE)
 assert near[0] is not None and near[3]>=.23
 near5=[]
 for d in [F,(F+RT*TAN+UP*TAN*Ht/W).normalized(),(F-RT*TAN+UP*TAN*Ht/W).normalized(),(F+RT*TAN-UP*TAN*Ht/W).normalized(),(F-RT*TAN-UP*TAN*Ht/W).normalized()]:
  hit=bv.ray_cast(EYE,d,.35);near5.append(hit[0]is None)
 assert all(near5)
 for row in r['perLightSourceAndRayProof']:
  assert row['nativeState']=='OFF';loc=Vector(row['centerBlenderM']);u=bv.ray_cast(loc,Vector((0,0,1)),.01);d=bv.ray_cast(loc,Vector((0,0,-1)),.05)
  assert u[2] is not None and owners[u[2]]==row['id'] and .0005<=u[3]<=.007 and d[0]is None
 names=sorted(set(owners)|{'world'});ids={v:i for i,v in enumerate(names)}
 mask=np.empty((Ht,W),dtype=np.int16);dist=np.empty((Ht,W),dtype=np.float32)
 for y in range(Ht):
  for x in range(W):
   d=(F+RT*((2*(x+.5)/W-1)*TAN)+UP*((1-2*(y+.5)/Ht)*TAN*Ht/W)).normalized();hit=bv.ray_cast(EYE,d,100)
   mask[y,x]=ids['world'if hit[2]is None else owners[hit[2]]];dist[y,x]=-1. if hit[2]is None else hit[3]
 counts={t:int((mask==ids[t]).sum())for t in TARGETS};assert all(n>=400 for n in counts.values()),counts
 meta=dict(triangles=len(tri),geometryMatrixMaterialSlotSHA=dh.hexdigest(),nearEyeM=near[3],near5=near5,sourceAnchor12=True,ownerNames=names,roleCounts=counts,maskSHA=hashlib.sha256(mask.tobytes()).hexdigest(),depthSHA=hashlib.sha256(dist.tobytes()).hexdigest())
 return scene,meta
def setup(scene):
 camdata=bpy.data.cameras.new('CG RIMG fixed prior sales camera');cam=bpy.data.objects.new(camdata.name,camdata);scene.collection.objects.link(cam);scene.camera=cam;cam.location=EYE;cam.rotation_euler=(AIM-EYE).to_track_quat('-Z','Y').to_euler();camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.sensor_width=SENSOR;camdata.lens=LENS;camdata.clip_start=.05;camdata.clip_end=1000
 world=bpy.data.worlds.new('DIAGNOSTIC neutral environment');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.65,.65,.65,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45;scene.world=world
 def light(name,loc,rot,energy,shape,size,sizeY,color):
  ld=bpy.data.lights.new(name,'AREA');ld.energy=energy;ld.shape=shape;ld.size=size;ld.size_y=sizeY;ld.color=color;o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=rot
 for row in r['priorRig']:light(row['name'],row['loc'],row['rot'],row['energy'],row['shape'],row['size'],row['sizeY'],row['color'])
 for row in r['perLightSourceAndRayProof']:light('PRESENTATION_ONLY__'+row['id'],row['centerBlenderM'],[0,0,0],36,'RECTANGLE',1.210,.076,[1,1,1])
 assert sum(o.type=='LIGHT'for o in scene.objects)==15
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.seed=17;scene.cycles.samples=32;scene.cycles.use_adaptive_sampling=False;scene.cycles.use_denoising=False
 scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
 scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=W;scene.render.resolution_y=Ht;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False
 scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
args=sys.argv[sys.argv.index('--')+1:];assert len(args)in (3,7)
mode,arm,out=args[:3];out=P(out);assert mode in ('probe','render')and arm in PINS and str(out).startswith('/tmp/') and not out.exists();out.mkdir()
rec=dict(terminal='HOLD_RIMG_FIXED_SALES_ALIAS_RENDER_OR_PROBE',mode=mode,arm=arm,rawSHA=PINS[arm],blenderVersion=bpy.app.version_string,pose=pose,scope='fixed sales camera source-only requalification or actual still. No props, no canonical/ordinary/source edit, no renderer/video/quality admission.')
try:
 scene,meta=load(arm);rec['meta']=meta
 if mode=='probe':rec['terminal']='PASS_RIMG_FIXED_SALES_ALIAS_PROBE_ONLY'
 else:
  assert len(args)==7;pr=P(args[3]);ph=args[4];cp=P(args[5]);ch=args[6];assert H(pr)==ph and H(cp)==ch
  joined=json.loads(cp.read_text());assert joined['terminal']=='PASS_RIMG_FIXED_SALES_ALIAS_PROBE_EQUIVALENCE_ONLY' and joined['receipts'][('A0','B','A1').index(arm)]==ph and joined['meta']==meta
  p=json.loads(pr.read_text());assert p['terminal']=='PASS_RIMG_FIXED_SALES_ALIAS_PROBE_ONLY' and p['arm']==arm and p['rawSHA']==PINS[arm] and p['blenderVersion']==bpy.app.version_string and p['meta']==meta
  rec['probeSHA']=ph;rec['probeCompareSHA']=ch;setup(scene);scene.render.filepath=str(out/'actual.png');t=time.monotonic();bpy.ops.render.render(write_still=True)
  rec['elapsedSec']=time.monotonic()-t;rec['pngSHA']=H(out/'actual.png');rec['terminal']='CAPTURED_RIMG_FIXED_SALES_ALIAS_STILL_PENDING_COMPARE'
except Exception as e:rec['error']=repr(e)
(out/'receipt.json').write_text(json.dumps(rec,indent=2)+'\n');print(rec['terminal']);sys.exit(0 if rec['terminal'].startswith(('PASS','CAPTURED'))else 2)
