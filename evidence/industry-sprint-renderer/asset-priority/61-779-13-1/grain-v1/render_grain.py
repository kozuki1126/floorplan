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

OPS='72038825647cced20b83681a102fd1305d290ab9fb79f715759ab8aaf804291f'
HIST='4ac2198d6b58848759b3903294292f655db1af6bf1ed3c1ceebe3bee628949f8'
def load_ops(path):
 import importlib.util
 need(SHA(P(path).read_bytes())==OPS,'exact CG material ops source')
 sys.dont_write_bytecode=True;sp=importlib.util.spec_from_file_location('wood_cg_ops',path);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
def freeze_mask(tree,roleowners,cam,projected,ops):
 # Native source geometry only. Candidate not loaded/applied yet.
 q=cam.rotation_euler.to_quaternion();f=q@Vector((0,0,-1));right=q@Vector((1,0,0));up=q@Vector((0,1,0));scale=18/cam.data.lens
 xmin=max(0,int(min(v.x for v in projected)*640)-2);xmax=min(639,int(max(v.x for v in projected)*640)+2)
 ymin=max(0,int((1-max(v.y for v in projected))*640)-2);ymax=min(639,int((1-min(v.y for v in projected))*640)+2)
 primary={}
 for y in range(ymin,ymax+1):
  for x in range(xmin,xmax+1):
   d=f+right*(2*(x+.5)/640-1)*scale+up*(1-2*(y+.5)/640)*scale
   p,n,index,dist=tree.ray_cast(cam.location,d.normalized(),100.)
   if p is not None:
    role=roleowners[index];ax=max(range(3),key=lambda i:abs(n[i]));normal=(ax,1 if n[ax]>0 else -1)if abs(n[ax])>.999 else None
    primary[x,y]=(role,normal,list(p))
 def kind(role):
  return 'post'if role.startswith('post:')else 'slat'if ':slat:'in role else None
 def same(a,b):
  return a is not None and b is not None and a[:2]==b[:2] and a[1]is not None
 core={}
 for xy,a in primary.items():
  x,y=xy
  if kind(a[0])and all(same(a,primary.get((x+dx,y+dy)))for dx in (-1,0,1)for dy in (-1,0,1)):core[xy]=a
 groups={k:{'faces':{},'alongPairs':[],'crossPairs':[],'silhouettePairs':[]}for k in ('post','slat')}
 for xy,a in core.items():
  k=kind(a[0]);face=a[0]+':'+str(a[1]);g=groups[k];g['faces'].setdefault(face,[]).append(list(xy))
  i,j,l,_=ops.axis_role(a[0])
  for dx,dy in [(1,0),(0,1),(1,1),(-1,1)]:
   target=(xy[0]+dx,xy[1]+dy);b=core.get(target)
   if not same(a,b):continue
   delta=[u-v for u,v in zip(a[2],b[2])];long=abs(delta[i]);cross=math.hypot(delta[j],delta[l]);row=[list(xy),list(target),1000*math.sqrt(long*long+cross*cross)]
   if row[-1]<.01:continue
   if long>2*cross:g['alongPairs'].append(row)
   elif cross>2*long:g['crossPairs'].append(row)
 for xy,a in primary.items():
  k=kind(a[0])
  if not k:continue
  for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:
   b=(xy[0]+dx,xy[1]+dy)
   if 0<=b[0]<640 and 0<=b[1]<640 and b not in primary:groups[k]['silhouettePairs'].append([list(xy),list(b)])
 for k,g in groups.items():
  g['faces']={f:v for f,v in g['faces'].items()if len(v)>=12}
  # Pair masks already frozen from core exact face orientation. Faces
  # with too few pixels are excluded from statistics, never after B.
  allowed={tuple(x)for v in g['faces'].values()for x in v}
  for p in ('alongPairs','crossPairs'):g[p]=[z for z in g[p]if tuple(z[0])in allowed and tuple(z[1])in allowed]
  need(sum(map(len,g['faces'].values()))>=100 and len(g['alongPairs'])>=20 and len(g['crossPairs'])>=20 and len(g['silhouettePairs'])>=20,('pre-B insufficient physical ROI coverage',k,{z:len(v)for z,v in g.items()}))
 non={k:[list(xy)for xy in primary if primary[xy][0].startswith(k+':')]for k in ('brace','foot')}
 return {'groups':groups,'nonTargetPrimary':non,'sourcePrimaryPixelCount':len(primary),'sourceBBoxScan':[xmin,ymin,xmax,ymax],'skyRows':[0,60]}

def run(a,r):
 raw=a.source/'raw-receipt.json';rb=raw.read_bytes();need(SHA(rb)==a.expected_raw_receipt_sha,'exact independent raw receipt hash');d=json.loads(rb)
 need(d['terminal']=='WOODRACK_THREE_LOD_RAW_GEOMETRY_PASS_ONLY'and d['sourceGeneratorSHA']==GEN and d['verifierSHA256']==VER,'raw first gate')
 near=next(x for x in d['lods']if x['lod']=='near');src=a.source/near['file'];b=src.read_bytes();need(SHA(b)==near['sha256']and near['triangles']==1576,'exact imported Near')
 histbytes=(a.historical/'receipt.json').read_bytes();need(SHA(histbytes)==HIST,'exact historical studio source evidence');historical=json.loads(histbytes);need(historical['terminal']=='WOODRACK_SOURCE_STUDIO_ACTUAL_VISUAL_REVIEW_PENDING','historical studio terminal');ops=load_ops(a.ops);vv=ops.load_verifier(a.verifier);r['source']={'glbSha256':SHA(b),'rawReceiptSHA256':SHA(rb),'generatorSHA256':GEN,'rawVerifierSHA256':VER}
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;bpy.ops.import_scene.gltf(filepath=str(src));bpy.context.view_layer.update();native=list(s.objects);meshes=[o for o in native if o.type=='MESH'];need(len(meshes)==4 and all(not o.hide_render for o in meshes)and not any(o.type in ('LIGHT','CAMERA')for o in native),'exact source import roster')
 names={'Pine frame, clear reference':'frame','Pine shelf, clear reference':'shelf','Metal X brace reference':'steel','Black adjuster proxy':'foot'}
 roleMaps,roleCounts=ops.role_maps(meshes,vv);geom=ops.geometry_signature(meshes);pts=[];tri=[];owners=[];roleowners=[];counts={}
 for o in meshes:
  need(len(o.data.materials)==1 and o.data.materials[0].name in names,'actual source material')
  k=names[o.data.materials[0].name];need(k not in counts,'one imported mesh per source material');o.data.calc_loop_triangles();v=[o.matrix_world@p.co for p in o.data.vertices];off=len(pts);pts+=v
  for t in o.data.loop_triangles:tri.append(tuple(off+i for i in t.vertices));owners.append(k);roleowners.append(roleMaps[o.as_pointer()][t.polygon_index])
  counts[k]=len(o.data.loop_triangles)
 expected={k:sum(q['triangles']for q in near['roles']if q['material']==k)for k in names.values()}
 need(counts==expected and len(tri)==near['triangles'],'actual source triangle roles')
 lo=[min(p[i]for p in pts)for i in range(3)];hi=[max(p[i]for p in pts)for i in range(3)];need(max(abs(a-b)for a,b in zip(lo+hi,[-.45,-.21,0,.45,.21,1.2]))<.000001,'source imported bounds')
 tree=BVHTree.FromPolygons(pts,tri,all_triangles=True);fp=fingerprint(native);need(fp==historical['import']['sourceFingerprint'],'historical exact source geometry/material baseline');r['import']={'geometryFingerprint':geom,'roleCounts':roleCounts,'triangleCount':len(tri),'materialBatchTriangles':counts,'boundsM':[lo,hi],'sourceFingerprint':fp}
 # Independent studio environment, not part of fixture.
 bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0001));floor=bpy.context.object;floor.name='CG-only neutral studio ground'
 m=bpy.data.materials.new('CG studio ground');m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.36,.36,.36,1);p.inputs['Roughness'].default_value=.92;floor.data.materials.append(m)
 s.world=bpy.data.worlds.new('CG studio ambient');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.6,.6,.6,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.35
 for name,xyz,w,size in [('key',(-2,-3,4),400,3),('fill',(2,-1.5,2.4),180,2.5),('rim',(0,3,3),220,2.5)]:
  ld=bpy.data.lights.new('CG studio '+name,'AREA');ld.energy=w;ld.shape='DISK';ld.size=size;o=bpy.data.objects.new(ld.name,ld);s.collection.objects.link(o);o.location=xyz;o.rotation_euler=(Vector((0,0,.65))-o.location).to_track_quat('-Z','Y').to_euler()
 camd=bpy.data.cameras.new('Fixed reference camera');cam=bpy.data.objects.new(camd.name,camd);s.collection.objects.link(cam);s.camera=cam;camd.lens=50;camd.sensor_fit='HORIZONTAL';camd.sensor_width=36;camd.clip_start=.03
 s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=17;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.cycles.max_bounces=6;s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.film_transparent=False;s.render.use_compositing=False;s.render.use_sequencer=False;s.render.use_motion_blur=False;s.render.use_persistent_data=False;s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
 masks={};cameraRows={};views=[('front-oblique',(1.65,-2.6,1.45)),('rear-oblique',(-1.65,2.6,1.45))]
 for name,eye in views:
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
  need(fingerprint(native)==fp and ops.geometry_signature(meshes)==geom,'source immutable before freeze')
  masks[name]=freeze_mask(tree,roleowners,cam,projected,ops)
  cameraRows[name]={'eyeWorldM':list(eye),'actualCameraWitness':witness,'projectedBoundsNormalized':[[min(v.x for v in projected),min(v.y for v in projected)],[max(v.x for v in projected),max(v.y for v in projected)]]}
 maskbytes=json.dumps({'schema':'woodrack-grain-source-mask-v1','sourceGLBSha256':near['sha256'],'views':masks},sort_keys=True,separators=(',',':'),allow_nan=False).encode()+b'\n'
 (a.out/'frozen-mask.json').write_bytes(maskbytes);r['frozenMaskSHA256']=SHA(maskbytes);r['cameraProof']=cameraRows;r['materialOpsSHA256']=OPS;save(a,r)
 saved=[]
 for arm in ('A0','B','A1'):
  if arm=='B':
   saved,materialRows=ops.activate(meshes,roleMaps,geom);r['candidateMaterialProof']=materialRows
  elif arm=='A1':ops.rollback(meshes,saved,geom);saved=[];need(fingerprint(native)==fp,'A1 exact source fingerprint')
  for name,eye in views:
   cam.location=eye;cam.rotation_euler=(Vector((0,0,.63))-cam.location).to_track_quat('-Z','Y').to_euler();bpy.context.view_layer.update()
   need(ops.geometry_signature(meshes)==geom and (arm=='B'or fingerprint(native)==fp),'exact arm source geometry')
   dst=a.out/(arm+'-'+name+'.png');s.render.filepath=str(dst);t=time.monotonic();bpy.ops.render.render(write_still=True)
   bb=dst.read_bytes();need(bb[:8]==bytes.fromhex('89504e470d0a1a0a')and struct.unpack_from('>II',bb,16)==(640,640)and bb[24:26]==bytes([8,2]),'actual RGB8')
   need(ops.geometry_signature(meshes)==geom and (arm=='B'or fingerprint(native)==fp),'exact source geometry after arm')
   r['frames'].append({'id':arm+'-'+name,'filename':dst.name,'sha256':SHA(bb),'bytes':len(bb),'secondsObserved':time.monotonic()-t,**cameraRows[name]});save(a,r)
 need(not saved and fingerprint(native)==fp and ops.geometry_signature(meshes)==geom,'full source material and temporary attributes rollback')
 r['sourceGeometryRollbackExact']=True
 need(SHA(src.read_bytes())==near['sha256'],'original raw bytes unchanged')
 r['terminal']='WOODRACK_GRAIN_SOURCE_STUDIO_CAPTURED_PIXEL_AUDIT_PENDING'
def save(a,r):(a.out/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
def main():
 p=argparse.ArgumentParser();p.add_argument('--source',type=P,required=True);p.add_argument('--expected-raw-receipt-sha',required=True);p.add_argument('--out',type=P,required=True);p.add_argument('--ops',type=P,required=True);p.add_argument('--verifier',type=P,required=True);p.add_argument('--historical',type=P,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(a.out.parent==P('/tmp')and a.out.resolve()==a.out and not a.out.exists(),'fresh output');a.out.mkdir()
 r={'terminal':'HOLD','frames':[],'qualityAdmission':False,'physicalAdmission':False,'registryAdmission':False,'studioScope':'source same neutral studio, only temporary CG procedural wood Base Color'}
 try:need(bpy.app.version_string=='4.3.2','Blender version');run(a,r)
 except Exception as e:r['error']=repr(e)
 save(a,r);print(r['terminal']);return 0 if r['terminal']=='WOODRACK_GRAIN_SOURCE_STUDIO_CAPTURED_PIXEL_AUDIT_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())
