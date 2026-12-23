"""Original visual proxy for the Tanico TRE-PR-150 size; not construction CAD."""
import bpy, argparse, json, hashlib, struct, sys
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser()
p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--render',action='store_true')
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
m=json.loads(a.manifest.read_text());a.out.mkdir(parents=True,exist_ok=True)
w,d,h=(m['dimensionsMm'][k]/1000 for k in ('width','depth','height'))
assert m['assetId']=='tanico-tre-pr-150' and (w,d,h)==(1.5,.6,1.85)
target=[w*1000,d*1000,h*1000];tol=m['qaTargets']['envelopeToleranceMm']

def build(lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    root=bpy.data.objects.new(m['assetId'],None);sc.collection.objects.link(root)
    root['assetId']=m['assetId'];root['revision']=m['revision'];root['lod']=lod;root['fidelity']=m['fidelity']['appearance'];root['manufacturerEndorsement']=False
    def mat(name,rgb,metal,rough):
        x=bpy.data.materials.new(name);x.diffuse_color=(*rgb,1);x.use_nodes=True
        bs=x.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;return x
    steel=mat('Satin stainless steel',(.55,.60,.62),.73,.33)
    feet=mat('Dark foot insert',(.045,.05,.05),.05,.62)
    def box(name,pos,size,material,role='frame',radius=0,parent=root):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material);o.parent=parent;o['assetRole']=role
        if radius and lod!='far':
            mod=o.modifiers.new('Illustrative eased edge','BEVEL');mod.width=radius;mod.segments=3 if lod=='near' else 1
            o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
        return o
    # Exact envelope from catalog. Visible section dimensions / shelf settings are estimates.
    post=.040;foot=.040;sx=w/2-post/2;sy=d/2-post/2
    for x in (-sx,sx):
        for y in (-sy,sy):
            box('Post',(x,y,(h+foot)/2),(post,post,h-foot),steel,radius=.002)
            box('Foot',(x,y,foot/2),(post,post,foot),feet,radius=.001)
    # Four adjustable tier frames retained at all LODs. Simplified slat surface
    # is a depiction, not a loading/structural representation.
    for tier,z in enumerate((.19,.70,1.21,1.72)):
        group=bpy.data.objects.new('Shelf %d'%tier,None);sc.collection.objects.link(group);group.parent=root
        group['assetRole']='adjustableShelf';group['shelfIndex']=tier
        for y in (-sy,sy):box('Shelf longitudinal rim',(0,y,z),(w-2*post,post,.032),steel,'shelfPart',.001,group)
        for x in (-sx,sx):box('Shelf end rim',(x,0,z),(post,d-2*post,.032),steel,'shelfPart',.001,group)
        count={'near':15,'mid':8,'far':3}[lod]
        for j in range(count):
            x=(j/(count-1)-.5)*(w-3*post)
            box('Shelf slat',(x,0,z+.009),(.025 if lod!='far' else .05,d-2*post,.014),steel,'shelfPart',0,group)

def measure():
    deps=bpy.context.evaluated_depsgraph_get();pts=[];tris=0;mats=set();sc=bpy.context.scene
    for ob in sc.objects:
        if ob.type!='MESH':continue
        ev=ob.evaluated_get(deps);mesh=ev.to_mesh();mesh.calc_loop_triangles();tris+=len(mesh.loop_triangles)
        pts.extend(ev.matrix_world @ v.co for v in mesh.vertices);mats.update(x.name for x in mesh.materials if x);ev.to_mesh_clear()
    lo=[min(v[i] for v in pts) for i in range(3)];hi=[max(v[i] for v in pts) for i in range(3)]
    return {'minMm':[round(v*1000,5) for v in lo],'maxMm':[round(v*1000,5) for v in hi],'envelopeMm':[round((hi[i]-lo[i])*1000,5) for i in range(3)],'triangles':tris,'materials':len(mats),'shelfCount':sum(o.get('assetRole')=='adjustableShelf' for o in sc.objects)}
def eq(xs,ys):return all(abs(x-y)<=tol for x,y in zip(xs,ys))
def make(lod):
    build(lod);before=measure();glb=a.out/(m['assetId']+'-'+lod+'.glb');blend_hash=None
    if lod=='near':
        blend=a.out/(m['assetId']+'.blend');bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()));blend_hash=hashlib.sha256(blend.read_bytes()).hexdigest()
    bpy.ops.export_scene.gltf(filepath=str(glb.resolve()),export_format='GLB',export_apply=True,export_extras=True)
    b=glb.read_bytes();magic,ver,length=struct.unpack_from('<4sII',b);assert (magic,ver,length)==(b'glTF',2,len(b))
    n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON' and 20+n<=len(b)
    doc=json.loads(b[20:20+n]);external=[v['uri'] for k in ('images','buffers') for v in doc.get(k,[]) if 'uri' in v and not v['uri'].startswith('data:')]
    extras=any(x.get('extras',{}).get('assetId')==m['assetId'] and x.get('extras',{}).get('lod')==lod for x in doc.get('nodes',[]))
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb.resolve()));after=measure()
    checks={'sourceEnvelope':eq(before['envelopeMm'],target),'roundTripEnvelope':eq(after['envelopeMm'],target),'roundTripAnchor':eq(after['minMm'],[-w*500,-d*500,0]),'shelfCount':before['shelfCount']==after['shelfCount']==4,'triangleBudget':after['triangles']<=m['qaTargets']['lodTriangles'][lod],'sizeBudget':len(b)<=m['qaTargets']['maxFileBytes'],'materialBudget':after['materials']<=m['qaTargets']['maxMaterials'],'noExternalUri':not external,'assetExtras':extras}
    return {'lod':lod,'source':before,'glbRoundTrip':after,'glbBytes':len(b),'glbSha256':hashlib.sha256(b).hexdigest(),'blendSha256':blend_hash,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}
results=[make(lod) for lod in ('near','mid','far')];passed=all(x['result']=='PASS' for x in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'targetEnvelopeMm':target,'lods':results,'result':'PASS' if passed else 'FAIL','limits':['No manufacturer visual fidelity certification','No structural, installation, or load certification','Not tested in floorplan app.']}
(a.out/'validation.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print(json.dumps(report,indent=2))
if not passed:raise RuntimeError('validation failed')
if a.render:
    bpy.ops.wm.open_mainfile(filepath=str((a.out/(m['assetId']+'.blend')).resolve()))
    sc=bpy.context.scene
    sc.render.engine='CYCLES';sc.cycles.samples=64;sc.cycles.use_denoising=False;sc.cycles.device='CPU'
    sc.view_settings.exposure=-0.6;sc.render.resolution_x=900;sc.render.resolution_y=850;sc.render.resolution_percentage=100
    sc.world=bpy.data.worlds.new('Studio');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.35,.39,.43,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.5
    def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    def light(name,pos,energy,size):
        bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,.9))
    light('Key',(2,-3,3.6),600,3);light('Fill',(-3,-1,2.5),500,3);light('Rim',(0,2,3),500,2)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.004));o=bpy.context.object
    floor=bpy.data.materials.new('Backdrop');floor.diffuse_color=(.18,.20,.22,1);o.data.materials.append(floor)
    bpy.ops.object.camera_add(location=(3,-4,2.6));cam=bpy.context.object;aim(cam,(0,0,.9));cam.data.type='ORTHO';cam.data.ortho_scale=2.65;sc.camera=cam
    sc.render.filepath=str((a.out/'studio.png').resolve());bpy.ops.render.render(write_still=True)
