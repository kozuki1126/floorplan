"""Derive material-batched mid and far directly from pinned original .blend.
Never regenerate or modify the pinned near GLB or near Blender source."""
import argparse,hashlib,json,struct,sys
from pathlib import Path
import bpy
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--manifest',type=Path,required=True);p.add_argument('--near-blend',type=Path,required=True);p.add_argument('--near-glb',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--render',action='store_true')
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
m=json.loads(a.manifest.read_text());a.out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
base=m['baseNear'];assert sha(a.near_blend)==base['blendSha256'];assert sha(a.near_glb)==base['glbSha256'];assert a.near_glb.stat().st_size==base['glbBytes']
target=[750,650,1910];tol=m['qaTargets']['envelopeToleranceMm']
def meshpoints(o,dg):
    ev=o.evaluated_get(dg);me=ev.to_mesh();me.calc_loop_triangles()
    points=[ev.matrix_world @ v.co for v in me.vertices]
    tri=len(me.loop_triangles);mats=[x.name for x in me.materials if x]
    ev.to_mesh_clear();return points,tri,mats
def bbox(points):
    lo=[min(v[i] for v in points)*1000 for i in range(3)];hi=[max(v[i] for v in points)*1000 for i in range(3)]
    return {'minMm':[round(x,5) for x in lo],'maxMm':[round(x,5) for x in hi],'envelopeMm':[round(hi[i]-lo[i],5) for i in range(3)]}
def measure():
    dg=bpy.context.evaluated_depsgraph_get();pts=[];tri=0;mats=set();groups={}
    for ob in bpy.context.scene.objects:
        if ob.type!='MESH':continue
        p,t,ms=meshpoints(ob,dg);pts+=p;tri+=t;mats.update(ms)
        if len(ms)==1:groups.setdefault(ms[0],[]).extend(p)
    return {**bbox(pts),'triangles':tri,'materials':len(mats)},groups
def parts():
    dg=bpy.context.evaluated_depsgraph_get();return {o.name:bbox(meshpoints(o,dg)[0]) for o in bpy.context.scene.objects if o.type=='MESH'}
def eq(xs,ys):return len(xs)==len(ys) and all(abs(x-y)<=tol for x,y in zip(xs,ys))
def compare_parts(before,after):
    return before.keys()==after.keys() and all(eq(x['minMm'],after[k]['minMm']) and eq(x['maxMm'],after[k]['maxMm']) for k,x in before.items())
def handle_bounds(groups,original):
    # Polymer group contains original four feet and two handles. Isolate each
    # front handle via its original bounding box, then measure its imported vertices.
    points=groups.get('Satin polymer',[]);table={}
    for name,box in original.items():
        if not name.startswith('Handle proxy'):continue
        chosen=[v for v in points if all(box['minMm'][i]-tol<=v[i]*1000<=box['maxMm'][i]+tol for i in range(3))]
        if not chosen:table[name]={'result':'FAIL','vertexCount':0};continue
        out=bbox(chosen);table[name]={**out,'vertexCount':len(chosen),'result':'PASS' if eq(out['minMm'],box['minMm']) and eq(out['maxMm'],box['maxMm']) else 'FAIL'}
    return table
def make(lod):
    bpy.ops.wm.open_mainfile(filepath=str(a.near_blend.resolve()));root=bpy.data.objects[m['assetId']]
    root['revision']=m['revision'];root['baseNearRevision']=m['baseNearRevision'];root['lod']=lod;root['baseNearSha256']=base['glbSha256']
    before=parts();assert len(before)==25
    assert sum(k.startswith('Handle proxy') for k in before)==2
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
    for o in objects:
        for mod in list(o.modifiers):
            if lod=='far':o.modifiers.remove(mod)
            elif mod.type=='BEVEL':mod.segments=1
    after=parts();assert compare_parts(before,after), 'Original part envelope changed'
    # Apply any retained modifiers then join by original material: four draws.
    groups={}
    for o in objects:
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
        assert len(o.data.materials)==1
        groups.setdefault(o.data.materials[0].name,[]).append(o)
    for name,objs in groups.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0]
        if len(objs)>1:bpy.ops.object.join()
        out=bpy.context.view_layer.objects.active;out.name='Material batch '+name
    root['sourcePartCount']=len(before);root['sourceHandleCount']=2
    model,localgroups=measure();handle_local=handle_bounds(localgroups,before)
    stem=m['assetId']+'-v'+m['revision']+'-'+lod;blend=a.out/(stem+'.blend');glb=a.out/(stem+'.glb')
    bpy.ops.wm.save_as_mainfile(filepath=str(blend.resolve()))
    bpy.ops.export_scene.gltf(filepath=str(glb.resolve()),export_format='GLB',export_apply=True,export_extras=True)
    b=glb.read_bytes();magic,ver,length=struct.unpack_from('<4sII',b);assert (magic,ver,length)==(b'glTF',2,len(b));n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON' and 20+n<=len(b)
    doc=json.loads(b[20:20+n]);external=[v['uri'] for k in ('images','buffers') for v in doc.get(k,[]) if 'uri' in v and not v['uri'].startswith('data:')]
    draws=sum(len(doc['meshes'][node['mesh']]['primitives']) for node in doc.get('nodes',[]) if 'mesh' in node)
    extras=any(x.get('extras',{}).get('assetId')==m['assetId'] and x.get('extras',{}).get('lod')==lod and x.get('extras',{}).get('baseNearSha256')==base['glbSha256'] for x in doc.get('nodes',[]))
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb.resolve()));rt,rtgroups=measure();handles=handle_bounds(rtgroups,before)
    checks={'originalPartBoundsPreserved':compare_parts(before,after),'sourceEnvelope':eq(model['envelopeMm'],target),'roundTripEnvelope':eq(rt['envelopeMm'],target),'roundTripAnchor':eq(rt['minMm'],[-375,-325,0]),'frontHandleBounds':len(handles)==2 and all(x['result']=='PASS' for x in handles.values()) and all(x['result']=='PASS' for x in handle_local.values()),'triangleBudget':rt['triangles']<=m['qaTargets'][lod+'Triangles'],'drawPrimitives':draws<=m['qaTargets']['farMaxDrawPrimitives'],'sizeBudget':len(b)<=m['qaTargets']['farMaxBytes'] if lod=='far' else len(b)<=1048576,'materialBudget':rt['materials']<=m['qaTargets']['maxMaterials'],'noExternalUri':not external,'assetExtras':extras,'nearUnchanged':sha(a.near_glb)==base['glbSha256'] and sha(a.near_blend)==base['blendSha256']}
    return {'lod':lod,'source':model,'glbRoundTrip':rt,'glbBytes':len(b),'glbSha256':sha(glb),'blendSha256':sha(blend),'drawPrimitives':draws,'sourcePartCount':len(before),'handleBoundsRoundTrip':handles,'checks':checks,'result':'PASS' if all(checks.values()) else 'FAIL'}
results=[make(lod) for lod in ('mid','far')];passed=all(x['result']=='PASS' for x in results)
report={'assetId':m['assetId'],'revision':m['revision'],'blenderVersion':bpy.app.version_string,'baseNear':base,'targetMm':target,'lods':results,'result':'PASS' if passed else 'FAIL','limits':['Existing original geometry only; no new manufacturer appearance certification','No actual app LOD switching or GPU performance proof']}
(a.out/'validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
if not passed:raise RuntimeError('LOD validation failed')
if a.render:
    # Compare same camera/light for imported near/mid/far.
    for lod in ('near','mid','far'):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        src=a.near_glb if lod=='near' else a.out/(m['assetId']+'-v'+m['revision']+'-'+lod+'.glb')
        bpy.ops.import_scene.gltf(filepath=str(src.resolve()));sc=bpy.context.scene
        sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.cycles.device='CPU';sc.view_settings.exposure=-.65
        sc.render.resolution_x=650;sc.render.resolution_y=750;sc.render.resolution_percentage=100
        sc.world=bpy.data.worlds.new('Studio');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.28,.32,.36,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.35
        def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
        def light(pos,energy,size):
            bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;aim(o,(0,0,1))
        light((2,-3,3),500,2);light((-3,-1,2.5),300,3);light((1,2,3),450,1.5)
        bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.002));floor=bpy.data.materials.new('Backdrop');floor.diffuse_color=(.16,.17,.20,1);bpy.context.object.data.materials.append(floor)
        bpy.ops.object.camera_add(location=(2.8,-4,2.5));cam=bpy.context.object;aim(cam,(0,0,.94));cam.data.type='ORTHO';cam.data.ortho_scale=2.4;sc.camera=cam
        sc.render.filepath=str((a.out/(lod+'-review.png')).resolve());bpy.ops.render.render(write_still=True)
