"""MBK-4M actual near GLB static separate empty stand; fixed prereg source cameras.
Run probe then render, no scope/ROI changes after capture."""
import bpy,sys,pathlib,json,hashlib,time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path;p=P('/tmp/mbk4m-ref');pre=json.loads((p/'studio-prereg-v2.json').read_text())
H=lambda v:hashlib.sha256(P(v).read_bytes()).hexdigest()
model=next((p/'v2').glob('*near.glb'));assert H(model)==pre['inputSHA256']
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(model));s=bpy.context.scene;bpy.context.view_layer.update()
mesh=[o for o in s.objects if o.type=='MESH'];verts=[];tris=[];roles=[]
for o in mesh:
 off=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices);o.data.calc_loop_triangles()
 for t in o.data.loop_triangles:tris.append(tuple(off+i for i in t.vertices));roles.append(o.name)
assert len(tris)==1508 and len(mesh)==5
bv=BVHTree.FromPolygons(verts,tris,all_triangles=True)
def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=bpy.context.object;cam.data.type='ORTHO';s.camera=cam
def set_cam(view):
 cam.location=view['eye'];point(cam,view['aim']);cam.data.ortho_scale=view['orthoScale'];bpy.context.view_layer.update()
def inspect(view):
 set_cam(view);q=cam.matrix_world.to_quaternion();f=q@Vector((0,0,-1));r=q@Vector((1,0,0));u=q@Vector((0,1,0));N=192;sx=view['orthoScale'];seen={};rails={};
 for y in range(N):
  for x in range(N):
   start=cam.location+r*((x+.5)/N-.5)*sx+u*(.5-(y+.5)/N)*sx
   hit=bv.ray_cast(start,f,100)
   if hit[2] is None:continue
   name=roles[hit[2]];seen[name]=seen.get(name,0)+1
   if 'rail' in name:
    loc=hit[0];level=round((loc.z*1000-220)/85)+1;side='left' if loc.x<0 else 'right';k=f'{level}-{side}';rails[k]=rails.get(k,0)+1
 return {'name':view['name'],'seen192':seen,'railHits192':rails}
mode=sys.argv[sys.argv.index('--')+1];assert mode in ['probe','render']
out=p/'studio-v2';out.mkdir(exist_ok=True)
if mode=='probe':
 rows=[inspect(v)for v in pre['views']];f=rows[0]
 gates={'pairedRailEveryLevel':all(f['railHits192'].get(f'{i}-{side}',0)>=2 for i in range(1,8)for side in ['left','right']),'silhouetteEveryView':all(sum(row['seen192'].values())>=8000 for row in rows),'feetEveryView':all(sum(v for k,v in row['seen192'].items() if 'adjuster' in k)>=60 for row in rows)}
 result={'terminal':'STUDIO_PREFLIGHT_SOURCE_CAMERA_PASS_ONLY' if all(gates.values())else 'HOLD_STUDIO_PREFLIGHT','gates':gates,'inputSHA':H(model),'preregSHA':H(p/'studio-prereg-v2.json'),'triangles':len(tris),'rows':rows,'sourcePhysicalAndVisualAdmission':False}
 (out/'probe.json').write_text(json.dumps(result,indent=2)+'\n');print(result);sys.exit(0 if all(gates.values())else 2)
pr=json.loads((out/'probe.json').read_text());assert pr['terminal']=='STUDIO_PREFLIGHT_SOURCE_CAMERA_PASS_ONLY' and pr['inputSHA']==H(model) and pr['preregSHA']==H(p/'studio-prereg-v2.json');assert pr['rows']==[inspect(v)for v in pre['views']]
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=17;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False;s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=560;s.render.resolution_y=560;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.view_settings.view_transform='AgX';s.view_settings.exposure=0;s.view_settings.gamma=1
s.world=bpy.data.worlds.new('fixed neutral studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.38,.38,.38,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.35
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));floor=bpy.context.object;m=bpy.data.materials.new('studio neutral floor');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.2,.22,.24,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.55;floor.data.materials.append(m)
for n,pwr,xyz,size in [('soft key',180,(-1.7,-2,2.0),2.1),('fill',120,(1.8,-1,1.6),1.5),('rear rim',150,(0,1.5,1.9),1.8)]:
 bpy.ops.object.light_add(type='AREA',location=xyz);l=bpy.context.object;l.name=n;l.data.energy=pwr;l.data.shape='DISK';l.data.size=size;point(l,(0,0,.425))
rec=[]
for v in pre['views']:
 available=int(next(x.split()[1] for x in P('/proc/meminfo').read_text().splitlines() if x.startswith('MemAvailable:')));assert available>=4500000,('LOW_MEMORY_GATE',available);print('MEMORY_GATE_KiB',v['name'],available,flush=True)
 set_cam(v);target=out/(v['name']+'.png');s.render.filepath=str(target);t=time.monotonic();bpy.ops.render.render(write_still=True);rec.append({'image':target.name,'sha256':H(target),'seconds':time.monotonic()-t})
(out/'render-receipt.json').write_text(json.dumps({'terminal':'ACTUAL_STUDIO_REFERENCE_ONLY','preregSHA':H(p/'studio-prereg-v2.json'),'probeSHA':H(out/'probe.json'),'modelSHA':H(model),'frames':rec,'blender':bpy.app.version_string,'physicalSupport':False,'wholeProductVisualAdmission':False},indent=2)+'\n')
