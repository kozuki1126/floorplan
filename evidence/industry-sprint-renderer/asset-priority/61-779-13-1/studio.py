#!/usr/bin/env python3
"""Source-bound empty rack studio actual, not manufacturer or physical certification."""
import bpy, argparse, hashlib,json,math,struct,sys,time
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
P=Path;SHA=lambda b:hashlib.sha256(b).hexdigest();ID='storeexpress-61-779-13-1-pine-four-shelf-reference'
GEN='663b0a5c77556dfb449db04008cec6a683fedc3cebc6cedb95f4a37f82f128f8';VER='ac40f961e60b04becfbdd16c9739e559d954579c7639be1b7ebbcc63adb8f650'
def need(v,m):
 if not v:raise ValueError(str(m))
def fingerprint(obs):
 h=hashlib.sha256()
 for o in sorted(obs,key=lambda x:x.name):
  h.update(o.name.encode());h.update(struct.pack('<16d',*(x for row in o.matrix_world for x in row)))
  if o.type=='MESH':
   for v in o.data.vertices:h.update(struct.pack('<3d',*v.co))
   for p in o.data.polygons:h.update(struct.pack('<'+'I'*len(p.vertices),*p.vertices))
   for m in o.data.materials:
    h.update(m.name.encode());p=m.node_tree.nodes.get('Principled BSDF')
    for k in ('Base Color','Metallic','Roughness'):
     x=p.inputs[k].default_value;h.update(repr(tuple(x)if hasattr(x,'__len__')else x).encode())
 return h.hexdigest()
def run(a,r):
 raw=a.source/'raw-receipt.json';rb=raw.read_bytes();need(SHA(rb)==a.expected_raw_receipt_sha,'exact independent raw receipt hash');d=json.loads(rb)
 need(d['terminal']=='WOODRACK_THREE_LOD_RAW_GEOMETRY_PASS_ONLY'and d['sourceGeneratorSHA']==GEN and d['verifierSHA256']==VER,'raw first gate')
 near=next(x for x in d['lods']if x['lod']=='near');src=a.source/near['file'];b=src.read_bytes();need(SHA(b)==near['sha256']and near['triangles']==1576,'exact imported Near')
 r['source']={'glbSha256':SHA(b),'rawReceiptSHA256':SHA(rb),'generatorSHA256':GEN,'rawVerifierSHA256':VER}
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;bpy.ops.import_scene.gltf(filepath=str(src));bpy.context.view_layer.update();native=list(s.objects);meshes=[o for o in native if o.type=='MESH'];need(len(meshes)==4 and all(not o.hide_render for o in meshes)and not any(o.type in ('LIGHT','CAMERA')for o in native),'exact source import roster')
 names={'Pine frame, clear reference':'frame','Pine shelf, clear reference':'shelf','Metal X brace reference':'steel','Black adjuster proxy':'foot'}
 pts=[];tri=[];owners=[];counts={}
 for o in meshes:
  need(len(o.data.materials)==1 and o.data.materials[0].name in names,'actual source material')
  k=names[o.data.materials[0].name];need(k not in counts,'one imported mesh per source material');o.data.calc_loop_triangles();v=[o.matrix_world@p.co for p in o.data.vertices];off=len(pts);pts+=v
  for t in o.data.loop_triangles:tri.append(tuple(off+i for i in t.vertices));owners.append(k)
  counts[k]=len(o.data.loop_triangles)
 expected={k:sum(q['triangles']for q in near['roles']if q['material']==k)for k in names.values()}
 need(counts==expected and len(tri)==near['triangles'],'actual source triangle roles')
 lo=[min(p[i]for p in pts)for i in range(3)];hi=[max(p[i]for p in pts)for i in range(3)];need(max(abs(a-b)for a,b in zip(lo+hi,[-.45,-.21,0,.45,.21,1.2]))<.000001,'source imported bounds')
 tree=BVHTree.FromPolygons(pts,tri,all_triangles=True);fp=fingerprint(native);r['import']={'triangleCount':len(tri),'materialBatchTriangles':counts,'boundsM':[lo,hi],'sourceFingerprint':fp}
 # Independent studio environment, not part of fixture.
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0001));floor=bpy.context.object;floor.name='CG-only neutral studio ground'
 m=bpy.data.materials.new('CG studio ground');m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.36,.36,.36,1);p.inputs['Roughness'].default_value=.92;floor.data.materials.append(m)
 s.world=bpy.data.worlds.new('CG studio ambient');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.6,.6,.6,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.35
 for name,xyz,w,size in [('key',(-2,-3,4),400,3),('fill',(2,-1.5,2.4),180,2.5),('rim',(0,3,3),220,2.5)]:
  ld=bpy.data.lights.new('CG studio '+name,'AREA');ld.energy=w;ld.shape='DISK';ld.size=size;o=bpy.data.objects.new(ld.name,ld);s.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector((0,0,.65))-o.location).to_track_quat('-Z','Y').to_euler()
 camd=bpy.data.cameras.new('Fixed reference camera');cam=bpy.data.objects.new(camd.name,camd);s.collection.objects.link(cam);s.camera=cam;camd.lens=50;camd.sensor_fit='HORIZONTAL';camd.sensor_width=36;camd.clip_start=.03
 s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=17;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.cycles.max_bounces=6;s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.film_transparent=False;s.render.use_compositing=False;s.render.use_sequencer=False;s.render.use_motion_blur=False;s.render.use_persistent_data=False;s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
 for name,eye in [('front-oblique',(1.65,-2.6,1.45)),('rear-oblique',(-1.65,2.6,1.45))]:
  cam.location=eye;cam.rotation_euler=(Vector((0,0,.63))-cam.location).to_track_quat('-Z','Y').to_euler();bpy.context.view_layer.update()
  projected=[world_to_camera_view(s,cam,v)for v in pts];need(all(.05<=v.x<=.95 and .05<=v.y<=.95 and v.z>.03 for v in projected),'full fixture camera no crop')
  witness=[]
  if name=='front-oblique':targets=[('shelf',Vector((0,-.175,fl/1000-.008)),.002)for fl in [285,585,885,1185]]
  else:
   targets=[('steel',Vector((x,y,(z0+(x*1000+417)*700/834*sg)/1000)),.005)for x,y,z0,sg in [(-.2,.188,330,1),(.2,.194,1030,-1)]]
  for role,p,tol in targets:
   di=p-cam.location;hit,normal,index,dist=tree.ray_cast(cam.location,di.normalized(),di.length+.01)
   need(hit is not None and owners[index]==role and (hit-p).length<=tol,('actual camera role marker',name,role,p[:]))
   witness.append({'role':role,'targetM':list(p),'actualHitM':list(hit),'distanceM':dist})
  need(fingerprint(native)==fp,'source immutable before render')
  dst=a.out/(name+'.png');s.render.filepath=str(dst);t=time.monotonic();bpy.ops.render.render(write_still=True)
  bb=dst.read_bytes();need(bb[:8]==bytes.fromhex('89504e470d0a1a0a')and struct.unpack_from('>II',bb,16)==(640,640)and bb[24:26]==bytes([8,2]),'actual RGB8')
  need(fingerprint(native)==fp,'source immutable after render')
  r['frames'].append({'id':name,'filename':dst.name,'sha256':SHA(bb),'bytes':len(bb),'secondsObserved':time.monotonic()-t,'eyeWorldM':list(eye),'actualCameraWitness':witness,'projectedBoundsNormalized':[[min(v.x for v in projected),min(v.y for v in projected)],[max(v.x for v in projected),max(v.y for v in projected)]]})
  save(a,r)
 need(SHA(src.read_bytes())==near['sha256'],'original raw bytes unchanged')
 r['terminal']='WOODRACK_SOURCE_STUDIO_ACTUAL_VISUAL_REVIEW_PENDING'
def save(a,r):(a.out/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
def main():
 p=argparse.ArgumentParser();p.add_argument('--source',type=P,required=True);p.add_argument('--expected-raw-receipt-sha',required=True);p.add_argument('--out',type=P,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(a.out.parent==P('/tmp')and a.out.resolve()==a.out and not a.out.exists(),'fresh output');a.out.mkdir()
 r={'terminal':'HOLD','frames':[],'qualityAdmission':False,'physicalAdmission':False,'registryAdmission':False,'studioScope':'illustrative neutral studio, no physical material/lighting/installation certification'}
 try:need(bpy.app.version_string=='4.3.2','Blender version');run(a,r)
 except Exception as e:r['error']=repr(e)
 save(a,r);print(r['terminal']);return 0 if r['terminal']=='WOODRACK_SOURCE_STUDIO_ACTUAL_VISUAL_REVIEW_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())
