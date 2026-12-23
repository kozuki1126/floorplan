"""Independent visual worktable models; no manufacturer CAD. BG and NB distinct."""
import bpy, argparse,json,hashlib,struct,sys,math
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--render',action='store_true')
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
m=json.loads(a.manifest.read_text());a.out.mkdir(parents=True,exist_ok=True)
w,d,fullh=(m['geometryEnvelopeMm'][k]/1000 for k in ('width','depth','height'));h=m['worktopHeightMm']/1000
bg=m['backguardMm']['included'];assert m['assetId'] in ('tanico-tre-wt180','tanico-tre-wt180nb') and (w,d,h)==(1.8,.6,.85) and fullh==(1 if bg else .85)
target=[w*1000,d*1000,fullh*1000];tol=m['qaTargets']['envelopeToleranceMm']

def build(lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    root=bpy.data.objects.new(m['assetId'],None);sc.collection.objects.link(root)
    root['assetId']=m['assetId'];root['revision']=m['revision'];root['lod']=lod;root['fidelity']=m['fidelity']['appearance'];root['manufacturerEndorsement']=False
    root['worktopHeightMm']=850;root['guardIncluded']=bg
    def mat(name,rgb,metal,rough):
        x=bpy.data.materials.new(name);x.diffuse_color=(*rgb,1);x.use_nodes=True
        bs=x.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;return x
    steel=mat('Satin stainless steel',(.35,.39,.41),.82,.32)
    trim=mat('Brushed steel collar',(.48,.50,.52),.73,.39)
    footmat=mat('Dark floor shoe',(.045,.05,.05),.05,.6)
    def box(name,pos,size,material,role='component',radius=0,parent=root):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material);o.parent=parent;o['assetRole']=role
        if radius and lod!='far':
            mod=o.modifiers.new('Illustrative eased edge','BEVEL');mod.width=radius;mod.segments=3 if lod=='near' else 1
            o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
        return o
    def cyl(name,pos,radius,depth,material):
        bpy.ops.mesh.primitive_cylinder_add(vertices={'near':32,'mid':16,'far':8}[lod],radius=radius,depth=depth,location=pos)
        o=bpy.context.object;o.name=name;o.data.materials.append(material);o.parent=root
        if lod!='far':
            for f in o.data.polygons:f.use_smooth=len(f.vertices)==4
        return o
    # Manufacturer listed 1.2mm top sheet; apron and frame sections illustrative.
    sheet=.0012;apron=.040;t=.018
    box('Worktop sheet',(0,0,h-sheet/2),(w,d,sheet),steel,'worktop',.0003)
    for sy in (-1,1):box('Apron longitudinal',(0,sy*(d-t)/2,h-sheet-apron/2),(w,t,apron),steel,'apron',.001)
    for sx in (-1,1):box('Apron end',(sx*(w-t)/2,0,h-sheet-apron/2),(t,d-2*t,apron),steel,'apron',.001)
    if bg:
        box('Rear backguard',(0,d/2-.030,h+.075),(w,.060,.150),steel,'backguard',.001)
    legx=w/2-.055;legy=d/2-.055;shoe=.030
    for x in (-legx,legx):
        for y in (-legy,legy):
            cyl('Tubular leg',(x,y,(h-sheet-apron+shoe)/2),.024,h-sheet-apron-shoe,steel)
            cyl('Adjustable foot proxy',(x,y,shoe/2),.025,shoe,footmat)
            if lod=='near':cyl('Collar proxy',(x,y,.047),.027,.024,trim)
    shelfz=.17;sw=2*legx-.048;sd=2*legy-.048
    for sy in (-1,1):box('Shelf rim',(0,sy*sd/2,shelfz),(sw,.025,.027),steel,'shelfRim',.001)
    for sx in (-1,1):box('Shelf end support',(sx*sw/2,0,shelfz),(.025,sd,.027),steel,'shelfRim',.001)
    # Nominal five removable slat modules as catalog quantities; placement and
    # detailed slat profiles estimated for layout visualization.
    widths=[.25,.25,.35,.35,.35];offset=-sum(widths)/2
    for i,pw in enumerate(widths):
        cx=offset+pw/2;offset+=pw
        g=bpy.data.objects.new('Removable slat module %d'%i,None);sc.collection.objects.link(g);g.parent=root;g['assetRole']='slatModule';g['nominalWidthMm']=round(pw*1000)
        count={'near':4,'mid':2,'far':1}[lod]
        for j in range(count):
            x=cx+(j/(count-1)-.5)*(pw-.05) if count>1 else cx
            box('Shelf slat',(x,0,shelfz+.009),(.042 if lod!='far' else pw*.73,sd,.009),steel,'slat',0,g)

def measure():
    deps=bpy.context.evaluated_depsgraph_get();pts=[];tris=0;mats=set();sc=bpy.context.scene;topz=[]
    for ob in sc.objects:
        if ob.type!='MESH':continue
        ev=ob.evaluated_get(deps);mesh=ev.to_mesh();mesh.calc_loop_triangles();tris+=len(mesh.loop_triangles)
        p=[ev.matrix_world @ v.co for v in mesh.vertices];pts.extend(p)
        if ob.get('assetRole')=='worktop':topz.extend(v.z for v in p)
        mats.update(x.name for x in mesh.materials if x);ev.to_mesh_clear()
    lo=[min(v[i] for v in pts) for i in range(3)];hi=[max(v[i] for v in pts) for i in range(3)]
    return {'minMm':[round(v*1000,5) for v in lo],'maxMm':[round(v*1000,5) for v in hi],'envelopeMm':[round((hi[i]-lo[i])*1000,5) for i in range(3)],'worktopHeightMm':round(max(topz)*1000,5),'triangles':tris,'materials':len(mats),'slatModules':sorted(o.get('nominalWidthMm') for o in sc.objects if o.get('assetRole')=='slatModule')}
def eq(xs,ys):return all(abs(x-y)<=tol for x,y in zip(xs,ys))
def make(lod):
    build(lod);before=measure();glb=a.out/(m['assetId']+'-'+lod+'.glb');blend_hash=None
    if lod=='near':
        blend=a.out/(m['assetId']+'.blend');bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()));blend_hash=hashlib.sha256(blend.read_bytes()).hexdigest()
    bpy.ops.export_scene.gltf(filepath=str(glb.resolve()),export_format='GLB',export_apply=True,export_extras=True)
    b=glb.read_bytes();magic,ver,length=struct.unpack_from('<4sII',b);assert (magic,ver,length)==(b'glTF',2,len(b));n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON' and 20+n<=len(b)
    doc=json.loads(b[20:20+n]);external=[v['uri'] for k in ('images','buffers') for v in doc.get(k,[]) if 'uri' in v and not v['uri'].startswith('data:')]
    extras=any(x.get('extras',{}).get('assetId')==m['assetId'] and x.get('extras',{}).get('lod')==lod for x in doc.get('nodes',[]))
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb.resolve()));after=measure()
    checks={'sourceEnvelope':eq(before['envelopeMm'],target),'roundTripEnvelope':eq(after['envelopeMm'],target),'roundTripAnchor':eq(after['minMm'],[-w*500,-d*500,0]),'worktopHeight':abs(before['worktopHeightMm']-850)<=tol and abs(after['worktopHeightMm']-850)<=tol,'slatModules':before['slatModules']==after['slatModules']==[250,250,350,350,350],'triangleBudget':after['triangles']<=m['qaTargets']['lodTriangles'][lod],'sizeBudget':len(b)<=m['qaTargets']['maxFileBytes'],'materialBudget':after['materials']<=m['qaTargets']['maxMaterials'],'noExternalUri':not external,'assetExtras':extras}
    return {'lod':lod,'source':before,'glbRoundTrip':after,'glbBytes':len(b),'glbSha256':hashlib.sha256(b).hexdigest(),'blendSha256':blend_hash,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}
results=[make(lod) for lod in ('near','mid','far')];passed=all(r['result']=='PASS' for r in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'geometryEnvelopeMm':target,'worktopHeightMm':850,'geometryEnvelopeEvidence':m['geometryEnvelopeEvidence'],'lods':results,'result':'PASS' if passed else 'FAIL','limits':['No manufacturer visual fidelity certification','No structural, loading, installation or app integration validation.']}
(a.out/(m['assetId']+'-validation.json')).write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print(json.dumps(report,indent=2))
if not passed:raise RuntimeError('validation failed')
if a.render:
    bpy.ops.wm.open_mainfile(filepath=str((a.out/(m['assetId']+'.blend')).resolve()));sc=bpy.context.scene
    sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.cycles.device='CPU';sc.view_settings.exposure=-.6
    sc.render.resolution_x=1000;sc.render.resolution_y=750;sc.render.resolution_percentage=100
    sc.world=bpy.data.worlds.new('Studio');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.28,.32,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.35
    def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
    def light(name,pos,energy,size):
        bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.name=name;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,.5))
    light('Key',(2,-3,3),450,2);light('Fill',(-3,-1,2.0),250,2.5);light('Rim',(0,2,3),440,1.6)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.002));o=bpy.context.object;floor=bpy.data.materials.new('Backdrop');floor.diffuse_color=(.16,.17,.20,1);o.data.materials.append(floor)
    bpy.ops.object.camera_add(location=(2.6,-4,2.3));cam=bpy.context.object;aim(cam,(0,0,.5));cam.data.type='ORTHO';cam.data.ortho_scale=2.5;sc.camera=cam
    sc.render.filepath=str((a.out/(m['assetId']+'-studio.png')).resolve());bpy.ops.render.render(write_still=True)
