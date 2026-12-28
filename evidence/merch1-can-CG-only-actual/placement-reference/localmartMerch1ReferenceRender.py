"""MERCH1 fixed new refrigeration V2 A0/B/A1 only. Execute only after strict actual import receipt PASS and explicit CPU grant."""
import bpy,sys,pathlib,json,hashlib,statistics,math,time,importlib.util,os
from mathutils import Vector
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
DRIVER='8d23e5a8f1e9499dec1dc7b5064b31e04a8d3f39ff17adacca1e288339aeed14'
LEDGER='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
XFX_RENDER='b8cd4aac8ddf932bff3587b4d8aca8895ca7282f936e3eb004eeba1864a325d3'
SCOPE='CG-only scene import and actual Blender role-ray/visibility audit; no actual render, native placement, inventory, price, support/cooling or lighting admission.'
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):b=p.read_bytes();need(H(b)==h,'exact SHA '+str(p));return b
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def atomic(p,r):
 t=p.with_suffix('.tmp')
 with t.open('xb')as f:f.write((json.dumps(r,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode());f.flush();os.fsync(f.fileno())
 os.replace(t,p)
def maxdiff(A,B,x,y):
 i=(y*640+x)*3;return max(abs(a-b)for a,b in zip(A[i:i+3],B[i:i+3]))
def Y(p):return .2126*p[0]+.7152*p[1]+.0722*p[2]
def main():
 # Driver argument must be explicit and exact before parser reuse; no untrusted execution.
 argv=sys.argv[sys.argv.index('--')+1:];i=argv.index('--driver');driver=P(argv[i+1]);d=mod('merch_import',driver,DRIVER)
 p=d.parser();p.add_argument('--driver',required=True,type=P);p.add_argument('--merchActualReceipt',required=True,type=P);p.add_argument('--merchActualSha',required=True);p.add_argument('--ledger',required=True,type=P)
 a=p.parse_args(argv);need(not a.out.exists(),'fresh output');a.out.mkdir(parents=True)
 r=dict(terminal='HOLD',scope='New fixed refrigeration V2 actual A0/B/A1 geometry actor visibility only; same XFX12 B lights, no source/native/physical/stock/price/support/cooling/adoption claim.',frames=[],wholeVisual='HOLD_PENDING_INDEPENDENT_REVIEW',rendererAdmission=False)
 try:
  st=json.loads(read(a.merchActualReceipt,a.merchActualSha));need(st['terminal']=='PASS_LOCALMART_MERCH1_ACTOR_IMPORT_AND_REFRIGERATION_CAMERA_REFERENCE_ONLY','actual import PASS')
  proof=dict(terminal='HOLD',scope=SCOPE);scene,source,xfx,actors,base,refs,prior,shot,lr,lights,proxies,cam,proof=d.load_scene(a,proof);proof['terminal']=st['terminal'];need(proof==st,'fresh actual complete import receipt byte semantic exact')
  xr=mod('xfx_reference',a.xfxRender,XFX_RENDER);ledger=mod('png_ledger',a.ledger,LEDGER)
  old=source+xfx;pre,pr,_=d.make_tree(old,base);post,po,_=d.make_tree(old+actors,base,actors)
  eye=base.xyz(shot['eyeMm']);target=base.xyz(shot['targetMm']);f=(target-eye).normalized();right=f.cross(Vector((0,0,1))).normalized();up=right.cross(f).normalized();h=36/(2*28);v=h*360/640
  centers=[(50,10),(600,20),(15,345),(120,180),(510,180),(500,330)];control=[]
  for cx,cy in centers:
   samples=[]
   for y in range(cy-2,cy+3):
    for x in range(cx-2,cx+3):
     direction=f+right*((x+.5)/320-1)*h+up*(1-(y+.5)/180)*v
     a0=d.actual_hit(pre,pr,base,eye,direction);b=d.actual_hit(post,po,base,eye,direction)
     need(a0 is not None and b is not None and a0['role']==b['role'] and max(abs(x-y)for x,y in zip(a0['pointMmFL'],b['pointMmFL']))<=.02 and abs(a0['distanceMm']-b['distanceMm'])<=.02,'fixed non-target control ray '+str((x,y)))
     samples.append({'pixelXY':[x,y],'sourceRole':a0['role'],'pointMmFL':a0['pointMmFL']})
   control.append({'pixelCenterXY':[cx,cy],'samples':samples})
  r['fixedControls']=control;r['actualImportSHA']=a.merchActualSha;r['fixedActorDirectMasks']=st['canDirectFirstHitMasks'];r['lightingSourceReceiptSHA']=d.XFX_LIGHT
  r['thresholds']=dict(minActorDirectPixels=30,minFractionChangedAt8=.6,minMedianMaxDeltaDN=10,maxControlMedianMaxDeltaDN=3,maxGlobalMedianYDeltaDN=3,maxNewNearWhiteFraction=.01)
  need(all(x['count']>=30 for x in r['fixedActorDirectMasks']),'predeclared visibility count')
  def lightrows():return [xr.lightrow(o)for o in lights]
  def prows():return [{'id':o['cgReferenceId'],'posM':d.v(o.location),'rotationRad':d.v(o.rotation_euler),'shape':o.data.shape,'sizeM':[float(o.data.size),float(o.data.size_y)],'energyIllustrativeW':float(o.data.energy),'linearColor':d.v(o.data.color)}for o in proxies]
  # Check source hashes directly, no file mutation. All remaining settings were established in exact driver.
  def unchanged(hidden,digest):
   need(base.digest(source)==st['sourceFingerprint'] and base.digest(xfx)==st['xfxFingerprint'] and d.extra_fingerprint(old)==st['sourceSupplementalFingerprint'],'original source/XFX unchanged')
   need(d.extra_fingerprint(actors)==st['actorSupplementalFingerprint'] and base.digest(actors)==digest and all(o.hide_render==hidden for o in actors),'actor visibility only')
   need(lightrows()==st['oldLights'] and prows()==st['referenceLights'],'unchanged light source')
   need(d.v(cam.matrix_world.translation)==st['actualCamera']['locationM'] and d.v(cam.rotation_quaternion)==st['actualCamera']['quaternionWXYZ'] and cam.data.lens==28,'fixed new camera')
   need(len([o for o in scene.objects if o.type=='MESH'])==1020 and len([o for o in scene.objects if o.type=='LIGHT'])==15 and len([o for o in scene.objects if o.type=='CAMERA'])==1,'exact scene roster')
   need(H(a.raw.read_bytes())=='474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283' and H(a.can.read_bytes())==d.CAN and H(a.merchManifest.read_bytes())==d.MANIFEST,'actual input files unchanged')
   bg=scene.world.node_tree.nodes['Background'];need(tuple(bg.inputs[0].default_value)==(0.6499999761581421,0.6499999761581421,0.6499999761581421,1.0) and abs(float(bg.inputs[1].default_value)-.45)<=1e-7,'world unchanged')
   need(scene.cycles.samples==32 and scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.resolution_x==640 and scene.render.resolution_y==360 and scene.render.threads==1,'fixed renderer')
  # Fingerprint hidden state only after actual import verified visible-state original.
  visible=st['actorFingerprint'];need(base.digest(actors)==visible,'visible actor exact')
  for o in actors:o.hide_render=True
  hidden=base.digest(actors);unchanged(True,hidden)
  atomic(a.out/'receipt.json',r)
  def frame(arm,hide,fp):
   for o in actors:o.hide_render=hide
   unchanged(hide,fp);path=a.out/(arm+'.png');need(not path.exists(),'fresh PNG');scene.render.filepath=str(path);t=time.monotonic();bpy.ops.render.render(write_still=True)
   b=path.read_bytes();png=ledger.png_structure(b,640,360);rgb=xr.decode_rgb(b);unchanged(hide,fp)
   r['frames'].append(dict(arm=arm,merchVisible=not hide,png=png,decodedRgbSha=H(rgb),elapsedSeconds=time.monotonic()-t));atomic(a.out/'receipt.json',r);return rgb
  A=frame('A0-no-merch',True,hidden);B=frame('B-eight-neutral-cans',False,visible)
  rows=[]
  for m in st['canDirectFirstHitMasks']:
   vals=[maxdiff(A,B,x,y)for x,y in m['firstHitPixels']];frac=sum(v>=8 for v in vals)/len(vals);med=statistics.median(vals)
   rows.append(dict(actorId=m['actorId'],pixels=len(vals),fractionChangedAt8=frac,medianMaxRGBDeltaDN=med,passLocal=frac>=.6 and med>=10))
  controls=[]
  for c in control:
   vals=[maxdiff(A,B,*q['pixelXY'])for q in c['samples']];med=statistics.median(vals);controls.append(dict(center=c['pixelCenterXY'],medianMaxRGBDeltaDN=med,passLocal=med<=3))
  globalDelta=abs(statistics.median(Y(B[i:i+3])for i in range(0,len(B),3))-statistics.median(Y(A[i:i+3])for i in range(0,len(A),3)))
  whitenew=sum(all(v>=245 for v in B[i:i+3])and not all(v>=245 for v in A[i:i+3])for i in range(0,len(B),3))/(640*360)
  r['localAudit']=dict(actors=rows,controls=controls,globalMedianYAbsDeltaDN=globalDelta,newNearWhiteFraction=whitenew,allLocalPass=all(a['passLocal']for a in rows+controls)and globalDelta<=3 and whitenew<=.01)
  atomic(a.out/'receipt.json',r)
  # Always first genuine local HOLD stops before additional heavy render; never alter thresholds.
  need(r['localAudit']['allLocalPass'],'fixed actor visibility and non-target controls HOLD')
  A1=frame('A1-no-merch-restored',True,hidden);need(A1==A,'A0/A1 decoded RGB exact')
  r['a0a1DecodedRgbExact']=True;r['terminal']='PASS_LOCAL_MERCH1_ACTOR_VISIBILITY_ONLY_WHOLE_VISUAL_HOLD'
 except Exception as e:r['error']=str(e)
 atomic(a.out/'receipt.json',r);print(r['terminal'],r.get('error'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
