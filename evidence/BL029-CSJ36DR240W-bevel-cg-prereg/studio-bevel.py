#!/usr/bin/env python3
"""Exact source model studio only, CPU1 isolated; no physical surface or actual installation claim."""
import bpy,sys,json,hashlib,struct
from pathlib import Path
from mathutils import Vector
P=Path(sys.argv[sys.argv.index('--')+1]);proof=Path(sys.argv[sys.argv.index('--')+2]);mode=sys.argv[sys.argv.index('--')+3]
assert mode in ('front-top','rear-top')
arm=sys.argv[sys.argv.index('--')+4];out=Path(sys.argv[sys.argv.index('--')+5]);assert arm in ('A0','B','A1') and out.is_dir() and out.resolve()!=P.resolve()
ID='citizen-csj36dr240w-closed-off-reference';glb=P/f'{ID}-near.glb';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads(proof.read_bytes());assert r['terminal']=='CSJ36DR240W_RAW_CLOSED_OFF_REFERENCE_PASS_ONLY'and r['assetId']==ID
row=next(x for x in r['lods']if x['lod']=='near');assert row['sha256']==H(glb)and row['triangles']==1092 and row['draws']==4
if arm!='A0':
 freeze=json.loads((out/'prefreeze.json').read_bytes());assert freeze['terminal']=='CSJ36_BEVEL_A0_PREFREEZE_PASS_ONLY'
 assert set(freeze['views'])=={'front-top','rear-top'}
 for v,q in freeze['views'].items():assert H(out/f'{v}-A0.json')==q['receiptSha'] and H(out/f'{v}-A0.png')==q['imageSha']
dst=out/f'{mode}-{arm}.png';receipt=out/f'{mode}-{arm}.json';assert not dst.exists()and not receipt.exists()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
meshes=[o for o in s.objects if o.type=='MESH'];assert len(meshes)==4
bpy.context.view_layer.update()
for o in meshes:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in meshes)==1092
p=[o.matrix_world@v.co for o in meshes for v in o.data.vertices]
bb=[min(v[k]for v in p)*1000 for k in range(3)]+[max(v[k]for v in p)*1000 for k in range(3)]
assert max(abs(a-b)for a,b in zip(bb,[-139,-200,0,139,197.5,108]))<.05,(mode,bb)
mats={m.name:m for o in meshes for m in o.data.materials}
assert set(mats)=={'white_coated_shell_proxy','white_closed_drawer_face_proxy','silver_center_lock_proxy','dark_rubber_and_lock_proxy'}
read={}
for k,m in mats.items():
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');read[k]={'rgb':list(bs.inputs['Base Color'].default_value)[:3],'metallic':float(bs.inputs['Metallic'].default_value),'roughness':float(bs.inputs['Roughness'].default_value),'alpha':float(bs.inputs['Alpha'].default_value)};assert read[k]['alpha']==1
# Only this reversible shell normal shader changes. Raw geometry/GLB unmodified.
shell=mats['white_coated_shell_proxy'];nt=shell.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
assert not bs.inputs['Normal'].is_linked
def graph():
 result={}
 for k,m in mats.items():
  q=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
  def val(v):
   try:return list(v.default_value)
   except TypeError:return float(v.default_value)
  result[k]={'inputs':{v.name:val(v) for v in q.inputs if hasattr(v,'default_value')},'nodes':sorted((n.name,n.bl_idname) for n in m.node_tree.nodes),'links':sorted((l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in m.node_tree.links)}
 return result
before=graph()
if arm=='B':
 n=nt.nodes.new('ShaderNodeBevel');n.name='CSJ36_CG_ONLY_edge_normal_reference';n.samples=4;n.inputs['Radius'].default_value=.0015
 nt.links.new(n.outputs['Normal'],bs.inputs['Normal'])
 assert n.samples==4 and abs(float(n.inputs['Radius'].default_value)-.0015)<1e-8 and bs.inputs['Normal'].is_linked
after=graph()
if arm=='B':
 assert all(before[k]==after[k]for k in mats if k!=shell.name)
 assert before[shell.name]['inputs']==after[shell.name]['inputs']
 assert len(after[shell.name]['nodes'])==len(before[shell.name]['nodes'])+1 and len(after[shell.name]['links'])==len(before[shell.name]['links'])+1
else:assert before==after
# Explicit neutral studio-only ground (not authored installation host or included in model).
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.003));floor=bpy.context.object;floor.name='CG_ONLY_neutral_studio_backdrop';m=bpy.data.materials.new('CG_ONLY_studio_backdrop');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.12,.135,.14,1);bs.inputs['Roughness'].default_value=.7;floor.data.materials.append(m)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
target=(0,-.00125,.054)
loc=(.55,-.88,.51)if mode=='front-top'else(-.55,.88,.51)
bpy.ops.object.camera_add(location=loc);cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.64;aim(cam,target);s.camera=cam
lights=[((-.55,-.65,.85),25,.45),((.75,-.2,.55),16,.40),((0,.75,.85),30,.45)]
for pos,power,sz in lights:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=sz;o.data.size_y=sz*1.25;aim(o,target)
if s.world is None:s.world=bpy.data.worlds.new('CG_ONLY_neutral_studio_world')
s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.18,.18,.18,1);bg.inputs[1].default_value=.30
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.seed=17;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=s.render.resolution_y=640;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.film_transparent=False
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
# Predeclared source-derived screen measurement; fixed source corners and actual fixed camera.
# Visible mutual face edges (not silhouette), middle 60%; core ±1.5px, shoulders 3.5..6px.
from bpy_extras.object_utils import world_to_camera_view
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
right=cam.matrix_world.to_quaternion()@Vector((1,0,0));up=cam.matrix_world.to_quaternion()@Vector((0,1,0));forward=cam.matrix_world.to_quaternion()@Vector((0,0,-1))
def role(x,y):
 origin=cam.location+right*((x+.5-320)*.64/640)+up*((320-y-.5)*.64/640)
 hit,_,_,fi,obj,_=s.ray_cast(dg,origin,forward,distance=10)
 return obj.data.materials[obj.data.polygons[fi].material_index].name if hit and obj.type=='MESH' else 'NO_HIT'
def project(p):
 r=world_to_camera_view(s,cam,Vector(p));return (r.x*640,(1-r.y)*640)
xx=.139 if mode=='front-top'else-.139;yy=-.1975 if mode=='front-top'else.1975;zz=.108
edges={'top_front_rear':([-.139,yy,zz],[.139,yy,zz]),'top_side':([xx,-.1975,zz],[xx,.1975,zz]),'upright_corner':([xx,yy,.010],[xx,yy,zz])}
masks={}
for name,(p,q)in edges.items():
 ax,ay=project(p);bx,by=project(q);dx=bx-ax;dy=by-ay;L=(dx*dx+dy*dy)**.5
 groups={'core':[],'minus':[],'plus':[]}
 for y in range(max(0,int(min(ay,by))-7),min(640,int(max(ay,by))+8)):
  for x in range(max(0,int(min(ax,bx))-7),min(640,int(max(ax,bx))+8)):
   t=((x+.5-ax)*dx+(y+.5-ay)*dy)/(L*L);d=((x+.5-ax)*(-dy)+(y+.5-ay)*dx)/L
   if not .2<=t<=.8:continue
   group='core'if abs(d)<=1.5 else 'minus'if -6<=d<=-3.5 else'plus'if 3.5<=d<=6 else None
   if group and role(x,y)==shell.name:groups[group].append([x,y])
 assert all(len(v)>=20 for v in groups.values()),(mode,name,{k:len(v)for k,v in groups.items()})
 masks[name]={'sourceWorldM':[p,q],'projectionPx':[[ax,ay],[bx,by]],'groups':groups}
# Fixed control boxes seen only on historical A0, then independent actual first-hit role filtering.
spec={'front-top':{'shell_top':([310,221,400,260],{shell.name}),'drawer_face':([135,352,180,380],{'white_closed_drawer_face_proxy'}),'lock':([203,385,228,409],{'silver_center_lock_proxy','dark_rubber_and_lock_proxy'})},'rear-top':{'shell_top':([310,221,400,260],{shell.name}),'shell_back':([135,352,180,380],{shell.name})}}[mode]
controls={}
for name,(box,owners)in spec.items():
 x0,y0,x1,y1=box;pts=[[x,y]for y in range(y0,y1)for x in range(x0,x1)if role(x,y)in owners]
 assert len(pts)>=(12 if name=='lock'else 500),(mode,name,len(pts))
 controls[name]={'box':box,'roles':sorted(owners),'pixels':pts}
if arm!='A0':
 prev=json.loads((out/f'{mode}-A0.json').read_bytes())
 assert json.loads(json.dumps(masks))==prev['masks'] and controls==prev['controls'] and json.loads(json.dumps(before))==prev['graphBefore']
s.render.filepath=str(dst);bpy.ops.render.render(write_still=True)
img=dst.read_bytes();assert img[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',img,16)==(640,640)and img[24:26]==bytes([8,2]) and H(glb)==row['sha256']
receipt.write_text(json.dumps({'terminal':'CSJ36DR240W_ACTUAL_STUDIO_CAPTURE_ONLY_VISUAL_REVIEW_PENDING','scope':'analytic model closed empty OFF, nominal shell 278x395x108 including rubber feet, estimated 2.5mm lock projection beyond body; no mounting or physical occupied assurance. Neutral studio ground/light not actual support/electrical/installation data','rawSha':H(glb),'actualImportedTriangles':1092,'actualImportedBoundsMm':bb,'materialReadback':read,'mode':mode,'arm':arm,'graphBefore':before,'graphAfter':after,'masks':masks,'controls':controls,'shaderHypothesis':{'radiusM':.0015,'samples':4,'material':'white_coated_shell_proxy only','scope':'unmeasured normal rounding, not geometry or manufacturer radius'},'imageSha256':H(dst),'imageBytes':len(img),'profile':{'camera':loc,'target':target,'ortho':.64,'resolution':[640,640],'samples':48,'seed':17,'threads':1,'denoise':False,'adaptive':False,'lights':lights},'reviewCriteria':'white cabinet proportions, genuine closed drawer perimeter recess, centered lock, dark low feet/contact, rear slot and hole recess visual proxy, no added money/keys/operation. Source white rear only detail photo, no whole quality claim'},indent=2))
