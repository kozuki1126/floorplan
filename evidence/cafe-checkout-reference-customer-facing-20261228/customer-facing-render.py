"""OFFLINE REFERENCE ONLY; original W1 source unmodified. One fixed view after CPU1 grant.
No app registry/placement/save, no operation/support/installation/price/quantity/fulfillment.
"""
import bpy,sys,hashlib,json,math,importlib.util
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
arg=sys.argv[sys.argv.index('--')+1:];assert len(arg)==3 and arg[0]in ('staff','customer') and arg[2]=='--offline-unadopted-no-support'
view=arg[0];out=Path(arg[1]);assert not out.exists()and not out.with_suffix('.json').exists()
L=Path('/tmp/W5-camera-static-lineage');D=Path('/tmp/deluxe900-actual-NEW');S=Path('/tmp/square-s145-actual-NEW')
base=L/'W1-corrected.glb';native=L/'cafe-native.floorplan.json';DG=D/'beautygarage-deluxe900-jc682k-900x550x1100-nooptions-reference-UNADOPTED-near.glb';SG=S/'square-terminal-s145-jp-v2-86p4x142p2x63p5-off-reference-UNADOPTED-near.glb'
pins={base:'b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a',native:'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7',DG:'ba9c937743e762f4a531e38557692407b3b2dce7b096b23697e2b4f0f74b7e42',SG:'25a6558d244e7c319eb17414ab02312547dd8750b98a8ebcd68e4d8af3f85959',L/'static-bvh-probe.py':'bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704',L/'W1-static-bvh.json':'e3e98553dce50b38a93830f6f45d8dce320c7294a4b7cc4f6975635054ea3e74',D/'raw-receipt.json':'4fe5fe68dedb5d456ce5d3393250d79e31de62ffaf4115071bf81ab430f69cc5',S/'raw-receipt.json':'14a8435babbc61222096e510fdafaacc0f2f02c1d5bb597053303dc2b682be43',Path('/tmp/deluxe900-source/fit-receipt.json'):'eff835379ed7d8a77d6e6993398fb48bb18026ee98cdf6b3106590b32a503448',Path('/tmp/square-s145-source/fit-receipt.json'):'6150c4dc5fa265bd3341d21d04d45882f32dc8edde5709320cf7d6ede5fe58d9'}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert all(sha(p)==h for p,h in pins.items())
n=json.loads(native.read_bytes());g=n['project']['planningReference']['gaps'];assert len(n['fixtures'])==30 and len(g)==4 and all(x['state']=='unplaced-reference'for x in g)
assert json.loads((D/'raw-receipt.json').read_bytes())['terminal']=='PASS_RAW_DELUXE900_EMPTY_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED'
assert json.loads((S/'raw-receipt.json').read_bytes())['terminal']=='PASS_RAW_SQUARE_S145_OFF_EXTERIOR_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED'
assert bpy.app.version_string=='4.3.2'
spec=importlib.util.spec_from_file_location('base_reference',L/'static-bvh-probe.py');b=importlib.util.module_from_spec(spec);spec.loader.exec_module(b)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(base));scene=bpy.context.scene;bpy.context.view_layer.update();orig=list(scene.objects);om=[o for o in orig if o.type=='MESH']
for o in om:o.data.calc_loop_triangles()
OF='7f3f6f41155dacc87205b3d2144b10ec2a368542527ac14ffac1bcf50d074b46'
assert len(om)==1081 and sum(len(o.data.loop_triangles)for o in om)==186976 and b.digest(orig)==OF
assert not any(o.type in {'LIGHT','CAMERA'} for o in orig) and all(not o.hide_render for o in om)
ids={b.object_role(o)['sourceId']for o in om if b.object_role(o)['sourceProps'].get('importedAssetVerifiedSha256')};assert ids=={f['id']for f in n['fixtures']}
def pos(x,y,z):return Vector((x-4.5,5.75-y,z))
def bbox(objects):
 vv=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
 return ([min(v[i]for v in vv)for i in range(3)],[max(v[i]for v in vv)for i in range(3)])
def assert_box(actual,expected):assert max(abs(x-y)for a,e in zip(actual,expected)for x,y in zip(a,e))<2e-6,(actual,expected)
def local_signature(objects):
 # Invariant authored mesh topology/normals/UV/material assignment, no transforms.
 h=hashlib.sha256()
 for o in sorted(objects,key=lambda q:q.name):
  o.data.calc_loop_triangles()
  h.update(repr((o.name,[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[(tuple(p.vertices),p.material_index)for p in o.data.polygons],[(u.name,[tuple(v.uv)for v in u.data])for u in o.data.uv_layers],[s.material.name for s in o.material_slots])).encode())
 return h.hexdigest()
def import_reference(path,name,center,mesh_count,tri_count,box_expected,rotation_z):
 old=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(path));bpy.context.view_layer.update();new=[o for o in scene.objects if o not in old];meshes=[o for o in new if o.type=='MESH']
 assert len(meshes)==mesh_count and all(o.type in ('MESH','EMPTY')for o in new)
 for o in meshes:o.data.calc_loop_triangles()
 assert sum(len(o.data.loop_triangles)for o in meshes)==tri_count and all(not o.hide_render for o in meshes)
 pre=local_signature(meshes)
 wrapper=bpy.data.objects.new(name,None);scene.collection.objects.link(wrapper)
 wrapper['presentationOnly']=True;wrapper['visualStatus']='HOLD_UNADOPTED';wrapper['authoredPlacementNotInstallation']=True
 for r in new:
  if r.parent is None:r.parent=wrapper
 wrapper.location=pos(*center);wrapper.rotation_euler[2]=rotation_z;bpy.context.view_layer.update()
 assert_box(bbox(meshes),box_expected);assert local_signature(meshes)==pre;assert b.digest(orig)==OF
 return new+[wrapper],meshes,pre
dc=(3.45,3.775,0);sc=(3.45,3.9625,1.1)
da,dm,dsig=import_reference(DG,'CG_REFERENCE_DELUXE900_UNADOPTED',dc,3,752,([-1.5,1.700,0],[-.6,2.250,1.1]),math.pi)
sa,sm,ssig=import_reference(SG,'CG_REFERENCE_S145_UNADOPTED',sc,5,636,([-1.0932,1.7164,1.1],[-1.0068,1.8586,1.1635]),0.)
assert len([o for o in scene.objects if o.type=='MESH'])==1089
def overlap(a,b):return [min(a[1][i],b[1][i])-max(a[0][i],b[0][i])for i in range(3)]
db,sb=bbox(dm),bbox(sm)
assert all(min(overlap(db,bbox([o])))<=1e-5 and min(overlap(sb,bbox([o])))<=1e-5 for o in om)
assert abs(db[1][2]-sb[0][2])<2e-6
# Raw host lip contact envelope only; five actual bottom-corner/center probes to wood surface.
# No support or mechanical fit assertion.
def bvh(objects):
 verts=[];tris=[];roles=[]
 for o in objects:
  off=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices)
  o.data.calc_loop_triangles()
  for tr in o.data.loop_triangles:tris.append(tuple(off+i for i in tr.vertices));roles.append(o)
 return BVHTree.FromPolygons(verts,tris,all_triangles=True),roles
hb,hr=bvh(dm)
contact=[]
for x,y in [(3.45,3.9625),(3.4068,3.8914),(3.4932,3.8914),(3.4068,4.0336),(3.4932,4.0336)]:
 p,normal,i,dist=hb.ray_cast(pos(x,y,1.1001),Vector((0,0,-1)),.01)
 assert p is not None and abs(p.z-1.1)<2e-6 and hr[i].material_slots[0].material.name.startswith('oak_laminate')
 contact.append([x,y,float(p.z)])
tree,roles=bvh(om+dm+sm)
pose={'staff':((4.70,2.30,1.56),(3.45,3.775,.60)),'customer':((4.65,5.50,1.56),(3.45,3.775,.60))}
E,T=map(lambda q:pos(*q),pose[view])
nearest=tree.find_nearest(E);assert nearest[0]is not None and nearest[3]>=.23
eye_ray=tree.ray_cast(E,(pos(3.45,3.9625,1.143)-E).normalized(),10)
assert eye_ray[0]is not None and roles[eye_ray[2]] in sm
mat=roles[eye_ray[2]].material_slots[0].material.name;assert mat.startswith('off_glass' if view=='customer' else 'white_shell'),mat
target_d=pos(3.45,3.5,.7) if view=='staff'else pos(3.45,4.05,.6)
dray=tree.ray_cast(E,(target_d-E).normalized(),10);assert dray[0]is not None and roles[dray[2]]in dm
# Fixed historical W1 three-area neutral reference rig (not photometry).
def point(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('REFERENCE W1 three-area neutral world');scene.world.use_nodes=True
bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
def area(name,loc,power,size,aim):
 ld=bpy.data.lights.new(name,'AREA');ld.energy=power;ld.shape='DISK';ld.size=size;ld.color=(1,1,1)
 o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=loc;point(o,aim);return o
lights=[area('REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),area('REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),area('REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))]
cam=bpy.data.cameras.new('REFERENCE CHECKOUT FIXED');co=bpy.data.objects.new('REFERENCE CHECKOUT FIXED',cam);scene.collection.objects.link(co);co.location=E;point(co,T);cam.type='PERSP';cam.sensor_fit='HORIZONTAL';cam.sensor_width=36;cam.lens=28;cam.clip_start=.01;scene.camera=co
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_adaptive_sampling=False;scene.cycles.use_denoising=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=800;scene.render.resolution_y=534;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=1;scene.render.pixel_aspect_y=1
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_compositing=False;scene.render.use_sequencer=False
scene.view_settings.view_transform='AgX';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
bpy.context.view_layer.update()
def projection(mesh):
 p=[world_to_camera_view(scene,co,o.matrix_world@v.co)for o in mesh for v in o.data.vertices];assert all(v.z>cam.clip_start for v in p)
 return [min(v.x for v in p)*800,(1-max(v.y for v in p))*534,max(v.x for v in p)*800,(1-min(v.y for v in p))*534]
pd,ps=projection(dm),projection(sm);exp={'staff':([271.21889,110.06083,673.67595,607.06945],[409.22986,113.73603,463.29292,141.17166]),'customer':([295.53027,127.45976,669.52266,582.80029],[410.16110,140.98215,467.16370,178.23046])}[view]
exp=[[q[0]*5/6,(q[1]-320)*5/6+267,q[2]*5/6,(q[3]-320)*5/6+267]for q in exp]
assert max(abs(x-y)for a,e in zip([pd,ps],exp)for x,y in zip(a,e))<1,(pd,ps,exp)
assert min(pd[0],pd[1],800-pd[2],534-pd[3],ps[0],ps[1],800-ps[2],534-ps[3])>=20
assert ps[2]-ps[0]>=41.5 and ps[3]-ps[1]>=22.5
freeze=b.digest(da+sa);assert b.digest(orig)==OF and local_signature(dm)==dsig and local_signature(sm)==ssig
scene.render.filepath=str(out);bpy.ops.render.render(write_still=True)
assert out.exists() and b.digest(orig)==OF and b.digest(da+sa)==freeze and local_signature(dm)==dsig and local_signature(sm)==ssig and all(sha(p)==h for p,h in pins.items())
receipt={'terminal':'PASS_OFFLINE_UNADOPTED_REFERENCE_ASSEMBLY_GEOMETRY_ONLY_VISUAL_REVIEW_REQUIRED','view':view,'originalSourceFingerprintBeforeAfter':OF,'originalMeshCount':1081,'originalImportedTriangles':186976,'originalFixtureCount':30,'originalUnplacedRequirements':4,'originalPoseChanges':0,'addedCGOnlyMeshes':8,'addedUnadoptedTriangles':1388,'sourceInputSha256':{str(p):h for p,h in pins.items()},'DELUXE_authoredPlanCenterM':dc,'S145_authoredPlanCenterM':sc,'counterRootRotationBlenderZdeg':180,'terminalRootRotationBlenderZdeg':0,'terminalFacing':'customer-facing OFF reference, no actual use','deviceContactSurfaceRayOnly':contact,'sourceAABBOverlap':0,'cameraPlanEyeTarget':pose[view],'nearestSceneSurfaceM':float(nearest[3]),'sourceAssetProjectedPixelBBox':[pd,ps],'cameraTargetTerminalFirstHitMaterial':mat,'cameraTargetCounterFirstHitMaterial':roles[dray[2]].material_slots[0].material.name,'addedReferenceFingerprintBeforeAfter':freeze,'lighting':'historical W1 three-area neutral diagnostic rig, not photometric','render':'800x534 32spp Cycles CPU1 seed17 denoiseOFF AgX','imageSha256':sha(out),'visual':'HOLD_UNTIL_INDEPENDENT_REVIEW_NOT_ADOPTED','route':'original order standing overlap 675000mm² historic HOLD; no seat or route changes','nativeRegistration':False,'installation':False,'support':False,'operation':False,'fulfillsDemand':False,'priceOrQuantityChange':False}
out.with_suffix('.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
