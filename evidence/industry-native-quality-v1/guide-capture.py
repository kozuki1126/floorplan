"""Independent true Cycles HDR/guide capture on original YORU 32spp. Native denoiser stays OFF."""
import bpy,hashlib,json,time,importlib.util
from pathlib import Path
H=lambda b:hashlib.sha256(b).hexdigest()
P=Path(__file__).resolve().parent
q=P/'quality.py';assert H(q.read_bytes())=='c677d9acc8eea35b95dfc33b1d19170c472c59fa9ad493929a9e9047c9127bda'
spec=importlib.util.spec_from_file_location('native_common',q);q=importlib.util.module_from_spec(spec);spec.loader.exec_module(q)
need=q.need
def run(*,a,r,rp,save,scene,cam,camd,shots,rig_signature,frozenRig,base,native,fp,meshes,tree,actual_ray):
 s=scene;need(fp==q.FP and base.digest(native)==fp and len(shots)==1,'exact historical source fingerprint')
 hist=Path(q.HIST);need(H(hist.read_bytes())==q.HISTPNG and H(q.png(hist))==q.HISTRGB,'exact historical A0')
 sh=shots[0];cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
 camfp=(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)
 bg=s.world.node_tree.nodes['Background'];world=(tuple(bg.inputs[0].default_value),bg.inputs[1].default_value)
 def cfg():return(s.render.engine,s.cycles.device,s.cycles.samples,s.cycles.seed,s.cycles.max_bounces,s.cycles.diffuse_bounces,s.cycles.glossy_bounces,s.cycles.transmission_bounces,s.render.resolution_x,s.render.resolution_y,s.render.threads,s.view_settings.view_transform,s.view_settings.look,s.view_settings.exposure,s.view_settings.gamma,s.cycles.use_adaptive_sampling,s.cycles.use_denoising,s.render.use_persistent_data,s.render.use_motion_blur,s.render.film_transparent)
 fixed=cfg();need(fixed==('CYCLES','CPU',32,17,6,3,3,4,640,360,1,'AgX','None',0.,1.,False,False,False,False,False),'historical exact 32spp profile')
 def guard():need(cfg()==fixed and base.digest(native)==fp and rig_signature()==frozenRig and len([o for o in s.objects if o.type=='MESH'])==len(meshes)and camfp==(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)and world==(tuple(bg.inputs[0].default_value),bg.inputs[1].default_value),'exact source/camera/light/profile')
 v=s.view_settings;r['captureColorConfig']={'displayDevice':s.display_settings.display_device,'viewTransform':v.view_transform,'look':v.look,'exposure':v.exposure,'gamma':v.gamma,'useCurveMapping':v.use_curve_mapping,'pngColorMode':'RGB','pngColorDepth':'8'}
 # Source ROIs frozen before candidate imaging; no material fields edit.
 r['fixedROIs']=q.ROIS;r['sourceAdmission']=False;r['captureScope']='true unfiltered source Combined, Albedo, Normal; no native or offline denoising in capture';save(rp,r)
 vl=bpy.context.view_layer;need(not s.use_nodes and not s.render.use_compositing and not vl.cycles.denoising_store_passes,'initial guide state off')
 s.use_nodes=True;s.render.use_compositing=True;vl.cycles.denoising_store_passes=True
 if hasattr(s.render,'compositor_device'):s.render.compositor_device='CPU'
 nt=s.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');rl.layer=vl.name;cp=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],cp.inputs['Image'])
 for socket,name in [('Image','beauty'),('Denoising Albedo','albedo'),('Denoising Normal','normal')]:
  need(socket in rl.outputs and rl.outputs[socket].enabled,'true actual source socket '+socket);n=nt.nodes.new('CompositorNodeOutputFile');n.base_path=str(a.out);n.format.file_format='OPEN_EXR';n.format.color_mode='RGB';n.format.color_depth='32';n.format.exr_codec='ZIP';n.file_slots[0].path=name+'-';nt.links.new(rl.outputs[socket],n.inputs[0])
 need(len(nt.links)==4 and not s.cycles.use_denoising,'true guide graph no denoising')
 r['captureGraph']=[(l.from_node.bl_idname,l.from_socket.name,l.to_node.bl_idname,l.to_socket.name)for l in nt.links];save(rp,r)
 p=a.out/'A0-raw.png';s.render.filepath=str(p);guard();t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard()
 r['frames'].append({'id':'A0-raw','file':p.name,'sha256':H(p.read_bytes()),'decodedRGBSHA':H(q.png(p)),'secondsObserved':dt});save(rp,r);need(H(q.png(p))==q.HISTRGB,'actual capture decoded0 historical unfiltered A0')
 # The independent verified EXR decoder is called after Blender exits; do not filter invalid range.
 rows=[]
 for name in ['beauty','albedo','normal']:
  p=a.out/f'{name}-{s.frame_current:04d}.exr';b=p.read_bytes();need(b[:4]==bytes([0x76,0x2f,0x31,0x01]),'true source EXR '+name);rows.append({'kind':name,'file':p.name,'sha256':H(b),'bytes':len(b)})
 r['actualLinearBuffers']=rows;r['terminal']='YORU_TRUE_LINEAR_GUIDES_CAPTURE_ONLY_RANGE_PENDING';save(rp,r)
