"""Explicit authored tenant B source, two same-camera diagnostic stills. Never alters source geometry/material."""
import bpy,sys,json,pathlib,hashlib,importlib.util,math,collections,time,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
GS='c07742095ba1539a58b85712ef97e92606bb48203386c43e628712ff3eccc22b';NS='c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17';RS='7be0bd06baff584ed6a16c9de91ca638757b4d10d54e6e9deaec488369c960f2';SS='95ae45e6c62a72f6274e0b29d9535700bc746d02dc35e6028350693d25c77a73';TS='2fd6e13f8fb0d30581e8e03f2d307715e24084301886206f34e827546fcd4e06';BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704';EPS=2e-5
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'SHA '+p.name);return b
def rec(p,r):
 t=p.with_suffix('.tmp');t.write_text(json.dumps(r,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(t,p)
def vec(x):return list(map(float,x))
def owner(o):
 p={};n=o
 while n:
  for k in ('selectableType','selectableId','facadeElementId','facadeRole','sourceOpeningId','facadeEdgeId'):
   if k in n and k not in p:p[k]=str(n[k])
  n=n.parent
 return p.get('selectableId')or p.get('facadeElementId')or p.get('facadeRole')or o.name,p
def build(meshes):
 vs=[];tri=[];own=[];names=[];group=collections.defaultdict(list);counts=collections.Counter()
 for o in meshes:
  o.data.calc_loop_triangles();a=[o.matrix_world@v.co for v in o.data.vertices];role,props=owner(o);off=len(vs);vs.extend(a);tri.extend(tuple(off+i for i in t.vertices)for t in o.data.loop_triangles);own.extend([role]*len(o.data.loop_triangles));names.extend([o.name]*len(o.data.loop_triangles))
  if props.get('selectableType')=='fixture':group[role]+=a;counts[role]+=len(o.data.loop_triangles)
 return BVHTree.FromPolygons(vs,tri,all_triangles=True),own,names,len(tri),group,counts
def hit(tree,e,d,limit=100):
 p,n,i,l=tree[0].ray_cast(e,d.normalized(),limit);return None if p is None else dict(owner=tree[1][i],object=tree[2][i],pointM=vec(p),distanceM=float(l))
def main():
 import argparse
 p=argparse.ArgumentParser()
 for k in ('glb','native','raw','static','targets','base','out'):p.add_argument('--'+k,type=P,required=True)
 p.add_argument('--static-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output');a.out.mkdir()
 r=dict(terminal='HOLD',scope='Fresh current source1255 B-only exact raw requalification; same camera/lighting as original; omitted rear/side unknown boundaries, corridor and ceiling missing; no placement/building/lighting certification',driverSha=H(P(__file__).read_bytes()),source={'glb':GS,'native':NS,'raw':RS,'static':SS,'targets':TS},rendererAdmission=False,videoAdmission=False,nativeAdmission=False,qualityAdmission=False,frames=[])
 rec(a.out/'receipt.json',r)
 try:
  need(bpy.app.version_string=='4.3.2','Blender');read(a.glb,GS);d=json.loads(read(a.native,NS));raw=json.loads(read(a.raw,RS));s=json.loads(read(a.static,SS));targets=json.loads(read(a.targets,TS));read(a.base,BASE);spec=importlib.util.spec_from_file_location('base',a.base);base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
  requal=json.loads(P('/tmp/atelier-industry-1255-B-raw-requalification.json').read_text());need(requal['terminal']=='ATELIER_1255_B_ONLY_RAW_EXACT_REQUALIFICATION_PASS' and requal['glbSha256']==GS and requal['currentReceiptSha256']==RS and requal['sourceInventory']==raw['sourceInventory']=={'files':1255,'sha256':'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'} and read(P('/tmp/atelier-offline-raw-authority-b/offline-diagnostic.glb'),GS)==read(a.glb,GS),'fresh current-source B raw/prior exact');r['freshRequalification']=requal
  cmp=json.loads(read(P('/tmp/atelier-offline-raw-authority-compare.log'),'e66f576913f777028909951d55c46e670ffebe26c3eb5890670ae7a3f88cb377'));prior=json.loads(read(P('/tmp/atelier-v2-diagnostic-render-actual/receipt.json'),'e03dc11ec01432257294486113616199615303ace96cf0dcaf8a74c32659948d'));need(cmp['terminal']=='ATELIER_EXPLICIT_AUTHORITY_RAW_COMPARISON_PASS_ONLY' and cmp['A0A1Exact'] and cmp['O0O1Exact'] and cmp['rawShas']['B']==GS and len(cmp['fixturesExact'])==13 and prior['terminal']=='PASS_ATELIER_DIAGNOSTIC_STILLS_ONLY_AUTHORITY_HOLD_VISUAL_REVIEW_REQUIRED' and targets['terminal']=='PASS_B_REMOVED_TEN_GENERIC_TARGETS_PRESERVED_FOUR_SOURCE_ROLES_ONLY','exact five-arm and prior actual source');r['unknownFacilityGeometryOmitted']=cmp['unknownFacilityGeometryOmitted'];need(raw['terminal']=='OFFLINE_ATELIER_AUTHORED_REFERENCE_ARM_PASS_ONLY'and not raw['roleAudit']['ordinaryAuthorityHold']and s['terminal']=='PASS_RAW_ATELIER_B_FIXED_CAMERA_RAYS_ONLY_UNKNOWN_BOUNDARIES' and len(d['fixtures'])==13 and len(d['assets'])==8 and not d['ceilings'],'source exact')
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.glb));bpy.context.view_layer.update();scene=bpy.context.scene;native=list(scene.objects);meshes=[o for o in native if o.type=='MESH'];need(not any(o.type in ('CAMERA','LIGHT')for o in native)and all(not o.hide_render for o in meshes),'source no hidden render or lights')
  fp=base.digest(native);tree=build(meshes);need(tree[3]==s['triangles']==47576 and len(tree[4])==13,'actual triangle/roster exact')
  rows=[]
  for q in raw['fixtureRows']:
   v=tree[4][q['id']];lo=[min(w[j]for w in v)for j in range(3)];hi=[max(w[j]for w in v)for j in range(3)];mn=q['worldAabbM']['min'];mx=q['worldAabbM']['max'];ev=[mn[0],-mx[2],mn[1],mx[0],-mn[2],mx[1]];need(max(abs(x-y)for x,y in zip(lo+hi,ev))<=EPS and tree[5][q['id']]==q['triangleCount'],'all native source fixture raw dimensions/triangles '+q['id']);rows.append(dict(id=q['id'],bounds=[lo,hi],triangles=tree[5][q['id']]))
  r['import']={'fingerprint':fp,'triangles':tree[3],'objects':len(native),'meshes':len(meshes),'fixtureRows':rows};proof=[]
  for j,sh in enumerate(s['shots']):
   e=Vector(sh['cameraWorldM']);t=Vector(sh['aimWorldM']);f=(t-e).normalized();q=f.to_track_quat('-Z','Y');rt=q@Vector((1,0,0));up=q@Vector((0,1,0));scale=18/sh['lens'];n=tree[0].find_nearest(e);need(n[0]is not None and n[3]>=.23 and all(hit(tree,e,f+x*scale*rt+y*scale*9/16*up,.35)is None for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]),'actual camera nearest/near')
   foot=hit(tree,e,Vector((0,0,-1)));old=sh['floorBelow'];need((foot is None and old is None)or(foot and old and abs(foot['distanceM']-old['distanceM'])<=EPS and foot['owner'].startswith('Shell_Floor')),'actual source floor below (corridor absent)')
   witness=[]
   for x in targets['targets'][j]['targets']:
    g=hit(tree,e,Vector(x['oldTargetWorldM'])-e);expected=x['newFirstHit'];need((g is None and expected is None)or(g and expected and g['owner']==expected['owner'] and abs(g['distanceM']-expected['distanceM'])<=EPS and (Vector(g['pointM'])-Vector(expected['pointM'])).length<=EPS),'actual B target first-hit '+x['oldTargetOwner'])
    if x['removedByAuthority']:need(not g or g['owner']!=x['oldTargetOwner'],'removed generic target no hit')
    else:need(g and g['owner']==x['oldTargetOwner'],'preserved authored role')
    witness.append(dict(target=x['oldTargetOwner'],removed=x['removedByAuthority'],hit=g))
   need(len(witness)==7 and sum(w['removed']for w in witness)==5,'five removed and two preserved targets per shot')
   if j==0:
    passage=[]
    for x in targets['passage']:
     g=hit(tree,e,Vector(x['targetWorldM'])-e);old=x['firstHit'];need((not g and not old)or(g and old and abs(g['distanceM']-old['distanceM'])<=EPS and g['owner'].startswith('Shell_Floor')),'authored passage actual through-ray');passage.append(g)
    r['passageActual']=passage
   # Grid distances independently retained; owner fallback names can differ due importer suffix. Require geometry/no hit agreement.
   grid=[]
   for z in sh['grid']:
    x,y=z['ndc'];g=hit(tree,e,f+x*scale*rt+y*scale*9/16*up);old=z['hit'];need((not g and not old)or(g and old and abs(g['distanceM']-old['distanceM'])<=EPS),'raw to Blender grid distance');grid.append(dict(ndc=z['ndc'],actual=g))
   proof.append(dict(id=sh['id'],cameraWorldM=vec(e),aimWorldM=vec(t),lens=sh['lens'],quaternion=vec(q),nearestM=float(n[3]),floorBelow=foot,witness=witness,grid=grid))
  need(all({k:a[k]for k in ('id','cameraWorldM','aimWorldM','lens','quaternion')}=={k:b[k]for k in ('id','cameraWorldM','aimWorldM','lens','quaternion')}for a,b in zip(proof,prior['cameraProof'])),'same actual original camera');r['cameraProof']=proof;rec(a.out/'receipt.json',r);need(base.digest(native)==fp,'source imported fingerprint exact')
  if a.static_only:r['terminal']='PASS_ATELIER_B_STATIC_IMPORT_ONLY_UNKNOWN_BOUNDARIES';rec(a.out/'receipt.json',r);return 0
  scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new('DIAGNOSTIC neutral world no mall ceiling');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  # Same shared neutral broad light rig in both shots. No fixture or real mall lighting assumption.
  def light(name,loc,target,power,size):
   da=bpy.data.lights.new(name,'AREA');da.energy=power;da.shape='DISK';da.size=size;da.color=(1,1,1);o=bpy.data.objects.new(name,da);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return dict(name=name,location=loc,target=target,powerIllustrative=power,diameterM=size)
  rig=[light('DIAG corridor broad soft key',(0,-9,8.5),(0,-3.5,5.4),1400,6),light('DIAG overhead broad fill',(-2,0,10),(0,0,5.2),1800,8),light('DIAG interior opposite fill',(3,3,9),(0,-1,5.3),1000,5)]
  cd=bpy.data.cameras.new('Fixed authority-HOLD camera');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.sensor_width=36;cd.sensor_height=20.25;cd.clip_start=.05;cd.clip_end=1000
  scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4;scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_compositing=False;scene.render.use_sequencer=False;scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1;r['settings']={'resolution':[640,360],'samples':32,'seed':17,'denoise':False,'AgX':0,'worldColor':[.65,.65,.65],'worldStrength':.45,'lights':rig};need(json.dumps(r['settings'],sort_keys=True,separators=(',',':'),allow_nan=False)==json.dumps(prior['settings'],sort_keys=True,separators=(',',':'),allow_nan=False),'same original actual render settings and lighting');rec(a.out/'receipt.json',r)
  for sh in proof:
   cam.location=sh['cameraWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternion'];cd.lens=sh['lens'];bpy.context.view_layer.update();need(base.digest(native)==fp and len([o for o in scene.objects if o.type=='MESH'])==len(meshes),'no geometry/source change');p=a.out/(sh['id']+'.png');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);need(base.digest(native)==fp and p.exists(),'exact source after render');r['frames'].append(dict(id=sh['id'],file=p.name,sha256=H(p.read_bytes()),elapsedSeconds=time.monotonic()-start));rec(a.out/'receipt.json',r)
  need(H(a.glb.read_bytes())==GS and H(a.native.read_bytes())==NS,'source immutable');r['terminal']='PASS_ATELIER_B_DIAGNOSTIC_STILLS_ONLY_UNKNOWN_BOUNDARIES_VISUAL_REVIEW_REQUIRED'
 except Exception as e:r['failure']=str(e)
 rec(a.out/'receipt.json',r);return 0 if r['terminal'].startswith('PASS')else 2
if __name__=='__main__':raise SystemExit(main())
