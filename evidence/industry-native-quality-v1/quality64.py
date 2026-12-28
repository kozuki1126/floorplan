"""Separate native sampling-only YORU diagnostic, no denoising/adaptive sampling/filtering."""
import bpy,hashlib,json,time,importlib.util
from pathlib import Path
H=lambda b:hashlib.sha256(b).hexdigest()
P=Path(__file__).resolve().parent
q=P/'quality.py';assert H(q.read_bytes())=='c677d9acc8eea35b95dfc33b1d19170c472c59fa9ad493929a9e9047c9127bda'
spec=importlib.util.spec_from_file_location('fixed_common_png_and_masks',q);q=importlib.util.module_from_spec(spec);spec.loader.exec_module(q)
need=q.need
CAP=Path('/tmp/industry-native-quality-v1-capability.json')
CAPSHA='17b05d25dc829aa8970bf4d8493041abb2f0aad4a0721fa07660d3614d874085'
def run(*,a,r,rp,save,scene,cam,camd,shots,rig_signature,frozenRig,base,native,fp,meshes,tree,actual_ray):
 cap=CAP.read_bytes();need(H(cap)==CAPSHA and json.loads(cap)['terminal']=='HOLD_NATIVE_CYCLES_OIDN_UNAVAILABLE','prior actual native HOLD distinct, preserved')
 s=scene;need(fp==q.FP and base.digest(native)==q.FP and len(shots)==1,'exact actual source fingerprint')
 hist=Path(q.HIST);need(H(hist.read_bytes())==q.HISTPNG and H(q.png(hist))==q.HISTRGB,'historical current source A0 exact pixel reference')
 sh=shots[0];cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
 camfp=(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)
 bg=s.world.node_tree.nodes['Background'];world=(tuple(bg.inputs[0].default_value),bg.inputs[1].default_value)
 def config():return (s.render.engine,s.cycles.device,s.cycles.max_bounces,s.cycles.diffuse_bounces,s.cycles.glossy_bounces,s.cycles.transmission_bounces,s.render.resolution_x,s.render.resolution_y,s.render.threads,s.view_settings.view_transform,s.view_settings.look,s.view_settings.exposure,s.view_settings.gamma,s.cycles.use_adaptive_sampling,s.cycles.use_denoising,s.render.use_compositing,s.render.use_persistent_data,s.render.use_motion_blur,s.render.film_transparent)
 fixed=config();need(fixed==('CYCLES','CPU',6,3,3,4,640,360,1,'AgX','None',0.,1.,False,False,False,False,False,False),'historical source exact render profile')
 def guard(samples,seed):
  need(base.digest(native)==fp and rig_signature()==frozenRig and len([o for o in s.objects if o.type=='MESH'])==len(meshes),'geometry/material/light exact')
  need((tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)==camfp and (tuple(bg.inputs[0].default_value),bg.inputs[1].default_value)==world,'camera/world exact')
  need(config()==fixed and (s.cycles.samples,s.cycles.seed)==(samples,seed),'sample only fixed profile')
 r['samplingOnly']={'historicalA0':[32,17],'B-preview':[64,17],'A1-control':[32,17],'optionalIndependentPair':{'A32':[32,18],'B64':[64,18]},'historicalA0PNG':q.HISTPNG,'historicalA0RGB':q.HISTRGB,'capabilityHoldSHA':CAPSHA,'noFilter':True,'noQualityAdmission':True,'sourceScope':'current1255 actual private raw source, independent corrected import audit retained'}
 # Source masks recorded before output; diagnostic image capture is separate from mask eligibility and noise/edge admission.
 rot=cam.rotation_quaternion;from mathutils import Vector
 f=rot@Vector((0,0,-1));right=rot@Vector((1,0,0));up=rot@Vector((0,1,0));eye=cam.location;hf=18/camd.lens;vf=hf*9/16;mask={}
 for name,p in q.ROIS.items():
  x0,y0,x1,y1=p['box'];counts={}
  for y in range(y0+2,y1-2,4):
   for x in range(x0+2,x1-2,4):
    d=(f+right*((x+.5)/320-1)*hf+up*(1-(y+.5)/180)*vf).normalized();hit=actual_ray(tree,eye,d);owner=hit['owner']if hit else 'none';counts[owner]=counts.get(owner,0)+1
  total=sum(counts.values());matched=sum(n for owner,n in counts.items()if any(k in owner for k in p['owners']));need(total>0,'fixed owner sampling')
  mask[name]={**p,'actualFirstHitCounts':counts,'matched':matched,'total':total,'pass':bool(matched>=.70*total and (p['kind']!='edge'or len(counts)>=2))}
 r['samplingSourceMasks']=mask;r['maskAdmission']=all(z['pass']for z in mask.values());save(rp,r)
 def render(id,samples,seed):
  s.cycles.samples=samples;s.cycles.seed=seed;guard(samples,seed);p=a.out/(id+'.png');need(not p.exists(),'fresh raw image');s.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-start;guard(samples,seed);b=q.png(p)
  r['frames'].append({'id':id,'file':p.name,'bytes':p.stat().st_size,'sha256':H(p.read_bytes()),'decodedRGBSHA':H(b),'secondsObserved':dt});save(rp,r);return b
 B=render('B64-raw-seed17-preview',64,17);need(H(B)!=q.HISTRGB,'sample-only actual image not identical')
 # User can see B immediately; formal noise / site / material quality not admitted.
 r['samplingPreviewCaptured']=True;save(rp,r)
 A1=render('A1-32-raw-seed17',32,17);need(H(A1)==q.HISTRGB,'fresh restored A1 exact historical A0 RGB')
 r['A0A1DecodedExact']=True;r['terminal']='YORU_NATIVE_S64_PREVIEW_CONTROL_PASS_NO_NOISE_ADMISSION';save(rp,r)
