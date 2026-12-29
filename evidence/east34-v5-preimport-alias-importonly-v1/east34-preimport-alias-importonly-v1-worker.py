"""Blender1 per-arm import-only diagnostic. Invoke in a fresh process, no render."""
import bpy,sys,pathlib,hashlib,json,resource,time,os,shutil
import numpy as np
from mathutils import Euler,Vector,Quaternion,Color,Matrix
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
PINS={'A0':'b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755','B':'93311613b762e15ee06843de3f2b90ab061501772ed8073aa67367d445828791','A1':'b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'}
def mem():
 d={}
 for l in P('/proc/self/status').read_text().splitlines():
  if l.startswith(('VmRSS:','VmHWM:','VmSize:')):d[l.split(':')[0]]=int(l.split()[1])
 d['ruMaxRssKiB']=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
 d['MemAvailableKiB']=next(int(l.split()[1])for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:'))
 return d
def fval(v):
 if isinstance(v,Euler):return {'type':'Euler','order':v.order,'xyz':[float(v.x),float(v.y),float(v.z)]}
 if isinstance(v,Vector):return {'type':'Vector','length':len(v),'components':[float(v[i])for i in range(len(v))]}
 if isinstance(v,Quaternion):return {'type':'Quaternion','wxyz':[float(v.w),float(v.x),float(v.y),float(v.z)]}
 if isinstance(v,Color):return {'type':'Color','rgb':[float(v.r),float(v.g),float(v.b)]}
 if isinstance(v,Matrix):return {'type':'Matrix','rows':len(v),'columns':len(v[0]),'values':[[float(v[i][j])for j in range(len(v[i]))]for i in range(len(v))]}
 if isinstance(v,(str,bool,int,float)):return v
 if hasattr(v,'__iter__'):return [fval(a)for a in v]
 raise TypeError('unsupported socket value '+str(type(v)))
def arrays(coll,attr,n,dt):
 a=np.empty(len(coll)*n,dtype=dt);coll.foreach_get(attr,a)
 return {'count':len(coll),'components':n,'dtype':a.dtype.str,'SHA256':H(a.tobytes())}
def main():
 arm,p,out=sys.argv[sys.argv.index('--')+1:]
 assert arm in PINS and len(os.sched_getaffinity(0))==1;path=P(p);receipt=P(out)
 expected=P('/workspace/scratch/ccdb7c42ce26/east34-v5-preimport-alias-v1/materialized-scene/private-image-alias.glb')if arm=='B'else P('/tmp/east34-entry-source-v1/actual-static-v3/private-import-only.glb');assert path==expected and str(receipt).startswith('/tmp/east34-preimport-alias-importonly-v1/')
 assert path.is_file()and not path.is_symlink()and H(path.read_bytes())==PINS[arm]and not receipt.exists()
 r=dict(terminal='HOLD_EAST34_PREIMPORT_ALIAS_IMPORT_ONLY',arm=arm,rawSHA=PINS[arm],blenderVersion=bpy.app.version_string,scope='private import, no render/native/ordinary/GPU/visual admission',mem={})
 def save():receipt.write_text(json.dumps(r,indent=2,sort_keys=True,allow_nan=False)+'\n')
 try:
  bpy.ops.wm.read_factory_settings(use_empty=True)
  existing={im.as_pointer()for im in bpy.data.images}
  assert bpy.app.version_string=='4.3.2'and H(P(bpy.app.binary_path).read_bytes())=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
  r['mem']['beforeImport']=mem();save();assert r['mem']['beforeImport']['MemAvailableKiB']>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage('/workspace/scratch/ccdb7c42ce26').free)>=300*1024**2
  t=time.monotonic()
  assert bpy.ops.import_scene.gltf(filepath=str(path))=={'FINISHED'}
  bpy.context.view_layer.update()
  r['elapsedImportSeconds']=time.monotonic()-t;r['mem']['afterImport']=mem()
  images=[im for im in bpy.data.images if im.as_pointer()not in existing]
  assert len(images)==(16 if arm=='B'else 293) and all(im.source=='FILE' and len(im.packed_files)==1 and im.packed_file for im in images),'unowned/unpacked image'
  # First-touch all actual image objects, not one reference per texture wrapper.
  bykey={};imrows=[]
  for im in images:
   w,h=map(int,im.size);channels=im.channels;assert w>0 and h>0 and channels in (3,4)
   n=len(im.pixels);assert n==w*h*channels or n==w*h*4
   arr=np.empty(n,dtype=np.float32);im.pixels.foreach_get(arr)
   assert np.all(np.isfinite(arr))
   payload=im.packed_file.data
   k=dict(w=w,h=h,channels=channels,floatCount=n,floatSHA256=H(arr.tobytes()),colorSpace=im.colorspace_settings.name,alphaMode=im.alpha_mode,packedSHA=H(payload),packedBytes=len(payload));del payload
   del arr
   bykey[im.as_pointer()]=k;imrows.append(k)
  r['imageObjects']=len(images);r['images']=sorted(imrows,key=lambda q:json.dumps(q,sort_keys=True));r['mem']['afterForcedPixels']=mem()
  materials={};uses=[];slots=0
  origin=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot/materialized-scene/receipt.json');ob=origin.read_bytes();assert H(ob)=='12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89';o=json.loads(ob);orig={(m,n):im for im in o['snapshotPackedImageClosure']for m,n in im['uses']};del o,ob;assert len(orig)==435
  for m in bpy.data.materials:
   assert m.use_nodes and m.node_tree
   nodes={}
   for node in m.node_tree.nodes:
    val=dict(type=node.bl_idname,label=node.label,mute=node.mute,inputs=[])
    for socket in node.inputs:
     d=dict(name=socket.name,identifier=socket.identifier,linked=socket.is_linked)
     if hasattr(socket,'default_value'):d['value']=fval(socket.default_value)
     val['inputs'].append(d)
    if node.bl_idname=='ShaderNodeTexImage':
     assert node.image and node.image.as_pointer()in bykey
     val['image']=bykey[node.image.as_pointer()]
     val.update(interpolation=node.interpolation,extension=node.extension,projection=node.projection,projectionBlend=node.projection_blend)
     val['textureMapping']={k:fval(getattr(node.texture_mapping,k))for k in ('vector_type','translation','rotation','scale','min','max','use_min','use_max','mapping_x','mapping_y','mapping_z')if hasattr(node.texture_mapping,k)}
     val['imageUser']={k:fval(getattr(node.image_user,k))for k in ('frame_current','frame_duration','frame_offset','frame_start','use_cyclic','use_auto_refresh','tile')if hasattr(node.image_user,k)}
     old=orig[m.name,node.name];im=val['image'];assert [im['w'],im['h']]==old['size']and im['colorSpace']==old['colorspace']and im['alphaMode']==old['alphaMode']and im['packedSHA']==old['packedFiles'][0]['sha256']and im['packedBytes']==old['packedFiles'][0]['bytes']
     uses.append([m.name,node.name,im['packedSHA'],im['floatSHA256']]);slots+=1
    if node.bl_idname=='ShaderNodeNormalMap':val.update(space=node.space,uvMap=node.uv_map)
    if node.bl_idname=='ShaderNodeUVMap':val['uvMap']=node.uv_map
    if node.bl_idname=='ShaderNodeVectorMath':val['operation']=node.operation
    if node.bl_idname=='ShaderNodeMath':val.update(operation=node.operation,useClamp=node.use_clamp)
    if node.bl_idname=='ShaderNodeMix':val.update(dataType=node.data_type,blendType=node.blend_type,clampFactor=node.clamp_factor,clampResult=node.clamp_result)
    nodes[node.name]=val
   links=sorted((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier)for l in m.node_tree.links)
   materials[m.name]=H(json.dumps(dict(nodes=nodes,links=links,diffuse=fval(m.diffuse_color),metallic=m.metallic,roughness=m.roughness),sort_keys=True,separators=(',',':'),allow_nan=False).encode())
  r['materialDigests']=materials;r['textureNodeSlots']=slots;r['semanticImageUseDigests']=sorted(uses);assert slots==len(orig)==435 and {(v[0],v[1])for v in uses}==set(orig)
  objects={}
  for obj in bpy.context.scene.objects:
   d=dict(type=obj.type,parent=obj.parent.name if obj.parent else None,matrix=[list(x)for x in obj.matrix_world],hideRender=obj.hide_render)
   if obj.type=='MESH':
    me=obj.data
    d.update(positions=arrays(me.vertices,'co',3,np.float32),loops=arrays(me.loops,'vertex_index',1,np.int32),polygonStarts=arrays(me.polygons,'loop_start',1,np.int32),polygonTotals=arrays(me.polygons,'loop_total',1,np.int32),polygonMaterial=arrays(me.polygons,'material_index',1,np.int32),materials=[s.material.name if s.material else None for s in obj.material_slots],uv={l.name:arrays(l.data,'uv',2,np.float32)for l in me.uv_layers},normals=arrays(me.corner_normals,'vector',3,np.float32))
   objects[obj.name]=H(json.dumps(d,sort_keys=True,separators=(',',':'),allow_nan=False).encode())
  r['objectDigests']=objects;r['mem']['afterAudit']=mem();assert min(x['MemAvailableKiB']for x in r['mem'].values())>=3145728
  assert H(path.read_bytes())==PINS[arm]
  r['terminal']='PASS_EAST34_PREIMPORT_ALIAS_IMPORT_ONLY';save()
 except Exception as e:r['error']=repr(e);r['mem']['failure']=mem();save();raise
main()
