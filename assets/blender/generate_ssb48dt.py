"""Original SSB-48DT-size refrigerated display proxy, not manufacturer CAD."""
import argparse, hashlib, json, math, struct, sys
from pathlib import Path
import bpy
p=argparse.ArgumentParser()
p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
m=json.loads(a.manifest.read_text(encoding='utf-8'));a.out.mkdir(parents=True,exist_ok=True)
assert m['assetId']=='hoshizaki-ssb48dt'
w,d,h=(m['dimensionsMm'][k]/1000 for k in ('width','depth','height'))
assert (w,d,h)==(.485,.450,1.410)
target=[w*1000,d*1000,h*1000];tol=m['qaTargets']['envelopeToleranceMm']

def build(lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    root=bpy.data.objects.new(m['assetId'],None);sc.collection.objects.link(root)
    root['assetId']=m['assetId'];root['revision']=m['revision'];root['lod']=lod
    root['fidelity']=m['fidelity']['appearance'];root['manufacturerEndorsement']=False;root['doorType']='sliding'
    def mat(name,rgb,metal,rough,alpha=1):
        x=bpy.data.materials.new(name);x.diffuse_color=(*rgb,alpha);x.use_nodes=True
        bs=x.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=alpha
        if alpha<1:
            x.use_backface_culling=False
            if hasattr(x,'surface_render_method'):x.surface_render_method='BLENDED'
            elif hasattr(x,'blend_method'):x.blend_method='BLEND'
        return x
    white=mat('Warm white shell',(.76,.79,.79),.08,.48)
    dark=mat('Charcoal plastic and grille',(.045,.052,.055),.06,.60)
    steel=mat('Brushed neutral metal',(.49,.53,.54),.7,.36)
    glass=mat('Illustrative clear tinted glass',(.58,.77,.80),0,.19,.16)
    interior=mat('White interior liner',(.88,.89,.88),.08,.43)
    def box(name,pos,size,material,role='detail',radius=0):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material);o.parent=root;o['assetRole']=role
        if radius and lod=='near':
            mod=o.modifiers.new('Illustrative edge radius','BEVEL');mod.width=radius;mod.segments=3;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
        return o
    def pane(name,x,y,z,width,height):
        bpy.ops.mesh.primitive_plane_add(size=1,location=(x,y,z));o=bpy.context.object;o.name=name;o.scale=(width,height,1)
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler.x=math.pi/2
        o.data.materials.append(glass);o.parent=root;o['assetRole']='glassPane'
    foot=.065;lower=.39;top=.055;hi=h-top;t=.036;front=-d/2
    box('Lower machine housing',(0,.002,(lower+foot)/2),(w,d-.004,lower-foot),white,'base',.003)
    for sx in (-1,1):
        for sy in (-1,1):box('Foot proxy',(sx*(w/2-.04),sy*(d/2-.04),foot/2),(.054,.054,foot),dark,'foot',.002)
    for sx in (-1,1):box('Sidewall',(sx*(w-t)/2,0,(lower+hi)/2),(t,d,hi-lower),white,'side',.002)
    box('Top cap',(0,0,h-top/2),(w,d,top),white,'top',.003)
    box('Rear insulated liner',(0,d/2-.017,(lower+hi)/2),(w-2*t,.034,hi-lower),interior,'back')
    box('Lower inner liner',(0,.01,lower+.012),(w-2*t,d-.073,.024),interior,'liner')
    clearw=w-2*t;clearh=hi-lower;overlap=.012;pw=(clearw+overlap)/2;rail=.013
    for i,x in enumerate((-clearw/2+pw/2,clearw/2-pw/2)):
        y=front+.009+i*.017;z=(lower+hi)/2
        for side in (-1,1):
            box(f'Panel {i} vertical stile {side}',(x+side*(pw-rail)/2,y,z),(rail,.015,clearh),steel,'frame',.0008)
            box(f'Panel {i} horizontal rail {side}',(x,y,z+side*(clearh-rail)/2),(pw-2*rail,.015,rail),steel,'frame',.0008)
        pane(f'Panel {i} glazing',x,y,z,pw-2*rail,clearh-2*rail)
        if lod!='far':box(f'Panel {i} pull proxy',(x+(.055 if i==0 else -.055),y-.005,z),(.020,.006,.10),dark,'handle',.001)
    shelfw=w-2*t-.018;shelfd=d-.100
    for i,z in enumerate((.65,.91,1.17)):
        if lod=='far':
            box(f'Shelf approximation {i}',(0,.025,z),(shelfw,shelfd,.008),interior,'shelf')
        else:
            for side in (-1,1):box(f'Shelf {i} edge {side}',(0,.025+side*shelfd/2,z),(shelfw,.010,.010),steel,'shelf')
            count=12 if lod=='near' else 6
            for j in range(count):box(f'Shelf {i} wire {j}',((j/(count-1)-.5)*shelfw,.025,z),(.004,shelfd,.004),steel,'shelf')
    box('Dark grille insert',(0,front+.003,.222),(.325,.002,.176),dark,'grille')
    if lod!='far':
        count=14 if lod=='near' else 7
        for j in range(count):box(f'Grille louvre {j}',((j/(count-1)-.5)*.300,front+.001,.222),(.009,.002,.150),steel,'grille')

def measure():
    dg=bpy.context.evaluated_depsgraph_get();pts=[];tri=0;mats=set();glass_count=0
    for ob in bpy.context.scene.objects:
        if ob.type!='MESH': continue
        ev=ob.evaluated_get(dg);mesh=ev.to_mesh();mesh.calc_loop_triangles();tri+=len(mesh.loop_triangles)
        pts.extend(ev.matrix_world @ v.co for v in mesh.vertices)
        mats.update(x.name for x in mesh.materials if x);ev.to_mesh_clear();glass_count+=int(ob.get('assetRole')=='glassPane')
    if not pts: raise RuntimeError('No model vertices')
    lo=[min(v[i] for v in pts) for i in range(3)];hi=[max(v[i] for v in pts) for i in range(3)]
    return {'minMm':[round(v*1000,5) for v in lo],'maxMm':[round(v*1000,5) for v in hi],'envelopeMm':[round((hi[i]-lo[i])*1000,5) for i in range(3)],'triangles':tri,'materials':len(mats),'glassPanelCount':glass_count}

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
    gm=[x for x in doc.get('materials',[]) if x.get('name')=='Illustrative clear tinted glass']
    glass_alpha=len(gm)==1 and gm[0].get('alphaMode')=='BLEND' and gm[0].get('doubleSided') is True and 0<gm[0].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[3]<1
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb.resolve()));after=measure()
    checks={'sourceEnvelope':eq(before['envelopeMm'],target),'roundTripEnvelope':eq(after['envelopeMm'],target),'roundTripAnchor':eq(after['minMm'],[-w*500,-d*500,0]),'sourceGlassPanels':before['glassPanelCount']==2,'roundTripGlassPanels':after['glassPanelCount']==2,'glassAlphaBlend':glass_alpha,'triangleBudget':after['triangles']<=m['qaTargets']['lodTriangles'][lod],'sizeBudget':len(b)<=m['qaTargets']['maxFileBytes'],'materialBudget':after['materials']<=m['qaTargets']['maxMaterials'],'noExternalUri':not external,'assetExtras':extras}
    return {'lod':lod,'source':before,'glbRoundTrip':after,'glbBytes':len(b),'glbSha256':hashlib.sha256(b).hexdigest(),'blendSha256':blend_hash,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}

results=[make_lod(lod) for lod in ('near','mid','far')]
passed=all(r['result']=='PASS' for r in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'targetEnvelopeMm':target,'lods':results,'result':'PASS' if passed else 'FAIL','limits':['No manufacturer visual fidelity certification','No installation or refrigeration certification; transparent sorting not app verified','No floorplan integration or actual app visual review']}
(a.out/'validation.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n',encoding='utf-8');print(json.dumps(report,indent=2))
if not passed: raise RuntimeError('Asset validation failed')
