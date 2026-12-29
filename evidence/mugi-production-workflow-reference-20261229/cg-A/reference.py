"""Independent MUGI source-A horizontal study only. No installed assembly or real workflow claim.
Source CG raw remains immutable. Restrict displayed original source owners to existing kitchen
fixtures, excluding three hypothetical substitutions. The slab is a diagram stage, not raw shell.
Oven deliberately floor-elevation standalone model (actual stand missing), not source 1380 assembly.
"""
import bpy,sys,pathlib,json,hashlib,math,time,struct
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
P=pathlib.Path; p=P('/tmp/mugi-flow-cg')
H=lambda v:hashlib.sha256(P(v).read_bytes()).hexdigest()
native=P('/tmp/mugi-flow/current30.floorplan.json');scenario=P('/tmp/mugi-flow/production-layout.json');cg=p/'current-cg.glb';ordinary=p/'current-native.glb'
assert H(native)=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
assert H(scenario)=='be564f4a41bacc695606c86698ddc1023300ae6ccd88ea6d6a8c10fc40a02200'
assert H(cg)=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09' and H(ordinary)=='eafc530c986e460435454ac937c46a74f4b2ae6216576aa8263fa66276163305'
j=json.loads(scenario.read_text());a=j['scenarios'][0]
pre='fixture-fictional-bakery-mugi-20261227-';kept={pre+q for q in ['blast','fridge','mixer','sink','ingredient-rack','prep-large','prep-mid','prep-small']}|{'fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1'}
removed=set(a['hypotheticalRemovedSourceIds'])
assert not (kept&removed)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(cg));s=bpy.context.scene;bpy.context.view_layer.update();src=list(s.objects)
def owner(o):
 while o:
  if 'cg_reference_owner' in o:return o['cg_reference_owner']
  if 'selectableId' in o:return o['selectableId']
  o=o.parent
 return None
def tri(o):o.data.calc_loop_triangles();return len(o.data.loop_triangles)
def fingerprint(obs):
 h=hashlib.sha256()
 for o in sorted(obs,key=lambda o:o.name):
  h.update(repr((o.name,owner(o),tuple(v for row in o.matrix_world for v in row))).encode())
  for v in o.data.vertices:h.update(struct.pack('<3d',*v.co))
  for q in o.data.polygons:h.update(repr((tuple(q.vertices),q.material_index)).encode())
  for sl in o.material_slots:
   m=sl.material;h.update(repr(m.name if m else None).encode())
   if m and m.use_nodes:
    for n in sorted(m.node_tree.nodes,key=lambda q:q.name):
     h.update(repr((n.name,n.bl_idname)).encode())
     for inp in n.inputs:
      if hasattr(inp,'default_value'):
       v=inp.default_value
       try:v=tuple(v)
       except TypeError:pass
       h.update(repr(v).encode())
 return h.hexdigest()
def bounds(obs):
 v=[tuple(o.matrix_world@v.co)for o in obs for v in o.data.vertices]
 return [[min(q[i]for q in v),max(q[i]for q in v)]for i in range(3)]
mesh=[o for o in src if o.type=='MESH'];srcOwners={owner(o) for o in mesh};assert kept<=srcOwners and removed<=srcOwners
srcFinger=fingerprint(mesh);sourceTriangles=sum(map(tri,mesh));assert sourceTriangles==102162,sourceTriangles
keptMesh=[o for o in mesh if owner(o)in kept];keepFinger=fingerprint(keptMesh)
for o in mesh:o.hide_render=owner(o)not in kept
assert not any(o.type in ('LIGHT','CAMERA') for o in src)
oven=next(P('/tmp/mbco4me-reuse/revision-raw').glob('*near.glb'));proofer=next((p/'mbkh/raw').glob('*near.glb'));cart=next(P('/tmp/mbrc-mt18-ref/v2').glob('*near.glb'))
assert H(oven)=='f22b2927e08215f9f185d55459ede1d10868236d6de05c4dc37cbbe5b4baf972' and H(proofer)=='85d92e81289e066a552ab6268e6fb383906dbde2984e0518905c4f1f1cd04d14' and H(cart)=='24536e8852fdf42017a0993bc9c0468c89330a982dbfe6db166042e51d599f72'
def placement(station,path,key,turn):
 x,y,w,d=station['nominalRectMm'];cx=(x+w/2)/1000-4.8;cy=6.4-(y+d/2)/1000
 existing=set(s.objects);bpy.ops.import_scene.gltf(filepath=str(path));new=set(s.objects)-existing;bpy.context.view_layer.update();obs=[o for o in new if o.type=='MESH'];local=bounds(obs)
 # Rigid matrix only; no scaling, no editing product meshes.
 rot=Matrix.Rotation(math.radians(turn),4,'Z');T=Matrix.Translation((cx,cy,0))@rot
 for o in new:
  if o.parent not in new:o.matrix_world=T@o.matrix_world;o['cg_reference_owner']=key
 bpy.context.view_layer.update();actual=bounds(obs);assert all(owner(o)==key for o in obs)
 plan=[(actual[0][0]+4.8)*1000,(6.4-actual[1][1])*1000,(actual[0][1]-actual[0][0])*1000,(actual[1][1]-actual[1][0])*1000]
 expected=station['closedStaticReferenceRectMm'];err=[a-b for a,b in zip(plan,expected)]
 # 0.4 mm source hinge projection is previously measured and is not a clamp; all others <0.01 mm.
 eps=.401 if key=='reference-oven-floor-only' else .01
 assert max(map(abs,err))<=eps,(key,err)
 assert abs(actual[2][0])<1e-6
 return dict(owner=key,assetSHA=H(path),triangles=sum(map(tri,obs)),nominalMm=station['nominalRectMm'],actualPlanBoundsMm=plan,referenceClosedMm=expected,deltaMm=err,rotationDegrees=turn,sourceHeightMm=station['sourceNominalHeightMm'],actualHeightMm=actual[2][1]*1000,actualModelFLmm=0,installation=False,localBounds=local),obs
rows=[];added=[]
for st,path,key,turn in zip(a['stations'],[proofer,oven,cart,cart],['reference-proofer','reference-oven-floor-only','reference-cart-a','reference-cart-b'],[0,0,180,180]):
 r,obs=placement(st,path,key,turn);rows.append(r);added.extend(obs)
assert [r['triangles'] for r in rows]==[992,2140,1516,1516]
assert fingerprint(mesh)==srcFinger and fingerprint(keptMesh)==keepFinger
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,(6.4+1.1)/2,-.065));stage=bpy.context.object;stage.name='CG_ONLY_DIAGRAM_PLATFORM_9.6m_5.3m_NO_SOURCE_FLOOR';stage.dimensions=(9.6,5.3,.13);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);stage['cg_reference_owner']='schematic-stage'
m=bpy.data.materials.new('CG only neutral schematic stage');m.use_nodes=True;bs=m.node_tree.nodes['Principled BSDF'];bs.inputs['Base Color'].default_value=(.25,.29,.32,1);bs.inputs['Roughness'].default_value=.8;stage.data.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.132));ground=bpy.context.object;ground.name='CG_ONLY_STUDIO_BACKGROUND_PLANE';ground['cg_reference_owner']='schematic-background';ground.data.materials.append(m)
def point(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
eye=Vector((1.0,-5.0,10.0));aim=(0,3.7,.65)
bpy.ops.object.camera_add(location=eye);cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=11.1;point(cam,aim);s.camera=cam
W,Ht=960,640;s.render.resolution_x=W;s.render.resolution_y=Ht;s.render.resolution_percentage=100
world=bpy.data.worlds.new('Diagram neutral environment');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.46,.46,.46,1);world.node_tree.nodes['Background'].inputs[1].default_value=.55;s.world=world
for name,xyz,energy,size,target in [('CG schematic key',(-4,-2,8),1600,7,(0,4,.5)),('CG schematic fill',(5,3,6),900,5,(0,4,.5)),('CG schematic back',(0,9,7),1200,6,(0,4,.5))]:
 bpy.ops.object.light_add(type='AREA',location=xyz);l=bpy.context.object;l.name=name;l.data.energy=energy;l.data.shape='DISK';l.data.size=size;point(l,target)
bpy.context.view_layer.update()
# Independently calculate first-hit owner counts using actual rendered fixture geometry, not boxes.
vis=keptMesh+added+[stage,ground];verts=[];tris=[];owners=[]
for o in vis:
 off=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices);o.data.calc_loop_triangles()
 for t in o.data.loop_triangles:tris.append(tuple(off+i for i in t.vertices));owners.append(owner(o))
bv=BVHTree.FromPolygons(verts,tris,all_triangles=True)
r=cam.matrix_world.to_quaternion();forward=r@Vector((0,0,-1));right=r@Vector((1,0,0));up=r@Vector((0,1,0));counts={};boxes={}
# 320 x 214 stratified proof before rendering. At least 70 hits per candidate: equivalent 630+ output pixels.
for y in range(214):
 for x in range(320):
  origin=eye+right*((x+.5)/320-.5)*11.1+up*(.5-(y+.5)/214)*11.1*Ht/W
  hit=bv.ray_cast(origin,forward,100)
  if hit[2] is not None:
   role=owners[hit[2]];counts[role]=counts.get(role,0)+1
   if role not in boxes:boxes[role]=[x,y,x,y]
   else:
    b=boxes[role];b[0]=min(b[0],x);b[1]=min(b[1],y);b[2]=max(b[2],x);b[3]=max(b[3],y)
receipt=dict(terminal='HOLD_PRE_RENDER',scope='Independent CG-only source A horizontal relation, NOT native or installed kitchen; CUTAWAY SCHEMATIC, original floor & shell omitted; oven actual model FL0, real stand absent; no source assembly or operation approval.',sourceProjectSHA=H(native),sourceScenarioSHA=H(scenario),sourceCgSHA=H(cg),ordinarySHA=H(ordinary),sourceTriangles=sourceTriangles,sourceAllGeometryFingerprint=srcFinger,retainedFixtureFingerprint=keepFinger,retainedSourceOwners=sorted(kept),removedInCgOnly=sorted(removed),sourceGeometryUnmodified=True,candidatePlacements=rows,firstHitCounts320x214=counts,firstHitBoxes320x214=boxes,camera={'eye':list(eye),'aim':list(aim),'orthoScale':11.1,'pixels':[W,Ht]},floorStage='illustrative slab based on known 9600x5300 footprint; no source shell used',nativeRegistryOrEstimateMutation=False,wholeReality='HOLD',support='No stand modeled; the oven remains a standalone object at FL0',gpu=False)
for q in rows:
 assert counts.get(q['owner'],0)>=70,(q['owner'],counts)
receipt['terminal']='CG_SCHEMATIC_SOURCE_OWNERSHIP_PREFLIGHT_PASS_ONLY';(p/'reference-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print(receipt['terminal'],counts,flush=True)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.seed=17;s.cycles.samples=32;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.cycles.max_bounces=6;s.cycles.diffuse_bounces=3;s.cycles.glossy_bounces=3;s.cycles.transmission_bounces=4;s.render.threads_mode='FIXED';s.render.threads=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.view_settings.view_transform='AgX';s.view_settings.exposure=0;s.view_settings.gamma=1
out=p/'mugi-A-independent-reference-raw.png';s.render.filepath=str(out);t=time.monotonic();bpy.ops.render.render(write_still=True);receipt.update(terminal='ACTUAL_CG_SCHEMATIC_SOURCE_REFERENCE_RENDERED_NOT_ADOPTED',renderSeconds=time.monotonic()-t,outputSHA=H(out),samples=32,denoiser=False,threads=1,blender=bpy.app.version_string)
(p/'reference-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
