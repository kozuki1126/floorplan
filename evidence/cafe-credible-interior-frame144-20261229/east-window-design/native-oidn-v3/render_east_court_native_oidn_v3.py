#!/usr/bin/env python3
"""East current B noise-only, genuine Cycles RGB/normal/albedo OIDN. No scene change or video."""
import argparse,hashlib,importlib.util,json,math,struct,sys,time,zlib
from pathlib import Path
sys.dont_write_bytecode=True
import bpy,numpy as np
from mathutils import Vector
P=Path;D=P('/tmp')
ANCHOR_METHOD='65832538d64e3474906edf1dc831fbc6867c4ea9feaaf21b6dd70d5b895bcb35'
ROUTE='8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'
BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
PROFILE={'frameIndex':144,'width':640,'height':360,'samples':32,'threads':1,'device':'CPU','seed':17,'denoise':'compositor OIDN genuine Cycles Normal+Albedo','persistentData':False,'arms':['A0-raw','B-denoised','A1-raw','R-raw128'],'referenceSamples':128,'referenceSeed':37,'fixed14ReferenceLights':True,'context':'East current B'}
PRIOR_RECEIPT='7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143'
PRIOR_PNG='e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784'
FLAT={'ceiling-left':[140,20,180,38],'right-wall':[385,95,412,111],'floor-clear':[350,282,390,308]}
EDGE={'window-left':[251,140,270,199],'window-mid':[410,135,434,210],'chair-table':[462,213,493,278]}

FLAGS={'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'qualityAdmission':False,'opticalTransmissionAdmission':False,'audio':'none','video':'none'}
def sha(b):return hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(sha(b)==h,'pin '+str(p));return b
def module(p,h):
 exact(p,h);s=importlib.util.spec_from_file_location('exact_'+p.stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def permit_data(anchor_sha,driver_sha):
 return {'schema':'east-court-native-oidn-cpu1-permit-v1','action':'render-native-oidn-A0-B-A1-R128-fixed-frame144','priorEastContextReceiptSHA256':PRIOR_RECEIPT,'priorEastBPNGSHA256':PRIOR_PNG,'rendererDriverSha256':driver_sha,'combinedPreflightSHA256':ROUTE,'current14AnchorReceiptSHA256':anchor_sha,'anchorMethodSHA256':ANCHOR_METHOD,'blenderBinarySHA256':BINARY,'profile':PROFILE}
def rgb_patch(rgb,x,y):
 a=np.frombuffer(rgb,dtype=np.uint8).reshape(360,640,3);return a[y-1:y+2,x-1:x+2].astype(np.int16)
def lowres_masks(route,p,nA,rA,nB,rB,base):
 eye=Vector(p['blenderEyeM']);f=Vector(p['blenderForward']).normalized();u=Vector(p['blenderUp']).normalized();r=f.cross(u).normalized()
 hf=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
 def ray_sample(x,y,tree,roles):
  d=(f+r*((x+.5)/320-1)*hf+u*(1-(y+.5)/180)*vf).normalized()
  h=base.hit_summary(tree.ray_cast(eye,d,100),roles);id=h['role'].get('nativePaneSourceId')if h else None;second=None;third=None
  if id:
   h2=base.hit_summary(tree.ray_cast(Vector(h['pointM'])+d*2e-5,d,100-h['distanceM']),roles);second=h2
   if h2 and h2['role'].get('nativePaneSourceId')==id and h2['distanceM']>2e-5:
    third=base.hit_summary(tree.ray_cast(Vector(h2['pointM'])+d*2e-5,d,100-h['distanceM']-h2['distanceM']),roles)
  return {'first':h,'exit':second,'next':third,'pane':id,'nextRole':third['role']['sourceId']if third and third['role']['role']=='fictional-context'else None}
 rows=[]
 for q in route['straightOpticsPreflight']['qualified']:
  x,y=(q['center'][0]//2,q['center'][1]//2);samples=[]
  for yy in range(y-1,y+2):
   for xx in range(x-1,x+2):
    a=ray_sample(xx,yy,nA,rA);b=ray_sample(xx,yy,nB,rB)
    ok=a['pane']==b['pane']==q['pane']and a['first']==b['first']and a['exit']==b['exit']and b['nextRole']==q['contextRole']and a['nextRole'] not in ('court-east-low-wall-v1','court-east-screen-v1','court-east-gravel-base-v1')
    samples.append({'xy':[xx,yy],'A0':a,'B':b,'eligible':bool(ok)})
  rows.append({'center':[x,y],'historical1280Center':q['center'],'nativePane':q['pane'],'contextRole':q['contextRole'],'eligible':all(z['eligible']for z in samples),'samples':samples})
 eligible=[q for q in rows if q['eligible']]
 need(len(rows)==6 and len({q['nativePane']for q in eligible})>=2 and len({q['contextRole']for q in eligible})>=2,'pre-render lowres actual role observability')
 return rows
def exr_header(raw,kind):
 # Independent exact OpenEXR single-part scanline header inspection; no invented channel data.
 need(len(raw)>8 and int.from_bytes(raw[:4],'little')==20000630,'OpenEXR magic')
 version=int.from_bytes(raw[4:8],'little');need(version==2,'OpenEXR single-part scanline v2')
 pos=8;attrs={}
 def cstring(data,start):
  end=data.index(0,start);return data[start:end].decode('ascii'),end+1
 while raw[pos]:
  name,pos=cstring(raw,pos);typ,pos=cstring(raw,pos);n=struct.unpack_from('<I',raw,pos)[0];pos+=4
  need(n<=len(raw)-pos and name not in attrs,'EXR header bounds/unique')
  attrs[name]=(typ,raw[pos:pos+n]);pos+=n
 need(attrs['dataWindow'][0]=='box2i' and struct.unpack('<4i',attrs['dataWindow'][1])==(0,0,639,359),'EXR native dataWindow')
 need(attrs['displayWindow'][0]=='box2i' and struct.unpack('<4i',attrs['displayWindow'][1])==(0,0,639,359),'EXR native displayWindow')
 need(attrs['compression']==('compression',bytes([3])),'EXR ZIP')
 typ,ch=attrs['channels'];need(typ=='chlist','EXR channel list')
 q=0;channels={}
 while ch[q]:
  name,q=cstring(ch,q);need(q+16<=len(ch) and name not in channels,'EXR channel record')
  pixelType,pLinear,xSampling,ySampling=struct.unpack_from('<iB3xii',ch,q);q+=16
  channels[name]={'pixelType':pixelType,'pLinear':pLinear,'xSampling':xSampling,'ySampling':ySampling}
 need(q==len(ch)-1 and set(channels)==({'X','Y','Z'}if kind=='normal'else{'R','G','B'}) and all(z['pixelType']==2 and z['xSampling']==z['ySampling']==1 for z in channels.values()),'EXR actual semantic float32 channels')
 return {'headerEnd':pos+1,'version':version,'dataWindow':[0,0,639,359],'displayWindow':[0,0,639,359],'compression':'ZIP','channels':channels}
def decode_exr_zip(raw,header,kind):
 # EXR ZIP restores byte predictor and even/odd deinterleave. Actual channels independent of Blender image colour management.
 start=header['headerEnd'];height=360;width=640;block=16;num=(height+block-1)//block
 offsets=struct.unpack_from('<'+str(num)+'Q',raw,start);need(len(set(offsets))==num,'unique EXR offset table')
 order=list(header['channels']);out=np.empty((height,width,3),dtype=np.float32);seen=set()
 for off in offsets:
  need(start+num*8<=off<=len(raw)-8,'EXR chunk offset')
  row,size=struct.unpack_from('<iI',raw,off);n=min(block,height-row);need(0<=row<height and row%block==0 and n>0 and off+8+size<=len(raw) and row not in seen,'EXR chunk rows/bounds');seen.add(row)
  data=raw[off+8:off+8+size];expected=n*width*3*4
  if size<expected:
   packed=zlib.decompress(data);need(len(packed)==expected,'EXR zip inflated size')
   a=np.frombuffer(packed,dtype=np.uint8).astype(np.int64);a[1:]-=128
   pred=(np.cumsum(a)&255).astype(np.uint8);restored=np.empty(expected,dtype=np.uint8);half=(expected+1)//2;restored[::2]=pred[:half];restored[1::2]=pred[half:];data=restored.tobytes()
  else:need(size==expected,'EXR stored uncompressed size')
  values=np.frombuffer(data,dtype='<f4').reshape(n,3,width)
  desired=['X','Y','Z']if kind=='normal'else['R','G','B']
  for ci,k in enumerate(desired):out[row:row+n,:,ci]=values[:,order.index(k),:]
 need(seen==set(range(0,height,block)),'EXR full row coverage')
 return out
def main():
 ap=argparse.ArgumentParser()
 for k in ('anchor-receipt','permit','out'):ap.add_argument('--'+k,type=P,required=True)
 for k in ('expected-anchor-sha','expected-permit-sha'):ap.add_argument('--'+k,required=True)
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(a.out.parent==D and a.out.resolve()==a.out and not a.out.exists(),'fresh private output')
 need(bpy.app.version_string=='4.3.2'and sha(P(bpy.app.binary_path).read_bytes())==BINARY,'binary')
 anchor=json.loads(exact(a.anchor_receipt,a.expected_anchor_sha));need(anchor['terminal']=='EAST_COURT_CURRENT_14_LIGHT_ANCHORS_PASS_ONLY'and anchor['A1Exact']and anchor['sideAnchorsAllPass']and anchor['nonSideAnchorsAllPass'],'current source actual anchor PASS')
 permit=json.loads(exact(a.permit,a.expected_permit_sha));need(permit==permit_data(a.expected_anchor_sha,sha(P(__file__).read_bytes())),'explicit permit')
 h=module(D/'gate_east_light_anchors.py',ANCHOR_METHOD)
 a.out.mkdir();rp=a.out/'receipt.json';report={'terminal':'HOLD_EAST_COURT_NATIVE_OIDN','scope':'private fictional East B noise-only diagnostic, no material, light or production claim','profile':PROFILE,'anchorReceiptSha256':a.expected_anchor_sha,'permitSha256':a.expected_permit_sha,'combinedPreflightSha256':ROUTE,'frames':[],**FLAGS}
 def put():
  tmp=rp.with_suffix('.tmp');need(not tmp.exists(),'receipt temporary')
  with tmp.open('x')as f:json.dump(report,f,indent=2,allow_nan=False);f.write('\n')
  tmp.replace(rp)
 put();restore=None
 try:
  g,route,base,j,mapping,imported,restore,fp0=h.prepare();current,adj,light,pf,prior,hb,pane=h.anchor_check(g,route,base,j,mapping,imported)
  need(current=={k:v for k,v in anchor.items()if k!='A1Exact'},'fresh exact same anchor evidence')
  ctx=g.module(D/'realize_east_context.py',g.CONTEXT_METHOD)
  oldsite,newsite,ctxr=ctx.realize(imported,base,D/'cafe-cinematic48-SITE3-source/descriptor.json',D/'cafe-cinematic48-SITE3-render-actual/context-geometry.json',D/'east-court-context-source-v1.json')
  need(ctxr==route['context'],'fresh context actual exact')
  treeA,roleA,ta,oa=g.geometry(imported+oldsite,base,pane);treeB,roleB,tb,ob=g.geometry(imported+oldsite+newsite,base,pane);need((ta,tb,oa,ob)==(190080,190800,984,987),'fresh scene triangle roster')
  scripts=P('/workspace/scratch/ccdb7c42ce26/east-court-native-proof-1239-private/scripts')
  for n,pin in g.PINS.items():exact(scripts/n,pin)
  sys.path.insert(0,str(scripts));import walkthrough_camera_math_v1 as c
  poses=c.audit(exact(D/'cafe-east-court-v1.floorplan.json',g.NATIVE),exact(D/'cafe-east-court-native-proof-v1/canonical-native.json',g.CANON),exact(D/'cafe-east-court-v1-cinematic-11s.floorplan-walkthrough.json',g.SIDE),g.NATIVE,g.CANON,g.SIDE)
  need(poses['poseSetSha256']==route['cameraSource']['poseSetSha256']and poses['framesSha256']==route['cameraSource']['framesSha256'],'fresh exact new pose math')
  pose=poses['frames'][144];need(pose==hb['pose'],'fixed prior geometric composition current source')
  masks=lowres_masks(route,pose,treeA,roleA,treeB,roleB,base);report['fixedPreRenderLowresMasks']=masks
  # Six historical + eight historical virtual CG lights, all actual source anchors independently rechecked.
  scene=bpy.context.scene;need(not any(o.type in ('LIGHT','CAMERA')for o in scene.objects),'no hidden native lights')
  scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  lights=[adj.oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))]
  proxies=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))];fixed=[adj.oldrecord(z)for z in lights];pr=[adj.proxyrecord(z)for z in proxies]
  need(fixed==prior['settings']['oldW1Lights']and pr==prior['analyticProxies'],'historical 6 rig exact')
  added=[light.new_light(scene,q,adj)for q in pf['newVirtualLights']];rig=[light.light_row(z,q,adj)for z,q in zip(added,pf['newVirtualLights'])]
  need(rig==hb['referenceLights']and len(rig)==8,'historical 8 rig exact')
  adj.configure(scene);scene.render.use_persistent_data=False
  cd=bpy.data.cameras.new('EAST_COURT frame144 private fixed context');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
  camera=adj.set_camera(scene,cam,pose);need(camera==hb['actualCamera'],'fixed actual camera')
  fp=base.digest(imported);fpOld=base.digest(oldsite);fpNew=base.digest(newsite);supp=light.supplemental(imported+oldsite+newsite)
  def config():
   return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.render.use_motion_blur,scene.render.use_persistent_data,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma)
  settings=config();need(scene.cycles.device=='CPU'and scene.cycles.samples==32 and scene.render.threads==1 and not scene.cycles.use_denoising and (scene.render.resolution_x,scene.render.resolution_y)==(640,360)and not scene.render.use_persistent_data,'fixed profile')
  matcamera=tuple(map(tuple,cam.matrix_world));lens=(cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)
  for o in newsite:o.hide_render=False
  bpy.context.view_layer.update();fpA=base.digest(newsite)
  def guard(on):
   expected=list(settings);expected[2]=scene.cycles.samples;expected[3]=scene.cycles.seed
   need((scene.cycles.samples,scene.cycles.seed) in ((32,17),(128,37)) and config()==tuple(expected) and scene.camera==cam and tuple(map(tuple,cam.matrix_world))==matcamera and (cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)==lens,'settings camera')
   need(base.digest(imported)==fp==route['context']['sourceFingerprint']and base.digest(oldsite)==fpOld==route['context']['oldContextFingerprint']and base.digest(newsite)==(fpNew if on else fpA)and fpNew==route['context']['newContextFingerprint'],'source and context exact')
   need(light.supplemental(imported+oldsite+newsite)==supp and max(abs(x-y)for x,y in zip(bg.inputs[0].default_value,(.65,.65,.65,1)))<=1e-6 and abs(bg.inputs[1].default_value-.45)<=1e-6,'source material and world')
   need([adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxies]==pr and [light.light_row(z,q,adj)for z,q in zip(added,pf['newVirtualLights'])]==rig and sum(z.type=='LIGHT'for z in scene.objects)==14 and sum(z.type=='MESH'for z in scene.objects)==987 and all(o.hide_render != on for o in newsite),'rig/visibility only new context')
  report.update(stage='BEFORE_RENDER',pose=pose,actualCamera=camera,sourceFingerprint=fp,priorContextFingerprint=fpOld,newContextFingerprint=fpNew,visibleNewContextFingerprint=fpA,referenceRig={'world':[.65,.65,.65,.45],'oldW1Lights':fixed,'kitchenProxies':pr,'eightVirtual':rig},settingsTuple=list(settings));put()
  # Same exact current-B raw prior; no candidate/guide result read before fixed scope.
  priorReceipt=json.loads(exact(D/'east-court-context-stills-v1/receipt.json',PRIOR_RECEIPT))
  need(priorReceipt['terminal']=='EAST_COURT_CONTEXT_STILL_COMPARISON_CAPTURED_VISUAL_REVIEW_PENDING' and priorReceipt['sourceContextControlExact'] and priorReceipt['A0A1DecodedRgbExact'],'prior East B actual')
  priorRaw=adj.decode_rgb(exact(D/'east-court-context-stills-v1/B-new-court.png',PRIOR_PNG))
  report['preregisteredROIs']={'flatHalfOpenXY':FLAT,'edgeHalfOpenXY':EDGE,'wholeFrameMAERatioMax':.80,'flatRMSErrorRatioMax':.75,'flatMeanEncodedChannelDriftMax':5,'edgeSmoothedEnergyRatioMinMax':[.75,1.25],'edgeMAERatioMax':1.0,'windowPatchMeanErrorRatioMax':1.0}
  report['priorBDecodedSha256']=sha(priorRaw);put()
  decoded={}
  import walkthrough_frame_ledger_v1 as ledger
  def record(arm,path,duration):
   raw=path.read_bytes();header=ledger.png_structure(raw,640,360);rgb=adj.decode_rgb(raw);need(len(rgb)==640*360*3,'RGB8 decoded')
   decoded[arm]=rgb;report['frames'].append({'arm':arm,'file':path.name,'pngSha256':sha(raw),'decodedRgbSha256':sha(rgb),'bytes':len(raw),'durationSecondsObserved':duration,'pngStructure':header});put()
  need(not scene.use_nodes and not scene.render.use_compositing,'no inherited compositor state')
  vl=bpy.context.view_layer
  need(not vl.cycles.denoising_store_passes,'initial guide state off')
  scene.use_nodes=True;scene.render.use_compositing=True;vl.cycles.denoising_store_passes=True
  if hasattr(scene.render,'compositor_device'):scene.render.compositor_device='CPU';need(scene.render.compositor_device=='CPU','compositor CPU')
  nt=scene.node_tree;nt.nodes.clear()
  rl=nt.nodes.new('CompositorNodeRLayers');rl.layer=vl.name
  dn=nt.nodes.new('CompositorNodeDenoise');dn.use_hdr=True;dn.prefilter='ACCURATE'
  sockets=['Image','Denoising Normal','Denoising Albedo']
  for so,si in zip(sockets,['Image','Normal','Albedo']):
   need(so in rl.outputs and rl.outputs[so].enabled and si in dn.inputs,'actual Cycles pass socket '+so)
   nt.links.new(rl.outputs[so],dn.inputs[si])
  cp=nt.nodes.new('CompositorNodeComposite');nt.links.new(dn.outputs['Image'],cp.inputs['Image'])
  def file_node(socket,name,fmt):
   n=nt.nodes.new('CompositorNodeOutputFile');n.base_path=str(a.out);n.format.file_format=fmt
   if fmt=='OPEN_EXR':n.format.color_mode='RGB';n.format.color_depth='32';n.format.exr_codec='ZIP'
   else:n.format.color_mode='RGB';n.format.color_depth='8'
   n.file_slots[0].path=name+'-';nt.links.new(socket,n.inputs[0]);return n
  rawout=file_node(rl.outputs['Image'],'A0-raw','PNG');bout=file_node(dn.outputs['Image'],'B-native-oidn','PNG')
  ng=file_node(rl.outputs['Denoising Normal'],'guide-normal','OPEN_EXR');ag=file_node(rl.outputs['Denoising Albedo'],'guide-albedo','OPEN_EXR')
  need(len(nt.links)==8 and all(dn.inputs[x].is_linked for x in ['Image','Normal','Albedo']) and not scene.cycles.use_denoising and scene.render.use_compositing,'exact 3-input native OIDN topology')
  report['nativeCompositor']={'engine':'Cycles','denoiserNode':dn.bl_idname,'hdr':dn.use_hdr,'prefilter':dn.prefilter,'links':[(l.from_node.bl_idname,l.from_socket.name,l.to_node.bl_idname,l.to_socket.name)for l in nt.links],'compositorDevice':getattr(scene.render,'compositor_device','not exposed'),'renderUseCompositing':scene.render.use_compositing,'cyclesDenoisingStorePasses':vl.cycles.denoising_store_passes,'cyclesFinalDenoisingDisabled':not scene.cycles.use_denoising}
  put()
  guard(True);path=a.out/'main-render-result-diagnostic.png';scene.render.filepath=str(path);t=time.monotonic();bpy.ops.render.render(write_still=True);duration=time.monotonic()-t;guard(True);need(scene.render.use_compositing and scene.use_nodes,'actual compositor remained enabled')
  frame=scene.frame_current;record('A0-raw',a.out/f'A0-raw-{frame:04d}.png',duration);record('B-denoised',a.out/f'B-native-oidn-{frame:04d}.png',duration);record('main-render-result-diagnostic',path,duration)
  report['mainDecodedEqualsDirectB']=decoded['main-render-result-diagnostic']==decoded['B-denoised'];put()
  need(decoded['A0-raw']==priorRaw,'same-sample raw A0 exact historical current-B RGB')
  guides=[]
  for kind in ['normal','albedo']:
   p=a.out/f'guide-{kind}-{frame:04d}.exr';raw=p.read_bytes();need(int.from_bytes(raw[:4],'little')==20000630,'EXR magic '+kind);header=exr_header(raw,kind)
   v=decode_exr_zip(raw,header,kind)
   need(np.isfinite(v).all() and float(v.std())>.01 and float(np.max(np.ptp(v,axis=(0,1))))>.05,'finite nonconstant actual guide '+kind)
   guides.append({'kind':kind,'file':p.name,'sha256':sha(raw),'bytes':len(raw),'header':header,'decodedFloatChannelOrder':['X','Y','Z']if kind=='normal'else['R','G','B'],'decodedFloatSha256':sha(v.tobytes()),'channelMin':v.min(axis=(0,1)).tolist(),'channelMax':v.max(axis=(0,1)).tolist(),'channelStd':v.std(axis=(0,1)).tolist()})
  report['actualGuideEvidence']=guides;report['directDenoiserOutputDiffersFromRaw']=decoded['B-denoised']!=decoded['A0-raw'];put()
  need(report['directDenoiserOutputDiffersFromRaw'],'direct native OIDN file output equal raw; no noise effect, stop before A1/R128')
  # Remove compositor graph and render independent ordinary raw A1. All scene/camera/light/material guards unchanged.
  nt.nodes.clear();scene.use_nodes=False;scene.render.use_compositing=False;vl.cycles.denoising_store_passes=False
  need(not scene.use_nodes and not scene.render.use_compositing and not vl.cycles.denoising_store_passes and not scene.cycles.use_denoising,'raw rollback')
  for arm,samples,seed in [('A1-raw',32,17),('R-raw128',128,37)]:
   scene.cycles.samples=samples;scene.cycles.seed=seed;guard(True);path=a.out/(arm+'.png');scene.render.filepath=str(path)
   t=time.monotonic();bpy.ops.render.render(write_still=True);duration=time.monotonic()-t;guard(True);record(arm,path,duration)
   if arm=='A1-raw':need(decoded[arm]==decoded['A0-raw']==priorRaw,'independent A1 raw decoded exact')
  scene.cycles.samples=32;scene.cycles.seed=17;guard(True)
  A,B,R=[np.frombuffer(decoded[k],dtype=np.uint8).reshape(360,640,3).astype(np.float64)for k in ['A0-raw','B-denoised','R-raw128']]
  def roi(v,box):
   x0,y0,x1,y1=box;return v[y0:y1,x0:x1]
  def mae(v,r):return float(np.mean(np.abs(v-r)))
  def rms(v,r):return float(np.sqrt(np.mean((v-r)**2)))
  def blur(v):return sum(v[y:y+v.shape[0]-2,x:x+v.shape[1]-2]for x in range(3)for y in range(3))/9
  def edge(v):
   q=blur(v)@np.array([.2126,.7152,.0722]);return float(np.mean(np.abs(np.diff(q,axis=0)))+np.mean(np.abs(np.diff(q,axis=1))))
  whole={'A0MAE':mae(A,R),'BMAE':mae(B,R)};whole['pass']=whole['BMAE']<=.8*whole['A0MAE']
  flat={};edges={};windows=[]
  for name,box in FLAT.items():
   a0,bb,rr=[roi(v,box)for v in [A,B,R]];x=rms(a0,rr);y=rms(bb,rr);drift=float(np.max(np.abs(bb.mean(axis=(0,1))-rr.mean(axis=(0,1)))))
   flat[name]={'A0RMSE':x,'BRMSE':y,'meanChannelDriftVsR':drift,'pass':y<=.75*x and drift<=5}
  for name,box in EDGE.items():
   a0,bb,rr=[roi(v,box)for v in [A,B,R]];e=edge(rr);need(e>0,'reference edge signal');ratio=edge(bb)/e
   edges[name]={'referenceEdgeEnergy':e,'BEdgeEnergy':edge(bb),'ratio':ratio,'A0MAE':mae(a0,rr),'BMAE':mae(bb,rr),'pass':.75<=ratio<=1.25 and mae(bb,rr)<=mae(a0,rr)}
  for q in masks:
   if not q['eligible']:continue
   x,y=q['center'];a0,bb,rr=[roi(v,[x-1,y-1,x+2,y+2])for v in [A,B,R]]
   ea=float(np.max(np.abs(a0.mean(axis=(0,1))-rr.mean(axis=(0,1)))));eb=float(np.max(np.abs(bb.mean(axis=(0,1))-rr.mean(axis=(0,1)))))
   windows.append({'center':[x,y],'role':q['contextRole'],'A0MeanError':ea,'BMeanError':eb,'pass':eb<=ea})
  success=whole['pass'] and all(v['pass']for v in flat.values())and all(v['pass']for v in edges.values())and all(v['pass']for v in windows)
  report.update(stage='AFTER_CAPTURE',A0A1DecodedRgbExact=True,priorRawExact=True,wholeFrameNoiseError=whole,flatROI=flat,edgeROI=edges,windowControls=windows,sourceContextControlExact=True,terminal='EAST_COURT_NATIVE_OIDN_NOISE_SCREENING_PASS_VISUAL_REVIEW_PENDING'if success else'HOLD_EAST_COURT_NATIVE_OIDN',visualReview='PENDING; local noise-only, not actual optical/material/physical or AAA quality')
 except Exception as e:report['error']=str(e);report['terminal']='HOLD_EAST_COURT_NATIVE_OIDN'
 finally:
  if 'scene'in locals():
   scene.render.use_compositing=False
  if restore is not None:
   try:restore();need(base.digest(imported)==fp0,'A1 source rollback exact');report['privatePrecisionA1Exact']=True
   except Exception as e:report['rollbackError']=str(e);report['terminal']='HOLD_EAST_COURT_NATIVE_OIDN'
 put();print(report['terminal']);return 0 if report['terminal']=='EAST_COURT_NATIVE_OIDN_NOISE_SCREENING_PASS_VISUAL_REVIEW_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())
