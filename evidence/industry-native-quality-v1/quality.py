"""Fixed YORU pilot. Native Cycles OIDN only when local compilation explicitly supports it."""
import bpy,_cycles,hashlib,json,struct,zlib,time,numpy as np
from pathlib import Path
from mathutils import Vector
H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,msg):
 if not v:raise ValueError(msg)
HIST='/tmp/yoru-industry-interior-stills-v1/YORU-customer-interior.png'
HISTPNG='eab7b3b6662565cfb00eb0f170a72dcbed82579bf253269d7b066f50ed61738f'
HISTRGB='12e92e15594e3226896cd640dc2c4c1011d838700a04f4947f5a67d8160d4300'
FP='ac378e46d980fcd6f18669ed293490a4551edc7eafec28ddfa072595f3ba29e3'
CAP=Path('/tmp/industry-native-quality-v1-capability.json')
ROIS={
 'ceiling':{'box':[235,18,355,56],'kind':'flat','owners':['ceiling-fictional-ramen-yoru-main-reference-v1']},
 'partition':{'box':[84,96,160,176],'kind':'flat','owners':['厨房_kitchen_FrontLeftPartition']},
 'portal-edge':{'box':[190,81,211,180],'kind':'edge','owners':['厨房_kitchen_FrontLeftPartition','Wall_Back_Cell_']},
 'stool-edge':{'box':[194,192,233,275],'kind':'edge','owners':['fixture-fictional-ramen-yoru-stool2','Shell_Floor']},
 'window-edge':{'box':[574,112,608,213],'kind':'edge','owners':['Wall_Right_Cell_','Window','window','glazing:vision-glass']},
 'floor-tile':{'box':[326,270,420,336],'kind':'detail','owners':['Shell_Floor']},
 # Bright narrow window is an optical/highlight proxy, not calibrated glass or source-specular pass proof.
 'window-bright':{'box':[591,132,600,185],'kind':'highlight','owners':['Window','window','glazing:vision-glass','Wall_Right_Cell_']}}
def png(p):
 raw=p.read_bytes();need(raw[:8]==b'\x89PNG\r\n\x1a\n','PNG magic');o=8;data=[];w=h=0
 while o<len(raw):
  n,tag=struct.unpack_from('>I4s',raw,o);q=raw[o+8:o+8+n];need(zlib.crc32(tag+q)&0xffffffff==struct.unpack_from('>I',raw,o+8+n)[0],'PNG CRC');o+=12+n
  if tag==b'IHDR':w,h,depth,ct,c,f,inter=struct.unpack('>IIBBBBB',q);need((w,h,depth,ct,c,f,inter)==(640,360,8,2,0,0,0),'exact RGB dimensions')
  if tag==b'IDAT':data.append(q)
  if tag==b'IEND':break
 d=zlib.decompress(b''.join(data));need(len(d)==h*(w*3+1),'scanline bytes');last=bytearray(w*3);out=bytearray()
 for y in range(h):
  row=bytearray(d[y*(w*3+1)+1:(y+1)*(w*3+1)]);f=d[y*(w*3+1)]
  for x in range(w*3):
   a=row[x-3]if x>=3 else 0;b=last[x];c=last[x-3]if x>=3 else 0
   if f==0:v=0
   elif f==1:v=a
   elif f==2:v=b
   elif f==3:v=(a+b)//2
   elif f==4:
    t=a+b-c;pa,pb,pc=abs(t-a),abs(t-b),abs(t-c);v=a if pa<=pb and pa<=pc else b if pb<=pc else c
   else:raise ValueError('PNG filter')
   row[x]=(row[x]+v)&255
  out.extend(row);last=row
 return bytes(out)
def capability(expected_sha):
 raw=CAP.read_bytes();need(H(raw)==expected_sha,'exact actual capability receipt');r=json.loads(raw);need(r['terminal']=='PASS_NATIVE_CYCLES_OIDN_CAPABILITY_ONLY' and r['cyclesWithOpenImageDenoise'] is True and _cycles.with_openimagedenoise is True,'compiled native CPU OIDN required')
 return r
def run(*,a,r,rp,save,scene,cam,camd,shots,rig_signature,frozenRig,base,native,fp,meshes,tree,actual_ray,cap_sha):
 capability(cap_sha);s=scene;vl=bpy.context.view_layer
 need(fp==FP and base.digest(native)==FP and len(shots)==1,'historical exact source fingerprint and single shot')
 hist=Path(HIST);need(H(hist.read_bytes())==HISTPNG and H(png(hist))==HISTRGB,'historical PNG decoded pin')
 sh=shots[0];cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
 fixedCam=tuple(map(tuple,cam.matrix_world));fixedLens=camd.lens;fixedSettings=(s.cycles.max_bounces,s.cycles.diffuse_bounces,s.cycles.glossy_bounces,s.cycles.transmission_bounces,s.render.resolution_x,s.render.resolution_y,s.render.threads,s.view_settings.view_transform,s.view_settings.exposure,s.view_settings.gamma,s.cycles.use_adaptive_sampling)
 need(fixedSettings==(6,3,3,4,640,360,1,'AgX',0.0,1.0,False),'exact historical renderer settings')
 q=cam.rotation_quaternion;f=q@Vector((0,0,-1));right=q@Vector((1,0,0));up=q@Vector((0,1,0));eye=cam.location;hf=18/fixedLens;vf=hf*9/16
 mask={};eligible=True
 for name,p in ROIS.items():
  x0,y0,x1,y1=p['box'];counts={}
  for y in range(y0+2,y1-2,4):
   for x in range(x0+2,x1-2,4):
    d=(f+right*((x+.5)/320-1)*hf+up*(1-(y+.5)/180)*vf).normalized();hit=actual_ray(tree,eye,d)
    owner=hit['owner']if hit else 'none';counts[owner]=counts.get(owner,0)+1
  matched=sum(n for owner,n in counts.items()if any(k in owner for k in p['owners']));total=sum(counts.values());need(total>0,'nonempty fixed ROI')
  # Formal scope: at least 70% exact stated source owner samples, edge requires mixed actual first-hit owner set, not inferred specular.
  ok=matched>=.70*total and (p['kind']!='edge'or len(counts)>=2)
  mask[name]={**p,'actualFirstHitCounts':counts,'matched':matched,'total':total,'pass':bool(ok)};eligible=eligible and ok
 r['qualitySourceMask']=mask;r['qualityProfile']={'A0':[32,17],'B':[32,17],'A1':[32,17],'R64':[64,37],'rawHistoryPNG':HISTPNG,'rawHistoryRGB':HISTRGB,'denoiser':'OPENIMAGEDENOISE','guides':'RGB_ALBEDO_NORMAL','quality':'HIGH','prefilter':'ACCURATE','device':'CPU'};save(rp,r);need(eligible,'fixed pre-render source ROI eligibility')
 def guard(samples,seed,denoise):
  need(base.digest(native)==FP and rig_signature()==frozenRig and len([o for o in s.objects if o.type=='MESH'])==len(meshes)and tuple(map(tuple,cam.matrix_world))==fixedCam and camd.lens==fixedLens,'source/rig/camera immutable')
  need((s.cycles.max_bounces,s.cycles.diffuse_bounces,s.cycles.glossy_bounces,s.cycles.transmission_bounces,s.render.resolution_x,s.render.resolution_y,s.render.threads,s.view_settings.view_transform,s.view_settings.exposure,s.view_settings.gamma,s.cycles.use_adaptive_sampling)==fixedSettings and (s.cycles.samples,s.cycles.seed,s.cycles.use_denoising)==(samples,seed,denoise),'profile exact')
 def record(id,p,dt):
  b=png(p);r['frames'].append({'id':id,'file':p.name,'bytes':p.stat().st_size,'sha256':H(p.read_bytes()),'decodedRGBSHA':H(b),'secondsObserved':dt});save(rp,r);return b
 def render(id,samples,seed,denoise):
  s.cycles.samples=samples;s.cycles.seed=seed;s.cycles.use_denoising=denoise;guard(samples,seed,denoise);p=a.out/(id+'.png');need(not p.exists(),'fresh arm');s.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-start;guard(samples,seed,denoise);return record(id,p,dt)
 A=render('A0-raw',32,17,False);need(H(A)==HISTRGB,'fresh A0 exact historical decoded RGB')
 s.cycles.denoiser='OPENIMAGEDENOISE';s.cycles.denoising_use_gpu=False;s.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL';s.cycles.denoising_quality='HIGH';s.cycles.denoising_prefilter='ACCURATE';s.cycles.use_denoising=True;vl.cycles.denoising_store_passes=True;s.use_nodes=True;s.render.use_compositing=True
 if hasattr(s.render,'compositor_device'):s.render.compositor_device='CPU'
 nt=s.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');rl.layer=vl.name
 for k in ['Image','Noisy Image','Denoising Normal','Denoising Albedo']:need(k in rl.outputs and rl.outputs[k].enabled,'native actual pass socket '+k)
 cp=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],cp.inputs['Image'])
 for socket,name,fmt in [('Noisy Image','B-same-sample-noisy','PNG'),('Noisy Image','B-beauty-linear','OPEN_EXR'),('Denoising Normal','B-normal','OPEN_EXR'),('Denoising Albedo','B-albedo','OPEN_EXR')]:
  n=nt.nodes.new('CompositorNodeOutputFile');n.base_path=str(a.out);n.format.file_format=fmt;n.format.color_mode='RGB';n.format.color_depth='32'if fmt=='OPEN_EXR'else'8'
  if fmt=='OPEN_EXR':n.format.exr_codec='ZIP'
  n.file_slots[0].path=name+'-';nt.links.new(rl.outputs[socket],n.inputs[0])
 need(len(nt.links)==5,'native pass graph exactly final+noisy+3 float EXRs')
 r['nativeQualityGraph']=[(l.from_node.bl_idname,l.from_socket.name,l.to_node.bl_idname,l.to_socket.name)for l in nt.links];save(rp,r)
 B=render('B-native-guided',32,17,True);frame=s.frame_current;noisy=a.out/f'B-same-sample-noisy-{frame:04d}.png';need(H(record('B-same-sample-noisy',noisy,0))==HISTRGB,'same actual sampled raw B exact A0')
 need(B!=A,'native denoiser actually changed output')
 guides=[]
 for k in ['beauty-linear','normal','albedo']:
  p=a.out/f'B-{k}-{frame:04d}.exr';v=p.read_bytes();need(v[:4]==bytes([0x76,0x2f,0x31,0x01]),'actual true EXR '+k);guides.append({'role':k,'file':p.name,'sha256':H(v),'bytes':len(v)})
 r['actualGuides']=guides;save(rp,r)
 nt.nodes.clear();s.use_nodes=False;s.render.use_compositing=False;vl.cycles.denoising_store_passes=False;s.cycles.use_denoising=False
 A1=render('A1-raw',32,17,False);need(A1==A,'fresh A1 exact A0')
 render('R64-raw',64,37,False);s.cycles.samples=32;s.cycles.seed=17;guard(32,17,False)
 r['A0A1DecodedExact']=True;r['terminal']='NATIVE_GUIDED_STILLS_CAPTURED_INDEPENDENT_AUDIT_REQUIRED';save(rp,r)
