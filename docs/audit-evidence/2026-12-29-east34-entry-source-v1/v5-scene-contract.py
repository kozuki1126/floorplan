"""East34 V5 shared exact scene contract. Used only by root materialization and fresh reopen.
No rendering, source modification or resource threshold relaxation in this helper."""
import hashlib,json,importlib.util,struct,shutil,math
from pathlib import Path as P
import bpy,numpy as np
from mathutils import Vector
def sha_file(path):
 h=hashlib.sha256()
 with P(path).open('rb')as f:
  for x in iter(lambda:f.read(1024*1024),b''):h.update(x)
 return h.hexdigest()
def exact_module(p,h):
 assert sha_file(p)==h,(p,sha_file(p),h);s=importlib.util.spec_from_file_location('v5_exact_'+P(p).stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def normalize(v):return json.loads(json.dumps(v,allow_nan=False,sort_keys=True))
def same(a,b):return normalize(a)==normalize(b)
def resource(d):
 v=P('/proc/meminfo').read_text().splitlines();g=P('/proc/self/status').read_text().splitlines()
 return {'MemAvailableKiB':int(next(x.split()[1]for x in v if x.startswith('MemAvailable:'))),'processRSSKiB':int(next(x.split()[1]for x in g if x.startswith('VmRSS:'))),'tmpFreeBytes':shutil.disk_usage('/tmp').free,'stageFreeBytes':shutil.disk_usage(d).free}
def require_resource(d):
 r=resource(d);assert r['MemAvailableKiB']>=4500000 and min(r['tmpFreeBytes'],r['stageFreeBytes'])>=300*1024**2,('RESOURCE_HOLD',r);return r
def tri_count(obs):
 n=0
 for o in obs:
  if o.type=='MESH':o.data.calc_loop_triangles();n+=len(o.data.loop_triangles)
 return n
def roster(obs,base):
 rows=[]
 for o in sorted(obs,key=lambda x:x.name):
  r=base.object_role(o);row={'name':o.name,'type':o.type,'parentName':o.parent.name if o.parent else None,'dataName':o.data.name if o.data else None,'hideRender':bool(o.hide_render),'nativeRole':r,'contextRole':str(o['sourceRole'])if o.get('presentationContextOnly')else None,'contextClassification':str(o['contextClassification'])if o.get('presentationContextOnly')else None}
  if o.type=='MESH':
   o.data.calc_loop_triangles();row.update(triangles=len(o.data.loop_triangles),vertices=len(o.data.vertices),materials=[s.material.name if s.material else None for s in o.material_slots])
  rows.append(row)
 return rows
def image_closure(obs):
 mats={s.material for o in obs if o.type=='MESH'for s in o.material_slots if s.material};images={}
 for mat in sorted(mats,key=lambda z:z.name):
  if not mat.node_tree:continue
  for node in sorted(mat.node_tree.nodes,key=lambda z:z.name):
   im=getattr(node,'image',None)
   if im is not None:
    if im.name not in images:
     # No external texture lookup; only existing packed dependency closure.
     assert len(im.packed_files)>0,('UNPACKED_SOURCE_IMAGE_HOLD',im.name,im.source,im.filepath)
     images[im.name]={'name':im.name,'source':im.source,'size':list(im.size),'colorspace':im.colorspace_settings.name,'alphaMode':im.alpha_mode,'packedFiles':[{'bytes':len(f.packed_file.data),'sha256':hashlib.sha256(f.packed_file.data).hexdigest()}for f in im.packed_files],'uses':[]}
    images[im.name]['uses'].append([mat.name,node.name])
 return list(images.values())
def config(sc):
 return [sc.render.engine,sc.cycles.device,sc.cycles.samples,sc.cycles.seed,sc.cycles.use_denoising,sc.cycles.use_adaptive_sampling,sc.cycles.max_bounces,sc.cycles.diffuse_bounces,sc.cycles.glossy_bounces,sc.cycles.transmission_bounces,sc.render.threads_mode,sc.render.threads,sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage,sc.render.pixel_aspect_x,sc.render.pixel_aspect_y,sc.render.image_settings.file_format,sc.render.image_settings.color_mode,sc.render.image_settings.color_depth,sc.render.use_motion_blur,sc.render.use_persistent_data,sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure,sc.view_settings.gamma]
def world(sc):
 assert sc.world and sc.world.use_nodes
 nt=sc.world.node_tree;bg=nt.nodes.get('Background');assert bg and abs(bg.inputs[1].default_value-.45)<=1e-6 and np.max(np.abs(np.array(bg.inputs[0].default_value)-[.65,.65,.65,1]))<=1e-6
 return {'name':sc.world.name,'nodes':sorted([n.name,n.bl_idname]for n in nt.nodes),'links':sorted([l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in nt.links),'background':list(bg.inputs[0].default_value),'strength':float(bg.inputs[1].default_value)}
def rig(sc,groups,pf,adj,light):
 objs=lambda key:[sc.objects[n]for n in groups[key]]
 q=pf['newVirtualLights'];old=objs('oldLights');proxies=objs('proxies');added=objs('addedLights')
 assert len(old)==len(proxies)==3 and len(added)==len(q)==8 and all(o.type=='LIGHT'for o in old+proxies+added)
 return {'world':[.65,.65,.65,.45],'oldW1Lights':[adj.oldrecord(z)for z in old],'kitchenProxies':[adj.proxyrecord(z)for z in proxies],'eightVirtual':[light.light_row(z,x,adj)for z,x in zip(added,q)]}
def camera(cam):
 d=cam.data
 return {'name':cam.name,'matrix':list(map(list,cam.matrix_world)),'lens':[d.type,d.sensor_fit,d.lens,d.sensor_width,d.sensor_height,d.clip_start,d.clip_end]}
def grouped(sc,groups):
 a={key:[sc.objects[n]for n in names]for key,names in groups.items()}
 flat=[o.name for z in a.values()for o in z];assert len(flat)==len(set(flat)) and set(flat)==set(o.name for o in sc.objects)
 return a
