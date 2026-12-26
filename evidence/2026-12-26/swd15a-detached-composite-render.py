"""Fixed detached tabletop reference inspection. No product geometry/material edits,
normal scene, actual support/installation or visual completeness certification.
Run only in isolated directory after resource approval:
blender -b -t 1 --python render.py -- BASE_DIR OUT_DIR
"""
import bpy,sys,json,hashlib,zipfile,math
from pathlib import Path
from mathutils import Vector,Matrix
base,out=map(Path,sys.argv[sys.argv.index("--")+1:])
out.mkdir(parents=True,exist_ok=False)
host=base/"src/assets/builtin/tanico-tre-wt180nb-v0.1.0-near.glb"
src=base/"assets/pilots/nsen-swd15a-cad-fixed-reference-v0.1.1-candidate.zip"
hostsha="6da7a17a2970de848137fb943520c35833c4efc4cc9151174485ab0caecb11c7"
swsha="b9561bd7977c09f129fbf00a7d207c03e17dbdd9a1bcaf475afb0a11394cf25d"
zipsha="34eebb57f305bc78076326bf2dc950db07a502daa7ad3224bee8d70be9c2ef4b"
def sha(b):return hashlib.sha256(b).hexdigest()
assert sha(host.read_bytes())==hostsha
assert sha(src.read_bytes())==zipsha
with zipfile.ZipFile(src) as z: sw=z.read("output/nsen-swd15a-cad-fixed-reference-near.glb")
assert sha(sw)==swsha
swfile=out/"swd15a-near-original.glb"
swfile.write_bytes(sw)
bpy.ops.wm.read_factory_settings(use_empty=True)
def import_raw(p):
 before=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(p))
 new=set(bpy.data.objects)-before
 meshes=[o for o in new if o.type=="MESH"]
 assert meshes
 return new,meshes
def bounds(meshes):
 p=[o.matrix_world@v.co for o in meshes for v in o.data.vertices]
 return [[min(v[i] for v in p),max(v[i] for v in p)] for i in range(3)]
def verts(meshes):
 return {o.name:(len(o.data.vertices),len(o.data.polygons),tuple(tuple(v.co) for v in o.data.vertices),tuple(m.name if m else None for m in o.data.materials)) for o in meshes}
def close(a,b):return abs(a-b)<.00001 # 0.01 mm import verification only
def expect(b,e):
 assert all(close(v,w) for r,s in zip(b,e) for v,w in zip(r,s)),(b,e)
h,hm=import_raw(host);hb=bounds(hm)
expect(hb,[[-.9,.9],[-.3,.3],[0,.85]])
k,km=import_raw(swfile);kb=bounds(km)
expect(kb,[[-.18949,.18949],[-.18875,.18875],[0,.559]])
hv,kv=verts(hm),verts(km)
# Original center anchor; u900/v300 => local host center x0/y0. Exact nominal FL850.
# Translate only imported SWD root(s); no scaling, no mesh/material modifications.
roots=[o for o in k if o.parent not in k]
assert roots
for o in roots:o.matrix_world=Matrix.Translation(Vector((0,0,.85)))@o.matrix_world
bpy.context.view_layer.update()
placed=bounds(km)
expect(placed,[[-.18949,.18949],[-.18875,.18875],[.85,1.409]])
assert verts(hm)==hv and verts(km)==kv
assert bounds(hm)==hb
for o in km:o.data.calc_loop_triangles()
for o in hm:o.data.calc_loop_triangles()
tri=[sum(len(o.data.loop_triangles) for o in m) for m in [hm,km]]
assert tri==[3420,1398],tri
# Neutral fixed studio / one view. No simulated operational content.
scene=bpy.context.scene
scene.render.engine="CYCLES";scene.cycles.device="CPU";scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.render.threads_mode="FIXED";scene.render.threads=1
scene.render.resolution_x=800;scene.render.resolution_y=600;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new("Neutral reference studio");scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get("Background");bg.inputs["Color"].default_value=(.24,.24,.24,1);bg.inputs["Strength"].default_value=.6
scene.view_settings.view_transform="AgX";scene.view_settings.exposure=0;scene.view_settings.gamma=1
# Neutral floor is background only, outside both source objects.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001))
floor=bpy.context.object;floor.name="Detached neutral background"
mat=bpy.data.materials.new("Neutral background only");mat.diffuse_color=(.16,.16,.16,1);mat.use_nodes=True
bs=mat.node_tree.nodes.get("Principled BSDF");bs.inputs["Base Color"].default_value=(.16,.16,.16,1);bs.inputs["Roughness"].default_value=.8
floor.data.materials.append(mat)
def point_at(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat("-Z","Y").to_euler()
for name,pos,power,size in [("Key",(-2.5,-3.0,4.0),450,4),("Fill",(2.5,-1.5,3.0),220,3),("Rear",(0,3.0,3.5),250,3)]:
 d=bpy.data.lights.new(name,"AREA");d.energy=power;d.shape="DISK";d.size=size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=pos;point_at(o,(0,0,.7))
cam=bpy.data.cameras.new("Fixed detached reference");cam.type="ORTHO";cam.ortho_scale=2.6
o=bpy.data.objects.new("Camera",cam);scene.collection.objects.link(o);o.location=(2.8,-3.7,2.45);point_at(o,(0,0,.70));scene.camera=o
scene.render.image_settings.file_format="PNG";scene.render.filepath=str(out/"tabletop-reference-raw.png")
bpy.ops.render.render(write_still=True)
receipt={"scope":"detached static source reference only; not real support/installation, not an app scene","source":{"host":hostsha,"swd":swsha,"archive":zipsha},"hostBoundsM":hb,"swdSourceBoundsM":kb,"swdTranslatedBoundsM":placed,"triangles":tri,"translationM":[0,0,.85],"hostLocalPoseMmDeg":[900,300,0],"appWorldCenterMm":[3450,550],"conservativeBoxMm":[379,378,560],"diagramMarginMm":[710.5,710.5,111,111],"nominalMm":[330,355,550],"cadProjectionMm":[378.98,377.5,559],"referenceOnly":True,"physicalSupportVerified":False,"installationVerified":False,"operationVerified":False,"normalScene":False,"geometryAndMaterialChanges":False,"render":{"size":[800,600],"samples":24,"threads":1,"denoise":False,"imageSha256":sha((out/"tabletop-reference-raw.png").read_bytes())}}
(out/"receipt.json").write_text(json.dumps(receipt,indent=2))
print(json.dumps(receipt))
