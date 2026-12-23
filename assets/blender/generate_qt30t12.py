"""Original display-only QT-30T 12.1-inch static 70-degree POS terminal."""
import argparse, hashlib, json, math, struct, sys
from pathlib import Path
import bpy
from mathutils import Vector,Matrix
p=argparse.ArgumentParser()
p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
m=json.loads(a.manifest.read_text(encoding='utf-8'));a.out.mkdir(parents=True,exist_ok=True)
assert m['assetId']=='toshibatec-qt30t-12'
w,d,h=(m['dimensionsMm'][k]/1000 for k in ('width','depth','height'))
assert (w,d,h)==(.295,.203,.311)
target=[w*1000,d*1000,h*1000];tol=m['qaTargets']['envelopeToleranceMm']

angle=m['features']['displayPoseDeg']
def build(lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    root=bpy.data.objects.new(m['assetId'],None);sc.collection.objects.link(root)
    root['assetId']=m['assetId'];root['revision']=m['revision'];root['lod']=lod
    root['fidelity']=m['fidelity']['appearance'];root['manufacturerEndorsement']=False;root['displayPoseDeg']=angle
    def mat(name,rgb,metal,rough):
        x=bpy.data.materials.new(name);x.diffuse_color=(*rgb,1);x.use_nodes=True
        bs=x.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;return x
    silver=mat('Silver bezel',(.46,.49,.52),.65,.34)
    case=mat('Charcoal enclosure',(.075,.082,.089),.12,.46)
    glass=mat('Blank display glass',(.017,.026,.035),.12,.20)
    black=mat('Matte seal',(.027,.029,.031),0,.65)
    rot=math.radians(angle-90);r=Matrix.Rotation(rot,3,'X')
    def box(name,pos,size,material,role,rotation=0,radius=0):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler.x=rotation
        o.data.materials.append(material);o.parent=root;o['assetRole']=role
        if radius and lod=='near':
            mod=o.modifiers.new('Illustrative edge easing','BEVEL');mod.width=radius;mod.segments=3
            o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
        return o
    # Original visual estimates, not official CAD/internal geometry.
    box('Counter base',(0,0,.018),(.234,d,.036),case,'base',radius=.002)
    box('Stand spine',(0,.045,.082),(.152,.083,.100),case,'stand',radius=.002)
    ph=.223;pt=.026
    center=Vector((0,.018,h-(ph*math.cos(rot)+pt*abs(math.sin(rot)))/2))
    def panel(name,offset,size,material,role,radius=0):
        return box(name,center+r@Vector(offset),size,material,role,rot,radius)
    panel('Display silver housing',(0,0,0),(w,pt,ph),silver,'displayHousing',radius=.0005)
    diag=12.1*.0254;aw=diag*.8;ah=diag*.6
    if lod!='far':
        panel('Display gasket',(0,-pt/2-.0007,0),(aw+.012,.0014,ah+.012),black,'gasket')
    panel('Unpowered blank display',(0,-pt/2-.0017,0),(aw,.0012,ah),glass,'activeDisplay')
    if lod=='near':
        panel('Rear access detail',(0,pt/2+.0015,-.050),(.145,.003,.064),case,'rearDetail',radius=.0005)

def measure():
    dg=bpy.context.evaluated_depsgraph_get();pts=[];tri=0;mats=set();angles=[]
    for ob in bpy.context.scene.objects:
        if ob.type!='MESH': continue
        ev=ob.evaluated_get(dg);mesh=ev.to_mesh();mesh.calc_loop_triangles();tri+=len(mesh.loop_triangles)
        pts.extend(ev.matrix_world @ v.co for v in mesh.vertices)
        mats.update(x.name for x in mesh.materials if x)
        if ob.get('assetRole')=='activeDisplay':
            poly=max(mesh.polygons,key=lambda v:v.area)
            normal=(ev.matrix_world.to_3x3().inverted().transposed() @ poly.normal).normalized()
            angles.append(math.degrees(math.acos(min(1,abs(normal.z)))))
        ev.to_mesh_clear()
    if not pts: raise RuntimeError('No model vertices')
    lo=[min(v[i] for v in pts) for i in range(3)];hi=[max(v[i] for v in pts) for i in range(3)]
    return {'minMm':[round(v*1000,5) for v in lo],'maxMm':[round(v*1000,5) for v in hi],'envelopeMm':[round((hi[i]-lo[i])*1000,5) for i in range(3)],'triangles':tri,'materials':len(mats),'displayAnglesDeg':angles}

def eq(xs,ys): return all(abs(x-y)<=tol for x,y in zip(xs,ys))
def angle_pass(r):return len(r['displayAnglesDeg'])==1 and abs(r['displayAnglesDeg'][0]-angle)<.05

def make_lod(lod):
    build(lod);before=measure()
    glb=a.out/(m['assetId']+'-'+lod+'.glb')
    blend_hash=None
    if lod=='near':
        blend=a.out/(m['assetId']+'.blend');bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()));blend_hash=hashlib.sha256(blend.read_bytes()).hexdigest()
    bpy.ops.export_scene.gltf(filepath=str(glb.resolve()),export_format='GLB',export_apply=True,export_extras=True)
    b=glb.read_bytes();magic,ver,length=struct.unpack_from('<4sII',b);assert (magic,ver,length)==(b'glTF',2,len(b))
    n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON' and 20+n<=len(b)
    doc=json.loads(b[20:20+n]);external=[v['uri'] for k in ('images','buffers') for v in doc.get(k,[]) if 'uri' in v and not v['uri'].startswith('data:')]
    extras=any(x.get('extras',{}).get('assetId')==m['assetId'] and x.get('extras',{}).get('lod')==lod for x in doc.get('nodes',[]))
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb.resolve()));after=measure()
    checks={'sourceEnvelope':eq(before['envelopeMm'],target),'roundTripEnvelope':eq(after['envelopeMm'],target),'roundTripAnchor':eq(after['minMm'],[-w*500,-d*500,0]),'sourceDisplayAngle':angle_pass(before),'roundTripDisplayAngle':angle_pass(after),'triangleBudget':after['triangles']<=m['qaTargets']['lodTriangles'][lod],'sizeBudget':len(b)<=m['qaTargets']['maxFileBytes'],'materialBudget':after['materials']<=m['qaTargets']['maxMaterials'],'noExternalUri':not external,'assetExtras':extras}
    return {'lod':lod,'source':before,'glbRoundTrip':after,'glbBytes':len(b),'glbSha256':hashlib.sha256(b).hexdigest(),'blendSha256':blend_hash,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}

results=[make_lod(lod) for lod in ('near','mid','far')]
passed=all(r['result']=='PASS' for r in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'targetEnvelopeMm':target,'lods':results,'result':'PASS' if passed else 'FAIL','limits':['No manufacturer visual fidelity certification','Static 70-degree model only; no input or payment functionality; installation unverified','No floorplan integration or actual app visual review']}
(a.out/'validation.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8');print(json.dumps(report,indent=2))
if not passed: raise RuntimeError('Asset validation failed')
