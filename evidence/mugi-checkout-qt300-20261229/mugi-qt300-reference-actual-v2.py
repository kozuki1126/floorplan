"""MUGI QT300 planning reference actor only. Exact story shot2 and frozen source.
No native fixture registration, support/load/operation, price, or whole visual claim."""
import pathlib,hashlib,json,sys,traceback,math,time,struct,zlib
import numpy as np
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
V=P('/tmp/mugi-bread-story-v3-actual.py')
assert H(V)=='a9d258dcd372923c53cc8c477b7d47e88740564baaff011b0a07d46fa95e2aec'
v=V.read_text();cut="\nargs=sys.argv[sys.argv.index('--')+1:];assert len(args)in (2,4);"
assert v.count(cut)==1
exec(compile(v.split(cut)[0],str(V),'exec'))
ROOT=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
QT=ROOT/'src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb'
HOST=ROOT/'src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb'
old=P('/tmp/mugi-bread-story-v3-render-1925');probe=P('/tmp/mugi-bread-story-v3-probe-1924')
pins={QT:'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c',HOST:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',old/'receipt.json':'3ff444552bfc1c52ea58fe79a58c82971350742e604eec773ef928e3276da048',probe/'receipt.json':'39b2e236600e44f056f899bc98a51b648e0153fbc14298b07713522375abbecd',old/'shot-2.png':'026c988bbd1b4aeac436c6bac82e4535575e59166fa26875ef94b1929975e235'}
assert all(H(k)==vv for k,vv in pins.items())
hist=json.loads((probe/'receipt.json').read_text());assert hist['terminal']=='PASS_MUGI_BREAD_STORY_V2_ACTUAL_CAMERA_PROBE_ONLY'
args=sys.argv[sys.argv.index('--')+1:];assert len(args)in(2,4)
mode,out=args[:2];out=P(out);assert mode in ('probe','render') and not out.exists() and str(out).startswith('/tmp/');out.mkdir()
rec=dict(terminal='HOLD_QT300_REFERENCE_ACTUAL',mode=mode,scope='CG ONLY unplaced existing exact 15-inch high OFF QT-300; no support/load/operation/installation/price/requirement or whole visual acceptance',sourceSha=PINS['A0'],nativeSourceSha=breadReceipt['nativeSourceSHA'],deviceSha=H(QT),frames=[])
def save():(out/'receipt.json').write_text(json.dumps(rec,indent=2,sort_keys=True)+'\n')
def tree(objects):
 vs=[];ts=[];owners=[]
 for o in sorted(objects,key=lambda o:o.name):
  if o.type!='MESH':continue
  d=o.data;d.calc_loop_triangles();off=len(vs);vs.extend(tuple(o.matrix_world@v.co)for v in d.vertices)
  for t in d.loop_triangles:ts.append(tuple(off+i for i in t.vertices));owners.append(o)
 return BVHTree.FromPolygons(vs,ts,all_triangles=True),owners
def mats(o):return tuple(s.material.name for s in o.material_slots)
def mesh_sig(aa):
 return hashlib.sha256(repr([(o.name,tuple(v for row in o.matrix_world for v in row),tuple(tuple(v.co)for v in o.data.vertices),tuple((tuple(p.vertices),p.material_index)for p in o.data.polygons),mats(o))for o in sorted(aa,key=lambda o:o.name)]).encode()).hexdigest()
def exact_source(scene,original,props,base,fp):
 # Snapshot only actual original objects using a scene-like local read-only proxy.
 class Scope:
  def __init__(self,s,oo):self.s=s;self.objects=oo
  def __getattr__(self,k):return getattr(self.s,k)
 assert snapshot(Scope(scene,original))==base and propfinger(props)==fp and H(A)==PINS['A0']
def rays(eye,meshes,bv,os,pb,pi,db,do,role):
 # Actual source mesh triangle interior grid; all tested, no first/nth arbitrary selection.
 points=[]
 for o in meshes:
  if not any(n.startswith(role) for n in mats(o)):continue
  for t in o.data.loop_triangles:
   a,b,c=[o.matrix_world@o.data.vertices[i].co for i in t.vertices]
   for w in ((1/3,1/3,1/3),(.6,.2,.2),(.2,.6,.2),(.2,.2,.6)):
    p=a*w[0]+b*w[1]+c*w[2];d=p-eye
    if d.length<.01:continue
    u=d.normalized();q=db.ray_cast(eye,u,d.length+.003)
    if q[2]is None or not any(n.startswith(role)for n in mats(do[q[2]])):continue
    n=bv.ray_cast(eye,u,q[3]-1e-6);z=pb.ray_cast(eye,u,q[3]-1e-6)
    if n[2]is None and z[2]is None:points.append(tuple(q[0]))
 # Unique exact world hit witnesses, save total and first deterministic lexical points.
 points=sorted(set(tuple(round(float(x),6)for x in t)for t in points))
 return dict(count=len(points),points=[list(p)for p in points[:32]])
def add(scene,original,props,bv,os,pb,pi,base,fp,p):
 before=set(scene.objects);bpy.ops.import_scene.gltf(filepath=str(QT));bpy.context.view_layer.update()
 new=[o for o in scene.objects if o not in before];meshes=[o for o in new if o.type=='MESH']
 assert len(meshes)==4 and all(o.type in ('MESH','EMPTY')for o in new)
 root=[o for o in new if o.parent is None];assert len(root)==1 and root[0].get('assetId')=='toshibatec-qt300-15-white-max419'
 assert root[0].get('revision')=='0.1.1' and root[0].get('lod')=='near'
 root[0].location+=Vector((2.85,-4.7,.9));root[0]['CGReferenceOnly']=True
 bpy.context.view_layer.update()
 for o in meshes:o.data.calc_loop_triangles()
 assert sum(len(o.data.loop_triangles)for o in meshes)==1020 and all(not o.hide_render for o in meshes)
 expected={'Charcoal bezel, printer and aperture recess','Inactive touch screen surface','Neutral gray metallic edge and fastener detail','Pure white molded base and screen shell'}
 assert {n for o in meshes for n in mats(o)}==expected
 vv=np.array([tuple(o.matrix_world@v.co)for o in meshes for v in o.data.vertices])
 lo,hi=vv.min(0),vv.max(0);assert np.max(np.abs(lo-[2.6705,-4.84,.9]))<=2e-6 and np.max(np.abs(hi-[3.0295,-4.56,1.319]))<=2e-6,(lo,hi)
 # All 9 actual footprint envelope rays hit source owner and melamine staff deck.
 support=[]
 for x in (2.6705,2.85,3.0295):
  for y in (-4.84,-4.7,-4.56):
   q=bv.ray_cast(Vector((x,y,.90008)),Vector((0,0,-1)),.002)
   assert q[2]is not None and owner(os[q[2]])==ids0['cash'] and any(n.startswith('White_melamine')for n in mats(os[q[2]])) and abs(q[0].z-.9)<=2e-6
   support.append([x,y,float(q[0].z),os[q[2]].name])
 # Conservative source-triangle AABB broadphase above actual top, not physical collision or structural support.
 overlap=[]
 for o in set(os):
  if o.type!='MESH':continue
  d=o.data;d.calc_loop_triangles();co=np.array([tuple(o.matrix_world@v.co)for v in d.vertices])
  for t in d.loop_triangles:
   q=co[list(t.vertices)];a=q.min(0);b=q.max(0)
   if np.all(b>=lo+[0,0,.0001]) and np.all(a<=hi):overlap.append(o.name)
 assert not overlap,overlap
 db,do=tree(meshes);staff=rays(xyz((7.65,11.95,1.62)),meshes,bv,os,pb,pi,db,do,'Inactive touch screen surface')
 customer=rays(xyz(p['eyePlanM']),meshes,bv,os,pb,pi,db,do,'Pure white molded base and screen shell')
 assert staff['count']>=6 and customer['count']>=9,(staff,customer)
 e,a,f,rt,u,tan=axes(p)
 actor=np.zeros((Ht,W),dtype=np.uint8)
 for y in range(Ht):
  for x in range(W):
   di=(f+rt*((2*(x+.5)/W-1)*tan)+u*((1-2*(y+.5)/Ht)*tan*Ht/W)).normalized()
   z=db.ray_cast(e,di,100)
   if z[2]is None:continue
   n=bv.ray_cast(e,di,z[3]-1e-6);b=pb.ray_cast(e,di,z[3]-1e-6)
   if n[2]is None and b[2]is None:
    ns=mats(do[z[2]]);actor[y,x]=1 if 'Pure white molded base and screen shell'in ns else 2
 assert (actor>0).sum()>=20 and (actor==1).sum()>=9
 exact_source(scene,original,props,base,fp)
 return new,meshes,actor,dict(bounds=[lo.tolist(),hi.tolist()],triangles=1020,meshes=4,roles=sorted(expected),support9=support,occupiedVolumeSourceTriangleCandidates=0,staffOffScreenWitnesses=staff,customerRearShellWitnesses=customer,actorPixelCount=int((actor>0).sum()),rearShellPixelCount=int((actor==1).sum()),actorMaskSHA=hashlib.sha256(actor.tobytes()).hexdigest())
try:
 # Rebuild exact source, old pose/masks and all prior proof rather than aliasing old image blindly.
 scene,meta=load('A0');assert meta==hist['actualProof']['sourceMeta']==breadReceipt['sourceMeta'];setup(scene);bpy.context.view_layer.update()
 bv,os=source_bvh(scene);ss=snapshot_without_pose(scene);C,props,rows=prop.build(scene,bv,os,anc)
 assert rows==prevRows and snapshot_without_pose(scene)==ss
 fp=propfinger(props);assert fp==hist['actualProof']['propGeometrySHA'];pb,pi=bvprops(props)
 p=story['poses'][2];camera(scene,p);observed,n,m=shot(p,bv,os,pb,pi,actual_boxes(os),meta['ownerNames'])
 assert observed==hist['actualProof']['shots'][2];oldmask=np.load(probe/'shot-2-masks.npz')
 assert np.array_equal(n,oldmask['nativeOwner'])and np.array_equal(m,oldmask['propIndex'])
 original=list(scene.objects);base=snapshot(scene);exact_source(scene,original,props,base,fp)
 rec['sourceProof']=dict(sourceMeta=meta,propGeometrySHA=fp,propRowsExact=True,rig15SourceAnchor12Exact=True,shot2Exact=True,maskNativeSHA=observed['maskNativeSHA'],maskPropSHA=observed['maskPropSHA'],pose=p)
 if mode=='render':
  assert len(args)==4 and H(P(args[2]))==args[3];pr=json.loads(P(args[2]).read_text())
  assert pr['terminal']=='PASS_QT300_REFERENCE_ACTUAL_PROBE_ONLY'and pr['sourceProof']==rec['sourceProof']
 def capture(role):
  exact_source(scene,original,props,base,fp);f=out/(role+'.png');scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True);a=png_rgb(f)
  exact_source(scene,original,props,base,fp);rec['frames'].append(dict(role=role,pngSHA=H(f),decodedRGBSHA=hashlib.sha256(a.tobytes()).hexdigest(),elapsedSec=time.monotonic()-t));save();return a
 if mode=='render':
  # Prior actual A0 reused only from exact failed prior session (no B produced);
  # same independently reconstructed source/pose/rig/prop masks, exact prior probe proof.
  prior=P('/tmp/mugi-qt300-overlay-render-2035');assert H(prior/'receipt.json')=='a97f78cbbb5ab33580f6a03bc0a6f7700fe85fe6411d6ff188575a9532827f35'
  prev=json.loads((prior/'receipt.json').read_text());assert prev['terminal']=='HOLD_QT300_REFERENCE_ACTUAL' and prev['sourceProof']==rec['sourceProof'] and prev['actorProof']==pr['actorProof'] and len(prev['frames'])==1
  assert H(prior/'A0.png')=='90528d06ae9d9ebfb6dd26a8972562cecd65d9243a05b992f688c12b87b626dc' and prev['frames'][0]['decodedRGBSHA']=='086c638d189f775c88a3c636927e3391e0c2aca2a16a7f48e90cccdba761f6a3'
  pm=np.load(prior/'masks.npz');qm=np.load(P(args[2]).parent/'masks.npz')
  assert all(np.array_equal(pm[k],qm[k])for k in ('actor','native','props'))
  a=png_rgb(prior/'A0.png');assert np.array_equal(a,png_rgb(old/'shot-2.png'))
  exact_source(scene,original,props,base,fp);shutil.copyfile(prior/'A0.png',out/'A0.png')
  assert H(out/'A0.png')==H(prior/'A0.png')
  rec['frames'].append(dict(prev['frames'][0],kind='prior_fresh_actual_byte_alias_not_rerender'));rec['priorA0SourceReceiptSHA']=H(prior/'receipt.json');save()
 new,meshes,actor,proof=add(scene,original,props,bv,os,pb,pi,base,fp,p);rec['actorProof']=proof
 np.savez_compressed(out/'masks.npz',actor=actor,native=n,props=m);save()
 if mode=='probe':rec['terminal']='PASS_QT300_REFERENCE_ACTUAL_PROBE_ONLY'
 else:
  assert pr['actorProof']==proof and np.array_equal(np.load(P(args[2]).parent/'masks.npz')['actor'],actor)
  sig=mesh_sig(meshes);b=capture('B');assert mesh_sig(meshes)==sig
  d=np.abs(a.astype(np.int16)-b.astype(np.int16));target=actor>0;ctrl=(n==meta['ownerNames'].index(ids0['entry']))&~target
  q=dict(actorMedianDN=float(np.median(d[target])),actorChangedPixels=int(np.any(d[target]>0,axis=1).sum()),entryMedianDN=float(np.median(d[ctrl])),entryMeanDN=float(d[ctrl].mean()),outsideChangedPixels=int(np.any(d[~target]>0,axis=1).sum()))
  rec['localComparison']=q;save()
  assert q['actorMedianDN']>=3 and q['actorChangedPixels']>=20 and q['entryMedianDN']<=1 and q['entryMeanDN']<=3,('local signal HOLD',q)
  for o in new:bpy.data.objects.remove(o,do_unlink=True)
  bpy.context.view_layer.update();assert set(scene.objects)==set(original)
  a1=capture('A1');assert np.array_equal(a,a1),'A0/A1 exact decoded HOLD'
  source_bvh(scene);assert all(H(k)==vv for k,vv in pins.items())
  rec['terminal']='PASS_QT300_REFERENCE_LOCAL_ACTUAL_STILL_ONLY_WHOLE_VISUAL_HOLD_NOT_PLACED'
except Exception as e:rec['error']=repr(e);rec['traceback']=traceback.format_exc()
save();print(rec['terminal'],flush=True);sys.exit(0 if rec['terminal'].startswith('PASS')else 2)
