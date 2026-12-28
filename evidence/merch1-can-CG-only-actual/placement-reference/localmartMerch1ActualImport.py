"""MERCH1 actual nonrender integration of exactly 8 original CG actors into XFX12 reference scene.
No native edit, no stock/price/physical/optical/installation claim. Run CPU1 only after root grant.
"""
import bpy,sys,pathlib,json,hashlib,argparse,importlib.util,math,struct
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
IMPORT='dc943f59cffaf714fc3bfe660d0aa76a171b6fbe4b91fddf7eda423aa6645d6d'
XFX_STATIC='fab8bf1fb361b5840b8937175e97431df4b4a037c3cf7c42d641976b4ad76727'
XFX_LIGHT='165f28626a8120703517a450ad676cc8cd6e43d2eb16de7640fe7d96c82c7a10'
CAN='cc1ea9141213673228d0636e0e58c61ab5529e474e48eee49d149b40b98d7009'
MANIFEST='e16998322b214f3a14c8e63551b14c91407275703af260ebc1ed980a503ca4d3'
CAN_RAW='06f76a8699a919f665a9e4dc232d4e103b0a6f517ad3ec07f4ad9dc109a20bf5'
CAM_V2='0628d8ac74cfdc56906eba84f000cddf921e7818132c59f6d1b02993d0936193'
CAM_STATIC='24161e21634eedef3fb1f8bfbd5b8fedc8b61b8ce650e35184b8e74f471a37b7'
CAM_ACTUAL='1b15db21da8be0d63ecf31fd3caadff0b8e6442e10b6ae09219da5ef563a62d7'
XFX_RENDER='b8cd4aac8ddf932bff3587b4d8aca8895ca7282f936e3eb004eeba1864a325d3'
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'exact SHA '+str(p));return b
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def v(x):return list(map(float,x))
def extra_fingerprint(objects):
 # Supplemental immutable source corner normals/UV and embedded image bytes on top of established source digest.
 h=hashlib.sha256()
 for o in sorted(objects,key=lambda z:z.name):
  if o.type!='MESH':continue
  h.update(o.name.encode());d=o.data;h.update(struct.pack('<I',len(d.corner_normals)))
  for q in d.corner_normals:h.update(struct.pack('<3d',*q.vector))
  for l in d.uv_layers:
   h.update(l.name.encode())
   for x in l.data:h.update(struct.pack('<2d',*x.uv))
 mats={s.material for o in objects if o.type=='MESH'for s in o.material_slots if s.material}
 for mat in sorted(mats,key=lambda z:z.name):
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda z:z.name):
    im=getattr(node,'image',None)
    if im:
     h.update(im.name.encode());h.update(im.colorspace_settings.name.encode());h.update(im.alpha_mode.encode())
     for f in im.packed_files:h.update(H(f.packed_file.data).encode())
 return h.hexdigest()
def make_tree(objects,base,actors=()):
 vs=[];ts=[];rs=[]
 for o in objects:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();r=base.object_role(o)
  if o in actors:r={'sourceId':None,'role':'cg-merch-only','object':o.name,'actorId':o['cgReferenceId'],'sourceProps':{}}
  start=len(vs);vs.extend(tuple(o.matrix_world@x.co)for x in o.data.vertices);ts.extend(tuple(start+i for i in q.vertices)for q in o.data.loop_triangles);rs.extend([r]*len(o.data.loop_triangles))
 t=BVHTree.FromPolygons(vs,ts,all_triangles=True);return t,lambda i:rs[i]if i is not None else None,len(ts)
def actual_hit(bvh,role,base,e,d):
 p,n,j,dist=bvh.ray_cast(e,d.normalized(),100)
 if p is None:return None
 return {'role':role(j),'pointMmFL':[(p[0]+5.4)*1000,(4.8-p[1])*1000,p[2]*1000],'distanceMm':float(dist)*1000}
def world_bounds(o):
 p=[o.matrix_world@q.co for q in o.data.vertices]
 return [min(x[i]for x in p)for i in range(3)]+[max(x[i]for x in p)for i in range(3)]
def load_scene(a,r):
 src=mod('xfx_actual_import',a.importDriver,IMPORT);xr=mod('xfx_render',a.xfxRender,XFX_RENDER)
 st=json.loads(read(a.staticReceipt,XFX_STATIC));lr=json.loads(read(a.xfxLightReceipt,XFX_LIGHT));ma=json.loads(read(a.merchManifest,MANIFEST));rr=json.loads(read(a.canRaw,CAN_RAW));read(a.can,CAN)
 need(st['terminal']=='LOCALMART_XFX12_ACTUAL_OFF_IMPORT_AND_RAYS_PASS_REFERENCE_ONLY' and lr['terminal']=='LOCALMART_XFX12_REFERENCE_LIGHT_LOCAL_NUMERIC_PASS_VISUAL_REVIEW_PENDING' and lr['localAudit']['allLocalPass'] and lr['a0a1DecodedRgbExact'] and not lr['qualityAdmission'],'prior XFX12 exact local PASS; whole quality not admitted')
 need(ma['terminal']=='PASS_LOCALMART_MERCH1_CG_ONLY_ACTOR_MANIFEST_NO_RENDER' and ma['actorCount']==8 and ma['actualSourceShelfRayCount']==40 and ma['sourceSupportStatus']=='excluded-reference-only' and ma['sourceRawSHA256']==src.RAW and ma['canNearSHA256']==CAN and ma['canRawReceiptSHA256']==CAN_RAW and ma['oldV3GraphHOLDRetained'],'exact MERCH1 raw manifest')
 need(rr['terminal']=='PASS_RAW_NEUTRAL_CAN_CG_ONLY_NOT_PRODUCT_OR_PLACED' and rr['results'][0]['sha256']==CAN,'exact can verified')
 proof={'terminal':'HOLD','scope':st['scope']};scene,source,xfx,base,refs,masks,prior,camplan,proof=src.load_scene(a,proof);proof['terminal']=st['terminal'];need(proof==st,'fresh exact previous XFX12 source+OFF import/probe receipt')
 old=source+xfx;sfp=base.digest(source);xfp=base.digest(xfx);efp=extra_fingerprint(old);need(sfp==lr['sourceFingerprint'] and xfp==lr['actorFingerprint'],'XFX B exact original actor and source fingerprints')
 pre,prole,n=make_tree(old,base);need(n==103406,'old combined source 103406 triangles')
 replay=[]
 for z in ma['actors']:
  for q in z['sourceShelfRays']:
   x,y,_=q['pointMm'];e=base.xyz([x,y,1042.01]);g=actual_hit(pre,prole,base,e,Vector((0,0,-1)))
   need(g is not None and g['role']['sourceId']=='fx-mart-chilled3' and g['role']['object'].startswith('Batch_trim') and g['role']['sourceProps']['importedAssetVerifiedSha256']=='69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f' and max(abs(a-b)for a,b in zip(g['pointMmFL'],q['pointMm']))<=.02 and abs(g['distanceMm']-q['distanceMm'])<=.02,'actual imported shelf role/point/distance')
   replay.append(g)
 need(len(replay)==40,'all 40 source shelf witnesses')
 # Camera change is a separate diagnostic framing, not an A/B geometry factor. Prove same V2 historical camera source, then new actual B/XFX geometry probes.
 v2=json.loads(read(a.cameraV2,CAM_V2));vs=json.loads(read(a.cameraV2Static,CAM_STATIC));vh=json.loads(read(a.cameraV2Actual,CAM_ACTUAL));shot=v2['shots'][0];oldw=vs['shots'][0]['probes']
 need(shot['id']=='I-refrigeration-v2' and vh['frames'][0]['sourceCamera']==shot and oldw['pass'] and vh['frames'][0]['staticTargetHits']==5,'fixed historical V2 source pose')
 cp=base.probes(shot,v2['gates'],pre,prole);need(cp['pass'] and cp['targetHitCount']==5 and all(x['hit']is None for x in cp['nearFrustum']),'fresh CEIL1+XFX refrigeration camera gates')
 for oldray,newray in zip(oldw['targetRays'],cp['targetRays']):
  p0,p1=oldray['firstHit'],newray['firstHit'];need(p0['role']['sourceId']==p1['role']['sourceId']=='fx-mart-chilled3' and max(abs(a-b)for a,b in zip(p0['pointM'],p1['pointM']))<=.00002,'original V2 target points unchanged with new ceiling/lights OFF geometry')
 # Import one verified can at origin then eight object instances sharing one data/material.
 before=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(a.can));bpy.context.view_layer.update();added=[o for o in scene.objects if o not in before]
 need(len(added)==1 and added[0].type=='MESH' and added[0].parent is None,'one isolated can source mesh')
 can=added[0];can.data.calc_loop_triangles();need(len(can.data.loop_triangles)==860 and len(can.material_slots)==1 and can.get('referenceId')=='neutral-can-dia66-h122-art-only-v1','actual imported can roles')
 need(max(abs(x-y)for x,y in zip([float(x)for row in can.matrix_world for x in row],[float(x)for row in Matrix.Identity(4)for x in row]))<1e-7,'identity can source matrix')
 mat=can.material_slots[0].material;bs=[n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1 and mat.name=='neutral_aluminum_satin_reference','single neutral material')
 bs=bs[0];need(not any(bs.inputs[k].is_linked for k in ('Base Color','Metallic','Roughness','Emission Strength','Alpha')) and max(abs(x-y)for x,y in zip(bs.inputs['Base Color'].default_value,[.48,.49,.50,1]))<=1e-6 and abs(bs.inputs['Metallic'].default_value-.85)<1e-6 and abs(bs.inputs['Roughness'].default_value-.38)<1e-6 and bs.inputs['Emission Strength'].default_value==0 and bs.inputs['Alpha'].default_value==1,'exact neutral imported PBR no emitted light')
 actors=[];rows=[]
 for i,z in enumerate(ma['actors']):
  o=can if i==0 else can.copy()
  if i:scene.collection.objects.link(o)
  o.name=z['actorId'];o['cgReferenceId']=z['actorId'];o['cgOnly']=True;o.matrix_world=Matrix.Translation(Vector(z['blenderTranslationMeters']))
  actors.append(o);bpy.context.view_layer.update();bb=world_bounds(o);x,y,h=z['blenderTranslationMeters'];want=[x-.033,y-.033,h,x+.033,y+.033,h+.122]
  need(max(abs(a-b)for a,b in zip(bb,want))<=1e-6 and o.data==can.data and o.material_slots[0].material==mat,'exact source actor transform and shared mesh')
  rows.append({'id':z['actorId'],'boundsM':bb,'matrix':v([x for row in o.matrix_world for x in row]),'triangles':860})
 need(len(actors)==8 and len({o.data for o in actors})==1 and len({o.material_slots[0].material for o in actors})==1,'eight shared mesh instances')
 after,arole,nt=make_tree(old+actors,base,actors);need(nt==110286,'exact combined actor triangle count')
 top=[]
 for o,z in zip(actors,ma['actors']):
  x,y=z['planCenterMm'];g=actual_hit(after,arole,base,base.xyz([x,y,1050]),Vector((0,0,-1)))
  need(g and g['role'].get('actorId')==z['actorId'] and abs(g['pointMmFL'][2]-1040.8)<=.02,'actual top ray sees inert can cap')
  top.append(g)
 # A no-merch and B merch visible ray proof. Preserve exact framing and prereg deterministic projected can center and per-pixel first-hit scan.
 eye=base.xyz(shot['eyeMm']);target=base.xyz(shot['targetMm']);f=(target-eye).normalized();right=f.cross(Vector((0,0,1))).normalized();up=right.cross(f).normalized();h=36/(2*28);vv=h*360/640
 def project(q):
  d=Vector(q)-eye;z=d.dot(f);return [320*(1+d.dot(right)/(h*z)),180*(1-d.dot(up)/(vv*z)),z]
 masks=[];occupied={}
 for o,z in zip(actors,ma['actors']):
  ps=[project(o.matrix_world@v.co)for v in o.data.vertices];need(min(p[2]for p in ps)>.1,'all can vertices in front')
  lo=[min(p[k]for p in ps)for k in (0,1)];hi=[max(p[k]for p in ps)for k in (0,1)];need(lo[0]>0 and lo[1]>0 and hi[0]<640 and hi[1]<360,'full can projected in shot')
  hits=[]
  for y in range(math.floor(lo[1]),math.ceil(hi[1])+1):
   for x in range(math.floor(lo[0]),math.ceil(hi[0])+1):
    di=f+right*((x+.5)/320-1)*h+up*(1-(y+.5)/180)*vv;g=actual_hit(after,arole,base,eye,di)
    if g and g['role'].get('actorId')==z['actorId']:
     a0=actual_hit(pre,prole,base,eye,di);need(a0 is not None and a0['role']['sourceId']=='fx-mart-chilled3','direct actor pixel replaces original target fixture ray only')
     hits.append([x,y]);occupied[x,y]=z['actorId']
  masks.append(dict(actorId=z['actorId'],bboxPx=[lo,hi],firstHitPixels=hits,count=len(hits)))
 # Need all eight actually seen, minimum 30 pixels each (about a 5x6 patch), else HOLD/pivot separate camera.
 need(all(x['count']>=30 for x in masks),'all eight distinct visible can silhouettes: minimum30 direct first-hit pixels')
 need(base.digest(source)==sfp and base.digest(xfx)==xfp and extra_fingerprint(old)==efp,'old source geometry/material/normals/UV/embedded images invariant')
 # Recreate exact prior XFX12 illuminated B rig, never change fixture body emission or physical geometry.
 scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new('LM reference neutral world');scene.world.use_nodes=True
 bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
 lights=[xr.light(scene,'LM reference exterior key',(5.4,-8.16,5.67),2600,8,(0,0,1)),xr.light(scene,'LM reference overhead fill',(-3.78,1.92,8.1),1800,9,(0,0,0)),xr.light(scene,'LM reference rear fill',(4.32,6.72,5.4),1100,7,(0,0,1))]
 need([xr.lightrow(o)for o in lights]==prior['settings']['lights']==lr['settings']['lights'],'exact three source neutral lights')
 proxies=[]
 for q in refs['refs']:
  t=q['analyticReference'];n='CG ONLY LM XFX12 reference '+q['id'];d=bpy.data.lights.new(n,'AREA');d.energy=36.;d.shape='RECTANGLE';d.size=1.210;d.size_y=.076;d.color=(1,1,1)
  o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=src.V(t['centerMmFL']);o.rotation_euler=(0,0,math.radians(t['rotationDeg']));o['cgReferenceId']=q['id'];proxies.append(o)
 proxyRows=[{'id':o['cgReferenceId'],'posM':v(o.location),'rotationRad':v(o.rotation_euler),'shape':o.data.shape,'sizeM':[float(o.data.size),float(o.data.size_y)],'energyIllustrativeW':float(o.data.energy),'linearColor':v(o.data.color)}for o in proxies]
 need(proxyRows==lr['frames'][1]['referenceLights'] and len(proxies)==12 and len([o for o in scene.objects if o.type=='LIGHT'])==15,'exact prior XFX12 B reference light rows')
 # The camera itself is the old V2 pose. Render settings fixed for a future separate MERCH1 A0/B/A1 trial.
 d=bpy.data.cameras.new('LM fixed source camera');cam=bpy.data.objects.new('LM fixed source camera',d);scene.collection.objects.link(cam);scene.camera=cam
 d.type='PERSP';d.sensor_fit='HORIZONTAL';d.sensor_width=36.;d.sensor_height=20.25;d.clip_start=.1;d.clip_end=1000.;cam.rotation_mode='QUATERNION';cam.location=eye;cam.rotation_quaternion=(target-eye).to_track_quat('-Z','Y');d.lens=28;bpy.context.view_layer.update()
 camera={'locationM':v(cam.matrix_world.translation),'quaternionWXYZ':v(cam.rotation_quaternion),'hFovDeg':math.degrees(2*math.atan(36/(2*28))),'vFovDeg':math.degrees(2*math.atan(36*360/640/(2*28)))}
 oldcam=vh['frames'][0]['actualCamera'];need(camera==oldcam,'exact V2 historical actual camera')
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
 scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=scene.render.pixel_aspect_y=1
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False
 scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 need(scene.view_settings.look==lr['settings']['look'],'exact prior AgX look')
 r.update(dict(actualCamera=camera,referenceLights=proxyRows,oldLights=[xr.lightrow(o)for o in lights],settings=lr['settings'],sourceFingerprint=sfp,xfxFingerprint=xfp,sourceSupplementalFingerprint=efp,sourceRawSha=src.RAW,xfxLightReceiptSha=XFX_LIGHT,actorManifestSha=MANIFEST,canSha=CAN,sourceShelfRays=replay,actualSourceShelfRayCount=len(replay),actors=rows,actorFingerprint=base.digest(actors),actorSupplementalFingerprint=extra_fingerprint(actors),combinedTriangles=nt,actualTopRays=top,refrigerationCamera=shot,refrigerationCameraProof=cp,oldCameraV2Sha=CAM_V2,oldCameraV2StaticSha=CAM_STATIC,oldCameraV2ActualSha=CAM_ACTUAL,canDirectFirstHitMasks=masks,directFirstHitCount=sum(x['count']for x in masks),sourceBytesUnchanged=True,allSourcePreserved=True,rendered=False))
 return scene,source,xfx,actors,base,refs,prior,shot,lr,lights,proxies,cam,r
def parser():
 p=argparse.ArgumentParser()
 for k in ('raw','asset','actors','masks','prior','plan','nearest','base','importDriver','staticReceipt','xfxLightReceipt','xfxRender','merchManifest','can','canRaw','cameraV2','cameraV2Static','cameraV2Actual','out'):p.add_argument('--'+k,type=P,required=True)
 return p
def main():
 a=parser().parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output');r=dict(terminal='HOLD',scope='CG-only scene import and actual Blender role-ray/visibility audit; no actual render, native placement, inventory, price, support/cooling or lighting admission.')
 try:load_scene(a,r);r['terminal']='PASS_LOCALMART_MERCH1_ACTOR_IMPORT_AND_REFRIGERATION_CAMERA_REFERENCE_ONLY'
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
