"""MUGI QT300 staff-side still, distinct camera only; same exact unplaced actor/old CG source.
No screen UI drawn, no native/operation/support/price/whole visual or video claim."""
import pathlib,hashlib,json,sys,traceback,time
import numpy as np
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
V=P('/tmp/mugi-bread-story-v3-actual.py')
assert H(V)=='a9d258dcd372923c53cc8c477b7d47e88740564baaff011b0a07d46fa95e2aec'
v=V.read_text();cut="\nargs=sys.argv[sys.argv.index('--')+1:];assert len(args)in (2,4);";assert v.count(cut)==1
exec(compile(v.split(cut)[0],str(V),'exec'))
Q=P('/tmp/mugi-qt300-reference-actual-v2.py');assert H(Q)=='7fe88d3fa6b5070a66597e20751bbe43939fc15b983f0b0777e78b30af25e282'
q=Q.read_text();a=q.index('ROOT=P(');b=q.index("args=sys.argv[sys.argv.index('--')+1:];assert len(args)in(2,4)")
exec(compile(q[a:b],str(Q),'exec'))
a=q.index('def tree(objects):');b=q.index('try:\n # Rebuild exact source');exec(compile(q[a:b],str(Q),'exec'))
hist=json.loads((probe/'receipt.json').read_text());assert hist['terminal']=='PASS_MUGI_BREAD_STORY_V2_ACTUAL_CAMERA_PROBE_ONLY'
prior=P('/tmp/mugi-qt300-overlay-probe-2035');assert H(prior/'receipt.json')=='71c0f0e24884ce47fed957428784102ae55624940f0ff8d992eea5867df493dd'
oldActor=json.loads((prior/'receipt.json').read_text());assert oldActor['terminal']=='PASS_QT300_REFERENCE_ACTUAL_PROBE_ONLY'
support=P('/tmp/mugi-qt300-support-independent-NEW.json');assert H(support)=='325449a84fde5195dee1865c35903443cab1d3fe012c9dac02c8999d2a66c312' and json.loads(support.read_text())['terminal']=='PASS_MUGI_QT300_SUPPORT_ARITHMETIC_ONLY_NOT_ADMISSION'
args=sys.argv[sys.argv.index('--')+1:];assert len(args)in(2,4)
mode,out=args[:2];out=P(out);assert mode in ('probe','render')and not out.exists()and str(out).startswith('/tmp/');out.mkdir()
rec=dict(terminal='HOLD_MUGI_QT300_STAFF_STILL_ACTUAL',mode=mode,scope='distinct staff-side fixed camera, CG-only existing QT300 OFF unplaced reference; no native/role function/reach/support/load/operation/price/video/quality claim')
def save():(out/'receipt.json').write_text(json.dumps(rec,indent=2,sort_keys=True)+'\n')
# Fixed source witness eye from prior actual88 screen rays; independent camera pose static 24mm.
STAFF=dict(role='separate staff-side checkout OFF screen reference',eyePlanM=[7.65,11.95,1.62],aimPlanM=[7.65,11.10,1.10],lensMm=24.0)
def proj(p,verts):
 e,a,f,rt,u,tan=axes(p);d=np.asarray(verts)-np.asarray(e);z=d@np.asarray(f)
 assert z.min()>.35
 xy=np.c_[.5+d@np.asarray(rt)/(z*2*tan),.5-d@np.asarray(u)/(z*2*tan*Ht/W)]*np.asarray([W,Ht])
 return dict(px=[xy.min(0).tolist(),xy.max(0).tolist()],minDepthM=float(z.min()),sizePx=(xy.max(0)-xy.min(0)).tolist())
try:
 scene,meta=load('A0');assert meta==hist['actualProof']['sourceMeta']==breadReceipt['sourceMeta'];setup(scene);bpy.context.view_layer.update()
 bv,os=source_bvh(scene);ss=snapshot_without_pose(scene);C,props,rows=prop.build(scene,bv,os,anc)
 assert rows==prevRows and snapshot_without_pose(scene)==ss
 fp=propfinger(props);assert fp==hist['actualProof']['propGeometrySHA'];pb,pi=bvprops(props)
 p0=story['poses'][2];camera(scene,p0);actual,n,m=shot(p0,bv,os,pb,pi,actual_boxes(os),meta['ownerNames'])
 assert actual==hist['actualProof']['shots'][2];om=np.load(probe/'shot-2-masks.npz')
 assert np.array_equal(n,om['nativeOwner'])and np.array_equal(m,om['propIndex'])
 original=list(scene.objects);base=snapshot(scene);exact_source(scene,original,props,base,fp)
 new,meshes,actor,proof=add(scene,original,props,bv,os,pb,pi,base,fp,p0)
 assert proof==oldActor['actorProof'] and np.array_equal(actor,np.load(prior/'masks.npz')['actor'])
 sig=mesh_sig(meshes);db,do=tree(meshes)
 class Scope:
  def __init__(self,s,oo):self.s=s;self.objects=oo
  def __getattr__(self,k):return getattr(self.s,k)
 poseFree=snapshot_without_pose(Scope(scene,original));camera(scene,STAFF)
 assert snapshot_without_pose(Scope(scene,original))==poseFree and propfinger(props)==fp and mesh_sig(meshes)==sig
 stbase=snapshot(Scope(scene,original));e,a,f,rt,u,tan=axes(STAFF)
 nearProof=near(e,f,rt,u,tan,bv,pb);actorNearest=db.find_nearest(e)[3]
 assert actorNearest is not None and min(actorNearest,nearProof['combinedNearestM'])>=.23 and all(nearProof['near5Clear'])
 actorNear=[]
 for dx,dy in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1)):
  d=(f+rt*(dx*tan)+u*(dy*tan*Ht/W)).normalized();actorNear.append(db.ray_cast(e,d,.35)[2]is None)
 assert all(actorNear)
 av=[tuple(o.matrix_world@v.co)for o in meshes for v in o.data.vertices]
 sv=[tuple(o.matrix_world@v.co)for o in meshes if 'Inactive touch screen surface'in mats(o)for v in o.data.vertices]
 ext=proj(STAFF,av);screen=proj(STAFF,sv)
 # Static actor AABB predicted 201x217px, screen AABB166x110px; measured true verts must meet robust readability framing.
 assert min(ext['px'][0][0],ext['px'][0][1],W-ext['px'][1][0],Ht-ext['px'][1][1])>=18
 assert screen['sizePx'][0]>=100 and screen['sizePx'][1]>=60
 # Combined first-hit actor, original, props roles, no role inference from target-only ray.
 mask=np.zeros((Ht,W),np.uint8);native=np.full((Ht,W),-1,np.int16);names=meta['ownerNames']
 for y in range(Ht):
  for x in range(W):
   d=(f+rt*((2*(x+.5)/W-1)*tan)+u*((1-2*(y+.5)/Ht)*tan*Ht/W)).normalized();q,z=firsts(bv,pb,e,d,100);h=db.ray_cast(e,d,100)
   if q[2]is not None and (z[2]is None or q[3]<z[3]-1e-6):native[y,x]=names.index(owner(os[q[2]]))
   nearest=min(q[3]if q[2]is not None else 100,z[3]if z[2]is not None else 100)
   if h[2]is not None and h[3]<nearest-1e-6:mask[y,x]=2 if 'Inactive touch screen surface'in mats(do[h[2]])else 1
 screenCount=int((mask==2).sum());deviceCount=int((mask>0).sum());hostCount=int(((native==names.index(ids0['cash']))&(mask==0)).sum())
 assert screenCount>=1000 and deviceCount>=2000 and hostCount>=500
 np.savez_compressed(out/'staff-masks.npz',actor=mask,native=native)
 actualProof=dict(sourceSha=PINS['A0'],actorSha=H(QT),supportReceiptSha=H(support),priorActorProbeSha=H(prior/'receipt.json'),sourceMeta=meta,propRowsExact=True,propGeometrySHA=fp,sourceProofShot2Exact=True,actorProof=proof,actorUnchanged=True,camera=STAFF,near=nearProof,actorNearestM=float(actorNearest),actorNear5Clear=actorNear,actorProjection=ext,screenProjection=screen,screenFirstHitPixels=screenCount,actorFirstHitPixels=deviceCount,hostUnoccludedNativePixels=hostCount,actorMaskSha=hashlib.sha256(mask.tobytes()).hexdigest(),nativeMaskSha=hashlib.sha256(native.tobytes()).hexdigest())
 rec['actualProof']=actualProof;save()
 if mode=='probe':rec['terminal']='PASS_MUGI_QT300_STAFF_FIXED_CAMERA_ACTUAL_GEOMETRY_ONLY'
 else:
  assert len(args)==4 and H(P(args[2]))==args[3];pr=json.loads(P(args[2]).read_text())
  assert pr['terminal']=='PASS_MUGI_QT300_STAFF_FIXED_CAMERA_ACTUAL_GEOMETRY_ONLY' and pr['actualProof']==actualProof
  o=np.load(P(args[2]).parent/'staff-masks.npz');assert np.array_equal(o['actor'],mask)and np.array_equal(o['native'],native)
  exact_source(scene,original,props,stbase,fp);assert mesh_sig(meshes)==sig
  p=out/'staff-B.png';scene.render.filepath=str(p);t=time.monotonic();bpy.ops.render.render(write_still=True);rgb=png_rgb(p)
  exact_source(scene,original,props,stbase,fp);assert mesh_sig(meshes)==sig
  rec['frame']=dict(file=p.name,pngSHA=H(p),decodedRGBSHA=hashlib.sha256(rgb.tobytes()).hexdigest(),elapsedSec=time.monotonic()-t)
  rec['terminal']='PASS_MUGI_QT300_STAFF_STILL_REFERENCE_ONLY_WHOLE_VISUAL_HOLD'
except Exception as e:rec['error']=repr(e);rec['traceback']=traceback.format_exc()
save();print(rec['terminal'],flush=True);sys.exit(0 if rec['terminal'].startswith('PASS')else 2)
