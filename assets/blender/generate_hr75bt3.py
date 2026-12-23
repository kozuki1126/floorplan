"""Original illustrative refrigeration pilot. Not manufacturer CAD or installation detail."""
from pathlib import Path
import bpy, sys, json, hashlib, argparse, struct, math
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
m=json.loads(a.manifest.read_text()); w,d,h=(m['dimensionsMm'][k]/1000 for k in ('width','depth','height'))
a.out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene; scene.unit_settings.system='METRIC'; scene.unit_settings.scale_length=1
def material(name,c,metal,rough):
    x=bpy.data.materials.new(name); x.diffuse_color=(*c,1); x.use_nodes=True
    b=x.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
    return x
metal=material('Satin stainless',(.52,.56,.58),.84,.35)
black=material('Dark gasket',(.035,.043,.049),.05,.72)
poly=material('Satin polymer',(.15,.17,.18),.18,.42)
lens=material('Dark control lens',(.028,.046,.055),.24,.27)
root=bpy.data.objects.new(m['assetId'],None);scene.collection.objects.link(root);root['assetId']=m['assetId'];root['revision']=m['revision'];root['fidelity']=m['fidelity']['appearance']
def box(name,loc,size,mat,r=.002):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.parent=root;o.data.materials.append(mat)
    b=o.modifiers.new('Illustrative edge radius','BEVEL');b.width=r;b.segments=3;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
base=.115; front=-d/2+.037
box('Cabinet',(0,(d/2+front)/2,(h+base)/2),(w,d/2-front,h-base),metal,.004)
box('Machine fascia',(0,-d/2+.018,h-.13),(w,.036,.26),metal,.003)
lo=base+.018;hi=h-.265;mid=(lo+hi)/2
for i,(za,zb) in enumerate(((lo,mid-.005),(mid+.005,hi))):
    z=(za+zb)/2;zh=zb-za
    box('Gasket '+str(i),(0,front-.004,z),(w-.018,.008,zh),black)
    box('Insulated door '+str(i),(0,front-.016,z),(w-.03,.024,zh-.008),metal,.003)
    box('Handle proxy '+str(i),(-w*.39,-d/2+.004,z+.19),(.035,.008,.15),poly)
for i in range(12):box('Vent indication '+str(i),(-.16+i*.017,-d/2+.0008,h-.10),(.010,.0016,.072),black,.0005)
box('Control proxy',(.22,-d/2+.001,h-.095),(.115,.002,.050),lens,.001)
for sx in (-1,1):
    for sy in (-1,1):box('Foot proxy',(sx*(w/2-.065),sy*(d/2-.065),base/2),(.065,.065,base),poly,.003)
def measure():
    pts=[];tris=0; mats=set(); dg=bpy.context.evaluated_depsgraph_get()
    for o in bpy.context.scene.objects:
        if o.type!='MESH':continue
        e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles();tris+=len(me.loop_triangles)
        pts += [e.matrix_world@v.co for v in me.vertices];mats.update(x.name for x in me.materials if x);e.to_mesh_clear()
    mn=[min(v[i] for v in pts) for i in range(3)];mx=[max(v[i] for v in pts) for i in range(3)]
    return {'minMm':[x*1000 for x in mn],'maxMm':[x*1000 for x in mx],'envelopeMm':[(b-a)*1000 for a,b in zip(mn,mx)],'tris':tris,'materials':len(mats)}
before=measure();blend=a.out/(m['assetId']+'.blend');glb=a.out/(m['assetId']+'.glb')
bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()))
bpy.ops.export_scene.gltf(filepath=str(glb.resolve()),export_format='GLB',export_apply=True,export_extras=True)
raw=glb.read_bytes();magic,ver,size=struct.unpack_from('<4sII',raw)
assert magic==b'glTF' and ver==2 and size==len(raw)
clen,typ=struct.unpack_from('<I4s',raw,12);assert typ==b'JSON';doc=json.loads(raw[20:20+clen])
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb.resolve()));after=measure()
target=[w*1000,d*1000,h*1000]
checks={'source-envelope':all(abs(x-y)<=1 for x,y in zip(before['envelopeMm'],target)),'roundtrip-envelope':all(abs(x-y)<=1 for x,y in zip(after['envelopeMm'],target)),'anchor':all(abs(x-y)<=1 for x,y in zip(after['minMm'],[-w*500,-d*500,0])),'triangles':after['tris']<=12000,'size':len(raw)<=1048576,'materials':after['materials']<=5,'embedded':not any('uri' in x and not x['uri'].startswith('data:') for k in ('buffers','images') for x in doc.get(k,[])),'extras':any(v.get('extras',{}).get('assetId')==m['assetId'] for v in doc.get('nodes',[]))}
report={'assetId':m['assetId'],'blender':bpy.app.version_string,'targetMm':target,'source':before,'roundtrip':after,'checks':checks,'glbBytes':len(raw),'glbSha256':hashlib.sha256(raw).hexdigest(),'blendSha256':hashlib.sha256(blend.read_bytes()).hexdigest(),'visualFidelity':'illustrative not certified','appIntegration':False}
(a.out/'validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report));assert all(checks.values())
# Actual Blender render for review, not packaged in the GLB.
sc=bpy.context.scene;sc.world=bpy.data.worlds.new('PreviewWorld');sc.world.color=(.25,.25,.25);sc.render.engine='BLENDER_EEVEE_NEXT'
def aim(o,where):o.rotation_euler=(Vector(where)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(3,-4,2.9));cam=bpy.context.object;aim(cam,(0,0,.94));cam.data.type='ORTHO';cam.data.ortho_scale=2.4;sc.camera=cam
for pt,power,size in [((2,-3,4),750,3),((-3,-1,2.5),500,3),((1,3,3.5),850,2)]:
    bpy.ops.object.light_add(type='AREA',location=pt);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,1))
sc.render.resolution_x=800;sc.render.resolution_y=800;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=str((a.out/'review.png').resolve());bpy.ops.render.render(write_still=True)
