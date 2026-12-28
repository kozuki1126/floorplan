"""Blender1 per-arm import-only diagnostic. Invoke in a fresh process, no render."""
import bpy,sys,pathlib,hashlib,json,resource,time,os
import numpy as np
from mathutils import Euler,Vector,Quaternion,Color,Matrix
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
PINS={'A0':'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','B':'ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e','A1':'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'}
def mem():
 d={}
 for l in P('/proc/self/status').read_text().splitlines():
  if l.startswith(('VmRSS:','VmHWM:','VmSize:')):d[l.split(':')[0]]=int(l.split()[1])
 d['ruMaxRssKiB']=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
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
 assert arm in PINS;path=P(p);receipt=P(out)
 assert path.is_file()and not path.is_symlink()and H(path.read_bytes())==PINS[arm]and not receipt.exists()
 r=dict(terminal='HOLD_RENDER_IMAGE_ALIAS_IMPORT_ONLY',arm=arm,rawSHA=PINS[arm],blenderVersion=bpy.app.version_string,scope='private import, no render/native/ordinary/GPU/visual admission',mem={})
 def save():receipt.write_text(json.dumps(r,indent=2,sort_keys=True,allow_nan=False)+'\n')
 try:
  bpy.ops.wm.read_factory_settings(use_empty=True)
  existing={im.as_pointer()for im in bpy.data.images}
  r['mem']['beforeImport']=mem();t=time.monotonic()
  assert bpy.ops.import_scene.gltf(filepath=str(path))=={'FINISHED'}
  bpy.context.view_layer.update()
  r['elapsedImportSeconds']=time.monotonic()-t;r['mem']['afterImport']=mem()
  images=[im for im in bpy.data.images if im.as_pointer()not in existing]
  assert images and all(im.source=='FILE' and im.packed_file for im in images),'unowned/unpacked image'
  # First-touch all actual image objects, not one reference per texture wrapper.
  bykey={};imrows=[]
  for im in images:
   w,h=map(int,im.size);channels=im.channels;assert w>0 and h>0 and channels in (3,4)
   n=len(im.pixels);assert n==w*h*channels or n==w*h*4
   arr=np.empty(n,dtype=np.float32);im.pixels.foreach_get(arr)
   assert np.all(np.isfinite(arr))
   k=dict(w=w,h=h,channels=channels,floatCount=n,floatSHA256=H(arr.tobytes()),colorSpace=im.colorspace_settings.name,alphaMode=im.alpha_mode)
   del arr
   bykey[im.as_pointer()]=k;imrows.append(k)
  r['imageObjects']=len(images);r['images']=sorted(imrows,key=lambda q:json.dumps(q,sort_keys=True));r['mem']['afterForcedPixels']=mem()
  materials={}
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
    if node.bl_idname=='ShaderNodeNormalMap':val.update(space=node.space,uvMap=node.uv_map)
    if node.bl_idname=='ShaderNodeUVMap':val['uvMap']=node.uv_map
    if node.bl_idname=='ShaderNodeVectorMath':val['operation']=node.operation
    if node.bl_idname=='ShaderNodeMath':val.update(operation=node.operation,useClamp=node.use_clamp)
    if node.bl_idname=='ShaderNodeMix':val.update(dataType=node.data_type,blendType=node.blend_type,clampFactor=node.clamp_factor,clampResult=node.clamp_result)
    nodes[node.name]=val
   links=sorted((l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier)for l in m.node_tree.links)
   materials[m.name]=dict(nodes=nodes,links=links,diffuse=fval(m.diffuse_color),metallic=m.metallic,roughness=m.roughness)
  r['materials']=materials;r['textureNodeSlots']=sum(n['type']=='ShaderNodeTexImage'for m in materials.values()for n in m['nodes'].values())
  objects={}
  for obj in bpy.context.scene.objects:
   d=dict(type=obj.type,parent=obj.parent.name if obj.parent else None,matrix=[list(x)for x in obj.matrix_world],hideRender=obj.hide_render)
   if obj.type=='MESH':
    me=obj.data
    d.update(positions=arrays(me.vertices,'co',3,np.float32),loops=arrays(me.loops,'vertex_index',1,np.int32),polygonStarts=arrays(me.polygons,'loop_start',1,np.int32),polygonTotals=arrays(me.polygons,'loop_total',1,np.int32),polygonMaterial=arrays(me.polygons,'material_index',1,np.int32),materials=[s.material.name if s.material else None for s in obj.material_slots],uv={l.name:arrays(l.data,'uv',2,np.float32)for l in me.uv_layers})
   objects[obj.name]=d
  r['objects']=objects;r['mem']['afterAudit']=mem()
  assert H(path.read_bytes())==PINS[arm]
  r['terminal']='PASS_RENDER_IMAGE_ALIAS_IMPORT_ONLY';save()
 except Exception as e:r['error']=repr(e);r['mem']['failure']=mem();save();raise
main()
