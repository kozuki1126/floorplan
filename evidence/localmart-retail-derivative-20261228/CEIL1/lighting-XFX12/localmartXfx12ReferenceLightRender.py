#!/usr/bin/env python3
"""LOCAL MART explicit XFX12 CG OFF actors and separate analytic lights.
A0 actor OFF / B actor OFF + reference emitters / A1 actor OFF. No native editing, calibration, installation, or overall visual certification."""
import bpy,sys,pathlib,json,hashlib,math,os,struct,zlib,statistics,time,importlib.util,argparse
from mathutils import Vector
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();W=640;HH=360
IMPORT='dc943f59cffaf714fc3bfe660d0aa76a171b6fbe4b91fddf7eda423aa6645d6d'
LEDGER='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
OLDPNG='198da0ba68365da164fdc7f4649907395bff2c6feabe57e59b2b2cb030f44869'
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):b=p.read_bytes();need(H(b)==h,'exact SHA '+str(p));return b
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def vec(v):return list(map(float,v))
def atomic(p,x):
 t=p.with_suffix('.tmp')
 with t.open('xb')as f:f.write((json.dumps(x,indent=2,ensure_ascii=False,allow_nan=False)+'\n').encode());f.flush();os.fsync(f.fileno())
 os.replace(t,p)
def light(scene,n,loc,power,size,target):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1)
 o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def lightrow(o):
 return {'name':o.name,'locationM':vec(o.location),'rotationRad':vec(o.rotation_euler),'powerW':float(o.data.energy),'sizeM':float(o.data.size),'shape':o.data.shape,'colorLinear':vec(o.data.color)}

def decode_rgb(b):
 # PNG structure independently checked by pinned ledger before decoding.
 # Standard RGB8 lossless row reconstruction; no gamma transforms or filters.
 off=8;idata=[]
 while off<len(b):
  n,kind=struct.unpack_from('>I4s',b,off);p=b[off+8:off+8+n]
  if kind==b'IHDR':need(struct.unpack('>2I5B',p)==(W,HH,8,2,0,0,0),'PNG exact RGB8')
  if kind==b'IDAT':idata.append(p)
  off+=12+n
 raw=zlib.decompress(b''.join(idata));stride=W*3;need(len(raw)==HH*(stride+1),'RGB exact scanline size');out=bytearray();prev=bytearray(stride)
 for y in range(HH):
  at=y*(stride+1);f=raw[at];row=bytearray(raw[at+1:at+1+stride]);need(f<=4,'PNG filter type')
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
def color(b,x,y):return list(b[(y*W+x)*3:(y*W+x)*3+3])
def Y(p):return .2126*p[0]+.7152*p[1]+.0722*p[2]

def gain_audit(A,B,masks):
 def patch(p,x,y):
  vals=[Y(color(p,x+dx,y+dy))for dx in range(-2,3)for dy in range(-2,3)];return statistics.median(vals)
 rows=[]
 for k,m in masks['fixedGroups'].items():
  for q in m:
   if not q['eligible']:continue
   x,y=q['pixelXY'];aa=patch(A,x,y);bb=patch(B,x,y);rows.append({'group':k,'pixelXY':[x,y],'A0MedianY':aa,'BMedianY':bb,'deltaDN':bb-aa})
 threshold=masks['thresholds'];groups={k:statistics.median(q['deltaDN']for q in rows if q['group']==k)for k in masks['fixedGroups']}
 ga=statistics.median(Y(A[i:i+3])for i in range(0,len(A),3));gb=statistics.median(Y(B[i:i+3])for i in range(0,len(B),3))
 newWhite=sum(all(v>=threshold['nearWhiteRGBAllChannelsMinDN']for v in B[i:i+3]) and not all(v>=threshold['nearWhiteRGBAllChannelsMinDN']for v in A[i:i+3]) for i in range(0,len(A),3))
 frac=sum(q['deltaDN']>=10 for q in rows)/len(rows)
 gates={'chilled':groups['chilled']>=threshold['chilledMedianGainMinDN'],'gondola':groups['gondola']>=threshold['gondolaMedianGainMinDN'],'aisleFloor':groups['aisle-floor']>=threshold['aisleFloorMedianGainMinDN'],'ceiling':groups['ceiling']>=threshold['ceilingMedianGainMinDN'],'eligibleFractionGainAtLeast10':frac>=threshold['eligibleFractionGainAtLeast10'],'globalMedianGain':gb-ga>=threshold['globalMedianGainMinDN'],'newNearWhiteFraction':newWhite/(W*HH)<=threshold['maximumNewNearWhiteFraction']}
 return {'patchStatistic':'median display luma of each 5×5 patch; then group median B minus A0','rows':rows,'coverage':{k:sum(q['group']==k for q in rows)for k in groups},'groupMedianGainDN':groups,'eligibleGain10Fraction':frac,'globalMedianA0':ga,'globalMedianB':gb,'globalMedianGain':gb-ga,'newNearWhitePixels':newWhite,'newNearWhiteFraction':newWhite/(W*HH),'gates':gates,'allLocalPass':all(gates.values())}
def main():
 p=argparse.ArgumentParser()
 for n in ['raw','asset','actors','masks','prior','plan','nearest','base','out','importDriver','staticReceipt','ledger','oldPng']:p.add_argument('--'+n,type=P,required=True)
 p.add_argument('--staticSha',required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output');a.out.mkdir(parents=True)
 r={'terminal':'HOLD','scope':'actual CG actor OFF, separately controlled artistic reference lights. No native source change, no actual photometry/electrical/installation/stock validation. Whole visual quality separately reviewed.','rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False,'packageAdmission':False,'frames':[]}
 try:
  need(a.staticSha=='fab8bf1fb361b5840b8937175e97431df4b4a037c3cf7c42d641976b4ad76727','exact prior actual static receipt pin');st=json.loads(read(a.staticReceipt,a.staticSha));need(st['terminal']=='LOCALMART_XFX12_ACTUAL_OFF_IMPORT_AND_RAYS_PASS_REFERENCE_ONLY','actual static OFF gate pass')
  src=mod('actual_import',a.importDriver,IMPORT);ledger=mod('ledger',a.ledger,LEDGER)
  proof={'terminal':'HOLD','scope':st['scope']};scene,source,actors,base,refs,masks,prior,plan,proof=src.load_scene(a,proof);proof['terminal']='LOCALMART_XFX12_ACTUAL_OFF_IMPORT_AND_RAYS_PASS_REFERENCE_ONLY';need(proof==st,'fresh complete actual OFF import/ray proof exact to prior static')
  old=read(a.oldPng,OLDPNG);need(ledger.png_structure(old,W,HH)==prior['frames'][0]['png'],'historical CEIL1 B actual no actor baseline exact')
  oldrgb=decode_rgb(old)
  scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new('LM reference neutral world');scene.world.use_nodes=True
  bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  lights=[light(scene,'LM reference exterior key',(5.4,-8.16,5.67),2600,8,(0,0,1)),light(scene,'LM reference overhead fill',(-3.78,1.92,8.1),1800,9,(0,0,0)),light(scene,'LM reference rear fill',(4.32,6.72,5.4),1100,7,(0,0,1))]
  frozen=[lightrow(o)for o in lights];need(frozen==prior['settings']['lights'],'exact old neutral exterior diagnostic rig')
  d=bpy.data.cameras.new('LM fixed source camera');cam=bpy.data.objects.new('LM fixed source camera',d);scene.collection.objects.link(cam);scene.camera=cam
  d.type='PERSP';d.sensor_fit='HORIZONTAL';d.sensor_width=36.;d.sensor_height=20.25;d.clip_start=.1;d.clip_end=1000.;cam.rotation_mode='QUATERNION'
  shot=plan['shots'][0];cam.location=base.xyz(shot['eyeMm']);cam.rotation_quaternion=(base.xyz(shot['targetMm'])-cam.location).to_track_quat('-Z','Y');d.lens=shot['lensMm'];bpy.context.view_layer.update()
  h=math.degrees(2*math.atan(d.sensor_width/(2*d.lens)));v=math.degrees(2*math.atan(d.sensor_width*360/640/(2*d.lens)))
  camera={'locationM':vec(cam.matrix_world.translation),'quaternionWXYZ':vec(cam.rotation_quaternion),'hFovDeg':h,'vFovDeg':v};need(camera==prior['frames'][0]['actualCamera'],'exact historical source central pose')
  scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
  scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=scene.render.pixel_aspect_y=1
  scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False
  scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
  need(scene.view_settings.look==prior['settings']['look'],'exact old AgX look')
  r.update({'staticReceiptSha':a.staticSha,'sourceRawSha':src.RAW,'actorAssetSha':src.ASSET,'actorReceiptSha':src.ACTORS,'maskSha':src.MASKS,'settings':prior['settings'],'camera':camera,'originalNoActorImage':{'sha256':OLDPNG,'reuseOnly':True},'sourceFingerprint':st['actorImport']['sourceFingerprint'],'actorFingerprint':st['actorImport']['actorFingerprint'],'illuminationScope':'12 explicit fixed area proxies, physical fixture geometry/material remains OFF. 432 illustrative CG W not nameplate or calibrated flux.'})
  proxies=[];proxyFreeze=[]
  def proxy_row(o):
   return {'id':o['cgReferenceId'],'posM':vec(o.location),'rotationRad':vec(o.rotation_euler),'shape':o.data.shape,'sizeM':[float(o.data.size),float(o.data.size_y)],'energyIllustrativeW':float(o.data.energy),'linearColor':vec(o.data.color)}
  def unchanged():
   need(base.digest(source)==r['sourceFingerprint']and base.digest(actors)==r['actorFingerprint'] and [lightrow(o)for o in lights]==frozen,'fixed source/actor/old lights unchanged')
   need([proxy_row(o)for o in proxies]==proxyFreeze,'fixed explicit analytic proxy rig unchanged')
   need(tuple(bg.inputs[0].default_value)==(0.6499999761581421,0.6499999761581421,0.6499999761581421,1.0)and abs(float(bg.inputs[1].default_value)-.45)<=1e-7,'world unchanged')
   need(len([o for o in scene.objects if o.type=='MESH'])==1012 and len([o for o in scene.objects if o.type=='LIGHT'])==3+len(proxies),'actual mesh/light roster')
   need(vec(cam.matrix_world.translation)==camera['locationM']and vec(cam.rotation_quaternion)==camera['quaternionWXYZ'],'same camera')
  def frame(arm):
   unchanged();p=a.out/(arm+'.png');need(not p.exists(),'fresh PNG');scene.render.filepath=str(p);t=time.monotonic();bpy.ops.render.render(write_still=True)
   data=p.read_bytes();png=ledger.png_structure(data,W,HH);rgb=decode_rgb(data);unchanged()
   r['frames'].append({'arm':arm,'sourceActorsOff':True,'referenceLightCount':len(proxies),'referenceLights':[proxy_row(z)for z in proxies],'png':png,'decodedRgbSha':H(rgb),'elapsedSeconds':time.monotonic()-t});atomic(a.out/'receipt.json',r);return rgb
  atomic(a.out/'receipt.json',r);A=frame('A0-OFF-actors')
  r['offActorVsHistoricalNoActor']={'historicalImageReuse':True,'differentRGBPixels':sum(A[i:i+3]!=oldrgb[i:i+3]for i in range(0,len(A),3)),'scope':'geometry actor addition diagnostic only, no visual improvement claim'}
  for q in refs['refs']:
   t=q['analyticReference'];n='CG ONLY LM XFX12 reference '+q['id'];d0=bpy.data.lights.new(n,'AREA');d0.energy=36.;d0.shape='RECTANGLE';d0.size=1.210;d0.size_y=.076;d0.color=(1,1,1)
   o=bpy.data.objects.new(n,d0);scene.collection.objects.link(o);o.location=src.V(t['centerMmFL']);o.rotation_euler=(0,0,math.radians(t['rotationDeg']));o['cgReferenceId']=q['id'];proxies.append(o)
  need(len(proxies)==12 and all(abs(o.data.energy-36)<1e-9 for o in proxies),'exact fixed twelve analytic reference emitters')
  proxyFreeze[:]=[proxy_row(o)for o in proxies]
  B=frame('B-12-reference-lights')
  r['localAudit']=gain_audit(A,B,masks);atomic(a.out/'receipt.json',r);need(r['localAudit']['allLocalPass'],'fixed local/whole image reference brightness gates; no retry on HOLD')
  for o in list(proxies):
   dat=o.data;bpy.data.objects.remove(o,do_unlink=True);bpy.data.lights.remove(dat)
  proxies.clear();proxyFreeze.clear();A1=frame('A1-OFF-actors-restored');need(A==A1,'restored actor-OFF decoded RGB exact')
  r['a0a1DecodedRgbExact']=True;r['terminal']='LOCALMART_XFX12_REFERENCE_LIGHT_LOCAL_NUMERIC_PASS_VISUAL_REVIEW_PENDING'
 except Exception as e:r['error']=str(e)
 atomic(a.out/'receipt.json',r);print(r['terminal'],r.get('error'));return 0 if r['terminal'].endswith('VISUAL_REVIEW_PENDING')else 2
if __name__=='__main__':sys.exit(main())
