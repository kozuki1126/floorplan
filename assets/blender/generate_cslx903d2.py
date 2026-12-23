"""Independent display-only Panasonic indoor-unit proxy."""
import argparse, hashlib, json, math, struct, sys
from pathlib import Path
import bpy,bmesh
p=argparse.ArgumentParser()
p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
m=json.loads(a.manifest.read_text(encoding='utf-8'));a.out.mkdir(parents=True,exist_ok=True)
assert m['assetId']=='panasonic-cslx903d2'
w,d,h=(m['dimensionsMm'][k]/1000 for k in ('width','depth','height'))
assert (w,d,h)==(.799,.385,.295)
target=[w*1000,d*1000,h*1000];tol=m['qaTargets']['envelopeToleranceMm']

def build(lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    root=bpy.data.objects.new(m['assetId'],None);sc.collection.objects.link(root)
    root['assetId']=m['assetId'];root['revision']=m['revision'];root['lod']=lod
    root['fidelity']=m['fidelity']['appearance'];root['manufacturerEndorsement']=False
    def mat(name,rgb,metal,rough):
        x=bpy.data.materials.new(name);x.diffuse_color=(*rgb,1);x.use_nodes=True
        bs=x.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;return x
    shell=mat('Warm white enclosure',(.83,.85,.84),0,.33)
    dark=mat('Recessed outlet',(.043,.052,.055),0,.74)
    flap=mat('Satin white flap',(.72,.76,.76),0,.4)
    inner=mat('Internal shaded fin',(.18,.21,.22),0,.68)
    # Independent curved envelope, no manufacturer geometry or drawings embedded.
    f=-d/2;rear=d/2
    yz=[(rear,0),(rear,h),(rear-.030,h),(f+.110,h),(f+.052,h-.018),(f+.012,h-.060),(f,.180),(f+.008,.115),(f+.045,.099),(f+.045,.039),(f+.075,.020),(f+.130,0)]
    if lod=='near':
        yz=[(rear,0),(rear,h),(rear-.030,h),(f+.110,h),(f+.076,h-.006),(f+.052,h-.018),(f+.029,h-.035),(f+.012,h-.060),(f+.004,h-.090),(f,.180),(f+.001,.155),(f+.008,.115),(f+.045,.099),(f+.045,.039),(f+.057,.030),(f+.075,.020),(f+.105,.006),(f+.130,0)]
        rings=[(-w/2,.925),(-w/2+.004,.960),(-w/2+.009,.986),(-w/2+.016,1),(w/2-.016,1),(w/2-.009,.986),(w/2-.004,.960),(w/2,.925)]
        vent_band=12; main_ring=3
    else:
        rings=[(-w/2,.925),(-w/2+.016,1),(w/2-.016,1),(w/2,.925)]
        vent_band=8; main_ring=1
    verts=[(x,y*s,h/2+(z-h/2)*s) for x,s in rings for y,z in yz]
    n=len(yz);faces=[];mi=[]
    faces.append(tuple(range(n)));mi.append(0)
    for r in range(len(rings)-1):
        for j in range(n):
            j2=(j+1)%n;faces.append((r*n+j,r*n+j2,(r+1)*n+j2,(r+1)*n+j));mi.append(1 if r==main_ring and j==vent_band else 0)
    faces.append(tuple(range((len(rings)-1)*n,len(rings)*n)));mi.append(0)
    mesh=bpy.data.meshes.new('Curved envelope mesh');mesh.from_pydata(verts,[],faces);mesh.update()
    mesh.materials.append(shell);mesh.materials.append(dark)
    for poly,i in zip(mesh.polygons,mi):poly.material_index=i;poly.use_smooth=True
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    ob=bpy.data.objects.new('Original enclosure silhouette',mesh);sc.collection.objects.link(ob);ob.parent=root
    ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    def box(name,pos,size,material):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.name=name;o.parent=root;o.data.materials.append(material);return o
    if lod!='far':
        for i,z in enumerate((.051,.072,.090) if lod=='near' else (.055,.077)):
            box(f'Vent louver proxy {i}',(0,f+.036,z),(w-.092,.016,.007),flap)
        for j in range(14 if lod=='near' else 6):
            count=14 if lod=='near' else 6;x=(j/(count-1)-.5)*(w-.128)
            box(f'Outlet fin proxy {j}',(x,f+.042,.070),(.004,.007,.050),inner)
    else:
        box('Far flap silhouette',(0,f+.036,.063),(w-.092,.016,.012),flap)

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
    checks={'sourceEnvelope':eq(before['envelopeMm'],target),'roundTripEnvelope':eq(after['envelopeMm'],target),'roundTripAnchor':eq(after['minMm'],[-w*500,-d*500,0]),'rearWallEnvelope':abs(after['maxMm'][1]-m['coordinateSystem']['rearContactOffsetMm'])<=tol,'triangleBudget':after['triangles']<=m['qaTargets']['lodTriangles'][lod],'sizeBudget':len(b)<=m['qaTargets']['maxFileBytes'],'materialBudget':after['materials']<=m['qaTargets']['maxMaterials'],'noExternalUri':not external,'assetExtras':extras}
    return {'lod':lod,'source':before,'glbRoundTrip':after,'glbBytes':len(b),'glbSha256':hashlib.sha256(b).hexdigest(),'blendSha256':blend_hash,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}

results=[make_lod(lod) for lod in ('near','mid','far')]
passed=all(r['result']=='PASS' for r in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'targetEnvelopeMm':target,'lods':results,'result':'PASS' if passed else 'FAIL','limits':['No manufacturer visual fidelity certification','No mounting, clearance, connection or airflow certification','No floorplan integration or actual app visual review']}
(a.out/'validation.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8');print(json.dumps(report,indent=2))
if not passed: raise RuntimeError('Asset validation failed')
