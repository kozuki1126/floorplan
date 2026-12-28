#!/usr/bin/env python3
"""Three explicitly permitted adjacent diagnostic PNGs, never producer or encoding."""
import argparse,collections,hashlib,importlib.util,json,math,os,struct,sys,time,zlib
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
GATE='8de6dd01650d761aa727d260fbaa6db205c41876d6f0c6508a3547681943a5e6';STATIC='8fd49147ba6ee31573f98fbaed7a0d22b7de7f6c452a7f377f1b7ba4217b8a01';RIG='xfx3-historical-local-b-three-w1-plus-three-kitchen-reference-v1';HOLD='HOLD_INVERSE_WINDING_AND_LINE_RENDER_SEMANTICS';W=640;H=360;IDS=[f'fixture-cafe-P0-CEIL1-kitchen-XFX-off-reference-{i}'for i in (1,2,3)];FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'audio':'none','video':'none'};INDICES=[23,24,25]
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def need(ok,why):
 if not ok:raise ValueError(why)
def exact(p,h):
 b=p.read_bytes();need(sha(b)==h,'input-sha:'+p.name);return b
def module(p):
 exact(p,GATE);sp=importlib.util.spec_from_file_location('xfx3_static48_exact_v2',p);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
def receipt(p,o):
 tmp=p.with_suffix('.tmp');b=(json.dumps(o,indent=2,ensure_ascii=False,allow_nan=False)+'\n').encode()
 with tmp.open('xb')as f:f.write(b);f.flush();os.fsync(f.fileno())
 os.replace(tmp,p)
def vec(v):return list(map(float,v))
def oldlight(s,n,loc,power,size,target):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1);o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def oldrecord(o):return {'name':o.name,'location':vec(o.location),'rotation':vec(o.rotation_euler),'power':float(o.data.energy),'size':float(o.data.size)}
def proxyrecord(o):return {'name':o.name,'fixtureId':o['cgReferenceFixtureId'],'location':vec(o.location),'rotation':vec(o.rotation_euler),'energyIllustrative':float(o.data.energy),'sizeX':float(o.data.size),'sizeY':float(o.data.size_y),'color':vec(o.data.color),'shape':o.data.shape,'sourceNativeOff':True}
def V(p):return Vector((p[0]/1000-4.5,5.75-p[1]/1000,p[2]/1000))
def plan(p):return [(p[0]+4.5)*1000,(5.75-p[1])*1000,p[2]*1000]
def proxy(s,i,c):
 n='CG ONLY kitchen area reference '+i;d=bpy.data.lights.new(n,'AREA');d.energy=36.;d.shape='RECTANGLE';d.size=1.210;d.size_y=.076;d.color=(1,1,1);o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=V([c,1625,2689]);o.rotation_euler=(0,0,0);o['cgReferenceFixtureId']=i;return o
def emitter_recheck(imported,base,prior,old_import):
 v=[];tri=[];roles=[];names=[];counts=collections.Counter();lmesh={}
 for z in imported:
  if z.type!='MESH':continue
  z.data.calc_loop_triangles();r=base.object_role(z);k=r['role']+'|'+str(r['sourceId']);n=len(z.data.loop_triangles)
  if r['sourceId']in IDS:
   need(len(z.material_slots)==1,'lamp-one-role-material');m=z.material_slots[0].material;bs=[q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'];need(len(bs)==1 and not bs[0].inputs['Emission Color'].is_linked and not bs[0].inputs['Emission Strength'].is_linked and float(bs[0].inputs['Emission Strength'].default_value)==0,'native-off-emission0')
   if n==212:lmesh[r['sourceId']]=z.name
  if not n:continue
  counts[k]+=n;off=len(v);v.extend(tuple(z.matrix_world@q.co)for q in z.data.vertices);tri.extend(tuple(off+j for j in t.vertices)for t in z.data.loop_triangles);roles.extend([k]*n);names.extend([z.name]*n)
 need(dict(counts)==old_import['import']['counts'] and len(tri)==191222 and set(lmesh)==set(IDS),'source-role-roster');tree=BVHTree.FromPolygons(v,tri,all_triangles=True)
 def hit(eye,d,dist):
  p,n,j,t=tree.ray_cast(eye,d.normalized(),dist);return None if p is None else {'role':roles[j],'mesh':names[j],'pointM':vec(p),'planMmFL':plan(p),'distanceM':float(t)}
 emit=[]
 for i,c in zip(IDS,(1500,4500,7500)):
  for dx in (-400,0,400):
   for dy in (-15,0,15):
    ep=V([c+dx,1625+dy,2689]);g=hit(ep,Vector((0,0,1)),.06);need(g and g['role']=='fixture|'+i and g['mesh']==lmesh[i]and g['distanceM']>.0009,'upward-source-diffuser');dd=hit(ep,Vector((0,0,-1)),3);need(dd and dd['distanceM']>.05 and dd['role']not in ['fixture|'+x for x in IDS]and dd['role']!='ceiling|ceiling-fictional-cafe-P0-service-reference-v1','downward-source-receiver');emit.append({'id':i,'planMmFL':[c+dx,1625+dy,2689],'upwardDiffuser':g,'downwardReceive':dd})
 need(canonical(emit)==canonical(prior['emitterSourceGeometryRays']),'prior-emitter-ray-exact')
 return emit

def set_camera(scene,cam,p):
 l=p['lens'];d=cam.data;d.type='PERSP';d.sensor_fit=l['sensorFit'];d.lens=l['focalLengthMm'];d.sensor_width=l['sensorWidthMm'];d.sensor_height=l['sensorHeightEquivalentMm'];d.clip_start=l['nearClipM'];d.clip_end=1000;cam.rotation_mode='QUATERNION';cam.location=p['blenderEyeM'];cam.rotation_quaternion=Quaternion(p['blenderQuaternionWXYZ']);bpy.context.view_layer.update();f=cam.matrix_world.to_quaternion()@Vector((0,0,-1));u=cam.matrix_world.to_quaternion()@Vector((0,1,0));need((cam.matrix_world.translation-Vector(p['blenderEyeM'])).length<=2e-6 and (f-Vector(p['blenderForward'])).length<=2e-6 and (u-Vector(p['blenderUp'])).length<=2e-6,'camera-transform');hf=math.degrees(2*math.atan(d.sensor_width/(2*d.lens)));vf=math.degrees(2*math.atan((d.sensor_width*H/W)/(2*d.lens)));need(abs(hf-l['horizontalFovDeg'])<1e-8 and abs(vf-l['verticalFovDeg'])<1e-8,'camera-fov');return {'eye':vec(cam.matrix_world.translation),'forward':vec(f),'up':vec(u),'horizontalFovDeg':hf,'verticalFovDeg':vf}
def configure(s):
 s.unit_settings.system='METRIC';s.unit_settings.scale_length=1;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=17;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False;s.cycles.max_bounces=6;s.cycles.diffuse_bounces=3;s.cycles.glossy_bounces=3;s.cycles.transmission_bounces=4;s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=W;s.render.resolution_y=H;s.render.resolution_percentage=100;s.render.pixel_aspect_x=1;s.render.pixel_aspect_y=1;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.film_transparent=False;s.render.use_file_extension=True;s.render.use_compositing=False;s.render.use_sequencer=False;s.render.use_motion_blur=False;s.view_settings.view_transform='AgX';s.view_settings.exposure=0;s.view_settings.gamma=1;need(s.view_settings.look=='None','look-drift');s.frame_set(1)
def decode_rgb(b):
 off=8;idata=[]
 while off<len(b):
  n,k=struct.unpack_from('>I4s',b,off);p=b[off+8:off+8+n]
  if k==b'IHDR':need(struct.unpack('>2I5B',p)==(W,H,8,2,0,0,0),'png-rgb8')
  if k==b'IDAT':idata.append(p)
  off+=12+n
 raw=zlib.decompress(b''.join(idata));stride=W*3;need(len(raw)==H*(stride+1),'png-scanline');out=bytearray();prev=bytearray(stride)
 for y in range(H):
  at=y*(stride+1);f=raw[at];row=bytearray(raw[at+1:at+1+stride]);need(f<=4,'png-filter')
  for x in range(stride):
   a=row[x-3]if x>=3 else 0;c=prev[x-3]if x>=3 else 0;u=prev[x]
   if f==1:v=a
   elif f==2:v=u
   elif f==3:v=(a+u)//2
   elif f==4:
    t=a+u-c;pa=abs(t-a);pb=abs(t-u);pc=abs(t-c);v=a if pa<=pb and pa<=pc else u if pb<=pc else c
   else:v=0
   row[x]=(row[x]+v)&255
  out.extend(row);prev=row
 return bytes(out)
def blocks(rgb):
 out=[]
 for y in range(0,H,8):
  for x in range(0,W,8):
   acc=0
   for yy in range(y,y+8):
    for xx in range(x,x+8):
     r,g,b=rgb[(yy*W+xx)*3:(yy*W+xx)*3+3];acc+=2126*r+7152*g+722*b
   out.append(acc)
 return out
def continuity(a,b):
 need(len(a)==len(b)==3600,'block-roster');d=sorted(abs(x-y)for x,y in zip(a,b));den=64*10000;p95=d[math.ceil(.95*len(d))-1];# exact integer threshold, no rounded comparison
 return {'count':len(d),'meanAbsoluteLumaDN':sum(d)/(len(d)*den),'p95AbsoluteLumaDN':p95/den,'meanPass':sum(d)<=3*den*len(d),'p95Pass':p95<=8*den}
def main():
 p=argparse.ArgumentParser();p.add_argument('--gate-driver',type=Path,required=True);# locate exact gate before full args without running Blender operations
 raw=sys.argv[sys.argv.index('--')+1:];need('--gate-driver'in raw,'gate-driver');gate=module(Path(raw[raw.index('--gate-driver')+1]));gate.add_args(p)
 for k in ('static-receipt','permit','out'):p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--expected-permit-sha256',required=True);a=p.parse_args(raw);need(not a.out.exists()and not a.out.is_symlink(),'fresh-output');outpath=a.out.resolve();need(all(q.resolve()!=outpath and q.resolve()not in outpath.parents for q in (a.producer_dir,a.scripts_root,a.native.parent,a.scene.parent,a.sidecar.parent)),'private-output-only')
 static=json.loads(exact(a.static_receipt,STATIC));need(static['terminal']=='XFX3_CURRENT48_STATIC_COLLISION_V2_PASS_ONLY'and static['visualFidelity']==HOLD and all(static[k]is False for k in ('rendererAdmission','packageAdmission','videoAdmission','qualityAdmission')),'static-v2-proof');permit=json.loads(exact(a.permit,a.expected_permit_sha256));expected={'schema':'floorplan-xfx3-off-frozen1210-three-adjacent-local-diagnostic-permit-v1','action':'render-three-private-adjacent-diagnostic-pngs','scope':'frames23-24-25-only-no-ledger-no-encoding-quality-hold','visualFidelityAcknowledgement':HOLD,'nativeSha256':gate.NATIVE,'canonicalSha256':gate.CANON,'sidecarSha256':gate.SIDECAR,'poseSetSha256':gate.POSESET,'sceneSha256':gate.SCENE,'lineageReceiptSha256':gate.LINEAGE,'staticReceiptSha256':STATIC,'rendererDriverSha256':gate.hashfile(Path(__file__)),'blenderBinarySha256':gate.BINARY,'frameIndices':INDICES,'settings':{'width':640,'height':360,'samples':32,'threads':1},'lightingPreset':RIG};need(canonical(permit)==canonical(expected),'permit-exact')
 a.out.mkdir();rp=a.out/'receipt.json';o={'terminal':'HOLD','scope':'three private diagnostic frames from frozen XFX3 reference, no producer/ledger/visual quality acceptance or encoding','visualFidelity':HOLD,'permitSha256':a.expected_permit_sha256,'staticReceiptSha256':STATIC,'frames':[],**FLAGS};receipt(rp,o)
 try:
  fresh,base,imported,poses=gate.static_gate(a);need(canonical(fresh)==canonical(static),'fresh-full-static-exact');prior=json.loads(exact(a.local_light_receipt,gate.REFERENCE_PINS['localLightReceipt']));oldimport=json.loads(exact(a.import_reference,gate.REFERENCE_PINS['importReference']));emit=emitter_recheck(imported,base,prior,oldimport);scene=bpy.context.scene;initial=base.digest(imported);mesh_count=sum(x.type=='MESH'for x in imported);scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  lights=[oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))];proxies=[proxy(scene,i,c)for i,c in zip(IDS,(1500,4500,7500))];fixed=[oldrecord(z)for z in lights];pr=[proxyrecord(z)for z in proxies];need(fixed==prior['settings']['oldW1Lights'] and pr==prior['analyticProxies'],'prior-rig-exact');configure(scene);cd=bpy.data.cameras.new('XFX3 diagnostic adjacent');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
  def world_state():
   b=scene.world.node_tree.nodes['Background'];return [vec(b.inputs[0].default_value),float(b.inputs[1].default_value)]
  def render_state():return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.render.use_motion_blur,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma)
  def camera_state():return (tuple(tuple(r)for r in cam.matrix_world),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)
  world_fixed=world_state();settings_fixed=render_state()
  def guard():need(base.digest(imported)==initial==gate.FP and [oldrecord(z)for z in lights]==fixed and [proxyrecord(z)for z in proxies]==pr and sum(x.type=='MESH'for x in scene.objects)==mesh_count and sum(x.type=='LIGHT'for x in scene.objects)==6 and scene.frame_current==1 and world_state()==world_fixed and render_state()==settings_fixed and scene.camera==cam,'source-and-rig-immutable')
  boxes=[x['checkoutProjectedPixelBounds640x360']for x in fresh['adjacentFrames']];edge_deltas=[max(abs(u-v)for x,y in zip(a,b)for u,v in zip(x,y))for a,b in zip(boxes,boxes[1:])];need(all(z<=1.0 for z in edge_deltas),'source-checkout-edge-shift')
  o.update({'source':fresh['source'],'importedFingerprint':initial,'priorReferenceRig':{'worldColor':[.65,.65,.65],'worldStrength':.45,'lights':fixed,'proxies':pr},'emitterRaysExact':len(emit),'sourceProjectedCheckoutEdgeMaxShiftPx':edge_deltas,'sourceProjectedCheckoutEdgeLimitPx':1.0,'settings':{'width':W,'height':H,'samples':32,'seed':17,'threads':1,'denoise':False,'adaptive':False,'motionBlur':False,'look':'None','exposure':0,'gamma':1,'view':'AgX','encoding':'none'},'stage':'BEFORE_RENDER'});receipt(rp,o)
  import walkthrough_frame_ledger_v1 as ledger
  prev=None;hashes=set();metrics=[]
  for i in INDICES:
   p=poses['frames'][i];actual=set_camera(scene,cam,p);guard();camera_fixed=camera_state();png=a.out/f'candidate-frame-{i:06d}.png';need(not png.exists(),'fresh-frame');scene.render.filepath=str(png);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard();need(camera_state()==camera_fixed,'camera-mutated-during-render');b=ledger.safe_read(png,ledger.PNG_MAX);st=ledger.png_structure(b,W,H);rgb=decode_rgb(b);dg=sha(rgb);need(dg not in hashes,'duplicate-decoded-frame');hashes.add(dg);bl=blocks(rgb);o['frames'].append({'index':i,'file':png.name,'png':st,'decodedRgbSha256':dg,'durationSecondsObserved':dt,'pose':p,'actualCamera':actual,'sourceFingerprint':initial});receipt(rp,o)
   if prev is not None:
    m=continuity(prev,bl);metrics.append({'from':i-1,'to':i,**m});o['continuityMetrics']=metrics;receipt(rp,o)
   prev=bl
  guard();gate.inputs(a);exact(a.static_receipt,STATIC);o.update({'terminal':'XFX3_THREE_ADJACENT_DIAGNOSTIC_CAPTURE_CONTINUITY_PASS_ONLY'if all(m['meanPass']and m['p95Pass']for m in metrics)else 'HOLD_XFX3_THREE_ADJACENT_IMAGE_CONTINUITY','stage':'AFTER_RENDER','sourceGeometryUnchanged':True,'visualReview':'PENDING; visual fidelity and whole rendering quality HOLD, no video encoded'})
 except Exception as e:o.update({'terminal':'HOLD_XFX3_ADJACENT_RENDER_OR_CAPTURE','issue':str(e)})
 receipt(rp,o);print(o['terminal']);return 0 if o['terminal']=='XFX3_THREE_ADJACENT_DIAGNOSTIC_CAPTURE_CONTINUITY_PASS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
