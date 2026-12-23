"""Original independent BSM1-126RN visual proxy, not manufacturing/installation CAD."""
import bpy, argparse,json,math,hashlib,struct,sys
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--manifest',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--render',action='store_true')
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []);m=json.loads(a.manifest.read_text());a.out.mkdir(parents=True,exist_ok=True)
w,d,h=(m['dimensionsMm'][k]/1000 for k in ('width','depth','height'));assert (w,d,h)==(1.2,.6,.8)
target=[1200,600,800];tol=m['qaTargets']['envelopeToleranceMm']
def build(lod):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
    root=bpy.data.objects.new(m['assetId'],None);sc.collection.objects.link(root)
    root['assetId']=m['assetId'];root['revision']=m['revision'];root['lod']=lod;root['fidelity']=m['fidelity']['appearance'];root['manufacturerEndorsement']=False
    root['drainboardSide']='right';root['bowlSide']='left';root['backguard']=False
    def mat(name,rgb,metal,rough):
        x=bpy.data.materials.new(name);x.diffuse_color=(*rgb,1);x.use_nodes=True
        b=x.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough;return x
    steel=mat('Satin stainless',(.36,.40,.42),.80,.32)
    trim=mat('Brushed drain and legs',(.51,.55,.57),.73,.36)
    rubber=mat('Black drain recess and feet',(.025,.03,.032),.03,.62)
    def box(name,pos,size,material,role='detail',radius=0):
        bpy.ops.mesh.primitive_cube_add(size=1,location=pos);o=bpy.context.object;o.name=name;o.dimensions=size
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material);o.parent=root;o['assetRole']=role
        if radius and lod!='far':
            b=o.modifiers.new('Illustrative eased radius','BEVEL');b.width=radius;b.segments=2 if lod=='near' else 1;o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
        return o
    def cyl(name,pos,rad,depth,material,role='detail'):
        bpy.ops.mesh.primitive_cylinder_add(vertices={'near':24,'mid':12,'far':8}[lod],radius=rad,depth=depth,location=pos)
        o=bpy.context.object;o.name=name;o.data.materials.append(material);o.parent=root;o['assetRole']=role;return o
    def mesh(name,verts,faces,mat,role):
        me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
        o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);o.parent=root;o.data.materials.append(mat);o['assetRole']=role;return o
    # Drawing factual sink plan: bowl x[-560,0] mm, drainboard [0,560],
    # front opening y=-260, rear y=200. Top z=800, deepest bowl z=550.
    rim=.04
    box('Front rim',(0,-.28,.780),(w,.04,.04),steel,'rim',.001)
    box('Rear rim',(0,.25,.780),(w,.10,.04),steel,'rim',.001)
    for sx in (-1,1):box('End rim',(sx*.58,-.03,.780),(.04,.46,.04),steel,'rim',.001)
    # Four nested rings produce a real open bowl with visible bottom; corner
    # radii/taper illustrative, not a copied CAD or fabrication model.
    segments={'near':6,'mid':3,'far':1}[lod]
    def ring(xmin,xmax,ymin,ymax,z,r):
        v=[]
        for cx,cy,start in ((xmax-r,ymax-r,0),(xmin+r,ymax-r,90),(xmin+r,ymin+r,180),(xmax-r,ymin+r,270)):
            for j in range(segments+1):
                ang=math.radians(start+j*90/segments)
                v.append((cx+r*math.cos(ang),cy+r*math.sin(ang),z))
        return v
    rings=[ring(-.56,0,-.26,.20,.8,.003),ring(-.557,-.003,-.257,.197,.775,.023),ring(-.535,-.025,-.235,.175,.565,.035),ring(-.523,-.037,-.223,.163,.55,.032)]
    n=len(rings[0]);verts=sum(rings,[]);faces=[]
    for k in range(len(rings)-1):
        for j in range(n):faces.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
    faces.append(tuple((len(rings)-1)*n+j for j in range(n)))
    o=mesh('Open depressed left basin',verts,faces,steel,'bowl')
    for f in o.data.polygons:f.use_smooth=(len(f.vertices)==4)
    # Static right-side sloped drainboard. Its tilt is illustrative.
    mesh('Right drainboard',[(0,-.26,.775),(.56,-.26,.79),(.56,.20,.79),(0,.20,.775)],[(0,1,2,3)],steel,'drainboard')
    box('Bowl-board seam',(0,-.03,.786),(.006,.46,.028),steel,'seam')
    # Drawing drain plan position left 320mm, back 245mm; decorative recess only.
    if lod!='far':cyl('Drain rim',(-.28,.055,.552),.093,.004,trim,'drainRim')
    cyl('Drain recess',(-.28,.055,.555),.073,.004,rubber,'drain')
    # Bottom of apron at 525mm, plus open legs and 200mm shelf.
    box('Front apron',(0,-.286,.6425),(1.176,.014,.235),steel,'apron',.001)
    box('Rear apron',(0,.286,.6425),(1.176,.014,.235),steel,'apron',.001)
    for sx in (-1,1):box('Side apron',(sx*.581,0,.6425),(.014,.56,.235),steel,'apron',.001)
    for x in (-.567,.567):
        for y in (-.270,.215):
            cyl('Tubular leg',(x,y,.2775),.019,.495,trim,'leg')
            box('Foot insert',(x,y,.015),(.038,.038,.030),rubber,'foot',.001)
    sz=.2
    for y in (-.251,.196):box('Shelf longitudinal rim',(0,y,sz-.012),(1.096,.02,.024),steel,'shelf')
    for x in (-.548,.548):box('Shelf end rim',(x,-.0275,sz-.012),(.02,.447,.024),steel,'shelf')
    count={'near':15,'mid':8,'far':4}[lod]
    for j in range(count):box('Shelf slat',((j/(count-1)-.5)*1.06,-.0275,sz-.004),(.04 if lod!='far' else .14,.447,.008),steel,'shelf')
    # Group all original visible components by material; one primitive per material.
    grouped={}
    for o in [o for o in sc.objects if o.type=='MESH']:
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
        grouped.setdefault(o.data.materials[0].name,[]).append(o)
    for key,objects in grouped.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        if len(objects)>1:bpy.ops.object.join()
        bpy.context.view_layer.objects.active.name='Material batch '+key
def measure():
    dg=bpy.context.evaluated_depsgraph_get();points=[];steelpoints=[];tris=0;mats=set()
    for o in bpy.context.scene.objects:
        if o.type!='MESH':continue
        ev=o.evaluated_get(dg);me=ev.to_mesh();me.calc_loop_triangles();tris+=len(me.loop_triangles);v=[ev.matrix_world @ p.co for p in me.vertices];points+=v
        ms=[x.name for x in me.materials if x];mats.update(ms)
        if 'Satin stainless' in ms:steelpoints+=v
        ev.to_mesh_clear()
    lo=[min(v[i] for v in points)*1000 for i in range(3)];hi=[max(v[i] for v in points)*1000 for i in range(3)]
    bowl=[v.z*1000 for v in steelpoints if -.54<v.x<-.01 and -.25<v.y<.19 and .5<v.z<.8]
    board=[v.z*1000 for v in steelpoints if .50<v.x<.565 and -.261<v.y<.201 and .77<v.z<.8]
    return {'minMm':[round(x,5) for x in lo],'maxMm':[round(x,5) for x in hi],'envelopeMm':[round(hi[i]-lo[i],5) for i in range(3)],'triangles':tris,'materials':len(mats),'leftBowlMinZmm':round(min(bowl),5) if bowl else None,'rightDrainboardSurfaceZmm':round(max(board),5) if board else None}
def eq(xs,ys):return all(abs(x-y)<=tol for x,y in zip(xs,ys))
def make(lod):
    build(lod);before=measure();glb=a.out/(m['assetId']+'-'+lod+'.glb');blend_hash=None
    if lod=='near':
        blend=a.out/(m['assetId']+'.blend');bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()));blend_hash=hashlib.sha256(blend.read_bytes()).hexdigest()
    bpy.ops.export_scene.gltf(filepath=str(glb.resolve()),export_format='GLB',export_apply=True,export_extras=True)
    b=glb.read_bytes();magic,ver,length=struct.unpack_from('<4sII',b);assert (magic,ver,length)==(b'glTF',2,len(b));n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON' and 20+n<=len(b)
    doc=json.loads(b[20:20+n]);external=[v['uri'] for k in ('images','buffers') for v in doc.get(k,[]) if 'uri' in v and not v['uri'].startswith('data:')]
    draws=sum(len(doc['meshes'][node['mesh']]['primitives']) for node in doc.get('nodes',[]) if 'mesh' in node)
    extras=any(x.get('extras',{}).get('assetId')==m['assetId'] and x.get('extras',{}).get('lod')==lod and x.get('extras',{}).get('drainboardSide')=='right' for x in doc.get('nodes',[]))
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb.resolve()));after=measure()
    checks={'sourceEnvelope':eq(before['envelopeMm'],target),'roundTripEnvelope':eq(after['envelopeMm'],target),'roundTripAnchor':eq(after['minMm'],[-600,-300,0]),'leftBowlDepth':before['leftBowlMinZmm'] is not None and after['leftBowlMinZmm'] is not None and abs(before['leftBowlMinZmm']-550)<=tol and abs(after['leftBowlMinZmm']-550)<=tol,'rightDrainboard':after['rightDrainboardSurfaceZmm'] is not None,'triangleBudget':after['triangles']<=m['qaTargets']['lodTriangles'][lod],'drawBudget':draws<=10,'sizeBudget':len(b)<=1048576,'materials':after['materials']<=5,'noExternalUri':not external,'assetExtras':extras}
    return {'lod':lod,'source':before,'glbRoundTrip':after,'glbBytes':len(b),'glbSha256':hashlib.sha256(b).hexdigest(),'blendSha256':blend_hash,'drawPrimitives':draws,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}
results=[make(lod) for lod in ('near','mid','far')];passed=all(x['result']=='PASS' for x in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'targetMm':target,'lods':results,'result':'PASS' if passed else 'FAIL','limits':['No manufacturer visual fidelity certification','No fabrication, sanitation, drainage or installed safety certification','No floorplan app integration']}
(a.out/'validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
if not passed:raise RuntimeError('validation failed')
if a.render:
    bpy.ops.wm.open_mainfile(filepath=str((a.out/(m['assetId']+'.blend')).resolve()));sc=bpy.context.scene
    sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.cycles.device='CPU';sc.view_settings.exposure=-.5
    sc.render.resolution_x=1000;sc.render.resolution_y=800;sc.render.resolution_percentage=100
    sc.world=bpy.data.worlds.new('Studio');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.28,.32,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.35
    def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
    def light(pos,energy,size):
        bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,.5))
    light((2,-3,3),450,2);light((-3,-1,2),280,2.5);light((0,2,3),440,1.6)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.002));floor=bpy.data.materials.new('Backdrop');floor.diffuse_color=(.16,.17,.20,1);bpy.context.object.data.materials.append(floor)
    bpy.ops.object.camera_add(location=(1.8,-3,2.6));cam=bpy.context.object;aim(cam,(0,0,.45));cam.data.type='ORTHO';cam.data.ortho_scale=1.9;sc.camera=cam
    sc.render.filepath=str((a.out/'studio.png').resolve());bpy.ops.render.render(write_still=True)
