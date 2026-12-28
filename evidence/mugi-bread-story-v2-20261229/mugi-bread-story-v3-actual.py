"""MUGI BREAD story V2: source-requalified 3 actual still references, no video."""
import pathlib,hashlib,json,sys,traceback,math,time,shutil,struct
import numpy as np
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
BS=P('/tmp/mugi-rimg-sales-bread1-source/actual.py');assert H(BS)=='260b054b73bad058b1c23e50310ebf79c943ec11378fa88d74190453983870d8'
bread=BS.read_text();marker="\nargs=sys.argv[sys.argv.index('--')+1:];assert len(args)==1;";assert bread.count(marker)==1
# Exact earlier import/rig/props source bootstrap; no earlier capture code runs.
exec(compile(bread.split(marker)[0],str(BS),'exec'))
defs=bread[bread.index('def anc('):bread.index("try:\n scene,meta=load('A0')")]
exec(compile(defs,str(BS),'exec'))
# Keep guard exact except camera transform, the one explicitly authorized variable.
snap=defs[defs.index('def snapshot('):defs.index('def png_rgb(')]
needle='tuple(v for row in o.matrix_world for v in row)'
assert snap.count(needle)==1
exec(compile(snap.replace('def snapshot(','def snapshot_without_pose(').replace(needle,"(() if o.type=='CAMERA' else "+needle+")"),str(BS),'exec'))
ST=P('/tmp/mugi-bread-walk-story-v2-source/static-receipt.json');BA=P('/tmp/mugi-rimg-sales-bread1-V2-actual');BI=P('/tmp/mugi-rimg-sales-bread1-V2-actual-independent-audit.json')
assert H(ST)=='cd080ef3b2d231d24b6b185a6a6559e24a78ec166330a4adf4c9313d13a9b36b'
assert H(BA/'receipt.json')=='aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc'and H(BI)=='dec7697ab263a3c3485f5ba8c8be59139d2e1dbbb61bd388606d419beac688f3'
assert H(BA/'B.png')=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975' and H(BA/'source-owner-masks.npz')=='e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105'
story=json.loads(ST.read_text());breadReceipt=json.loads((BA/'receipt.json').read_text());independent=json.loads(BI.read_text())
assert story['terminal']=='PASS_STATIC_MUGI_BREAD_STORY_V2_ONLY' and all(story['gates'].values()) and len(story['poses'])==3
assert breadReceipt['terminal']=='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW' and independent['terminal']=='PASS_BREAD1_V2_INDEPENDENT_LOCAL_ONLY_WHOLE_VISUAL_REVIEW'
assert story['rawSHA']==breadReceipt['rawSHA']==PINS['A0'] and story['breadActualReceiptSHA']==H(BA/'receipt.json')
assert story['poses'][1]==pose and all(p['lensMm']==24 and p['eyePlanM'][2]==1.62 for p in story['poses'])
assert H(P('/tmp/mugi-bl039-link-v1.floorplan.json'))==breadReceipt['nativeSourceSHA']
# Prior exact alias renderer proof is *not* used to substitute native raw path.
assert H(A)==PINS['A0'] and H(P('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-1287-v1/worker/offline-diagnostic.glb'))==PINS['A0']
prevRows=breadReceipt['sourceMasks']['rows'];propSource=sr['props'];assert len(prevRows)==len(propSource)==32
keys=['bread-b','bread-c','cash','entry','production-view']
ids0={k:'fixture-fictional-bakery-mugi-20261227-'+k if k in keys[:3] else 'opening-fictional-bakery-mugi-20261227-'+k for k in keys}
def bvprops(props):
 pv=[];pt=[];pi=[]
 for i,o in enumerate(props):
  o.data.calc_loop_triangles();off=len(pv);pv.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices)
  for tr in o.data.loop_triangles:pt.append(tuple(off+k for k in tr.vertices));pi.append(i)
 assert len(pt)==sum(q['triangles']for q in prevRows)<=4992
 return BVHTree.FromPolygons(pv,pt,all_triangles=True),pi
def propfinger(props):
 rows=[]
 for o in props:
  d=o.data;d.calc_loop_triangles()
  rows.append((o.name,tuple(v for row in o.matrix_world for v in row),tuple(tuple(v.co)for v in d.vertices),tuple((tuple(p.vertices),p.material_index,p.use_smooth)for p in d.polygons),
   tuple((m.name,tuple(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value),m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value,m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value)for m in d.materials)))
 return hashlib.sha256(repr(rows).encode()).hexdigest()
def xyz(q):return Vector((q[0]-4.8,6.4-q[1],q[2]))
def axes(p):
 eye=xyz(p['eyePlanM']);aim=xyz(p['aimPlanM']);f=(aim-eye).normalized();rt=f.cross(Vector((0,0,1))).normalized();up=rt.cross(f).normalized();return eye,aim,f,rt,up,36/(2*p['lensMm'])
def firsts(bv,pb,eye,di,limit=100):
 q=bv.ray_cast(eye,di.normalized(),limit);z=pb.ray_cast(eye,di.normalized(),limit);return q,z
def near(eye,f,rt,up,tan,bv,pb):
 a,b=bv.find_nearest(eye),pb.find_nearest(eye);assert a[0]is not None and b[0]is not None
 rays=[]
 for dx,dy in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1)):
  q,z=firsts(bv,pb,eye,f+rt*(dx*tan)+up*(dy*tan*Ht/W),.35);rays.append(q[0]is None and z[0]is None)
 return dict(nativeNearestM=a[3],propNearestM=b[3],combinedNearestM=min(a[3],b[3]),near5Clear=rays)
def camera(scene,p):
 e,a,f,rt,u,tan=axes(p);scene.camera.location=e;scene.camera.rotation_euler=(a-e).to_track_quat('-Z','Y').to_euler();scene.camera.data.lens=p['lensMm'];bpy.context.view_layer.update()
def actual_boxes(os):
 result={}
 for k,oid in ids0.items():
  vs=[]
  for o in set(os):
   if owner(o)==oid:vs.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices)
  assert vs,oid
  a=np.array(vs);result[k]=(a.min(0),a.max(0))
 return result
def project_box(p,box):
 import itertools
 e,a,f,rt,u,tan=axes(p);v=np.array(list(itertools.product(*zip(*box))));d=v-np.array(e);z=d@np.array(f)
 if z.min()<=.35:return dict(eligible=False,depthMin=float(z.min()))
 xy=np.c_[.5+d@np.array(rt)/(z*2*tan),.5+d@np.array(u)/(z*2*tan*Ht/W)];return dict(eligible=True,box=[xy.min(0).tolist(),xy.max(0).tolist()])
def prop_centroids(p,bv):
 e,a,f,rt,u,tan=axes(p);clear=[]
 for q in propSource:
  lo,hi=np.array(q['boxGlTF']);c=(lo+hi)/2;c[2]=hi[2];center=Vector((c[0],-c[2],c[1]));d=center-e;z=d.dot(f)
  if z<=.35:continue
  uv=[.5+d.dot(rt)/(z*2*tan),.5+d.dot(u)/(z*2*tan*Ht/W)]
  if all(0<=k<=1 for k in uv)and bv.ray_cast(e,d.normalized(),d.length-.003)[0]is None:clear.append(q['id'])
 return clear
def shot(p,bv,os,pb,pi,boxes,names,storeMask=None):
 e,a,f,rt,u,tan=axes(p);n=near(e,f,rt,u,tan,bv,pb);assert n['combinedNearestM']>=.23 and all(n['near5Clear'])
 lookup={k:i for i,k in enumerate(names)};counts={k:0 for k in keys};floor=0
 for y in range(18):
  for x in range(32):
   di=f+rt*((2*(x+.5)/32-1)*tan)+u*((1-2*(y+.5)/18)*tan*Ht/W);q,z=firsts(bv,pb,e,di,50)
   if q[2]is not None:
    obj=os[q[2]];floor+=obj.name=='Shell_Floor'
    sid=owner(obj)
    for k,v in ids0.items():counts[k]+=sid==v
 native=np.full((Ht,W),-1,dtype=np.int16);m=np.full((Ht,W),-1,dtype=np.int16)
 for y in range(Ht):
  for x in range(W):
   di=f+rt*((2*(x+.5)/W-1)*tan)+u*((1-2*(y+.5)/Ht)*tan*Ht/W);q,z=firsts(bv,pb,e,di,100)
   native[y,x]=lookup['world'if q[2]is None else owner(os[q[2]])]
   if z[2]is not None and(q[2]is None or z[3]<q[3]-1e-6):m[y,x]=pi[z[2]]
 vis=np.bincount(m[m>=0],minlength=32);visible=vis>=4
 if storeMask is not None:np.savez_compressed(storeMask,propIndex=m,nativeOwner=native)
 return dict(near=n,ownerRayCounts=counts,floorRayCount=int(floor),sourceRays=576,propCentroidsSourceClear=prop_centroids(p,bv),boxes={k:project_box(p,v)for k,v in boxes.items()},denseNativeCounts={k:int((native==lookup[v]).sum())if v in lookup else 0 for k,v in ids0.items()},propPixels=int((m>=0).sum()),visiblePropCount=int(visible.sum()),propCounts=vis.tolist(),maskNativeSHA=hashlib.sha256(native.tobytes()).hexdigest(),maskPropSHA=hashlib.sha256(m.tobytes()).hexdigest()),native,m
def pathcheck(p,q,decl,bv,pb):
 res=[];A=np.array(p['aimPlanM']);B=np.array(q['aimPlanM']);steps=decl['samples'];assert len(steps)==decl['sampleCount']
 for i,t in enumerate(steps):
  u=i/(len(steps)-1);pp={'eyePlanM':t['eye'],'aimPlanM':(A+(B-A)*u).tolist(),'lensMm':24.}
  eye,a,f,rt,up,tan=axes(pp);x=near(eye,f,rt,up,tan,bv,pb)
  res.append(dict(eye=t['eye'],**x,passed=x['combinedNearestM']>=.23 and all(x['near5Clear'])))
 return res
def full(q,k,margin):return all(q['boxes'][a].get('eligible') and all(margin<=v<=1-margin for row in q['boxes'][a]['box']for v in row)for a in k)
def verify(out,write_masks):
 scene,meta=load('A0');assert meta==breadReceipt['sourceMeta']and meta==jr['meta'];setup(scene);bpy.context.view_layer.update()
 bv,os=source_bvh(scene);ss=snapshot_without_pose(scene)
 C,props,rows=prop.build(scene,bv,os,anc);assert rows==prevRows and snapshot_without_pose(scene)==ss
 pf=propfinger(props);pb,pi=bvprops(props);boxes=actual_boxes(os);names=meta['ownerNames'];shots=[];old=np.load(BA/'source-owner-masks.npz')
 for i,p in enumerate(story['poses']):
  row,n,m=shot(p,bv,os,pb,pi,boxes,names,out/f'shot-{i}-masks.npz' if write_masks else None);shots.append(row);rec['partialShots']=shots;save()
  if i==1:assert np.array_equal(n,old['nativeOwner'])and np.array_equal(m,old['propIndex'])and row['propCounts']==breadReceipt['sourceMasks']['counts'],'bridge actual original masks/32 props exact'
 e,o,x=shots
 gates={'entryBothShelvesWindow':all(e['ownerRayCounts'][k]>=6 for k in ('bread-b','bread-c','production-view')),'entryFullSubjectMargins':full(e,('bread-b','bread-c','production-view'),.025),'entryFloorReduced15Percent':e['floorRayCount']<=.85*o['floorRayCount'],'entryPropCentroidsNoLoss':len(e['propCentroidsSourceClear'])>=len(o['propCentroidsSourceClear']),'bridgeKnownBActualAndThreeFull':all(o['ownerRayCounts'][k]>=6 for k in keys[:3]) and full(o,keys[:3],.025),'returnCheckoutAndEntryVisible':x['ownerRayCounts']['cash']>=6 and x['ownerRayCounts']['entry']>=6,'returnBothFull5Pct':full(x,('cash','entry'),.05),'pathsNearAndAabbClear':True}
 paths=[pathcheck(story['poses'][i],story['poses'][i+1],story['paths'][i],bv,pb)for i in range(2)]
 gates['pathsNearAndAabbClear']=all(row['passed']for path in paths for row in path);rec['partialPaths']=paths;rec['partialGates']=gates;save()
 assert all(gates.values()),gates
 # Explicit pose-only stills; no eased path/render at intermediate samples.
 result=dict(rawSHA=PINS['A0'],breadReceiptSHA=H(BA/'receipt.json'),staticStorySHA=H(ST),sourceMeta=meta,propRowsExact=True,propGeometrySHA=pf,sourceSupport288=True,allStatic8GatesActual=gates,shots=shots,paths=paths,bridgeMasksExact=True,rig15SourceAnchor12Exact=True,bridgeExistingPNG_SHA=H(BA/'B.png'))
 assert snapshot_without_pose(scene)==ss and propfinger(props)==pf and H(A)==PINS['A0']
 return scene,props,ss,pf,result
args=sys.argv[sys.argv.index('--')+1:];assert len(args)in (2,4);mode,out=args[:2];out=P(out);assert mode in ('probe','render')and str(out).startswith('/tmp/')and not out.exists();out.mkdir()
rec=dict(terminal='HOLD_MUGI_BREAD_STORY_V2_ACTUAL',mode=mode,scope='three fixed still references only, two new captures + exact prior bridge actual alias only after source/camera/rig/props/masks match; no route continuity/video/physical/stock/quality admission',frames=[])
def save():(out/'receipt.json').write_text(json.dumps(rec,indent=2,sort_keys=True)+'\n')
try:
 scene,props,ss,pf,proof=verify(out,mode=='probe');rec['actualProof']=proof;save()
 if mode=='probe':rec['terminal']='PASS_MUGI_BREAD_STORY_V2_ACTUAL_CAMERA_PROBE_ONLY'
 else:
  assert len(args)==4 and H(P(args[2]))==args[3]
  old=json.loads(P(args[2]).read_text());assert old['terminal']=='PASS_MUGI_BREAD_STORY_V2_ACTUAL_CAMERA_PROBE_ONLY' and old['actualProof']==proof
  rec['probeReceiptSHA']=args[3];save()
  for i,p in enumerate(story['poses']):
   camera(scene,p);snap=snapshot(scene);assert snapshot_without_pose(scene)==ss and propfinger(props)==pf
   f=out/f'shot-{i}.png';assert not f.exists()
   if i==1:
    # Same prior actual source/rig/camera/32 props and exact native+prop masks;
    # preserve exact existing PNG bytes, explicitly label as historical alias.
    assert p==pose and proof['bridgeMasksExact'];shutil.copyfile(BA/'B.png',f)
    assert H(f)==H(BA/'B.png') and hashlib.sha256(png_rgb(f).tobytes()).hexdigest()==breadReceipt['frames'][1]['decodedRGBSHA']
    elapsed=None;kind='historical_actual_byte_exact_alias_not_rerender'
   else:
    scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;kind='fresh_actual_still'
   assert snapshot(scene)==snap and snapshot_without_pose(scene)==ss and propfinger(props)==pf and f.is_file()
   rgb=png_rgb(f);rec['frames'].append(dict(shot=i,kind=kind,pose=p,pngSHA=H(f),decodedRGBSHA=hashlib.sha256(rgb.tobytes()).hexdigest(),elapsedSec=elapsed));save()
  rec['terminal']='CAPTURED_MUGI_BREAD_STORY_V2_THREE_ACTUAL_STILL_REFERENCES_VISUAL_REVIEW_PENDING'
except Exception as e:rec['error']=repr(e);rec['traceback']=traceback.format_exc()
save();print(rec['terminal']);sys.exit(0 if rec['terminal'].startswith(('PASS','CAPTURED'))else 2)
