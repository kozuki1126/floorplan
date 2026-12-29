"""East34 entry reference actual STATIC ONLY. Prior exact source reconstruction prefix, no render, no CG props, no design mutation."""
import hashlib,sys,json
from pathlib import Path as P
D=P('/tmp/cafe-tabletop-context-v1');S=P('/tmp/east34-entry-source-v1');old_src=D/'detail-actual-v1.py'
assert hashlib.sha256(old_src.read_bytes()).hexdigest()=='58c325b4cedac089a8fb5fb6e267e3228f7e02e125641ad11b1f3b8625a52e23'
assert hashlib.sha256((D/'detail-actual-pins.json').read_bytes()).hexdigest()=='ff43e2ad8cb9206a6be75b9cef9bfdb1c88f24040795fc14439022afa9d21356'
assert sys.argv[sys.argv.index('--')+1:]==['static']
prefix=old_src.read_text().split(" eye=Vector(pre['cameraPose']['eyeWorldM']);",1)[0]
assert prefix.count("args=sys.argv[sys.argv.index('--')+1:]")==1
before="mode=args[0];out=D/('detail-actual-'+mode);assert not out.exists();out.mkdir()"
after="mode=args[0];out=S/'actual-static-v2';assert not out.exists();out.mkdir()"
assert prefix.count(before)==1;prefix=prefix.replace(before,after)
before="report={'terminal':'HOLD_EAST34_DETAIL_'+mode.upper(),'scope':'Separate fictional tabletop detail insert of unmodified East34 B-new-court scene. Not wide, real SKU, merchandise, stock, price, installation, physical support, optical, route or full video/quality approval.','nativeMutation':False,'historicalWideSourceHOLDsRetained':True,'frames':[]}"
after="report={'terminal':'HOLD_EAST34_ENTRY_ACTUAL_STATIC_ONLY','scope':'East34 standalone fictional exterior and interior reference shots; exact B-new-court base with no tabletop extras; closed-door hard edit; no render, native mutation, actual traversal, ownership outside fictional site, physical or quality/video admission.','nativeMutation':False,'historicalWideSourceHOLDsRetained':True,'frames':[]}"
assert prefix.count(before)==1;prefix=prefix.replace(before,after)
# V1 terminal HOLD was final rig() TypeError: loop variable q shadowed the already accepted eight-light recipe.
# Bind the exact same original list at definition, never alter any rig data, source geometry, thresholds or probes.
assert prefix.count(' def rig():return ')==1
prefix=prefix.replace(' def rig():return ',' def rig(q=q):return ')
# Original reconstruction source, import mapping, private pane correction, prior context, exact fourteen-light rig retained.
# Original separate detail prereg is verified only as source lineage and no candidate props are created.
tail=r'''
 priorS=jd(D/'detail-actual-static/receipt.json');assert H(D/'detail-actual-static/receipt.json')=='80bfbecce3e8e9ab3c56b62b73b4cc4e7d2c2bb4aa0dc367a3f5429de98c178d'
 assert priorS['terminal']=='PASS_EAST34_DETAIL_ACTUAL_STATIC_ONLY' and srcfp==priorS['combinedSourceFingerprint']=='e922a08b5cfa7d2fac70da0e155315bafd005a9c8f35e09f5b1ffa075759953f' and supp==priorS['sourceSupplementalFingerprint']=='a332100ee52a11bddbb920e0a2b8522a5d8492ece4737d94b59883478d6836b3'
 sourceProof=S/'raw-route-proof.json';mathP=S/'camera-math.json';sideP=S/'sidecar.json'
 for f,h in [(sourceProof,'207babb15bfe643acf0a89c9678527ee5791b128a243bc21745daee13acbd31a'),(mathP,'c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a'),(sideP,'a4d0d171014493759189e400bd281a776d83617550733f1798feef65267b6e14')]:assert H(f)==h
 sourceGate=jd(sourceProof);mathGate=jd(mathP);sidecar=jd(sideP)
 assert sourceGate['terminal']=='SOURCE_RAW_GLTF_ROUTE_SCOPED_PASS_NO_RENDERER_ADMISSION' and mathGate['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION'
 assert mathGate['poseSetSha256']=='c5a971e8115444ea35751bc13982b96b4b73a845ea0fdacf0f55692be9d9e66c' and mathGate['framesSha256']=='a643f5e4a629a06607590f57c4db73d654d59f49b6dee40173819d810094b51a'
 assert len(mathGate['frames'])==18 and sidecar['frameRate']==4 and [q['index'] for q in mathGate['frames'] if q['firstFrameOfShot']]==[0,6,12]
 assert sidecar['shots'][2]['transition']=={'kind':'hard-cut','reason':'closed-door-reference','openingId':'opening-fictional-cafe-morning-light-entry'}
 sb,so,st=bvh(source);assert len(st)==190800 and sum(len(o.data.loop_triangles)for o in imported if o.type=='MESH')==189990 and len([o for o in source if o.type=='MESH'])==987
 names=sorted({own(o)for o in so}|{'world'});ids={v:i for i,v in enumerate(names)}
 def V(g):return Vector((g[0],-g[2],g[1]))
 def hit(eye,d,limit=100):
  a=sb.ray_cast(eye,d.normalized(),limit)
  if a[0] is None:return None
  o=so[a[2]];r=base.object_role(o);p=r['sourceProps']
  return {'object':o.name,'owner':own(o),'sourceProps':p,'distanceM':float(a[3]),'pointBlenderM':list(a[0]),'contextRole':str(o['sourceRole']) if o.get('presentationContextOnly') else None,'normalBlender':list(a[1])}
 def match(actual,expect,target):
  if not actual:return False
  p=actual['sourceProps']
  if target.startswith('doorLeaf'):return p.get('sourceOpeningId')==sidecar['shots'][2]['transition']['openingId'] and p.get('openingDoorLeaf')==True and p.get('leafIndex')==int(target[-1])
  if target=='frontSign':return p.get('facadeRole')=='signage-glyph'
  return actual['owner']==expect['owner'] or actual['object']==expect['owner']
 report.update(sourceRawSha256=H(R),sourceFingerprint=old['sourceFingerprint'],priorContextFingerprint=old['priorContextFingerprint'],newContextFingerprint=old['newContextFingerprint'],combinedSourceFingerprint=srcfp,sourceSupplementalFingerprint=supp,sourcePrivateDirectedSha256=pre['privateDirectedSourceSHA'],acceptedPanePrecisionCandidateExact=True,actualTriangleRoster={'native':189990,'oldSite':90,'court':720,'total':len(st),'meshObjects':987},rig=rig(),settings=config(scene),sourceGateSHA=H(sourceProof),cameraMathSHA=H(mathP),cameraSidecarSHA=H(sideP),actualSamples=[],actualOwnerWitnesses=[],closedDoor=[],representativeMasks=[],gates={})
 for x,oldh in zip((.05,1.05),sourceGate['closedDoorRays']):
  h=hit(V([x,1.62,6.15]),Vector((0,1,0)),.8)
  ok=match(h,oldh,'doorLeaf'+str(oldh['leaf'])) and abs(h['distanceM']-oldh['distanceM'])<=.005
  report['closedDoor'].append({'actual':h,'source':oldh,'pass':bool(ok)})
 for si,(shot,rawshot) in enumerate(zip(sidecar['shots'],sourceGate['shots'])):
  aim0=shot['aim']['track']['keys'][0];aim=V([aim0['xMm']/1000-4.5,aim0['flMm']/1000,aim0['yMm']/1000-5.75]);lens=shot['lens']['focalLengthMm'];assert len(rawshot['samplesDetail'])==61
  for q in rawshot['samplesDetail']:
   eye=V(q['eye']);f=(aim-eye).normalized();r=f.cross(Vector((0,0,1))).normalized();u=r.cross(f).normalized();near=[]
   for dx,dy in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1)):
    near.append(hit(eye,f+dx*r*18/lens+dy*u*10.125/lens,.35))
   # Actual downward support and non-ground body envelope. No accessibility certification.
   ground=hit(eye,Vector((0,0,-1)),3); expectedGrade=q['fictionalGroundFL'];expectedRole=('street','entrance-approach',None)[si]
   gpass=ground is not None and abs(ground['pointBlenderM'][2]-expectedGrade)<=.002 and ((ground['contextRole']==expectedRole) if si<2 else ground['owner']=='Shell_Floor')
   head=hit(eye,Vector((0,0,1)),4);hpass=si<2 or (head is not None and head['owner']=='ceiling-fictional-cafe-P0-service-reference-v1' and abs(head['pointBlenderM'][2]-2.74)<=.002)
   nearest=[]
   for h in (.5,1.0,eye.z-expectedGrade):
    pt=Vector((eye.x,eye.y,expectedGrade+h));k=sb.find_nearest(pt);nearest.append(float(k[3]) if k[0] is not None else 100.)
   ok=all(x is None for x in near) and q['bodyBoundaryOrAabbM']>=.35 and min(nearest)>=.35 and gpass and hpass
   report['actualSamples'].append({'shot':shot['id'],'time':q['time'],'eyeBlenderM':list(eye),'nativeBoundaryM':q['bodyBoundaryOrAabbM'],'ground':ground,'head':head,'bodyNearestM':nearest,'near':near,'pass':bool(ok)})
  for q in rawshot['rawFirstHits']:
   origin=next(x for x in rawshot['samplesDetail'] if x['time']==q['time']);eye=V(origin['eye']);expect=q['first'];target=q['target'];pt=V(q.get('point',expect['point']))
   h=hit(eye,pt-eye,(pt-eye).length+.1)
   ok=match(h,expect,target)and abs(h['distanceM']-expect['distanceM'])<=.005
   report['actualOwnerWitnesses'].append({'shot':shot['id'],'time':q['time'],'target':target,'expected':expect,'actual':h,'pass':bool(ok)})
 report['gates'].update(body183All=len(report['actualSamples'])==183 and all(q['pass']for q in report['actualSamples']),near915All=sum(len(q['near'])for q in report['actualSamples'])==915 and all(all(v is None for v in q['near'])for q in report['actualSamples']),sourceOwnerDistanceAll=all(q['pass']for q in report['actualOwnerWitnesses']),bothClosedDoorRays=len(report['closedDoor'])==2 and all(q['pass']for q in report['closedDoor']))
 put(out/'receipt.json',report);assert all(report['gates'].values()),'actual source support/near/owner closed door'
 # Every planned pose actual camera transform with fixed canonical lens. Three still-anchor masks only.
 cd=bpy.data.cameras.new('EAST34 entry reference');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
 report['cameraTransforms']=[]
 for p in mathGate['frames']:
  actual=adj.set_camera(scene,cam,p);report['cameraTransforms'].append({'index':p['index'],'shot':p['shotId'],'actual':actual})
 masks={};features={}
 # Precompute typed owner codes once per imported mesh; no per-ray hierarchy work.
 objectCodes={}
 for o in source:
  if o.type!='MESH':continue
  owner=own(o);sp=base.object_role(o)['sourceProps'];fc=0
  if sp.get('sourceOpeningId')==sidecar['shots'][2]['transition']['openingId'] and sp.get('openingDoorLeaf')==True:fc=1+int(sp['leafIndex'])
  elif sp.get('facadeRole')=='signage-glyph':fc=3
  elif o.get('presentationContextOnly'):fc=4
  elif owner=='Shell_Floor':fc=5
  objectCodes[o.name]=(ids[owner],fc)
 triangleCodes=np.asarray([objectCodes[o.name] for o in so],dtype=np.uint16)
 for fi in (2,8,14):
  p=mathGate['frames'][fi];actual=adj.set_camera(scene,cam,p);eye=Vector(p['blenderEyeM']);f=Vector(p['blenderForward']).normalized();u=Vector(p['blenderUp']).normalized();r=f.cross(u).normalized();hf=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
  arr=np.zeros((360,640),np.uint16);feat=np.zeros_like(arr,np.uint8);cnt=collections.Counter()
  for y in range(360):
   for x in range(640):
    ray=(f+r*((x+.5)/320-1)*hf+u*(1-(y+.5)/180)*vf).normalized();a=sb.ray_cast(eye,ray,100)
    if a[0] is None:arr[y,x]=ids['world'];continue
    arr[y,x],feat[y,x]=triangleCodes[a[2]]
  hist=np.bincount(arr.ravel(),minlength=len(names));count={k:int(hist[i])for k,i in ids.items() if hist[i]};fcount={str(i):int((feat==i).sum())for i in range(1,6)}
  targets=['fixture-fictional-cafe-morning-light-seat0-t','fixture-fictional-cafe-morning-light-seat1-t','fixture-fictional-cafe-service-redesign-bl005-reference','fixture-fictional-cafe-morning-light-pickup-table-reference']
  if fi==2: ok=fcount['1']>=100 and fcount['2']>=100 and fcount['3']>=1 and fcount['4']>=100
  elif fi==8:ok=fcount['1']>=100 and fcount['2']>=100 and fcount['4']>=100
  else:ok=all(count.get(k,0)>=100 for k in targets)and fcount['5']>=100
  masks['owner'+str(fi)]=arr;features['feature'+str(fi)]=feat
  report['representativeMasks'].append({'frame':fi,'actualCamera':actual,'counts':count,'featureCounts':fcount,'pass':bool(ok)})
 report['gates']['all18ActualCameraTransforms']=len(report['cameraTransforms'])==18
 report['gates']['threeActualAnchorMasks']=len(report['representativeMasks'])==3 and all(q['pass']for q in report['representativeMasks'])
 np.savez_compressed(out/'anchor-masks.npz',ownerNames=np.asarray(names),**masks,**features);report['anchorMaskSha256']=H(out/'anchor-masks.npz')
 assert base.digest(source)==srcfp and light.supplemental(source)==supp and rig()==old['referenceRig'] and config(scene)==old['settingsTuple'] and len([o for o in scene.objects if o.type=='LIGHT'])==14 and len([o for o in scene.objects if o.type=='MESH'])==987
 report['gates']['sourceRigGeometryExact']=True
 for p0,h in pins.items():assert H(p0)==h
 assert all(report['gates'].values()),'actual anchor camera mask coverage'
 report['terminal']='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY'
except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_ENTRY_ACTUAL_STATIC_ONLY')
finally:
 if restore is not None:
  try:restore();assert base.digest(imported)==original_fp;report['privatePrecisionA1Exact']=True
  except Exception as e:report.update(rollbackError=repr(e),terminal='HOLD_EAST34_ENTRY_ACTUAL_STATIC_ONLY')
put(out/'receipt.json',report);print(report['terminal'],flush=True);sys.exit(0 if report['terminal'].startswith('PASS_') else 2)
'''
assert 'bpy.ops.render.render' not in prefix+tail
exec(compile(prefix+tail,str(old_src),'exec'))
