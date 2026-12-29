"""Root-only East34 seat0 CG-only candidate B static materialization on exact V5 base snapshot.
All source/route/render/local gates preserved. New actual support/visibility unproven until root executes.
No renderer or native placement. Separate compressed B .blend only after actual candidate static PASS."""
from pathlib import Path as P
import hashlib,json,sys,os
S=P('/tmp/east34-entry-source-v1');B_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-seat0-cg-delta-v1')
src=S/'v5-fresh-reopen-render-capped.py';assert hashlib.sha256(src.read_bytes()).hexdigest()=='c5008fae8f5fef262d61b4daf2d915d6cd3bda88e7d37dcc95d15c30550f11b6'
assert sys.argv[sys.argv.index('--')+1:]==['materialize-seat0'];assert not B_ROOT.exists()
sys.argv=sys.argv[:sys.argv.index('--')+1]+['14']
prefix=src.read_text().split(" guard();report['freshPreRenderSourceCameraRigExact']=True;",1)[0]
before="out=V5_ROOT/('render-'+str(fi));assert not out.exists();out.mkdir()";after="out=B_ROOT/'materialized-B';assert not out.exists();B_ROOT.mkdir();out.mkdir()"
assert prefix.count(before)==1;prefix=prefix.replace(before,after)
tail=r'''
 import numpy as np,collections,math,resource,signal,gc
 from mathutils import Vector
 from mathutils.bvhtree import BVHTree
 guard();report.update(terminal='HOLD_EAST34_SEAT0_CG_B_STATIC',scope='One exact existing four-object fictional coffee tabletop recipe on seat0 only; CG-only source, no stock/native/price/real product/physical support or video claim. Fresh base V5 snapshot exact. Actual static local support/ownership/route checks only; no render.',historicalBaselineFrame14PngSHA='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6')
 base14=V5_ROOT/'render-14/receipt.json';image14=V5_ROOT/'render-14/anchor-14.png';assert H(base14)=='ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6'and H(image14)==report['historicalBaselineFrame14PngSHA']
 b14=jd(base14);assert b14['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'and b14['snapshotReadOnlyExact']and b14['freshPostRenderSourceCameraRigExact']and b14['materializationReceiptSHA']==materialSHA and b14['frames'][0]['frameIndex']==14
 delta=S/'seat0-cg-only-source-delta-v1.json';recipePath=D/'fictional-tabletop-recipe.json';N=P('/tmp/cafe-asset-lane/east34.floorplan.json')
 assert H(delta)=='927ea2be95c7e32a1670ba8e1b01a7688af10e2c2b54cc1cd6968154b5e818ff' and H(recipePath)=='08d0c77383d8dcd6d9d054c28a183628cce491eabc6d6f9490922cf9e7ec16f4' and H(N)=='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
 ds=jd(delta);recipe=jd(recipePath);target=ds['host']['id'];assert target=='fixture-fictional-cafe-morning-light-seat0-t'
 native=jd(N);f=next(q for q in native['fixtures']if q['id']==target);assert len(native['fixtures'])==34 and f['assetPresetId']=='ikea-sandsberg-09420394-black'and [f[k]for k in ('x','y','width','depth','height','rotation')]==[2.35,6.9,1.1,.67,.75,0]
 center=Vector(ds['placement']['transformBlenderM']['translation']);assert (center-Vector((-1.73,-1.655,.75))).length<1e-7 and recipe['totalTriangles']==1344 and recipe['newTextureImages']==0
 names=[q['name']for q in recipe['props']];assert names==[x['name']for x in ds['recipe']['existingRoles']]and len(names)==4
 def own(o):
  if o is None:return 'world'
  if o.get('cgOnlyTabletopRole'):return str(o['cgOnlyTabletopRole'])
  if o.get('presentationContextOnly'):return 'context:'+str(o.get('sourceRole'))
  r=base.object_role(o);return str(r['sourceId']or r['sourceProps'].get('facadeRole')or o.name)
 def bvh(objects):
  verts=[];tris=[];owners=[];src=[]
  for o in objects:
   if o.type!='MESH':continue
   d=o.data;d.calc_loop_triangles();off=len(verts);vv=[tuple(o.matrix_world@v.co)for v in d.vertices];verts.extend(vv)
   for t in d.loop_triangles:
    ix=tuple(int(i)for i in t.vertices);tris.append(tuple(off+i for i in ix));owners.append(o);src.append([vv[i]for i in ix])
  return BVHTree.FromPolygons(verts,tris,all_triangles=True),owners,np.asarray(src,dtype=np.float64)
 def rb(t,owners):return own(owners[t[2]])if t[2]is not None else 'world'
 sb,so,st=bvh(source);assert len(st)==190800
 # Existing table exact actual downward support, prior 9 rays with unchanged tolerance.
 support=[]
 for x in (-.10,0,.10):
  for y in (-.06,0,.06):
   o=center+Vector((x,y,.10));hit=sb.ray_cast(o,Vector((0,0,-1)),.2);ok=hit[0]is not None and rb(hit,so)==target and abs(hit[0].z-.75)<=2e-5 and abs(hit[3]-.1)<=2e-5
   support.append({'origin':list(o),'owner':rb(hit,so),'point':list(hit[0])if hit[0]else None,'distanceM':float(hit[3])if hit[0]else None,'pass':bool(ok)})
 assert all(x['pass']for x in support),'seat0 support9'
 # Create the one candidate; exact recipe local vertices/faces, unchanged colors/finish. Four objects only.
 col=bpy.data.collections.new(ds['placement']['collection']);scene.collection.children.link(col);props=[]
 lin=lambda z:z/12.92 if z<=.04045 else ((z+.055)/1.055)**2.4
 for q in recipe['props']:
  role=q['name'];name=ds['placement']['nameNamespace']+role;assert bpy.data.objects.get(name)is None and bpy.data.materials.get(name+'__mat')is None
  me=bpy.data.meshes.new(name+'__mesh');me.from_pydata(q['verticesLocalM'],[],q['faces']);me.update();me.calc_loop_triangles();assert len(me.loop_triangles)==q['triangleCount']
  o=bpy.data.objects.new(name,me);col.objects.link(o);o.location=center;o['cgOnlyTabletopRole']=role;o['referenceHostId']=target;o['presentationContextOnly']=True;o['sourceRole']=role;o['contextClassification']='fictional-CG-only-seat0-tabletop-v1'
  mat=bpy.data.materials.new(name+'__mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');mr0=q['material'];rgb=tuple(lin(int(mr0['sRGB'][i:i+2],16)/255)for i in (1,3,5));bs.inputs['Base Color'].default_value=(*rgb,1);bs.inputs['Roughness'].default_value=mr0['roughness'];bs.inputs['Metallic'].default_value=mr0['metallic'];mat.diffuse_color=(*rgb,1);me.materials.append(mat);props.append(o)
 bpy.context.view_layer.update()
 for o,q in zip(props,recipe['props']):
  actual=np.array([list(o.matrix_world@v.co)for v in o.data.vertices]);expect=np.asarray(q['verticesLocalM'])+np.asarray(center);assert np.max(abs(actual-expect))<=2e-6 and [list(t.vertices)for t in o.data.loop_triangles]==q['faces']and own(o)==q['name'];assert o.get('referenceHostId')==target
  bs=o.data.materials[0].node_tree.nodes.get('Principled BSDF');mr0=q['material'];assert max(abs(bs.inputs['Base Color'].default_value[k]-lin(int(mr0['sRGB'][1+k*2:3+k*2],16)/255))for k in range(3))<1e-6 and abs(bs.inputs['Roughness'].default_value-mr0['roughness'])<1e-6 and abs(bs.inputs['Metallic'].default_value-mr0['metallic'])<1e-6
 assert c.image_closure(props)==[] and c.tri_count(props)==1344
 candfp=base.digest(props);candsupp=light.supplemental(props);candrows=c.roster(props,base);bGroups={**groups,'seat0CGProps':[o.name for o in props]}
 pb,po,pt=bvh(props);assert len(pt)==1344
 lo,hi=pt.min((0,1)),pt.max((0,1));volume=np.all(np.minimum(st.max(1),hi)-np.maximum(st.min(1),lo)>1e-6,axis=1);overlaps=sb.overlap(pb)
 overlapOK=all(own(so[i])==target and np.max(abs(st[i,:,2]-.75))<=2e-5 and np.min(pt[j,:,2])>=.75-2e-5 for i,j in overlaps)
 assert not volume.any()and overlapOK,'source volume/contact gate'
 # Existing exact pose and actual original source mask must reproduce historical V3 frame14 without pixel tolerance.
 eye=Vector(pose['blenderEyeM']);F=Vector(pose['blenderForward']).normalized();UP=Vector(pose['blenderUp']).normalized();RT=F.cross(UP).normalized();tanH=18/22;tanV=10.125/22
 oldMask=np.load(maskPath,allow_pickle=False);nativeNames=oldMask['ownerNames'].tolist();ids={k:i for i,k in enumerate(nativeNames)};assert len(ids)==len(nativeNames)==229 and set(ids)=={own(o)for o in so}|{'world'}
 nativeMask=np.zeros((360,640),np.uint16);new=np.full((360,640),-1,np.int16);host=np.zeros((360,640),bool);protected=host.copy();floor=host.copy();intercept=collections.Counter();codes=np.asarray([ids[own(o)]for o in so],np.uint16);propCodes=np.asarray([names.index(own(o))for o in po],np.int16)
 for y in range(360):
  for x in range(640):
   ray=(F+RT*((x+.5)/320-1)*tanH+UP*(1-(y+.5)/180)*tanV).normalized();oldHit=sb.ray_cast(eye,ray,100);newHit=pb.ray_cast(eye,ray,100)
   i=ids['world']if oldHit[2]is None else int(codes[oldHit[2]]);owner=nativeNames[i];nativeMask[y,x]=i;host[y,x]=owner==target;protected[y,x]=owner!=target and owner.startswith(('fixture-','opening-'));floor[y,x]=owner=='Shell_Floor'
   if newHit[2]is not None and(oldHit[2]is None or newHit[3]<oldHit[3]-1e-6):new[y,x]=propCodes[newHit[2]];intercept[owner]+=1
 histExact=np.array_equal(nativeMask,oldMask['owner14']);histDiff=int(np.sum(nativeMask!=oldMask['owner14']));assert histExact,'actual V5 base dense owner differs from accepted V3 frame14'
 oldMask.close();pix=new>=0;counts={n:int((new==j).sum())for j,n in enumerate(names)};ret=100*float((host&~pix).sum()/host.sum())
 vv=pt.reshape(-1,3)-np.asarray(eye);depth=vv@np.asarray(F);assert depth.min()>.05
 xy=np.column_stack(((1+vv@np.asarray(RT)/(depth*tanH))*320,(1-vv@np.asarray(UP)/(depth*tanV))*180));bb=[xy.min(0).tolist(),xy.max(0).tolist()];margin=float(min(bb[0][0],bb[0][1],640-bb[1][0],360-bb[1][1]))
 # Candidate-only route geometry checks against immutable exact source. Recomputed new candidate rays; accepted original V3 route proof stays historical, no whole new native path admission.
 shotBy={q['id']:q for q in side['shots']};routeActual=a['actualSamples'];routeChecks=[];nearChecks=0;witnessChecks=[]
 for q in routeActual:
  sh=shotBy[q['shot']];k=sh['aim']['track']['keys'][0];aim=Vector((k['xMm']/1000-4.5,5.75-k['yMm']/1000,k['flMm']/1000));ep=Vector(q['eyeBlenderM']);fwd=(aim-ep).normalized();rt=fwd.cross(Vector((0,0,1))).normalized();up=rt.cross(fwd).normalized();lens0=sh['lens']['focalLengthMm']
  nearest=[]
  floorZ=q['ground']['pointBlenderM'][2]
  for z0 in (.5,1.0,ep.z-floorZ):
   h=pb.find_nearest(Vector((ep.x,ep.y,floorZ+z0)));nearest.append(float(h[3])if h[0]is not None else 100.)
  hits=[]
  for dx,dy in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1)):
   h=pb.ray_cast(ep,(fwd+dx*rt*18/lens0+dy*up*10.125/lens0).normalized(),.35);nearChecks+=1;hits.append(h[0]is not None)
  routeChecks.append({'shot':q['shot'],'time':q['time'],'minCandidateBodyM':min(nearest),'newNearHits':sum(hits),'pass':min(nearest)>=.35 and not any(hits)})
 for q in a['actualOwnerWitnesses']:
  ep=Vector(next(z['eyeBlenderM']for z in routeActual if z['shot']==q['shot']and z['time']==q['time']));point=Vector(q['actual']['pointBlenderM']);dist=q['actual']['distanceM'];hit=pb.ray_cast(ep,(point-ep).normalized(),max(0,dist-1e-6));witnessChecks.append({'shot':q['shot'],'time':q['time'],'target':q['target'],'candidateBeforeOriginal':hit[0]is not None})
 doorChecks=[]
 for x,q in zip((.05,1.05),a['closedDoor']):
  hit=pb.ray_cast(Vector((x,-6.15,1.62)),Vector((0,1,0)),max(0,q['actual']['distanceM']-1e-6));doorChecks.append(hit[0]is None)
 gates={'support9':len(support)==9 and all(q['pass']for q in support),'volumeOverlap0':not volume.any(),'coplanarTableContactOnly':overlapOK,'exactHistoricalBaseMask':histExact,'sameTableOnly':set(intercept)=={target},'hostRetain90':ret>=90,'frameMargin12':margin>=12,'newMin100':int(pix.sum())>=100,'trayMin30':counts[names[0]]>=30,'saucerMin10':counts[names[1]]>=10,'cupMin20':counts[names[2]]>=20,'napkinMin8':counts[names[3]]>=8,'candidateBody183Near915':len(routeChecks)==183 and nearChecks==915 and all(q['pass']for q in routeChecks),'candidate33PriorWitnessesRetained':len(witnessChecks)==33 and not any(q['candidateBeforeOriginal']for q in witnessChecks),'candidateBothClosedDoorRaysRetained':len(doorChecks)==2 and all(doorChecks)}
 np.savez_compressed(out/'seat0-actual-owner-masks.npz',native=nativeMask,ownerNames=np.asarray(nativeNames),new=new,propNames=np.asarray(names),host=host,protected=protected,floor=floor)
 report.update(candidateDeltaSha256=H(delta),candidateRecipeSha256=H(recipePath),target=target,candidateCenterBlenderM=list(center),actualLocalStaticGates=gates,actualLocalValues={'support9':support,'positiveVolumeOverlapTriangles':int(volume.sum()),'sourceCoplanarOverlapPairs':len(overlaps),'historicalBaseOwnerDiffPixels':histDiff,'newPixels':int(pix.sum()),'byProp':counts,'intercept':dict(intercept),'originalHostPixels':int(host.sum()),'hostRetainedPercent':ret,'frameBoundsPx':bb,'frameMarginPx':margin,'protectedPixels':int(protected.sum()),'floorPixels':int(floor.sum()),'newRouteBodyNearChecks':routeChecks,'newWitnessChecks':witnessChecks,'closedDoorCandidateNoNewHits':doorChecks},candidateMaskSHA=H(out/'seat0-actual-owner-masks.npz'),candidateFingerprint=candfp,candidateSupplementalFingerprint=candsupp,candidateSourceRoster=candrows,candidateGroups=bGroups,expectedCandidateTriangles=192144,expectedCandidateMeshObjects=991,newTextureImages=0)
 put();assert all(gates.values()),'candidate actual local static/route HOLD'
 def bguard():
  bpy.context.view_layer.update();assert c.grouped(scene,bGroups) and scene.camera==cam and c.same(c.camera(cam),selectedCamera)
  assert base.digest(source)==fp and light.supplemental(source)==supp and c.same(c.roster(source,base),sourceRows)and c.same(c.image_closure(source),packed)and c.same(c.world(scene),world)
  assert c.rig(scene,groups,pf,adj,light)==rig and c.config(scene)==a['settings']and len([o for o in scene.objects if o.type=='LIGHT'])==14 and len([o for o in scene.objects if o.type=='MESH'])==991 and all(not o.hide_render for o in source+props)
  assert base.digest(props)==candfp and light.supplemental(props)==candsupp and c.same(c.roster(props,base),candrows)and c.image_closure(props)==[]and c.tri_count(source+props)==192144
  assert H(snapshot)==mr['snapshot']['sha256']and H(materialPath)==materialSHA and H(acceptedPath)==acceptedSHA and H(maskPath)==a['anchorMaskSha256']and H(delta)==report['candidateDeltaSha256'] and H(recipePath)==report['candidateRecipeSha256']
 bguard();report['baseCandidatePreSaveExact']=True
 del sb,so,st,pb,po,pt,nativeMask,new,pix,host,protected,floor,volume,overlaps,xy,vv,depth,codes,propCodes;gc.collect()
 disk=c.resource(B_ROOT);reserve=300*1024**2;rawCap=min(100*1024**2,disk['stageFreeBytes']-reserve);oldLimit=resource.getrlimit(resource.RLIMIT_FSIZE);cap=rawCap if oldLimit[0]==resource.RLIM_INFINITY else min(rawCap,oldLimit[0]);cap=cap if oldLimit[1]==resource.RLIM_INFINITY else min(cap,oldLimit[1])
 assert cap>=32*1024**2 and min(disk['tmpFreeBytes'],disk['stageFreeBytes'])>=reserve,('DISK_SNAPSHOT_HOLD',disk,cap)
 report['snapshotDiskGuard']={'reserveBytes':reserve,'capBytes':cap,'compressed':True,'filesystemLimitEnforced':True};report['resourceBeforeSnapshotSave']=disk
 Bfile=out/'seat0-B-accepted.blend';assert not Bfile.exists();put();oldSig=signal.signal(signal.SIGXFSZ,signal.SIG_IGN);resource.setrlimit(resource.RLIMIT_FSIZE,(cap,oldLimit[1]))
 try:bpy.ops.wm.save_as_mainfile(filepath=str(Bfile),check_existing=False,compress=True,copy=True)
 finally:resource.setrlimit(resource.RLIMIT_FSIZE,oldLimit);signal.signal(signal.SIGXFSZ,oldSig)
 assert Bfile.is_file()and 0<Bfile.stat().st_size<=cap;bguard();df=c.resource(B_ROOT);assert min(df['tmpFreeBytes'],df['stageFreeBytes'])>=reserve
 report['candidateSnapshot']={'file':Bfile.name,'bytes':Bfile.stat().st_size,'sha256':H(Bfile),'compression':True,'capBytes':cap,'reserveBytes':reserve,'copySave':True};report['baseCandidatePostSaveExact']=True;report['resourceAfterSnapshotSave']=df;report['snapshotReadOnlyBaseExact']=True
 report['terminal']='MATERIALIZED_EAST34_SEAT0_CG_B_STATIC_PASS_PENDING_FRESH_CAUSAL_STILLS'
except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_SEAT0_CG_B_STATIC')
put();print(report['terminal'],flush=True);sys.exit(0 if report['terminal'].startswith('MATERIALIZED_')else 2)
'''
assert 'bpy.ops.render.render' not in prefix+tail
exec(compile(prefix+tail,str(src),'exec'))
