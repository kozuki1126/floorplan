"""Root-only separate detail insert actual. Imports exact historical BREAD1 scene; not overview requalification."""
from pathlib import Path as P
import ast,hashlib
D=P('/tmp/mugi-checkout-pos-reference-v1')
oldsrc=(D/'render-mugi-pos.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(oldsrc)).encode()+b'\0'+oldsrc).hexdigest()=='4fe9c4833cde5d660b7615204e0fe0421bfdc561'
s=oldsrc.decode();needle="args=sys.argv[sys.argv.index('--')+1:]";assert s.count(needle)==1
exec(compile(s.split(needle)[0],str(D/'render-mugi-pos.py'),'exec'))
def gh(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
for name,h in [('TWO-SHOT-DETAIL-PREREG.md','bd31cb61dbeb9a9fdac41e76afc333f0ac95f499'),('two-shot-detail-source.json','91b16d9796dc9438583663dea239f40b0e79589e'),('two-shot-detail-source-masks.npz','f3b8914f2261f8c549b07d536ddb77c3fa48a2a2'),('new-checkout-focus-raster.json','bf49085dc46f90d86efd49ec81d872e30582dfe6'),('new-checkout-focus-raster-masks.npz','48e6d3b0dcde13ba033e83b05d02158668b0866c')]:assert gh(D/name)==h
detail=json.loads((D/'two-shot-detail-source.json').read_bytes());assert detail['terminal']=='PASS_TWO_SHOT_DETAIL_SOURCE_ONLY' and all(detail['gates'].values())
ov=json.loads((D/'new-checkout-focus-raster.json').read_bytes());assert ov['terminal']=='HOLD_NEW_CHECKOUT_FOCUS_SOURCE_SCREEN' and not ov['gates']['cashRetain95'];assert detail['referencePoseWorld']==[2.55,-4.7,.9]
sourceExpected=np.load(D/'two-shot-detail-source-masks.npz',allow_pickle=False)
cameraNew={'eyePlan':[7.2,12.1,1.62],'aimPlan':[7.35,11.1,1.12],'eyeWorld':[2.4,-5.7,1.62],'aimWorld':[2.55,-4.7,1.12],'lensMm':24,'sensorMm':36}
def owner_detail(o):
 if o is None:return 'world'
 if o.name=='Shell_Floor':return 'Shell_Floor'
 v=anc(o,'facadeElementId')
 if v is not None:return str(v)
 a=owner(o);return o.name if a=='__anonymous_architecture__'else a
def actual_support_overlap(scene,bv,os,device):
 oo,mm,me,db,do,dt=device;support=[]
 for x in (-.1795,0,.1795):
  for y in (-.14,0,.14):
   e=POSE+Vector((x,y,.65));h=bv.ray_cast(e,Vector((0,0,-1)),2)
   assert h[2] is not None and owner(os[h[2]])==CASH and abs(h[0].z-.9)<2e-5
   support.append({'point':list(h[0]),'owner':owner(os[h[2]]),'object':os[h[2]].name,'distanceM':h[3]})
 sb,so,st=mesh_bvh([o for o in scene.objects if o.type=='MESH' and o.as_pointer()not in DEVICE_POINTERS]);a,b=dt.min((0,1)),dt.max((0,1));volume=np.all(np.minimum(st.max(1),b)-np.maximum(st.min(1),a)>1e-6,axis=1);assert not volume.any()
 overlaps=sb.overlap(db);bad=[]
 for i,j in overlaps:
  if owner(so[i])!=CASH or max(abs(st[i,:,2]-.9))>2e-5 or abs(min(dt[j,:,2])-.9)>2e-5 or min(dt[j,:,2])<.9-2e-5:bad.append((i,j,owner_detail(so[i])))
 assert not bad,bad[:20]
 return support,len(overlaps)
def actual_detail(scene,bv,os,props,rows,dev):
 support,overlap=actual_support_overlap(scene,bv,os,dev);oo,mm,me,db,do,dt=dev;pb,po,pt=mesh_bvh(props);pi={o.as_pointer():i for i,o in enumerate(props)}
 # Actual route source collision includes native, exact old 32 breads and exact device.
 full,fo,ft=mesh_bvh([o for o in scene.objects if o.type=='MESH']);start=Vector((-3.6,-5.7,0));end=Vector((2.4,-5.7,0));count=int(math.ceil((end-start).length/.18))+1;body=[]
 for alpha in np.linspace(0,1,count):
  e=start.lerp(end,float(alpha))
  for fl in (.30,.80,1.20,1.62,1.80):
   h=full.find_nearest(Vector((e.x,e.y,fl)));body.append(float(h[3])if h[0]is not None else 0.)
 near=[]
 for d in [F,*[(F+sx*RT*TAN+sy*UP*TAN*Ht/W).normalized()for sx in(-1,1)for sy in(-1,1)]]:near.append(full.ray_cast(EYE,d,.35)[0]is None)
 # New perspective actual device envelope frame margin, source raw identity pinned.
 pr=[]
 for p0 in dt.reshape(-1,3):
  v=Vector(p0)-EYE;dep=v.dot(F);assert dep>.05;pr.append(((1+v.dot(RT)/(dep*TAN))*W/2,(1-v.dot(UP)/(dep*TAN*Ht/W))*Ht/2))
 pr=np.array(pr);bounds=[pr.min(0).tolist(),pr.max(0).tolist()];margin=min(bounds[0][0],bounds[0][1],W-bounds[1][0],Ht-bounds[1][1])
 shape=(Ht,W);native=np.full(shape,-1,dtype=np.int16);bread=native.copy();p=np.zeros(shape,bool);screen=p.copy();glass=p.copy();cash=p.copy();floor=p.copy();plane=p.copy();front=p.copy();back=p.copy();left=p.copy();right=p.copy();low=p.copy();protected=p.copy();intercept=collections.Counter()
 names=sorted(set(owner_detail(o)for o in os)|{'world'});ids={k:i for i,k in enumerate(names)}
 for y in range(Ht):
  for x in range(W):
   di=ray_dir(x,y);q=bv.ray_cast(EYE,di,100);z=pb.ray_cast(EYE,di,100);d=db.ray_cast(EYE,di,100)
   src=None if q[2]is None else os[q[2]];prior=owner_detail(src);native[y,x]=ids[prior];cash[y,x]=prior==CASH;floor[y,x]=prior=='Shell_Floor';glass[y,x]=prior.endswith('glazing:vision-glass')or('glass'in prior.lower() and prior.startswith('opening-'))
   protected[y,x]=glass[y,x] or(prior.startswith(('fixture-','opening-'))and prior!=CASH)
   if q[0]is not None and prior==CASH:
    a,b,h=q[0];plane[y,x]=abs(h-.9)<=2e-5 and 2.2722-2e-5<=a<=3.4278+2e-5 and -4.9-2e-5<=b<=-4.5+2e-5
    if plane[y,x]:front[y,x]=-4.9-2e-5<=b<=-4.84+2e-5;back[y,x]=-4.56-2e-5<=b<=-4.5+2e-5;left[y,x]=2.2722-2e-5<=a<=2.3705+2e-5;right[y,x]=2.7295-2e-5<=a<=3.4278+2e-5
   if z[2]is not None and(q[2]is None or z[3]<q[3]-1e-6):bread[y,x]=pi[po[z[2]].as_pointer()]
   if d[2]is not None and(q[2]is None or d[3]<q[3]-1e-6) and(z[2]is None or d[3]<z[3]-1e-6):
    p[y,x]=True;screen[y,x]=is_screen(do[d[2]]);low[y,x]=.9-2e-5<=d[0].z<=.92+2e-5;intercept[prior]+=1
 remain=plane&~p;front&=~p;back&=~p;left&=~p;right&=~p
 pad=np.pad(remain,2,constant_values=False);nn=np.zeros_like(remain)
 for dx in range(5):
  for dy in range(5):nn|=pad[dy:dy+Ht,dx:dx+W]
 contact=low&nn;cy,cx=np.where(contact);oldbread=bread>=0
 vals={'devicePixels':int(p.sum()),'screenPixels':int(screen.sum()),'staffFL900Before':int(plane.sum()),'staffFL900Retained':int(remain.sum()),'staffFrontMarginPixels':int(front.sum()),'staffBackMarginPixels':int(back.sum()),'staffLeftMarginPixels':int(left.sum()),'staffRightMarginPixels':int(right.sum()),'deviceBase0to20mmPixels':int(low.sum()),'baseDeviceWithin2pxOfVisibleFL900':int(contact.sum()),'contactXSpanPx':int(cx.max()-cx.min()+1)if len(cx)else 0,'contactYSpanPx':int(cy.max()-cy.min()+1)if len(cy)else 0,'cashWholeRetainedPct':100*float(1-(p&cash).sum()/cash.sum()),'floorBackdropInterceptPixels':int((p&floor).sum()),'floorBackdropInterceptPct':100*float((p&floor).sum()/floor.sum()),'glazingIntercept':int((p&glass).sum()),'otherOwnerIntercept':int((p&~(cash|floor)).sum()),'oldBreadInterception':int((p&oldbread).sum()),'oldBreadVisiblePixels':int(oldbread.sum()),'protectedOwnerControlPixels':int(protected.sum()),'floorControlPixels':int((floor&~p).sum()),'support9':support,'coplanarContactPairs':overlap,'routeProbeCount':len(body),'routeActualMinM':min(body),'nearFive':near,'deviceProjectionBoundsPx':bounds,'deviceFrameMarginPx':margin,'exactPriorOwners':dict(intercept)}
 gates={'deviceMin2400':vals['devicePixels']>=2400,'screenMin800':vals['screenPixels']>=800,'staffMainMin2000':vals['staffFL900Retained']>=2000,'staffFrontMin100':vals['staffFrontMarginPixels']>=100,'staffOneSideMin100':max(vals['staffLeftMarginPixels'],vals['staffRightMarginPixels'])>=100,'baseContactMin20':vals['baseDeviceWithin2pxOfVisibleFL900']>=20,'baseContactSpan12':vals['contactXSpanPx']>=12,'otherOwnersZero':vals['glazingIntercept']==vals['otherOwnerIntercept']==vals['oldBreadInterception']==0,'cameraSourceRouteAndFrame':len(body)==175 and min(body)>=.23 and all(near)and margin>=12}
 masks={'device':p,'screen':screen,'staffPlane':plane,'staffPlaneRetained':remain,'staffFront':front,'staffBack':back,'staffLeft':left,'staffRight':right,'baseLow':low,'projectedContact':contact}
 diffs={k:int((m!=sourceExpected[k]).sum())for k,m in masks.items()}
 # Source prediction is diagnostic, actual independently measured gates are the authority; retain exact differences.
 masks.update(native=native,bread=bread,glass=glass,cash=cash,floor=floor,protected=protected,roles=np.asarray(names))
 assert set(intercept)<={CASH,'Shell_Floor'} and vals['protectedOwnerControlPixels']>=100 and vals['floorControlPixels']>=100
 return vals,gates,diffs,masks
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in ['static','render'];mode=args[0];out=D/('detail-actual-'+mode);assert not out.exists();out.mkdir()
rec={'terminal':'HOLD_MUGI_TWO_SHOT_DETAIL_'+mode.upper(),'scope':'Separate hard-cut hypothetical POS/detail insert paired with unchanged original BREAD1 B actual wide. Prior overview cash retention HOLD intact. No physical/native/stock/price/operation/video/whole visual approval.','sourceRawSHA':PIN[A],'nativeSHA':PIN[N],'sidecarSHA':PIN[SIDE],'sourceDetailProofSHA':H(D/'two-shot-detail-source.json'),'historicalWideSHA':H(OLD/'B.png'),'camera':cameraNew,'frames':[]}
try:
 scene,meta=load('A0');assert meta==old['sourceMeta'];setup(scene);bpy.context.view_layer.update()
 bv,os=source_bvh(scene);C,props,rows=prop.build(scene,bv,os,anc);assert rows==old['sourceMasks']['rows']
 EYE=Vector(cameraNew['eyeWorld']);AIM=Vector(cameraNew['aimWorld']);F=(AIM-EYE).normalized();RT=F.cross(Vector((0,0,1))).normalized();UP=RT.cross(F).normalized()
 scene.camera.location=EYE;scene.camera.rotation_euler=(AIM-EYE).to_track_quat('-Z','Y').to_euler();bpy.context.view_layer.update()
 snap0=snapshot(scene);geom0=geomfp(scene)
 def guard():
  bpy.context.view_layer.update();assert snapshot(scene)==snap0 and geomfp(scene)==geom0
 dev=add_device(scene);guard();v,g,diff,masks=actual_detail(scene,bv,os,props,rows,dev);guard();np.savez_compressed(out/'masks.npz',**masks)
 rec.update(sourceMeta=meta,actualDetailValues=v,actualDetailGates=g,sourcePredictionMaskPixelDiffs=diff,maskSHA=H(out/'masks.npz'),oldSourceAndBreadGeometrySHA=geom0);write(out/'receipt.json',rec);assert all(g.values()),('DETAIL_STATIC_HOLD',g)
 remove_device(dev);guard()
 if mode=='static':
  checkpins();rec['terminal']='PASS_MUGI_TWO_SHOT_DETAIL_ACTUAL_STATIC_ONLY';write(out/'receipt.json',rec)
 else:
  prior=json.loads((D/'detail-actual-static/receipt.json').read_bytes());assert prior['terminal']=='PASS_MUGI_TWO_SHOT_DETAIL_ACTUAL_STATIC_ONLY' and prior['actualDetailValues']==v and prior['actualDetailGates']==g and prior['oldSourceAndBreadGeometrySHA']==geom0;z=np.load(D/'detail-actual-static/masks.npz',allow_pickle=False);assert all(np.array_equal(z[k],x)for k,x in masks.items())
  mem();a=capture(scene,'A0',guard,rec,out);mem();dev=add_device(scene);guard();b=capture(scene,'B',guard,rec,out);remove_device(dev);guard();mem();a1=capture(scene,'A1',guard,rec,out);assert np.array_equal(a,a1);checkpins();rec['terminal']='CAPTURED_MUGI_TWO_SHOT_DETAIL_TRIAD_PENDING_INDEPENDENT';write(out/'receipt.json',rec)
except Exception as e:
 rec['error']=repr(e);rec['traceback']=traceback.format_exc();write(out/'receipt.json',rec)
print(rec['terminal'],flush=True);sys.exit(0 if rec['terminal'].startswith(('PASS','CAPTURED'))else 2)
