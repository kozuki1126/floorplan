#!/usr/bin/env python3
"""Exact source model studio only, CPU1 isolated; no physical surface or actual installation claim."""
import bpy,sys,json,hashlib,struct
from pathlib import Path
from mathutils import Vector
P=Path(sys.argv[sys.argv.index('--')+1]);proof=Path(sys.argv[sys.argv.index('--')+2]);mode=sys.argv[sys.argv.index('--')+3]
assert mode in ('front-top','rear-top')
arm=sys.argv[sys.argv.index('--')+4];out=Path(sys.argv[sys.argv.index('--')+5]);assert arm in ('A0','B','A1')
assert out.is_dir() and out.resolve()!=P.resolve()
ID='maruzen-mew-s350-closed-off-float-stop-unmounted-reference';glb=P/f'{ID}-near.glb';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads(proof.read_bytes());assert r['terminal']=='MEW_S350_RAW_CLOSED_STATIC_REFERENCE_PASS_ONLY'and r['assetId']==ID
row=next(x for x in r['lods']if x['lod']=='near');assert row['sha256']==H(glb)and row['triangles']==2808 and row['draws']==5
if arm!='A0':
 freeze=json.loads((out/'prefreeze.json').read_bytes());assert freeze['terminal']=='MEW_CG_BRUSHED_A0_PREFREEZE_PASS_ONLY'
 assert set(freeze['proofs'])=={'front-top','rear-top'}
 for v,q in freeze['proofs'].items():
  assert H(out/f'{v}-A0.json')==q['receiptSha'] and H(out/f'{v}-A0.png')==q['pngSha']
dst=out/f'{mode}-{arm}.png';receipt=out/f'{mode}-{arm}.json';assert not dst.exists()and not receipt.exists()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
meshes=[o for o in s.objects if o.type=='MESH'];assert len(meshes)==5
bpy.context.view_layer.update()
for o in meshes:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in meshes)==2808
p=[o.matrix_world@v.co for o in meshes for v in o.data.vertices]
bb=[min(v[k]for v in p)*1000 for k in range(3)]+[max(v[k]for v in p)*1000 for k in range(3)]
assert max(abs(a-b)for a,b in zip(bb,[-175,-250,0,175,225,270]))<.05,(mode,bb)
mats={m.name:m for o in meshes for m in o.data.materials}
assert set(mats)=={'SUS430_body_number4_proxy','SUS304_wet_lids_pots_drain_proxy','dark_NBR_panel_OFF_proxy','orange_control_graphic_proxy','green_drain_lever_proxy'}
read={}
for k,m in mats.items():
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');read[k]={'rgb':list(bs.inputs['Base Color'].default_value)[:3],'metallic':float(bs.inputs['Metallic'].default_value),'roughness':float(bs.inputs['Roughness'].default_value),'alpha':float(bs.inputs['Alpha'].default_value)};assert read[k]['alpha']==1
# One predeclared CG-only shader treatment: SUS430 #4 cabinet anisotropy, plus tangent direction hypothesis.
# All raw GLB data untouched. Horizontal tangent perpendicular to normal and up axis;
# horizontal faces retain world X tangent. Direction/amount are illustrative, not measured factory BRDF.
cab=mats['SUS430_body_number4_proxy'];nt=cab.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
ani=bs.inputs.get('Anisotropic IOR Level');ani=ani if ani is not None else bs.inputs.get('Anisotropic');tan=bs.inputs.get('Tangent')
assert ani is not None and tan is not None and not ani.is_linked and not tan.is_linked and float(ani.default_value)==0
def graph_state():
 result={}
 for k,m in mats.items():
  q=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
  def inp(v):
   try:return list(v.default_value)
   except TypeError:return float(v.default_value)
  result[k]={'inputs':{v.name:inp(v) for v in q.inputs if hasattr(v,'default_value')},'nodes':sorted((n.name,n.bl_idname) for n in m.node_tree.nodes),'links':sorted((l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name) for l in m.node_tree.links)}
 return result
beforeGraph=graph_state()
if arm=='B':
 def node(typ,name):
  n=nt.nodes.new(typ);n.name=name;return n
 def vop(op,name):
  n=node('ShaderNodeVectorMath',name);n.operation=op;return n
 def link(a,b):nt.links.new(a,b)
 n=node('ShaderNodeNewGeometry','MEW_CG_ONLY_Geometry')
 cross=vop('CROSS_PRODUCT','MEW_CG_ONLY_NodeCross');link(n.outputs['Normal'],cross.inputs[0]);cross.inputs[1].default_value=(0,0,1)
 length=vop('LENGTH','MEW_CG_ONLY_NodeLength');link(cross.outputs['Vector'],length.inputs[0])
 small=node('ShaderNodeMath','MEW_CG_ONLY_NodeNearHorizontal');small.operation='LESS_THAN';link(length.outputs['Value'],small.inputs[0]);small.inputs[1].default_value=.01
 fallback=vop('SCALE','MEW_CG_ONLY_NodeFallback');fallback.inputs[0].default_value=(1,0,0);link(small.outputs[0],fallback.inputs['Scale'])
 add=vop('ADD','MEW_CG_ONLY_NodeAdd');link(cross.outputs['Vector'],add.inputs[0]);link(fallback.outputs['Vector'],add.inputs[1])
 norm=vop('NORMALIZE','MEW_CG_ONLY_NodeNormalize');link(add.outputs['Vector'],norm.inputs[0]);link(norm.outputs['Vector'],tan);ani.default_value=.55
afterGraph=graph_state()
assert all(beforeGraph[k]==afterGraph[k] for k in mats if k!=cab.name)
if arm!='B':assert beforeGraph==afterGraph
else:
 assert abs(float(ani.default_value)-.55)<1e-6 and tan.is_linked
 assert all(v==afterGraph[cab.name]['inputs'][k]for k,v in beforeGraph[cab.name]['inputs'].items()if k!=ani.name)
# Explicit neutral studio-only ground (not authored installation host or included in model).
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.003));floor=bpy.context.object;floor.name='CG_ONLY_neutral_studio_backdrop';m=bpy.data.materials.new('CG_ONLY_studio_backdrop');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.12,.135,.14,1);bs.inputs['Roughness'].default_value=.7;floor.data.materials.append(m)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
target=(0,-.0125,.135)
loc=(.72,-1.05,.75)if mode=='front-top'else(-.65,.95,.62)
bpy.ops.object.camera_add(location=loc);cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.82;aim(cam,target);s.camera=cam
lights=[((-.55,-.65,.85),65,.65),((.75,-.2,.55),35,.55),((0,.75,.85),75,.55)]
for pos,power,sz in lights:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=sz;o.data.size_y=sz*1.25;aim(o,target)
if s.world is None:s.world=bpy.data.worlds.new('CG_ONLY_neutral_studio_world')
s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.18,.18,.18,1);bg.inputs[1].default_value=.30
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.seed=17;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=s.render.resolution_y=640;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.film_transparent=False
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
# Frozen image-coordinate core rectangles only, all pixels must independently first hit nominated role.
# These coordinates were proposed on historical V2 A0 images only, not candidate B.
rois={'front-top':{'cabinet_front':([145,325,292,373],cab.name),'cabinet_side':([380,299,465,348],cab.name),'lid_control':([260,214,300,224],'SUS304_wet_lids_pots_drain_proxy'),'panel_control':([210,422,262,464],'orange_control_graphic_proxy')},'rear-top':{'cabinet_back':([135,322,280,376],cab.name),'cabinet_side':([370,276,450,327],cab.name),'lid_control':([288,207,314,215],'SUS304_wet_lids_pots_drain_proxy')}}[mode]
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();right=cam.matrix_world.to_quaternion()@Vector((1,0,0));up=cam.matrix_world.to_quaternion()@Vector((0,1,0));forward=cam.matrix_world.to_quaternion()@Vector((0,0,-1))
roiProof={}
for name,(box,owner) in rois.items():
 x0,y0,x1,y1=box;counts={};ownerPixels=[]
 for yy in range(y0,y1):
  for xx in range(x0,x1):
   origin=cam.location+right*((xx+.5-320)*.82/640)+up*((320-yy-.5)*.82/640)
   hit,_,_,fi,obj,_=s.ray_cast(dg,origin,forward,distance=10)
   mat=obj.data.materials[obj.data.polygons[fi].material_index].name if hit and obj.type=='MESH' else 'NO_HIT'
   counts[mat]=counts.get(mat,0)+1
   if mat==owner:ownerPixels.append((xx,yy))
 pts=set(ownerPixels);core=[(xx,yy)for xx,yy in ownerPixels if all((xx+dx,yy+dy)in pts for dx in range(-2,3)for dy in range(-2,3))]
 roiProof[name]={'box':box,'owner':owner,'counts':counts,'core':core}
# Fail closed before render if the old-camera ROI is not entirely declared source material.
assert all(q['counts']=={q['owner']:(q['box'][2]-q['box'][0])*(q['box'][3]-q['box'][1])} if name.startswith('cabinet_') else len(q['core'])>=60 for name,q in roiProof.items()),{k:{a:b for a,b in v.items()if a!='core'}for k,v in roiProof.items()}
if arm!='A0':
 control=json.loads((out/f'{mode}-A0.json').read_bytes())
 assert json.loads(json.dumps(roiProof))==control['roiProof'] and json.loads(json.dumps(beforeGraph))==control['graphBefore']
s.render.filepath=str(dst);bpy.ops.render.render(write_still=True)
img=dst.read_bytes();assert img[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',img,16)==(640,640)and img[24:26]==bytes([8,2]) and H(glb)==row['sha256']
receipt.write_text(json.dumps({'terminal':'MEW_S350_ACTUAL_STUDIO_CAPTURE_ONLY_VISUAL_REVIEW_PENDING','scope':'analytic model closed empty OFF, float-stop supplied but unmounted, source datum reference H270 estimated. Neutral studio ground/light not actual support or electrical/thermal/installation data','rawSha':H(glb),'actualImportedTriangles':2808,'actualImportedBoundsMm':bb,'materialReadback':read,'mode':mode,'arm':arm,'graphBefore':beforeGraph,'graphAfter':afterGraph,'roiProof':roiProof,'anisotropyHypothesis':{'amount':.55,'direction':'cross(world normal,world up), fallback world X for horizontal faces; unmeasured'},'imageSha256':H(dst),'imageBytes':len(img),'profile':{'camera':loc,'target':target,'ortho':.82,'resolution':[640,640],'samples':48,'seed':17,'threads':1,'denoise':False,'adaptive':False,'lights':lights},'reviewCriteria':'two independent rounded lids and actual recessed cups/bridge handles, compact cabinet proportions, green drain and OFF controls front, four feet and no fake functional display, source body reference only, no whole quality claim'},indent=2))
