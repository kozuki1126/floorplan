"""Exact BREAD1 current source, existing QT300 unplaced reference. Root-only static or fixed triad."""
import bpy,sys,pathlib,json,hashlib,math,time,struct,zlib,ast,importlib.util,traceback,collections,re
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
D=P('/tmp/mugi-checkout-pos-reference-v1'); FOLD=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored/docs/audit-evidence/2026-12-29-mugi-bread1-source')
REC=D/'recovered-rig'; OLD=P('/tmp/mugi-bread1-current-audit')
A=P('/tmp/mugi-flow-cg/current-cg.glb'); N=P('/tmp/mugi-flow/current30.floorplan.json')
Q=P('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work/candidate-private/src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb')
SIDE=P('/workspace/scratch/ccdb7c42ce26/mugi-optional-pos-reference-1458-work/actual/optional-checkout-reference-v1.json')
SREC=SIDE.with_name('receipt.json'); INDEP=SIDE.parent.parent/'independent.json'
PIN={A:'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09', N:'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',Q:'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c',SIDE:'a961e5bf9ea431a0fbb65f13196c62af3ddca8c4034f0434b0c1b6a88a642dcb',SREC:'d6c4552c5dc190d514eb64751f5a080e002fbc757966f54ae60458584c738033',OLD/'B.png':'a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975',OLD/'receipt.json':'aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc',OLD/'source-owner-masks.npz':'e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105',REC/'source/mugi-rimg-fixed-sales-v1.py':'4d406705130af58990919d55fb27d65017afe76775d9ca159fca6dda58434899',REC/'actual/render/joined.json':'865e95747b2a80262590551b995a64cca956bd70b4a278f56a83c8cd3ccaae3a',REC/'mugi-current1255-sales-composition-actual/receipt.json':'db8a6fc00cb923aacdf36ce9e6d1c9dcd98a9ec1d7ecc3207da4a067a975ec15',REC/'mugi-current1255-sales-render-actual/receipt.json':'dadcf6c5d98782bf5a0b12c9a187c8cb1f5ced1f03c4337f2de494d161f5138d',FOLD/'actual.py':'260b054b73bad058b1c23e50310ebf79c943ec11378fa88d74190453983870d8',FOLD/'props-V2.py':'4c7610a0908b8c19acb36e8ccc582d0af06e89c9dd3d6c41c113e13baa53fab9',FOLD/'static-V2-receipt.json':'2e74d78c9ab4d7d85f1943eced41d361df5e0a07134a98be975136b620d3d475'}
def checkpins():
 for p,h in PIN.items():assert H(p)==h,(p,H(p),h)
 assert H('/usr/bin/blender')=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
def mem():
 available=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert available>=4500000,('HOLD_MEMORY',available);return available
checkpins();mem()
old=json.loads((OLD/'receipt.json').read_bytes());jr=json.loads((REC/'actual/render/joined.json').read_bytes())
c=json.loads((REC/'mugi-current1255-sales-composition-actual/receipt.json').read_bytes());r=json.loads((REC/'mugi-current1255-sales-render-actual/receipt.json').read_bytes())
assert old['terminal']=='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW' and jr['terminal']=='PASS_RIMG_FIXED_SALES_ALIAS_ACTUAL_STILL_PIXEL_EXACT_ONLY' and old['sourceMeta']==jr['meta']
assert c['sourceGLBSHA']==r['sourceGLBSHA']=='8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a'
assert len(r['priorRig'])==3 and len(r['perLightSourceAndRayProof'])==12
side=json.loads(SIDE.read_bytes());srec=json.loads(SREC.read_bytes());assert srec['result']['ok'] and all(srec['result'][k]is False for k in ['nativeAdmission','supportAdmission','fixtureCreated','physicalAdmission','rendererAdmission','videoAdmission'])
assert side['poseLocalMm']=={'centerX':300,'centerY':-100,'rotationDeg':0} and side['source']['rawNativeSha256']==PIN[N]
pose=c['frames'][0]['pose'];assert pose==c['frames'][2]['pose'] and pose['eyePlanM']==[1.2,12.1,1.62]and pose['aimPlanM']==[5.2,9.1,1.15]and pose['lensMm']==24.
W,Ht=640,360;LENS=24.;SENSOR=36.;EYE=Vector(pose['blenderEyeM']);AIM=Vector(pose['blenderTargetM']);F=(AIM-EYE).normalized();RT=F.cross(Vector((0,0,1))).normalized();UP=RT.cross(F).normalized();TAN=SENSOR/(2*LENS)
TARGETS=['fixture-fictional-bakery-mugi-20261227-'+s for s in ('bread-b','bread-c','cash')]; CASH=TARGETS[2]
GLASS='facade-element:facade-elevation-1n3rokf1y6pyga:facade-cell:facade-elevation-1n3rokf1y6pyga:facade-bay-0aoiws31i0lmkw:9955-0-1422-3000:glazing:vision-glass'
POSE=Vector((2.55,-4.70,.90));PINS={'A0':PIN[A]};B=None
# Execute only original immutable function definitions, no old CLI/downstream arms.
def fns(path,names):
 return [n for n in ast.parse(path.read_text()).body if isinstance(n,ast.FunctionDef)and n.name in names]
exec(compile(ast.Module(body=fns(REC/'source/mugi-rimg-fixed-sales-v1.py',{'owner','load','setup'}),type_ignores=[]),str(REC/'source/mugi-rimg-fixed-sales-v1.py'),'exec'))
exec(compile(ast.Module(body=fns(FOLD/'actual.py',{'anc','source_bvh','png_rgb'}),type_ignores=[]),str(FOLD/'actual.py'),'exec'))
# Original snapshot, with a single explicit filter change: include original bread, exclude only newly imported device pointers.
orig=ast.parse((FOLD/'actual.py').read_text());snap=next(n for n in orig.body if isinstance(n,ast.FunctionDef)and n.name=='snapshot')
src=ast.get_source_segment((FOLD/'actual.py').read_text(),snap)
needle="if not o.name.startswith('CG_ONLY_BREAD_REFERENCE_')";assert src.count(needle)==1
DEVICE_POINTERS=set();exec(compile(src.replace(needle,"if o.as_pointer() not in DEVICE_POINTERS"),'<snapshot include original bread exclude explicit device pointers>','exec'))
sp=importlib.util.spec_from_file_location('bread1_exact',FOLD/'props-V2.py');prop=importlib.util.module_from_spec(sp);sp.loader.exec_module(prop)
def geomfp(scene):
 h=hashlib.sha256()
 for o in sorted(scene.objects,key=lambda x:x.name):
  if o.type!='MESH'or o.as_pointer()in DEVICE_POINTERS:continue
  h.update(repr((o.name,tuple(v for row in o.matrix_world for v in row),tuple(s.material.name if s.material else None for s in o.material_slots))).encode())
  for v in o.data.vertices:h.update(struct.pack('<3d',*v.co))
  for pol in o.data.polygons:h.update(repr((tuple(pol.vertices),pol.material_index)).encode())
 return h.hexdigest()
def mesh_bvh(objs):
 vs=[];ts=[];owners=[];tris=[]
 for o in objs:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();off=len(vs);v=[tuple(o.matrix_world@p.co)for p in o.data.vertices];vs.extend(v)
  for t in o.data.loop_triangles:
   ts.append(tuple(off+k for k in t.vertices));owners.append(o);tris.append([v[k]for k in t.vertices])
 return BVHTree.FromPolygons(vs,ts,all_triangles=True),owners,np.asarray(tris)
def add_device(scene):
 before={o.as_pointer()for o in bpy.data.objects};m0={m.as_pointer()for m in bpy.data.materials};me0={m.as_pointer()for m in bpy.data.meshes};i0={i.as_pointer()for i in bpy.data.images}
 assert bpy.ops.import_scene.gltf(filepath=str(Q))=={'FINISHED'}
 oo=[o for o in bpy.data.objects if o.as_pointer()not in before];roots=[o for o in oo if not o.parent or o.parent.as_pointer()in before];assert len(roots)==1 and len([o for o in oo if o.type=='MESH'])==4
 assert all(o.type in ('MESH','EMPTY') and o.get('selectableId')is None and o.get('importedAssetId')is None for o in oo)
 roots[0].location+=POSE;DEVICE_POINTERS.update(o.as_pointer()for o in oo)
 bpy.context.view_layer.update()
 mb,mo,mt=mesh_bvh(oo);assert len(mt)==1020
 mm=[m for m in bpy.data.materials if m.as_pointer()not in m0];me=[m for m in bpy.data.meshes if m.as_pointer()not in me0];assert len(mm)==4 and len(me)==4 and {i.as_pointer()for i in bpy.data.images}==i0
 mats={'Charcoal bezel, printer and aperture recess','Inactive touch screen surface','Neutral gray metallic edge and fastener detail','Pure white molded base and screen shell'};assert {m.name for m in mm}==mats
 assert np.max(abs(np.r_[mt.min((0,1)),mt.max((0,1))]-np.array([2.3705,-4.84,.9,2.7295,-4.56,1.319])))<2e-5
 return oo,mm,me,mb,mo,mt
def remove_device(device):
 oo,mm,me,*_=device
 for o in oo:bpy.data.objects.remove(o,do_unlink=True)
 DEVICE_POINTERS.clear()
 for x in me:assert x.users==0;bpy.data.meshes.remove(x)
 for x in mm:assert x.users==0;bpy.data.materials.remove(x)
 bpy.context.view_layer.update()
def exact_owner(o):
 if o is None:return 'world'
 v=anc(o,'facadeElementId')
 if v is not None:return str(v)
 return owner(o)
def is_screen(o):return len(o.material_slots)==1 and o.material_slots[0].material.name=='Inactive touch screen surface'
def ray_dir(x,y):return (F+RT*((2*(x+.5)/W-1)*TAN)+UP*((1-2*(y+.5)/Ht)*TAN*Ht/W)).normalized()
def write(p,obj):
 p.write_text(json.dumps(obj,indent=2,sort_keys=True)+'\n')
def stat(scene,bv,os,props,rows,device):
 oo,mm,me,db,do,dt=device
 support=[]
 for x in (-.1795,0,.1795):
  for y in (-.14,0,.14):
   o=POSE+Vector((x,y,.65));hit=bv.ray_cast(o,Vector((0,0,-1)),2)
   assert hit[2] is not None and owner(os[hit[2]])==CASH and abs(hit[0].z-.9)<2e-5,(o,hit)
   support.append({'point':list(hit[0]),'owner':owner(os[hit[2]]),'object':os[hit[2]].name,'distanceM':hit[3]})
 sb,so,st=mesh_bvh([o for o in scene.objects if o.type=='MESH' and o.as_pointer()not in DEVICE_POINTERS])
 a,b=dt.min((0,1)),dt.max((0,1));volume=np.all(np.minimum(st.max(1),b)-np.maximum(st.min(1),a)>1e-6,axis=1)
 assert not volume.any(),collections.Counter(exact_owner(so[k])for k in np.flatnonzero(volume))
 overlap=sb.overlap(db);bad=[]
 for i,j in overlap:
  # Only hypothetical coplanar base contact on exact host; no other triangle intersections.
  if owner(so[i])!=CASH or max(abs(st[i,:,2]-.9))>2e-5 or abs(min(dt[j,:,2])-.9)>2e-5 or min(dt[j,:,2])<.9-2e-5:bad.append((i,j,exact_owner(so[i])))
 assert not bad,bad[:20]
 pb,po,pt=mesh_bvh(props);pi={o.as_pointer():i for i,o in enumerate(props)}
 native=np.full((Ht,W),-1,dtype=np.int16);bread=native.copy();pos=np.zeros((Ht,W),dtype=bool);screen=pos.copy();glass=pos.copy();floor=pos.copy()
 names=old['sourceMeta']['ownerNames'];ids={k:i for i,k in enumerate(names)};intercept=collections.Counter()
 for y in range(Ht):
  for x in range(W):
   di=ray_dir(x,y);q=bv.ray_cast(EYE,di,100);z=pb.ray_cast(EYE,di,100);p=db.ray_cast(EYE,di,100)
   src=None if q[2]is None else os[q[2]];native[y,x]=ids['world' if src is None else owner(src)]
   prior=exact_owner(src);glass[y,x]=prior==GLASS;floor[y,x]=src is not None and src.name=='Shell_Floor'
   if z[2]is not None and(q[2]is None or z[3]<q[3]-1e-6):bread[y,x]=pi[po[z[2]].as_pointer()]
   if p[2]is not None and(q[2]is None or p[3]<q[3]-1e-6) and(z[2]is None or p[3]<z[3]-1e-6):
    pos[y,x]=True;screen[y,x]=is_screen(do[p[2]]);intercept[prior]+=1
 source=np.load(OLD/'source-owner-masks.npz',allow_pickle=False)
 cash=native==ids[CASH];oldbread=bread>=0
 vals={'devicePixels':int(pos.sum()),'screenPixels':int(screen.sum()),'cashBefore':int(cash.sum()),'cashIntercept':int((pos&cash).sum()),'glassBefore':int(glass.sum()),'glassIntercept':int((glass&pos).sum()),'oldBreadOverlap':int((oldbread&pos).sum()),'oldBreadPixels':int(oldbread.sum()),'floorControlPixels':int(floor.sum()),'intercept':dict(intercept),'support9':support,'volumeOverlap':int(volume.sum()),'triangleContactPairs':len(overlap),'originalGeometry102162':True,'newDeviceTriangles':len(dt)}
 gates={'originalNativeMaskExact':bool(np.array_equal(native,source['nativeOwner'])),'originalBreadMaskExact':bool(np.array_equal(bread,source['propIndex'])),'originalBreadRowsExact':rows==old['sourceMasks']['rows'],'device150':vals['devicePixels']>=150,'screen30':vals['screenPixels']>=30,'cashRetention95':vals['cashIntercept']<=.05*vals['cashBefore'],'glassRetention95':vals['glassBefore']>0 and vals['glassIntercept']<=.05*vals['glassBefore'],'glassMax250':vals['glassIntercept']<=250,'onlyExactCashAndFacadeGlass':set(intercept)<=set([CASH,GLASS]),'oldBreadNoInterception':vals['oldBreadOverlap']==0,'floorControl':int(floor.sum())>=100 and not bool((floor&pos).any())}
 return vals,gates,{'native':native,'bread':bread,'device':pos,'screen':screen,'glass':glass,'cash':cash,'floor':floor}
def capture(scene,role,guard,rec,out):
 guard();f=out/(role+'.png');assert not f.exists();scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();a=png_rgb(f);rec['frames'].append({'role':role,'pngSHA':H(f),'decodedRGBSHA':hashlib.sha256(a.tobytes()).hexdigest(),'elapsedSec':time.monotonic()-t});write(out/'receipt.json',rec);return a
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in ['static','render'];mode=args[0];out=D/('actual-'+mode);assert not out.exists();out.mkdir()
rec={'terminal':'HOLD_MUGI_POS_'+mode.upper(),'scope':'CG-only hypothetical checkout geometry reference. Existing registered device not native placed. No physical support, inventory/stock/purchase/price, operation, video, whole visual approval.','sourceRawSHA':PIN[A],'nativeSHA':PIN[N],'sidecarSHA':PIN[SIDE],'sourceRigReceiptSHA':PIN[REC/'mugi-current1255-sales-render-actual/receipt.json'],'frames':[]}
try:
 scene,meta=load('A0');assert meta==old['sourceMeta'];setup(scene);bpy.context.view_layer.update()
 bv,os=source_bvh(scene);C,props,rows=prop.build(scene,bv,os,anc);assert rows==old['sourceMasks']['rows'];snap0=snapshot(scene);geom0=geomfp(scene)
 def guard():
  bpy.context.view_layer.update();assert snapshot(scene)==snap0 and geomfp(scene)==geom0
 dev=add_device(scene);guard();v,g,masks=stat(scene,bv,os,props,rows,dev);guard();np.savez_compressed(out/'masks.npz',**masks)
 rec.update(sourceMeta=meta,sourceChecks=v,sourceGates=g,maskSHA=H(out/'masks.npz'),oldSourceAndBreadGeometrySHA=geom0);write(out/'receipt.json',rec)
 assert all(g.values()),('STATIC_HOLD',g)
 remove_device(dev);guard()
 if mode=='static':
  rec['terminal']='PASS_MUGI_POS_STATIC_REFERENCE_ONLY';checkpins();write(out/'receipt.json',rec)
 else:
  prior=json.loads((D/'actual-static/receipt.json').read_bytes());assert prior['terminal']=='PASS_MUGI_POS_STATIC_REFERENCE_ONLY' and prior['sourceChecks']==v and prior['sourceGates']==g and prior['oldSourceAndBreadGeometrySHA']==geom0
  z=np.load(D/'actual-static/masks.npz',allow_pickle=False);assert all(np.array_equal(z[k],x)for k,x in masks.items())
  a=capture(scene,'A0',guard,rec,out);assert np.array_equal(a,png_rgb(OLD/'B.png')),'EXACT_HISTORICAL_BREAD1_B_BASELINE_HOLD'
  dev=add_device(scene);guard();b=capture(scene,'B',guard,rec,out);remove_device(dev);guard();a1=capture(scene,'A1',guard,rec,out)
  assert np.array_equal(a,a1);checkpins();rec['terminal']='CAPTURED_MUGI_POS_TRIAD_PENDING_INDEPENDENT';write(out/'receipt.json',rec)
except Exception as e:
 rec['error']=repr(e);rec['traceback']=traceback.format_exc();write(out/'receipt.json',rec)
print(rec['terminal'],flush=True);sys.exit(0 if rec['terminal'].startswith(('PASS','CAPTURED'))else 2)
