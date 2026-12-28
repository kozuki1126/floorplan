"""Private fixed camera source-linked MUGI workstation proof, no runtime or design changes.
Blender invocation: blender -b -t 1 --python this.py -- probe|render
Separate probe before any renderer; no camera/ROI tuning after viewing B."""
import bpy,sys,pathlib,json,hashlib,math,time,struct,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
A=P('/tmp/offline-cg-result-mugi-current1255-v1/worker/offline-diagnostic.glb')
B=P('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb')
G=P('/tmp/mugi-bl039-independent-geometry-v2.json');L=P('/tmp/mugi-bl039-cg-link-independent-v1.json')
R=P('/tmp/mugi-current1255-sales-render-actual/receipt.json')
OUT=P('/tmp/mugi-bl039-workstation-v1');PR=OUT/'probe.json';MASK=OUT/'probe-mask.npz'
shaA='8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a';shaB='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
HOST='fixture-fictional-bakery-mugi-20261227-prep-large';SCALE='fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1'
assert H(A)==shaA and H(B)==shaB and H(G)=='879eecb745611ba6410cd5ab9768caa22c236e296bc5fb40fc0b64d80f638ec9' and H(L)=='8ba683b51386a743288dd57fa03cacf8219282378d3df1c8427f05cf90ba9fc8' and H(R)=='dadcf6c5d98782bf5a0b12c9a187c8cb1f5ced1f03c4337f2de494d161f5138d'
g=json.loads(G.read_text());l=json.loads(L.read_text());r=json.loads(R.read_text())
assert g['terminal']=='MUGI_BL039_INDEPENDENT_SOURCE_GEOMETRY_ONLY_NO_RAW_HOST_ID' and l['terminal']=='MUGI_BL039_CG_LINK_METADATA_ONLY_PASS' and l['sourceB']==shaB
assert len(r['priorRig'])==3 and len(r['perLightSourceAndRayProof'])==12 and r['sourceGLBSHA']==shaA
W,Ht=640,360;LENS=35.;SENSOR=36.;EYE=Vector((2.75-4.8,6.4-4.95,1.62));AIM=Vector((2.55-4.8,6.4-3.95,.95))
F=(AIM-EYE).normalized();RT=F.cross(Vector((0,0,1))).normalized();UP=RT.cross(F).normalized();TAN=SENSOR/(2*LENS)
def owner(o):
 while o:
  if 'selectableId'in o:return o['selectableId']
  o=o.parent
 return None
def key(o):
 sid=owner(o)
 if sid==SCALE:
  if 'Inactive LCD' in o.name:return 'scale-lcd'
  if 'Satin stainless' in o.name:return 'scale-pan'
  return 'scale-other'
 return sid or '__anonymous_architecture__'
def digest(rows):
 # exact actual imported matrices, topology, local vertices and material-node settings.
 h=hashlib.sha256()
 for line in sorted(rows):h.update(line)
 return h.hexdigest()
def mesh_bytes(o):
 h=hashlib.sha256();h.update(repr((o.name,owner(o),tuple(v for row in o.matrix_world for v in row))).encode())
 for p in o.data.vertices:h.update(struct.pack('<3d',*p.co))
 for p in o.data.polygons:h.update(repr((tuple(p.vertices),p.material_index)).encode())
 for s in o.material_slots:
  m=s.material;h.update(repr(m.name if m else None).encode())
  if m and m.use_nodes:
   for n in sorted(m.node_tree.nodes,key=lambda q:q.name):
    h.update(repr((n.name,n.bl_idname)).encode())
    for inp in n.inputs:
     if hasattr(inp,'default_value'):
      value=inp.default_value
      try:value=tuple(value)
      except TypeError:pass
      h.update(repr(value).encode())
    if getattr(n,'image',None):h.update(repr((n.image.name,tuple(n.image.size))).encode())
   for link in sorted(m.node_tree.links,key=lambda x:(x.from_node.name,x.from_socket.name,x.to_node.name,x.to_socket.name)):h.update(repr((link.from_node.name,link.from_socket.name,link.to_node.name,link.to_socket.name)).encode())
 return h.digest()
def load(path,more):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path));scene=bpy.context.scene
 bpy.context.view_layer.update()
 assert not any(o.type in {'LIGHT','CAMERA'}for o in scene.objects)
 verts=[];tri=[];owners=[];old=[];target=[]
 for o in scene.objects:
  if o.type!='MESH':continue
  assert not o.hide_render
  mesh=o.data;mesh.calc_loop_triangles()
  if not mesh.loop_triangles:continue
  (target if owner(o)==SCALE else old).append(mesh_bytes(o))
  off=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in mesh.vertices)
  for t in mesh.loop_triangles:tri.append(tuple(off+i for i in t.vertices));owners.append(o)
 assert len(tri)==100902+(1260 if more else 0),('actual source triangles',len(tri))
 assert bool(target)==more and sum(owner(x)==SCALE for x in owners)==(1260 if more else 0)
 bv=BVHTree.FromPolygons(verts,tri,all_triangles=True);near=bv.find_nearest(EYE)
 assert near[0] is not None and near[3]>=.23,('eye mesh clearance',near[3])
 # Revalidate each old reference rig anchor against this actual imported source. Source fixtures all OFF.
 for row in r['perLightSourceAndRayProof']:
  assert row['nativeState']=='OFF'
  loc=Vector(row['centerBlenderM']);u=bv.ray_cast(loc,Vector((0,0,1)),.01);d=bv.ray_cast(loc,Vector((0,0,-1)),.05)
  assert u[2]is not None and owner(owners[u[2]])==row['id'] and .0005<=u[3]<=.007 and d[0]is None,('native OFF anchor HOLD',row['id'])
 return scene,bv,owners,{'triangles':len(tri),'oldImportedFingerprint':digest(old),'scaleImportedFingerprint':digest(target),'nearEyeM':near[3]}
def probe(bv,owners):
 vals=np.empty((Ht,W),np.int16);dist=np.empty((Ht,W),np.float32)
 names=sorted({key(o)for o in owners}|{'world','scale-lcd','scale-pan','scale-other'});ids={n:i for i,n in enumerate(names)}
 for y in range(Ht):
  for x in range(W):
   d=(F+RT*((2*(x+.5)/W-1)*TAN)+UP*((1-2*(y+.5)/Ht)*TAN*Ht/W)).normalized()
   hit=bv.ray_cast(EYE,d,100)
   vals[y,x]=ids['world'if hit[2]is None else key(owners[hit[2]])]
   dist[y,x]=-1 if hit[2]is None else hit[3]
 return names,vals,dist
def setup(scene):
 camdata=bpy.data.cameras.new('CG workstation reference camera');cam=bpy.data.objects.new(camdata.name,camdata);scene.collection.objects.link(cam);scene.camera=cam;cam.location=EYE;cam.rotation_euler=(AIM-EYE).to_track_quat('-Z','Y').to_euler();camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.sensor_width=SENSOR;camdata.lens=LENS;camdata.clip_start=.05;camdata.clip_end=1000
 world=bpy.data.worlds.new('DIAGNOSTIC neutral environment');world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.65,.65,.65,1);world.node_tree.nodes['Background'].inputs[1].default_value=.45;scene.world=world
 def light(name,loc,rot,energy,shape,size,sizeY,color):
  ld=bpy.data.lights.new(name,'AREA');ld.energy=energy;ld.shape=shape;ld.size=size;ld.size_y=sizeY;ld.color=color;o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=rot
 for row in r['priorRig']:light(row['name'],row['loc'],row['rot'],row['energy'],row['shape'],row['size'],row['sizeY'],row['color'])
 for row in r['perLightSourceAndRayProof']:light('PRESENTATION_ONLY__'+row['id'],row['centerBlenderM'],[0,0,0],36,'RECTANGLE',1.210,.076,[1,1,1])
 assert sum(o.type=='LIGHT'for o in scene.objects)==15
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.seed=17;scene.cycles.samples=32;scene.cycles.use_adaptive_sampling=False;scene.cycles.use_denoising=False
 scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
 scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=W;scene.render.resolution_y=Ht;scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False
 scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
mode=sys.argv[sys.argv.index('--')+1];assert mode in ('probe','render')
if mode=='probe':
 assert not OUT.exists();OUT.mkdir()
 result={'terminal':'HOLD_MUGI_BL039_CAMERA_SOURCE','renderAdmission':False,'eyePlanMm':[2750,4950,1620],'targetPlanMm':[2550,3950,950],'lensMm':35,'size':[W,Ht],'sourceA':shaA,'sourceB':shaB,'blender':bpy.app.version_string}
 try:
  rows=[]
  for p,more in [(A,False),(B,True)]:
   _,bv,own,meta=load(p,more);nm,vals,dist=probe(bv,own);rows.append((nm,vals,dist,meta))
  an,av,ad,ap=rows[0];bn,bv,bd,bp=rows[1]
  assert an==bn,'source hit role roster changed';assert ap['oldImportedFingerprint']==bp['oldImportedFingerprint'],'actual old import fingerprint changed'
  scale=np.isin(bv,[bn.index(n)for n in ('scale-lcd','scale-pan','scale-other')]);host=bv==bn.index(HOST)
  assert int(scale.sum())>=2500 and int((bv==bn.index('scale-lcd')).sum())>=100 and int((bv==bn.index('scale-pan')).sum())>=500 and int(host.sum())>=5000,'source marker visibility HOLD'
  assert np.all(av[~scale]==bv[~scale]) and float(np.max(np.abs(ad[~scale]-bd[~scale])))<=1e-6,'non-target first-hit change'
  assert np.all((ad[scale]<0)|(bd[scale]<ad[scale])) and int((av[scale]==bn.index(HOST)).sum())>=int(scale.sum())*.70,'scale replaces tabletop ray control'
  np.savez_compressed(MASK,rolesA=av,rolesB=bv,depthA=ad,depthB=bd,names=np.array(bn),scale=scale,host=host)
  result.update(terminal='MUGI_BL039_CAMERA_SOURCE_PROBE_PASS_ONLY',A=ap,B=bp,scalePixels=int(scale.sum()),lcdPixels=int((bv==bn.index('scale-lcd')).sum()),panPixels=int((bv==bn.index('scale-pan')).sum()),hostPixels=int(host.sum()),hostReplacedPixels=int((av[scale]==bn.index(HOST)).sum()),maskSHA=H(MASK))
 except Exception as ex:result['error']=str(ex)
 finally:PR.write_text(json.dumps(result,indent=2)+'\n')
 print(result['terminal'],result.get('error',''),flush=True);sys.exit(0 if result['terminal'].endswith('PASS_ONLY')else 2)
else:
 assert PR.is_file() and MASK.is_file();q=json.loads(PR.read_text());assert q['terminal']=='MUGI_BL039_CAMERA_SOURCE_PROBE_PASS_ONLY' and q['blender']==bpy.app.version_string and q['sourceA']==shaA and q['sourceB']==shaB and H(MASK)==q['maskSHA']
 assert not (OUT/'render-receipt.json').exists()
 rec={'terminal':'HOLD_MUGI_BL039_RENDER','sourceProbeSHA':H(PR),'sourceMaskSHA':H(MASK),'frames':[],'renderAdmission':False,'nativeLights':'12 OFF; 15 separate historical CG-only reference lights; no photometry claim'}
 def save():(OUT/'render-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
 save()
 try:
  for arm,path,more in [('A0',A,False),('B',B,True),('A1',A,False)]:
   scene,_,_,actual=load(path,more);assert actual==q['B'if more else 'A'];setup(scene)
   p=OUT/(arm+'.png');assert not p.exists();scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);assert p.is_file() and p.stat().st_size>1000
   rec['frames'].append({'arm':arm,'rawSourceSHA':H(path),'pngSHA':H(p),'seconds':time.monotonic()-start,'actualImport':actual});save()
  rec['terminal']='MUGI_BL039_WORKSTATION_CAPTURED_PIXEL_REVIEW_PENDING'
 except Exception as ex:rec['error']=str(ex)
 finally:save()
 print(rec['terminal'],rec.get('error',''),flush=True);sys.exit(0 if rec['terminal'].endswith('PENDING')else 2)
