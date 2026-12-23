"""Original display-only M-822E proxy. No construction/installation use."""
import argparse, hashlib, json, math, struct, sys
from pathlib import Path
import bpy
p=argparse.ArgumentParser()
p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
m=json.loads(a.manifest.read_text(encoding='utf-8'));a.out.mkdir(parents=True,exist_ok=True)
assert m['assetId']=='maruzen-m822e'
w,d,h=(m['dimensionsMm'][k]/1000 for k in ('width','depth','height'))
assert (w,d,h)==(.6,.32,.164)
target=[w*1000,d*1000,h*1000];tol=m['qaTargets']['envelopeToleranceMm']

def build(lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    root=bpy.data.objects.new(m['assetId'],None);sc.collection.objects.link(root)
    root['assetId']=m['assetId'];root['revision']=m['revision'];root['lod']=lod
    root['fidelity']=m['fidelity']['appearance'];root['manufacturerEndorsement']=False
    def mat(name,rgb,metal,rough):
        x=bpy.data.materials.new(name);x.diffuse_color=(*rgb,1);x.use_nodes=True
        n=x.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*rgb,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough
        return x
    steel=mat('Satin stainless',(.48,.51,.52),.82,.34)
    iron=mat('Black painted cast iron',(.010,.012,.013),.03,.82)
    iron.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.18
    brass=mat('Brass',(.52,.34,.12),.65,.42)
    polymer=mat('Black rubber and knobs',(.026,.026,.025),.0,.67)
    def finish(ob,name,material,radius=0):
        ob.name=name;ob.parent=root;ob.data.materials.append(material)
        if radius and lod=='near':
            mod=ob.modifiers.new('Soft edge (illustrative)','BEVEL');mod.width=radius;mod.segments=2
            ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
        return ob
    def box(name,pos,size,material,radius=0):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos);ob=bpy.context.object;ob.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        return finish(ob,name,material,radius)
    def cyl(name,pos,radius,depth,material,front=False):
        bpy.ops.mesh.primitive_cylinder_add(vertices={'near':32,'mid':16,'far':8}[lod],radius=radius,depth=depth,location=pos,rotation=(math.pi/2 if front else 0,0,0))
        return finish(bpy.context.object,name,material)
    def tor(name,pos,radius,tube,material):
        bpy.ops.mesh.primitive_torus_add(major_segments=32 if lod=='near' else 16,minor_segments=8 if lod=='near' else 6,location=pos,major_radius=radius,minor_radius=tube)
        return finish(bpy.context.object,name,material)
    # Display envelope. Details are independent stylized geometry, not CAD.
    box('Stainless chassis',(0,.007,.072),(.57,.286,.101),steel,.004)
    box('Hob stainless pan',(0,0,.117),(.584,.304,.014),steel,.002)
    for sx in (-1,1):
        for sy in (-1,1):
            box('Foot proxy',(sx*.245,sy*.112,.01075),(.046,.045,.0215),polymer,.003)
    for sx in (-1,1):
        box('Outer grate side',(sx*(w/2-.009),0,h-.009),(.018,d,.018),iron,.002)
    for sy in (-1,1):
        box('Outer grate rail',(0,sy*(d/2-.009),h-.009),(w-.036,.018,.018),iron,.002)
    box('Grate center divider',(0,0,h-.009),(.014,d-.036,.018),iron,.002)
    for i,cx in enumerate((-w/4,w/4)):
        if lod!='far':
            cyl(f'Burner silhouette {i}',(cx,0,.126),.065,.014,iron)
            tor(f'Ring silhouette {i}',(cx,0,.137),.052,.006,brass)
            cyl(f'Center cap {i}',(cx,0,.14),.027,.007,iron)
        else:
            cyl(f'Ring silhouette simplified {i}',(cx,0,.137),.046,.008,brass)
        if lod!='far':
            for angle in (0,math.pi/2,math.pi,3*math.pi/2):
                r=.101
                ob=box(f'Pot-support finger {i}',(cx+r*math.cos(angle),r*math.sin(angle),h-.009),(.094,.012,.018),iron,.0015)
                ob.rotation_euler.z=angle
        if lod=='near':
            cyl(f'Control rim {i}',(cx,-.140,.071),.025,.012,iron,True)
            cyl(f'Control knob {i}',(cx,-.151,.071),.019,.012,polymer,True)
            box(f'Control grip {i}',(cx,-.157,.071),(.008,.004,.029),polymer,.001)
        else:
            cyl(f'Control proxy {i}',(cx,-.148,.071),.020,.018,polymer,True)
    return sc

def measure():
    dg=bpy.context.evaluated_depsgraph_get();pts=[];tri=0;mats=set()
    for ob in bpy.context.scene.objects:
        if ob.type!='MESH': continue
        ev=ob.evaluated_get(dg);mesh=ev.to_mesh();mesh.calc_loop_triangles();tri+=len(mesh.loop_triangles)
        pts.extend(ev.matrix_world @ v.co for v in mesh.vertices)
        mats.update(x.name for x in mesh.materials if x);ev.to_mesh_clear()
    if not pts: raise RuntimeError('No model vertices')
    lo=[min(v[i] for v in pts) for i in range(3)];hi=[max(v[i] for v in pts) for i in range(3)]
    return {'minMm':[round(v*1000,5) for v in lo],'maxMm':[round(v*1000,5) for v in hi],'envelopeMm':[round((hi[i]-lo[i])*1000,5) for i in range(3)],'triangles':tri,'materials':len(mats)}

def eq(xs,ys): return all(abs(x-y)<=tol for x,y in zip(xs,ys))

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
    checks={'sourceEnvelope':eq(before['envelopeMm'],target),'roundTripEnvelope':eq(after['envelopeMm'],target),'roundTripAnchor':eq(after['minMm'],[-w*500,-d*500,0]),'triangleBudget':after['triangles']<=m['qaTargets']['lodTriangles'][lod],'sizeBudget':len(b)<=m['qaTargets']['maxFileBytes'],'materialBudget':after['materials']<=m['qaTargets']['maxMaterials'],'noExternalUri':not external,'assetExtras':extras}
    return {'lod':lod,'source':before,'glbRoundTrip':after,'glbBytes':len(b),'glbSha256':hashlib.sha256(b).hexdigest(),'blendSha256':blend_hash,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}

results=[make_lod(lod) for lod in ('near','mid','far')]
passed=all(r['result']=='PASS' for r in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'targetEnvelopeMm':target,'lods':results,'result':'PASS' if passed else 'FAIL','limits':['No manufacturer visual fidelity certification','No installation or thermal safety certification','No floorplan integration or actual app visual review']}
(a.out/'validation.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8');print(json.dumps(report,indent=2))
if not passed: raise RuntimeError('Asset validation failed')
