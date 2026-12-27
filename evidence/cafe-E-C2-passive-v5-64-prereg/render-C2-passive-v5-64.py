"""Source-only execution recipe. Run Blender only after parent grant with exact separately verified new CLI GLB and raw receipt; no public/browser equivalence implied."""
import argparse,hashlib,json,pathlib,sys,math,time,os,struct
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
p=argparse.ArgumentParser();p.add_argument('--glb',type=pathlib.Path,required=True);p.add_argument('--sha',required=True);p.add_argument('--static',type=pathlib.Path,required=True);p.add_argument('--static-sha',required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def need(v,msg):
 if not v:raise ValueError(msg)
need(bpy.app.version_string=='4.3.2','version')
need(H(a.glb)==a.sha and H(a.static)==a.static_sha,'raw exact')
r=json.loads(a.static.read_text());need(r['terminal']=='PASS_STATIC_CUSTOMER_CONTEXT_ONLY'and all(r['checks'].values())and r['sourceGLBSHA']==a.sha and r['nativeSHA']=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc','independent raw admission')
need(a.sha=='76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce'and a.static_sha=='8d871b0171b34f4ef2f05de0819a2fafe7f8c45c9d029b5c7dde2ba845628e69','exact new passive V5 and independent static pins')
graph=pathlib.Path(__file__).with_name('passive-v5-old-graph-compare.json');need(H(graph)=='11bbaedbc8f904f7e32b002d36c84b62eabaf3d7d73ff474e02833380bab6735','graph exact')
g=json.loads(graph.read_text());need(g['terminal']=='PASS_GEOMETRY_ROLE_EXACT_TEXTURE_DIFFERENCE_DISCLOSED'and g['new']==a.sha and g['accessorByteAndMetadataCount']==3922 and not g['changedAccessors']and all(g['graphEqual'].values())and g['nativeFixtureRowsEqual']and g['decodedRgbaChanged']==4,'new passive graph authority, texture differences disclosed')
gl=a.glb.read_bytes();jj=json.loads(gl[20:20+struct.unpack_from('<I',gl,12)[0]]);need(jj['nodes'][0]['extras']['cgExport']['passiveCeiling']['policy']=='passive-registered-white'and jj['materials'][187]['name']=='天井・白'and max(jj['materials'][187].get('emissiveFactor',[0,0,0]))==0,'native passive ceiling admission')
need(r['eyePlanMm']==[5000,7800,1620] and r['aimPlanMm']==[3300,4550,550],'C2 exact')
a.out.mkdir(exist_ok=False,parents=True)
rec={'terminal':'HOLD','sourceGLBSHA':a.sha,'staticSHA':a.static_sha,'scope':'actual new passive V5 offline GLB source-only customer context 64spp diagnostic; 4 decoded texture differences vs old public; not controlled 32-vs64 comparison or browser equivalence, no real optical/electrical/operation claims'}
try:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.glb));scene=bpy.context.scene;bpy.context.view_layer.update();imported=list(scene.objects)
 need(imported and all(not o.hide_render for o in imported) and not any(o.type in {'LIGHT','CAMERA'}for o in imported),'source no hidden or embedded lights')
 def digest():
  h=hashlib.sha256()
  for o in sorted(imported,key=lambda x:x.name):
   h.update(str((o.name,o.type,o.parent.name if o.parent else None,o.hide_render,tuple(tuple(v)for v in o.matrix_world))).encode())
   if o.type=='MESH':
    for v in o.data.vertices:h.update(struct.pack('<3f',*v.co))
    for q in o.data.polygons:h.update(str(tuple(q.vertices)).encode())
    for m in o.data.materials:
     h.update(str((m.name,m.diffuse_color[:],m.use_nodes)).encode())
     if m.use_nodes:
      for n in m.node_tree.nodes:
       h.update(str((n.name,n.bl_idname,getattr(getattr(n,'image',None),'name',None))).encode())
       for x in n.inputs:
        z=getattr(x,'default_value',None)
        if z is not None:
         try:z=tuple(z)
         except TypeError:pass
         h.update(str((x.name,z)).encode())
      for l in m.node_tree.links:h.update(str((l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)).encode())
  return h.hexdigest()
 initial=digest()
 def owner(o):
  while o:
   if o.get('selectableType')=='fixture' and o.get('selectableId'):return o['selectableId']
   o=o.parent
  return None
 ms=[o for o in imported if o.type=='MESH'];ids={owner(o)for o in ms if owner(o)};need(len(ids)==40,'native 40 imported')
 fid='fixture-fictional-cafe-checkout-only-reference-v1';targets=[o for o in ms if owner(o)==fid];need(len(targets)==5,'target original mesh count')
 camd=bpy.data.cameras.new('Diagnostic C2 fixed35mm');cam=bpy.data.objects.new('Diagnostic C2 camera',camd);scene.collection.objects.link(cam);scene.camera=cam
 eye=Vector((.5,-2.05,1.62));aim=Vector((-1.2,1.2,.55));cam.location=eye;cam.rotation_euler=(aim-eye).to_track_quat('-Z','Y').to_euler();camd.lens=35;camd.sensor_width=36;camd.sensor_fit='HORIZONTAL';camd.clip_start=.05
 scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;bpy.context.view_layer.update()
 points=[world_to_camera_view(scene,cam,o.matrix_world@v.co)for o in targets for v in o.data.vertices]
 mn=[min(v[i]for v in points)for i in range(3)];mx=[max(v[i]for v in points)for i in range(3)]
 need(min(mn[:2])>=.04 and max(mx[:2])<=.96 and mn[2]>.05,'actual imported target framing')
 need(max(abs(mn[i]-r['targetProjectionNormalizedBottomOrigin'][0][i])for i in range(2))<1e-5 and max(abs(mx[i]-r['targetProjectionNormalizedBottomOrigin'][1][i])for i in range(2))<1e-5,'raw vs importer projection')
 # Exact scene BVH. Scene owner mapping retains opaque geometry and excludes no source.
 verts=[];faces=[];roles=[]
 for o in ms:
  o.data.calc_loop_triangles();base=len(verts);verts.extend(o.matrix_world@v.co for v in o.data.vertices)
  for t in o.data.loop_triangles:faces.append(tuple(base+i for i in t.vertices));roles.append(owner(o))
 tree=BVHTree.FromPolygons(verts,faces,all_triangles=True)
 forward=(aim-eye).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward)
 nearest=(tree.find_nearest(eye)[3]);need(nearest>=.23,'actual nearest source')
 counts={'samples':0,'target':0,'customerBand':0}
 for y in range(0,360,2):
  for x in range(0,640,2):
   u=(x+.5)/640;v=1-(y+.5)/360
   if not(mn[0]<=u<=mx[0] and mn[1]<=v<=mx[1]):continue
   counts['samples']+=1
   d=(forward+(2*u-1)*(36/70)*right+(2*v-1)*(20.25/70)*up).normalized();loc,norm,idx,dist=tree.ray_cast(eye,d)
   if idx is not None and roles[idx]==fid:
    counts['target']+=1
    if (5.75-loc.y)*1000>=4800:counts['customerBand']+=1
 need(counts['target']>=64 and counts['target']/counts['samples']>=.75 and counts['customerBand']/counts['target']>=.5,'actual importer exact source front role gates')
 # Compare source exact raw and actual BVH counts; edges may be representational but fail closed.
 need(counts=={'samples':r['actualProjectedBboxSamples'],'target':r['targetHits'],'customerBand':r['customerBandHits']},'actual importer vs independent source ray count')
 light=pathlib.Path(__file__).with_name('lighting-plan.json');need(H(light)=='22e2989bcbc75ef4df2ac88b67c30b0a7dc5d85326af01e36e446e6c306b6fe8','light source exact');lp=json.loads(light.read_text());need(len(lp['positions'])==9,'lamps')
 world=bpy.data.worlds.new('DIAGNOSTIC fictional clear sky south35');world.use_nodes=True;scene.world=world
 bg=world.node_tree.nodes['Background'];sky=world.node_tree.nodes.new('ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_disc=True;sky.sun_elevation=math.radians(35);sky.sun_rotation=math.pi;sky.sun_size=.00951204;sky.sun_intensity=1;sky.altitude=0;sky.air_density=1;sky.dust_density=1;sky.ozone_density=1;bg.inputs['Strength'].default_value=1;world.node_tree.links.new(sky.outputs['Color'],bg.inputs['Color'])
 for z in lp['positions']:
  ld=bpy.data.lights.new('Analytic proxy '+z['key'],'AREA');ld.energy=18;ld.shape='RECTANGLE';ld.size=1.21;ld.size_y=.076;ld.color=(1,1,1);o=bpy.data.objects.new(ld.name,ld);scene.collection.objects.link(o);x,y=z['centerXYm'];o.location=(x-4.5,5.75-y,2.689);o.rotation_euler=(0,0,0)
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.seed=17;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False;scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1;scene.cycles.samples=64;scene.cycles.use_adaptive_sampling=False
 bpy.context.view_layer.update();need(digest()==initial,'source remained exactly imported')
 rec.update({'terminal':'PREFLIGHT_PASS_RENDER_PENDING','sourceFingerprint':initial,'samples':64,'graphReceiptSHA':H(graph),'actualCounts':counts,'actualNearestM':nearest,'actualTargetBounds':[mn,mx],'visualReview':'HOLD_PENDING'});(a.out/'receipt.json').write_text(json.dumps(rec,indent=2))
 scene.render.filepath=str(a.out/'frame-C2.png');t=time.monotonic();bpy.ops.render.render(write_still=True);need(digest()==initial,'source still exact after render')
 rec.update({'terminal':'ACTUAL_STILL_TECHNICAL_PASS_VISUAL_REVIEW_PENDING','imageSHA':H(a.out/'frame-C2.png'),'seconds':time.monotonic()-t})
except Exception as e:
 rec['terminal']='HOLD';rec['error']=str(e);raise
finally:(a.out/'receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
