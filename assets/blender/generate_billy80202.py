"""Independent display-only bookcase; no manufacturer CAD."""
import argparse, hashlib, json, math, struct, sys
from pathlib import Path
import bpy
p=argparse.ArgumentParser()
p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
m=json.loads(a.manifest.read_text(encoding='utf-8'));a.out.mkdir(parents=True,exist_ok=True)
assert m['assetId']=='ikea-billy-80-202'
w,d,h=(m['dimensionsMm'][k]/1000 for k in ('width','depth','height'))
assert (w,d,h)==(.8,.28,2.02)
target=[w*1000,d*1000,h*1000];tol=m['qaTargets']['envelopeToleranceMm']

def build(lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    root=bpy.data.objects.new(m['assetId'],None);sc.collection.objects.link(root)
    root['assetId']=m['assetId'];root['revision']=m['revision'];root['lod']=lod
    root['fidelity']=m['fidelity']['appearance'];root['manufacturerEndorsement']=False
    root['fixedShelfCount']=1;root['adjustableShelfCount']=4;root['anchoringRequired']=True
    def mat(name,rgb,rough):
        x=bpy.data.materials.new(name);x.diffuse_color=(*rgb,1);x.use_nodes=True
        bs=x.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=rough;return x
    white=mat('White foil',(.84,.85,.83),.44)
    back=mat('White backing',(.78,.80,.78),.66)
    def box(name,pos,size,material,role):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos);ob=bpy.context.object;ob.name=name;ob.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        ob.data.materials.append(material);ob.parent=root;ob['assetRole']=role
        if lod!='far':
            mod=ob.modifiers.new('Illustrative eased edges','BEVEL');mod.width=.0007 if lod=='near' else .00035;mod.segments=3 if lod=='near' else 1
            ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
        return ob
    # Subdimensions are display estimates, not fabrication data.
    t=.018;bt=.004;inner=w-2*t;base=.080;paneldepth=d-bt
    for s in (-1,1):
        box('Side panel '+str(s),(s*(w-t)/2,0,h/2),(t,d,h),white,'side')
    box('Top panel',(0,0,h-t/2),(inner,d,t),white,'top')
    box('Raised lower panel',(0,-bt/2,base+t/2),(inner,paneldepth,t),white,'base')
    box('Inset plinth',(0,-d/2+.030+t/2,base/2),(inner,t,base),white,'plinth')
    box('Fibreboard back',(0,d/2-bt/2,(base+h-t)/2),(inner,bt,h-t-base),back,'back')
    lo=base+t;hi=h-t;spacing=(hi-lo)/6
    for i in range(1,6):
        role='fixedShelf' if i==3 else 'adjustableShelf'
        box(f'{role}-{i}',(0,-bt/2+.004,lo+i*spacing),(inner,paneldepth-.008,t),white,role)

def measure():
    dg=bpy.context.evaluated_depsgraph_get();pts=[];tri=0;mats=set();roles=[]
    for ob in bpy.context.scene.objects:
        if ob.type!='MESH': continue
        ev=ob.evaluated_get(dg);mesh=ev.to_mesh();mesh.calc_loop_triangles();tri+=len(mesh.loop_triangles)
        pts.extend(ev.matrix_world @ v.co for v in mesh.vertices)
        mats.update(x.name for x in mesh.materials if x);ev.to_mesh_clear();roles.append(ob.get('assetRole'))
    if not pts: raise RuntimeError('No model vertices')
    lo=[min(v[i] for v in pts) for i in range(3)];hi=[max(v[i] for v in pts) for i in range(3)]
    return {'minMm':[round(v*1000,5) for v in lo],'maxMm':[round(v*1000,5) for v in hi],'envelopeMm':[round((hi[i]-lo[i])*1000,5) for i in range(3)],'triangles':tri,'materials':len(mats),'fixedShelfCount':roles.count('fixedShelf'),'adjustableShelfCount':roles.count('adjustableShelf')}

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
    checks={'sourceEnvelope':eq(before['envelopeMm'],target),'roundTripEnvelope':eq(after['envelopeMm'],target),'roundTripAnchor':eq(after['minMm'],[-w*500,-d*500,0]),'triangleBudget':after['triangles']<=m['qaTargets']['lodTriangles'][lod],'sizeBudget':len(b)<=m['qaTargets']['maxFileBytes'],'materialBudget':after['materials']<=m['qaTargets']['maxMaterials'],'noExternalUri':not external,'assetExtras':extras,'sourceShelfCount':before['fixedShelfCount']==1 and before['adjustableShelfCount']==4,'roundTripShelfCount':after['fixedShelfCount']==1 and after['adjustableShelfCount']==4}
    return {'lod':lod,'source':before,'glbRoundTrip':after,'glbBytes':len(b),'glbSha256':hashlib.sha256(b).hexdigest(),'blendSha256':blend_hash,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}

results=[make_lod(lod) for lod in ('near','mid','far')]
passed=all(r['result']=='PASS' for r in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'targetEnvelopeMm':target,'lods':results,'result':'PASS' if passed else 'FAIL','limits':['No manufacturer visual fidelity certification','Wall anchoring required; structural and installation status unverified','No floorplan integration or actual app visual review']}
(a.out/'validation.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8');print(json.dumps(report,indent=2))
if not passed: raise RuntimeError('Asset validation failed')
