#!/usr/bin/env python3
"""Exact P0 V4 24mm candidate diagnostic still driver. Current STATIC HOLD must fail before import/render.
Run only upon separate root grant and a separately preregistered, exact PASS receipt/pin; no bypass.
"""
import argparse,hashlib,importlib.util,json,math,pathlib,sys,time
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
GLB='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'
RAW_RECEIPT='64999ffd7802966f5d3a69895be406c5424655f4b99f2b0eae72e8fddcf6e8a9'
NATIVE='6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244'
CANON='641ed633a374cdc409e2581ef3ec1819cd9811e68464cd37e5dd1c2f96a3826d'
PLAN='57262fc8648b7384e25b78909e36bf16335079266fad2b3570b857933bb87109'
STATIC='83aa1b40452bb9ee5abd792f25b35e78001bd78fca29b64ca073831fbe4e6bb6'
BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
LEDGER='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
TARGET='fixture-fictional-cafe-service-redesign-bl005-reference'
FRAMES=[0,47,95]
def H(b):return hashlib.sha256(b).hexdigest()
def need(x,msg):
 if not x:raise ValueError(msg)
def read(p,expected):
 b=p.read_bytes();need(H(b)==expected,'SHA mismatch '+str(p));return b
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def vec(v):return [float(x) for x in v]
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(scene,name,loc,power,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1);o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;point(o,target);return o
def lightrecord(o):return {'name':o.name,'type':o.data.type,'location':vec(o.location),'rotation':vec(o.rotation_euler),'powerW':float(o.data.energy),'sizeM':float(o.data.size),'shape':o.data.shape,'color':vec(o.data.color)}
def plan_blender(p):return Vector((p[0]/1000-4.5,5.75-p[1]/1000,p[2]/1000))
def write_receipt(path,o):path.write_text(json.dumps(o,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
def main():
 ap=argparse.ArgumentParser()
 for k in ['glb','raw-receipt','native','plan','static','base','ledger','out']:ap.add_argument('--'+k,type=pathlib.Path,required=True)
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
 need(not a.out.exists(),'fresh output required')
 # This exact original 24mm evidence is HOLD. Never render after a failed source/static gate.
 # Explicitly separate from any later alternative; only a newly pinned reviewed driver may use another receipt.
 st=json.loads(read(a.static,STATIC));s=st['summary'];rr=json.loads(read(a.raw_receipt,RAW_RECEIPT));read(a.glb,GLB);doc=json.loads(read(a.native,NATIVE));p=json.loads(read(a.plan,PLAN))
 need(s['terminal']=='SOURCE_STATIC_24MM_ALL_PREREG_GATES_PASS' and len(s['preregisteredGates'])==8 and all(s['preregisteredGates'].values()),'STATIC_24MM_HOLD_NO_RENDER')
 need(s['glbSha']==GLB and s['receiptSha']==RAW_RECEIPT and s['sourceNativeSha']==NATIVE and s['canonicalSha']==CANON and s['triangles']==187098 and s['sourceNodes']==1223 and len(st['frames'])==96,'static source proof')
 need(rr['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY' and rr['output']['fileSha']==GLB and rr['nativeSha']==NATIVE and rr['canonicalSha']==CANON and len(rr['fixtureRows'])==31 and len(rr['assetRoster'])==13 and rr['serializedEncoder']['maxActive']==1 and rr['serializedEncoder']['active']==0 and rr['serializedEncoder']['rejected']==0 and len(rr['cgEvidence']['removedPlanningRows'])==11 and not rr['cgEvidence']['includedCeilingIds'],'raw receipt')
 need(all(not rr[k] for k in ['rendererAdmission','videoAdmission','packageAdmission']) and p['source']['sha256']==CANON and p['shots'][0]['lens']['focalLengthMm']==24 and p['frameRate']==24,'source plan or admission mismatch')
 need(len(doc['fixtures'])==31 and len(doc['assets'])==13 and not doc['ceilings'] and not any(f['kind']=='pos' for f in doc['fixtures']) and len(doc['project']['planningReference']['gaps'])==4 and all(g['state']=='unplaced-reference' for g in doc['project']['planningReference']['gaps']),'native roster')
 need(bpy.app.version_string=='4.3.2','Blender exact source version')
 base=mod('reviewed_static_bvh',a.base,BASE);ledger=mod('reviewed_frame_ledger',a.ledger,LEDGER)
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.glb));scene=bpy.context.scene;bpy.context.view_layer.update();imported=list(scene.objects)
 need(not any(o.type in ['LIGHT','CAMERA'] for o in imported) and all(not o.hide_render for o in imported if o.type=='MESH'),'no source cameras/lights/hidden mesh')
 meshes=[o for o in imported if o.type=='MESH'];ids={base.object_role(o)['sourceId'] for o in meshes if base.object_role(o)['sourceProps'].get('importedAssetVerifiedSha256')}
 need(ids=={f['id'] for f in doc['fixtures']},'exact native fixture role IDs')
 for o in meshes:o.data.calc_loop_triangles()
 need(sum(len(o.data.loop_triangles) for o in meshes)==187098,'exact imported raw triangle count; retain HOLD on mismatch')
 target=[o for o in meshes if base.object_role(o)['sourceId']==TARGET];need(len(target)==5 and sum(len(o.data.loop_triangles) for o in target)==1832,'exact checkout mesh role')
 expected_sha='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2';need(all(base.object_role(o)['sourceProps'].get('importedAssetVerifiedSha256')==expected_sha for o in target),'checkout authentic source role')
 initial=base.digest(imported);nmesh=len(meshes)
 # Identical existing W1 documented diagnostic three-area reference lighting; NOT real fitting/lux or authored lamps.
 scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new('REFERENCE W1 three-area neutral world');scene.world.use_nodes=True
 bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
 W,D,Ht=9.,11.5,2.8
 lights=[light(scene,'REFERENCE W1 exterior key',(W*.5,-D*.85,Ht*2.1),2600,8,(0,0,1)),light(scene,'REFERENCE W1 overhead fill',(-W*.35,D*.2,Ht*3),1800,9,(0,0,0)),light(scene,'REFERENCE W1 rear fill',(W*.4,D*.7,Ht*2),1100,7,(0,0,1))]
 fixed=[lightrecord(o) for o in lights]
 camdata=bpy.data.cameras.new('REFERENCE P0 24mm customer focal exact pose');cam=bpy.data.objects.new(camdata.name,camdata);scene.collection.objects.link(cam);scene.camera=cam
 camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.lens=24.;camdata.sensor_width=36.;camdata.sensor_height=20.25;camdata.clip_start=.05;camdata.clip_end=1000.;cam.rotation_mode='QUATERNION'
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
 scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=1;scene.render.pixel_aspect_y=1
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False
 scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 need(base.digest(imported)==initial and len([o for o in scene.objects if o.type=='MESH'])==nmesh and len([o for o in scene.objects if o.type=='LIGHT'])==3,'no physical geometry or material change')
 out={'terminal':'HOLD','scope':'three fixed visual diagnostic stills only; 32spp undenoised noise limitation, no quality certification or job admission','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'source':{'glbSHA':GLB,'nativeSHA':NATIVE,'canonicalSHA':CANON,'sourceReceiptSHA':RAW_RECEIPT,'staticSHA':STATIC,'planSHA':PLAN,'importedFingerprintBefore':initial,'fixtureCount':31,'triangles':187098},'settings':{'resolution':[640,360],'samples':32,'denoise':False,'seed':17,'engine':'Cycles','threads':1,'lights':fixed,'worldStrength':.45,'worldColor':[.65,.65,.65],'tone':'AgX','sourceGeometryAdded':0,'frames':FRAMES},'frames':[]}
 a.out.mkdir();write_receipt(a.out/'receipt.json',out)
 try:
  for i in FRAMES:
   w=st['frames'][i];need(w['frame']==i and w['centerFirstHit']['sourceId']==TARGET and w['targetRayCount']>=3 and not w['nearFrustumHits'],'exact static frame')
   cam.location=plan_blender(w['eyePlanMmFL']);d=plan_blender(w['aimPlanMmFL'])-cam.location;cam.rotation_quaternion=d.to_track_quat('-Z','Y');bpy.context.view_layer.update()
   need((cam.matrix_world.to_quaternion()@Vector((0,0,-1))-d.normalized()).length<=2e-6,'camera forward')
   coords=[world_to_camera_view(scene,cam,o.matrix_world@v.co) for o in target for v in o.data.vertices];need(coords and min(v.z for v in coords)>.05,'near clip')
   lo=[min(v[k] for v in coords) for k in range(2)];hi=[max(v[k] for v in coords) for k in range(2)];need(min(lo)>=.04 and max(hi)<=.96,'actual 4percent full target boundary')
   need(base.digest(imported)==initial and [lightrecord(o) for o in lights]==fixed,'before immutable source')
   fname='frame-%06d.png'%i;fp=a.out/fname;need(not fp.exists(),'frame path');scene.render.filepath=str(fp);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;png=ledger.png_structure(fp.read_bytes(),640,360)
   need(base.digest(imported)==initial and [lightrecord(o) for o in lights]==fixed and H(a.glb.read_bytes())==GLB,'after immutable source')
   out['frames'].append({'frame':i,'file':fname,'png':png,'elapsedSeconds':elapsed,'cameraLocation':vec(cam.location),'cameraQuatWXYZ':vec(cam.rotation_quaternion),'projectedBBoxNormalized':[lo,hi],'sourceStaticCenterHit':w['centerFirstHit'],'sampleGridTargetHits':w['targetRayCount'],'visualReview':'PENDING'});write_receipt(a.out/'receipt.json',out)
  need([x['frame'] for x in out['frames']]==FRAMES,'exact fixed frames');out['terminal']='THREE_FIXED_DIAGNOSTIC_STILLS_TECHNICAL_ONLY_VISUAL_REVIEW_PENDING'
 except Exception as e:out['failure']=str(e)
 write_receipt(a.out/'receipt.json',out);return 0 if out['terminal']=='THREE_FIXED_DIAGNOSTIC_STILLS_TECHNICAL_ONLY_VISUAL_REVIEW_PENDING' else 2
if __name__=='__main__':raise SystemExit(main())
