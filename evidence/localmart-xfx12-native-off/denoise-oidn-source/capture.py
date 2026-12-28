#!/usr/bin/env python3
"""Private LOCAL MART native OFF XFX12 A0/B/A1. Exact source model, B-only attributed analytic lights."""
import hashlib,sys
from pathlib import Path
p=Path('/tmp/render_industry_source_stills_hibiki.py');raw=p.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
s=raw.decode();start=s.index('  for sh in shots:\n   cam.location=');end=s.index('  exact(a.glb,src[',start)
replacement=r'''
  actors=plan['xfxActors'];need(actors==cr['actors'] and len(actors)==12 and len({v['sourceOwnerId']for v in actors})==12,'exact independent source actor manifest')
  need(len(shots)==1 and shots[0]['id']=='LOCALMART-sales-whole' and plan['fixtureCount']==33 and len(tris)==103406,'exact current native OFF source/camera')
  sourceLightIds={x['id']for x in doc['fixtures']if x.get('assetPresetId')=='panasonic-xfx450denle9'}
  need(sourceLightIds=={v['sourceOwnerId']for v in actors} and len(rig)==3,'exact source IDs and original illustrative external rig')
  for a0 in actors:
   need(a0['sizeM']==[1.21,.076]and a0['illustrativeEnergyW']==36 and a0['colorRGB']==[1,1,1]and a0['rotationDeg']in(0,90)and abs(a0['centerWorldM'][2]-2.589)<1e-9 and len(a0['witnesses'])==3,'fixed source analytic dimensions/pose/CG units')
   for w0 in a0['witnesses']:
    e=Vector(w0['positionWorldM']);up=rayproof(e,Vector((0,0,1)),.01);down=rayproof(e,Vector((0,0,-1)),3.)
    need(up['raw'] and up['raw']['uniqueSourceOwner']==a0['sourceOwnerId'] and up['actual']['owner']==a0['sourceOwnerId'] and abs(up['actual']['pointM'][2]-2.59)<=EPS,'actual OFF source diffuser first hit')
    need(same_ray(w0['up'],up['actual'])and same_ray(w0['down'],down['actual']),'independent raw receiver witnesses match actual import')
  def rig_all_signature(objects):
   return [{'name':o.name,'locationM':vec(o.location),'rotationRad':vec(o.rotation_euler),'shape':o.data.shape,'sizeM':[o.data.size,o.data.size_y],'CGReferenceEnergy':o.data.energy,'colorRGB':vec(o.data.color),'sourceOwnerId':o.get('cgSourceOwnerId')}for o in objects]
  r['actorScope']={'currentNativeSource':src['nativeSha256'],'currentRaw':src['glbSha256'],'nativeOFFFixtures':12,'originalExternalLights':3,'BExplicitAnalyticActors':12,'analyticEnergyTotalReferenceUnits':432,'sourceGeometryAndMaterialsUnchanged':True,'physicalElectricalLoadIESLuxInstallationUnverified':True,'noHiddenFill':True,'sourceWitnesses':36}
  # Native Blender's OIDN is unavailable (binary proven); use only genuine linear guides.
  import _cycles
  cap=exact(P('/tmp/industry-native-quality-v1-capability.json'),'17b05d25dc829aa8970bf4d8493041abb2f0aad4a0721fa07660d3614d874085')
  need(json.loads(cap)['terminal']=='HOLD_NATIVE_CYCLES_OIDN_UNAVAILABLE' and not _cycles.with_openimagedenoise,'no native OIDN substitution')
  hist=json.loads(exact(P('/tmp/localmart-xfx12-actor-actual-v2/receipt.json'),'4f2677122f8138bb54c423f8884c683170fccd74b6dfc73c673471f067f65d08'))
  need(fp=='5b7c871fb788d7977e2f216d32c168aabb9821dbc50b902e73b781f562023d92' and hist['import']['sourceFingerprint']==fp and plan['fixtureCount']==33 and a.expected_plan_sha=='f51b341a57096f7065be31a6d2a7fad782aa27b0755f4dab1c5dd36e54a0f094','same accepted ON actual raw source and plan')
  qpath=P('/tmp/industry-native-quality-v1/quality.py');exact(qpath,'c677d9acc8eea35b95dfc33b1d19170c472c59fa9ad493929a9e9047c9127bda');spec0=importlib.util.spec_from_file_location('fixed_png_decoder',qpath);dec=importlib.util.module_from_spec(spec0);spec0.loader.exec_module(dec)
  hp=P('/tmp/localmart-xfx12-actor-actual-v2/B-LOCALMART-sales-whole.png');exact(hp,'fe42e1f63cddcc516ce4c5c9cc52487efe2ee855f67d61783ad0ebd041c774ac');need(H(dec.png(hp))=='3b533057e062f5739949c6a7b984dbe6defb0fb9179db4636ff30e99242defd9','historical noisy ON image exact')
  props=[]
  for a0 in actors:
   d=bpy.data.lights.new('CG_ONLY_XFX_SOURCE_'+a0['sourceOwnerId'],'AREA');d.shape='RECTANGLE';d.size=a0['sizeM'][0];d.size_y=a0['sizeM'][1];d.energy=a0['illustrativeEnergyW'];d.color=tuple(a0['colorRGB'])
   o=bpy.data.objects.new(d.name,d);s.collection.objects.link(o);o.location=a0['centerWorldM'];o.rotation_euler=(0,0,-math.radians(a0['rotationDeg']));o['cgSourceOwnerId']=a0['sourceOwnerId'];props.append(o)
  bpy.context.view_layer.update();actorSig=rig_all_signature(props);need(actorSig==hist['actorScope']['phases'][1]['sourceActors'],'all native source-linked actors identical previous B')
  sh=shots[0];cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
  camFP=(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)
  bg=s.world.node_tree.nodes['Background'];worldFP=(tuple(bg.inputs[0].default_value),bg.inputs[1].default_value)
  def cfg():return(s.render.engine,s.cycles.device,s.cycles.samples,s.cycles.seed,s.cycles.max_bounces,s.cycles.diffuse_bounces,s.cycles.glossy_bounces,s.cycles.transmission_bounces,s.render.resolution_x,s.render.resolution_y,s.render.threads,s.view_settings.view_transform,s.view_settings.look,s.view_settings.exposure,s.view_settings.gamma,s.cycles.use_adaptive_sampling,s.cycles.use_denoising,s.render.use_persistent_data,s.render.use_motion_blur,s.render.film_transparent)
  fixed=cfg();need(fixed==('CYCLES','CPU',32,17,6,3,3,4,640,360,1,'AgX','None',0.,1.,False,False,False,False,False),'exact historical 32spp and denoising OFF')
  def guard():
   need(cfg()==fixed and base.digest(native)==fp and rig_signature()==frozenRig and rig_all_signature(props)==actorSig and len([o for o in s.objects if o.type=='LIGHT'])==15 and len([o for o in s.objects if o.type=='MESH'])==len(meshes)and camFP==(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)and worldFP==(tuple(bg.inputs[0].default_value),bg.inputs[1].default_value),'native/source actor/camera/world/profile exact')
  v=s.view_settings;r['captureColorConfig']={'displayDevice':s.display_settings.display_device,'viewTransform':v.view_transform,'look':v.look,'exposure':v.exposure,'gamma':v.gamma,'useCurveMapping':v.use_curve_mapping,'pngColorMode':'RGB','pngColorDepth':'8'}
  r['captureScope']='True unfiltered Combined/denoising albedo/normal EXR only; no native denoising, no fake guide, no photometry. Subsequent filter A0/B/A1 uses identical float input.';r['sourceActorSignature']=actorSig;r['historicalNoisyOnDecodedSHA']='3b533057e062f5739949c6a7b984dbe6defb0fb9179db4636ff30e99242defd9';save(rp,r)
  vl=bpy.context.view_layer;need(not s.use_nodes and not s.render.use_compositing and not vl.cycles.denoising_store_passes,'initial guide state off')
  s.use_nodes=True;s.render.use_compositing=True;vl.cycles.denoising_store_passes=True
  if hasattr(s.render,'compositor_device'):s.render.compositor_device='CPU'
  nt=s.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');rl.layer=vl.name;cp=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],cp.inputs['Image'])
  for socket,name in [('Image','beauty'),('Denoising Albedo','albedo'),('Denoising Normal','normal')]:
   need(socket in rl.outputs and rl.outputs[socket].enabled,'true source socket '+socket);n=nt.nodes.new('CompositorNodeOutputFile');n.base_path=str(a.out);n.format.file_format='OPEN_EXR';n.format.color_mode='RGB';n.format.color_depth='32';n.format.exr_codec='ZIP';n.file_slots[0].path=name+'-';nt.links.new(rl.outputs[socket],n.inputs[0])
  need(len(nt.links)==4 and not s.cycles.use_denoising,'true guide graph no denoising')
  r['captureGraph']=[(l.from_node.bl_idname,l.from_socket.name,l.to_node.bl_idname,l.to_socket.name)for l in nt.links];save(rp,r)
  p=a.out/'A0-noisy.png';s.render.filepath=str(p);guard();t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard()
  rr=H(dec.png(p));r['frames'].append({'id':'A0-noisy','file':p.name,'sha256':H(p.read_bytes()),'decodedRGBSHA':rr,'secondsObserved':dt});save(rp,r);need(rr==r['historicalNoisyOnDecodedSHA'],'captured A0 decoded pixels exactly previous native-light ON')
  rows=[]
  for name in ['beauty','albedo','normal']:
   p=a.out/f'{name}-{s.frame_current:04d}.exr';b=p.read_bytes();need(b[:4]==bytes([0x76,0x2f,0x31,0x01]),'true source float EXR '+name);rows.append({'kind':name,'file':p.name,'sha256':H(b),'bytes':len(b)})
  r['actualLinearBuffers']=rows;save(rp,r)
'''
s=s[:start]+replacement+s[end:];s=s.replace('INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING','LOCALMART_XFX12_TRUE_LINEAR_GUIDES_CAPTURE_ONLY_RANGE_PENDING');exec(compile(s,str(p),'exec'),globals(),globals())
