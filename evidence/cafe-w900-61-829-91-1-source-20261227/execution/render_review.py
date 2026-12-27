"""Fixed independent Blender studio diagnostic. No source geometry/material or raw GLB edits."""
import bpy,sys,pathlib,json,hashlib
from mathutils import Vector
def hashbytes(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(x):return hashlib.sha256(json.dumps(x,sort_keys=True,separators=(',',':')).encode()).hexdigest()
args=sys.argv[sys.argv.index('--')+1:];out=pathlib.Path(args[0]);assert not out.exists();out.mkdir()
source=pathlib.Path(bpy.data.filepath);assert source.is_file() and source.name.endswith('-near.blend')
ID='storeexpress-61-829-91-1-white-flat-open-w900-h900-reference'
scene=bpy.context.scene
asset=[o for o in scene.objects if o.get('assetId')==ID];assert len(asset)==5 and all(o.type=='MESH' for o in asset)
def fp():
 rows=[]
 for o in sorted(asset,key=lambda x:x.name):
  mats=[]
  for m in o.data.materials:
   bs=m.node_tree.nodes.get('Principled BSDF');mats.append({'name':m.name,'baseColor':list(bs.inputs['Base Color'].default_value),'metal':bs.inputs['Metallic'].default_value,'rough':bs.inputs['Roughness'].default_value,'nodes':sorted((n.name,n.bl_idname)for n in m.node_tree.nodes),'links':sorted((l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in m.node_tree.links)})
  rows.append({'name':o.name,'matrix':[list(x)for x in o.matrix_world],'hide_render':o.hide_render,'vertices':[list(v.co)for v in o.data.vertices],'faces':[list(p.vertices)for p in o.data.polygons],'mats':mats})
 return digest(rows)
base=fp()
# Only diagnostic stage floor/camera/lights. No model object is changed; no new .blend save.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0008));floor=bpy.context.object;floor.name='DIAGNOSTIC_FLOOR_ONLY'
m=bpy.data.materials.new('Studio gray floor only');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.24,.26,.28,1);bs.inputs['Roughness'].default_value=.82;floor.data.materials.append(m)
world=bpy.data.worlds.new('Independent neutral studio');scene.world=world;world.use_nodes=True;w=world.node_tree.nodes.get('Background');w.inputs['Color'].default_value=(.72,.77,.86,1);w.inputs['Strength'].default_value=.35
def area(name,loc,power,size):
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.5))-o.location).to_track_quat('-Z','Y').to_euler();return o
lights=[area('Studio key',(-2,-3,4),700,3),area('Studio fill',(2,2,3),400,2.5),area('Studio top',(0,0,4),300,2)]
camdata=bpy.data.cameras.new('Fixed orthographic diagnostic');camdata.type='ORTHO';cam=bpy.data.objects.new('Fixed orthographic diagnostic',camdata);scene.collection.objects.link(cam);scene.camera=cam
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=24;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=1
scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
views=[('staff-straight',(0,-2.6,1.05),1.42,(0,0,.45)),('staff-oblique',(1.5,-2.4,1.45),1.55,(0,0,.45)),('customer-oblique',(-1.5,2.4,1.45),1.55,(0,0,.45)),('top',(0,-.35,2.8),1.35,(0,0,.45)),('staff-oblique-second-light',(1.5,-2.4,1.45),1.55,(0,0,.45))]
r={'terminal':'HOLD','sourceSHA':hashbytes(source),'assetFingerprint':base,'views':[],'backend':'Cycles CPU1 24spp denoise OFF (no Astra claim)','scope':'original asset geometry/material unchanged; diagnostic lights/floor and camera only, not manufacturer exact finish or app visualization'}
try:
 for name,loc,scale,target in views:
  if name.endswith('second-light'):
   lights[0].data.energy=400;lights[1].data.energy=650;lights[2].data.energy=300
  assert fp()==base
  cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camdata.ortho_scale=scale
  p=out/(name+'.png');scene.render.filepath=str(p);bpy.ops.render.render(write_still=True);assert p.is_file() and p.stat().st_size>0
  assert fp()==base
  r['views'].append({'name':name,'camera':loc,'target':target,'orthographicScale':scale,'lightWatts':[o.data.energy for o in lights],'sha256':hashbytes(p),'bytes':p.stat().st_size})
  (out/'render-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
 r['terminal']='W900_STUDIO_STILLS_RENDERED_VISUAL_REVIEW_PENDING'
finally:(out/'render-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
assert r['terminal'].endswith('VISUAL_REVIEW_PENDING')
