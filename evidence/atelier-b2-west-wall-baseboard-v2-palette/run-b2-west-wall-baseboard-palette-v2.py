"""B2 palette V2 two fresh96spp true-crop captures; historical A0 verified read-only, new inverse A1."""
import pathlib,hashlib,ast,os,json,sys,shutil
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
assert sys.argv[sys.argv.index('--')+1:]==['3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c']
assert os.environ.get('B2_WEST_BASEBOARD_PALETTE_PERMIT')=='root-authorized-b2-west-baseboard-palette-v2'
assert int(next(x.split()[1] for x in P('/proc/meminfo').read_text().splitlines() if x.startswith('MemAvailable:')))>=4500000
assert shutil.disk_usage('/tmp').free>=50*1024**2
R=P('/tmp/atelier-right2-successor-v1');hist=P('/tmp/atelier-right2-successor-b2-v2-preview-actual');actual=P('/tmp/atelier-b2-frame4-full96-v1-actual')
pins={hist/'receipt.json':'d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021',hist/'B2-frame4.png':'98742ffde0f51acfd285cb40b5bad62d23600be30f6ec0c1845288cda8e7e29f',actual/'receipt.json':'ae7d0b33bb59dafe29ae587e1276d2b2a7aed81d08df82e2fad99f3db53f64e9',actual/'independent.json':'399eacd0830e44a879141a4d45c0500a0bd872dbdffa0a19cbda3d3a5a00d5f0',actual/'b2-frame4-hi-owners.npz':'59c78a721a8ea956e89046daf3b665f81df0650d821cdeb2ff99cb375cdc905f',P('/tmp/atelier-b2-agx-distribution-v1-actual/independent.json'):'ae965c84c9f4c419af92301af8fd53cff99c298ef84462c33fb7c37c9977e0a0',R/'b2-preview-v2.py':'bf53e886f4a43de3f9878415144a3d7d431c11865ae1cf91711e5e539821de3d'}
assert all(H(p.read_bytes())==sha for p,sha in pins.items())
a=json.loads((actual/'independent.json').read_bytes());g=json.loads(P('/tmp/atelier-b2-agx-distribution-v1-actual/independent.json').read_bytes());assert a['terminal']=='HOLD_B2_FRAME4_FULL96_LOCAL_QUALITY' and g['terminal']=='B2_AGX_OBSERVED_DISTRIBUTION_MAPPING_DECOMPOSITION_PASS_ONLY' and g['priorB2HOLDUnchanged']
assert os.environ.get('B2_DIAG_LOG_SHA')=='be25cd0efac69e358cd96644d6509dc5e59e40a94a1427c7b0233f401b9477c9' and os.environ.get('B2_DIAG_MARKER_SHA')=='d9321c304555e47a7905e9f19a0f535709a7b83645e10f6c0309263486bef6a7'
v1=P('/tmp/atelier-b2-west-wall-baseboard-v1-actual')
v1pins={'receipt.json':'d09c5bb10bb47fe50306949af74ddbf4cf9d7ed8275c02cd092ca19520cc65e6','independent.json':'096357ecf4b44c54b1ca278b5fdf87f03acd992664ff273e43ee41823829b0d1','baseboard-owner-aba.npz':'f4d2cff562e564606dd5eaeddc5d2f193391fdf070ab9c6f640e3b4b03a557d0','A0.png':'bcfa5ada0b3bf33f4841b631159f96cca6e5c4851f8d41d7192c8b7ff3b8cf9e','A0.exr':'9a11ff83bb8bf6b1760ea5f219d8108c686fcb09397aff4641d6768c952f1d7f','A1.png':'691312daf25ae5586172ad2eda770ec6ed3c7b6b691c25927fb37cd1846658a2','A1.exr':'da809a9cbf649f298aaf283475f51eaf210eb8e2913ff98d00cfc7efbc6f17e6','B.png':'f85444df3629efeaa9a321109e3cb17669e2d3eba450472381b0054f7f2db4d7','B.exr':'40092a6d6121fdf3884c724be1026f97efcdbfb899a78493bcc4366164475ff8'}
assert all(H((v1/k).read_bytes())==v for k,v in v1pins.items())
a=json.loads((v1/'independent.json').read_bytes());assert a['terminal']=='HOLD_B2_WEST_WALL_BASEBOARD_V1_LOCAL' and len(a['gates'])==33 and sum(a['gates'].values())==32 and not a['gates']['TrimEdgeContrastAtLeast4DN60pctColumns'] and a['gates']['A0A1DecodedPNGExact'] and a['gates']['A0A1FloatEXRExact']
s=(R/'b2-preview-v2.py').read_text();s=s.replace('/tmp/atelier-right2-successor-b2-v2-preview-actual','/tmp/atelier-b2-west-wall-baseboard-palette-v2-actual').replace('HOLD_B2_ACTUAL_PREVIEW_V2','HOLD_B2_WEST_WALL_BASEBOARD_PALETTE_V2')
a=s.index("  recB(rr0);p=out/'B2-frame4.png';")
b=s.index(");recB(rr0)'''",a)+len(");recB(rr0)")
tail=r"""  import struct,resource,threading,shutil
  hist=P('/tmp/atelier-right2-successor-b2-v2-preview-actual')
  hr=json.loads(read(hist/'receipt.json','d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021'))
  v1root=P('/tmp/atelier-b2-west-wall-baseboard-v1-actual')
  v1rec=json.loads(read(v1root/'receipt.json','d09c5bb10bb47fe50306949af74ddbf4cf9d7ed8275c02cd092ca19520cc65e6'))
  v1audit=json.loads(read(v1root/'independent.json','096357ecf4b44c54b1ca278b5fdf87f03acd992664ff273e43ee41823829b0d1'))
  need(v1rec['sourceInverseExact'] and v1audit['terminal']=='HOLD_B2_WEST_WALL_BASEBOARD_V1_LOCAL' and v1audit['gates']['A0A1DecodedPNGExact'] and v1audit['gates']['A0A1FloatEXRExact'],'historical V1 HOLD and prior exact A0/A1 witness')
  # Read actual pinned GLB material values; derive exactly the one fictional palette change.
  glb=read(GLB,GS);size,kind=struct.unpack_from('<II',glb,12);need(kind==0x4e4f534a,'source exact GLB JSON chunk');j=json.loads(glb[20:20+size])
  rack=j['materials'][55];oldwall=j['materials'][37]
  need(rack['name']=='Black powder coated slim steel pipe' and oldwall['name']=='壁・白塗装','existing palette source material identities')
  rc=rack['pbrMetallicRoughness']['baseColorFactor'];wc=oldwall['pbrMetallicRoughness']['baseColorFactor']
  need(rc==[.02199999988079071,.02500000037252903,.02800000086426735,1] and wc==[.85499260812105,.8148465722120952,.7230551289161951,1],'exact source color factors')
  color=[.95*rc[i]+.05*wc[i]for i in range(3)]+[1]
  need(color==[.06364963029280368,.06449232896450734,.06275275726686373,1],'fixed V2 palette formula');del glb,j,rack,oldwall
  need(v1rec['candidate']['material']['roughness']==float(np.float32(.55)) and v1rec['candidate']['material']['metallic']==v1rec['candidate']['material']['emissionStrength']==0,'V1 candidate other material settings exact')
  need(all(rr0[k]==hr[k] for k in ('canonicalSemanticSourceSHA','hiMaskSHA','hiOwnerDigest','lowOwnerDigest','pose','quaternion','richFingerprint','rightFingerprint')),'same exact prior B2 source and frame optics')
  need(rr0['canonicalSemanticSourceSHA']=='48951e1154206eebe98909d6b9c88cebbd54e6845fe524f685b628a105dc1066' and full[3]==71516,'exact source')
  nativePlan=json.loads(read(S/'candidate-private-native-v2.floorplan.json',NS));wallid='wall-atelier-facility-west-reference';floorid='Shell_Floor';name='CG_ONLY_ATELIER_WEST_BASEBOARD';wall=next(w for w in nativePlan['walls'] if w['id']==wallid)
  need(wall['start']=={'x':0,'y':10.8} and wall['end']=={'x':0,'y':0} and wall['thickness']==.12 and wall['baseOffset']==0 and wall['materialId']=='mat_wall_white' and not any(q['hostWallId']==wallid for q in nativePlan['openings']),'exact wall and no hosted openings')
  need(nativePlan['levels'][0]['elevation']==4.2 and name not in bpy.data.objects and name+'_mat' not in bpy.data.materials,'fresh fictional CG finish')
  orig=full;originals=allMeshes+right+rich
  originalNames=sorted(o.name for o in scene.objects);origMats=sorted(m.name for m in bpy.data.materials);origMeshs=sorted(m.name for m in bpy.data.meshes)
  originalObjectsDigest=base.digest(originals);originalRight=base.digest(right);originalRich=base.digest(rich)
  sourceLo=np.array([-4.14,-5.34,4.2]);sourceHi=np.array([-4.132,2.84,4.26]);eps=2e-5
  def bounds(o):
   v=np.asarray([tuple(o.matrix_world@x.co) for x in o.data.vertices],dtype=float);need(v.size>0,'nonempty actual mesh');return v.min(0),v.max(0)
  def allbounds(role):
   bs=[bounds(o)for o in originals if src.owner(o)[0]==role];need(bool(bs),'actual witness role '+role);return np.min([x[0]for x in bs],axis=0),np.max([x[1]for x in bs],axis=0)
  wlo,whi=allbounds(wallid);flo,fhi=allbounds(floorid);slo,shi=allbounds('wall-atelier-stock-front');plo,phi=allbounds('wall-atelier-front')
  need(abs(whi[0]-sourceLo[0])<=eps and abs(fhi[2]-sourceLo[2])<=eps and abs(slo[1]-sourceHi[1])<=eps and abs(phi[1]-sourceLo[1])<=eps,'actual world mesh bounds admit exact physical finish planes')
  contact=[]
  for yy in (-4.5,-1.0,2.0):
   for owner,o,d,axis,value in ((wallid,(-4.13,yy,4.23),(-1,0,0),0,-4.14),(floorid,(-4.136,yy,4.27),(0,0,-1),2,4.2)):
    h=src.hit(orig,Vector(o),Vector(d),.1)
    need(h is not None and h['owner']==owner and abs(h['pointM'][axis]-value)<=eps,'actual wall/floor contact witness')
    contact.append(dict(owner=owner,origin=o,direction=d,hit=h))
  for owner,o,d,value in (('wall-atelier-front',(-4.136,-5.30,4.23),(0,-1,0),-5.34),('wall-atelier-stock-front',(-4.136,2.80,4.23),(0,1,0),2.84)):
   h=src.hit(orig,Vector(o),Vector(d),.1);need(h is not None and h['owner']==owner and abs(h['pointM'][1]-value)<=eps,'actual trim endpoint witness')
   contact.append(dict(owner=owner,origin=o,direction=d,hit=h))
  profile=[(-4.14,4.2),(-4.132,4.2),(-4.132,4.259),(-4.133,4.26),(-4.14,4.26)]
  verts=[(x,y,z)for y in (-5.34,2.84)for x,z in profile]
  faces=[(0,k,k+1)for k in range(1,4)]+[(5,5+k+1,5+k)for k in range(1,4)]
  for j in range(5):
   k=(j+1)%5;faces.extend([(j,j+5,k+5),(j,k+5,k)])
  need(len(faces)==16 and json.loads(json.dumps(verts))==v1rec['candidate']['verts'] and json.loads(json.dumps(faces))==v1rec['candidate']['faces'],'fixed closed trim recipe exact V1')
  from collections import Counter
  ed=Counter(tuple(sorted((f[i],f[(i+1)%3])))for f in faces for i in range(3));need(all(n==2 for n in ed.values()),'watertight triangle connectivity')
  me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();me.calc_loop_triangles()
  ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);ob['cgOnly']=True;ob['visualHostWallId']=wallid;ob['nativeMutation']=False;ob['constructionAdmission']=False
  mat=bpy.data.materials.new(name+'_mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=tuple(color);bs.inputs['Roughness'].default_value=.55;bs.inputs['Metallic'].default_value=0;bs.inputs['Emission Strength'].default_value=0
  me.materials.append(mat);bpy.context.view_layer.update();need(len(me.loop_triangles)==16 and src.owner(ob)[0]==name and len(me.materials)==1,'one actual CG owner and material')
  blo,bhi=bounds(ob);need(np.max(abs(blo-sourceLo))<=5e-7 and np.max(abs(bhi-sourceHi))<=5e-7,'exact candidate world bounds')
  # AABB is a conservative non-host separation proof; BVH checks exact source triangles.
  allowed={wallid,floorid,'wall-atelier-front','wall-atelier-stock-front'};sep=[];host=[];fixtureGap=[]
  for o in originals:
   role=src.owner(o)[0];lo,hi=bounds(o);depth=np.minimum(hi,bhi)-np.maximum(lo,blo)
   if bool(np.all(depth>=-eps)):need(role in allowed and np.min(depth)<=eps,'unexpected candidate contact or positive overlap '+role);host.append([role,o.name,depth.tolist()])
   if role.startswith(('fx-','fixture-','CG_ONLY_')):
    gap=float(np.linalg.norm(np.maximum(np.maximum(lo-bhi,blo-hi),0)));fixtureGap.append([role,o.name,gap]);need(gap>=.25,'all fixture/prop AABB minimum .25m '+role)
  bsingle=src.build([ob]);cross=bsingle[0].overlap(orig[0]);need(all(orig[1][j]in allowed for i,j in cross),'exact BVH only intended host contacts')
  bt=src.build(originals+[ob]);need(bt[3]==71532 and bsingle[3]==16,'source triangles retained plus exactly16')
  lookup[name]=len(lookup)+1;oldrole=sorted((k for k in lookup if k!=name),key=lookup.get)
  with np.load(P('/tmp/atelier-b2-frame4-full96-v1-actual/b2-frame4-hi-owners.npz'),allow_pickle=False)as z:need(z['roles'].tolist()==oldrole and np.array_equal(z['owner'],hm),'prior full owner exact')
  oid=lookup[name]
  full=bt
  _,_,bm=dense(v,640,360);new=bm==oid;eligible=(hm==lookup[wallid])|(hm==lookup[floorid])
  need(np.array_equal(bm[~new],hm[~new])and not np.any(new&~eligible)and not np.any(bm==0),'all previous non-wall/floor owner exact/no protected occlusion')
  crop=np.s_[110:215,0:440];n=new[crop];need(int(n.sum())>=1200 and int(np.count_nonzero(n.any(0)))>=250 and int(n.sum())==int(new.sum()),'actual trim owner visibility and complete crop')
  # Re-run all 271 original source physical-path probes against candidate BVH before any image rendering.
  newbody=[]
  for j in range(271):
   w=pos(j/120);q=physical(w);need(q['passed'] and q['nearFrustumClear']==5 and q['bodyMinM']>=.34998,'original B2 route gate retained');newbody.append(q['bodyMinM'])
  full=orig;_,_,m0=dense(v,640,360);need(np.array_equal(m0,hm),'baseline full owner exact after candidate physical probes')
  ownerfile=out/'baseboard-owner-aba.npz';np.savez_compressed(ownerfile,A0=hm,B=bm,roles=np.array(sorted(lookup,key=lookup.get)),cropXYXY=np.array([0,110,440,215]))
  # Source control supports are predeclared by geometry, not resulting colors.
  def dilation(m,d):
   h,w=m.shape;p=np.pad(m,((0,0),(d,d)));a=np.logical_or.reduce([p[:,i:i+w]for i in range(2*d+1)])
   p=np.pad(a,((d,d),(0,0)));return np.logical_or.reduce([p[i:i+h]for i in range(2*d+1)])
  def erode(m,d):
   h,w=m.shape;p=np.pad(m,d,constant_values=False);return np.logical_and.reduce([p[i:i+h,j:j+w]for i in range(2*d+1)for j in range(2*d+1)])
  far=~dilation(new,16);clothids=[index for role,index in lookup.items()if 'GARMENT_'in role and role.endswith('_cloth')]
  control={'floor':erode(hm==lookup[floorid],2)&far,'wall':erode(hm==lookup[wallid],2)&far,'cloth':np.logical_or.reduce([erode(hm==i,2)for i in clothids])&far}
  controls={k:int(q[crop].sum())for k,q in control.items()};need(all(x>=100 for x in controls.values()),'all predeclared non-target controls retain >=100 source pixels')
  eligiblecols=[]
  for x in range(440):
   ys=np.flatnonzero(n[:,x])
   if len(ys)<3:continue
   top=int(ys[0]);wy=np.arange(max(0,top-5),top)
   wy=wy[bm[wy+110,x]==lookup[wallid]]
   if len(wy)>=2:eligiblecols.append(x)
  need(len(eligiblecols)>=150,'trim upper edge measurement support >=150 columns')
  rr0.update(terminal='B2_WEST_WALL_BASEBOARD_PALETTE_V2_PREFLIGHT_PASS',priorPrereg='0bdff018bef040b47ac6cfd8e1db5e3349430cad',priorB2HOLDUnchanged=True,priorAgXDiagnosisScopeOnly=True,nativeMutation=False,constructionAdmission=False,qualityAdmission=False,wholeVisualAdmission=False,videoAdmission=False,priceContribution=0,stockContribution=0,frames=[],sampleSequence=[96,96],cropXYXY=[0,110,440,215],cropSize=[440,105],sourceTrianglesFresh=[71532,71516],candidate=dict(owner=name,verts=verts,faces=faces,worldBounds=[blo.tolist(),bhi.tolist()],triangles=16,material={'baseColorLinear':list(bs.inputs['Base Color'].default_value),'roughness':float(bs.inputs['Roughness'].default_value),'metallic':float(bs.inputs['Metallic'].default_value),'emissionStrength':float(bs.inputs['Emission Strength'].default_value)},stockContribution=0,priceContribution=0),preflight=dict(contact=contact,hostAABBContacts=host,BVHContactPairCount=len(cross),BVHHostRoles=sorted(set(orig[1][j]for i,j in cross)),minFixtureCGClearanceM=min(q[2]for q in fixtureGap),fixtureCGClearances=fixtureGap,route271MinBodyM=min(newbody),routeCount=len(newbody),routeNearClear=5,actualTrimPixels=int(n.sum()),actualTrimColumns=int(np.count_nonzero(n.any(0))),protectedOwnersExact=True,controlPixelCounts=controls,eligibleEdgeColumns=eligiblecols,ownerNPZSHA=H(ownerfile.read_bytes()),baselineOwnerDigest=H(hm.tobytes()),candidateOwnerDigest=H(bm.tobytes())))
  # Geometry/BVH/controls and route must exactly reproduce the previous V1 witness; only candidate color differs.
  need(H(ownerfile.read_bytes())==v1rec['preflight']['ownerNPZSHA']=='f4d2cff562e564606dd5eaeddc5d2f193391fdf070ab9c6f640e3b4b03a557d0','full geometry owner archive byte exact V1')
  need(json.loads(json.dumps(rr0['preflight']))==v1rec['preflight'],'all actual V1 physical/owner/control preflight fields exactly reproduced')
  need(all(rr0['candidate'][k]==v1rec['candidate'][k]for k in ('owner','worldBounds','triangles','stockContribution','priceContribution')) and all(rr0['candidate']['material'][k]==v1rec['candidate']['material'][k]for k in ('roughness','metallic','emissionStrength')),'same trim geometry and non-color material values')
  rr0.update(priorV1LocalHOLD=True,priorV1ReceiptSHA='d09c5bb10bb47fe50306949af74ddbf4cf9d7ed8275c02cd092ca19520cc65e6',priorV1IndependentSHA='096357ecf4b44c54b1ca278b5fdf87f03acd992664ff273e43ee41823829b0d1',historicalA0=v1rec['frames'][0],historicalOldA1=v1rec['frames'][2],historicalA0NotNewCapture=True,freshArms=['B2','A1'],sourceTrianglesHistoricalA0FreshB2A1=[71516,71532,71516],paletteFormula='95% source rack linear RGB + 5% source wall linear RGB',sourceRackColor=rc,sourceWallColor=wc,singleCandidateBaseColorOnly=True)
  recB(rr0)
  # Keep exact candidate datablocks, link only B; remove at the end to prove inverse scene roster.
  scene.collection.objects.unlink(ob);bpy.context.view_layer.update()
  need(sorted(o.name for o in scene.objects)==originalNames,'A0 no added scene object')
  ren=scene.render;oldBounds=[ren.border_min_x,ren.border_max_x,ren.border_min_y,ren.border_max_y]
  def crop_on():
   ren.use_border=True;ren.use_crop_to_border=True
   ren.border_min_x=0;ren.border_max_x=440/640
   ren.border_min_y=145.25/360;ren.border_max_y=250.25/360
   need(int(ren.border_min_x*640)==0 and int(ren.border_max_x*640)==440 and int(ren.border_min_y*360)==145 and int(ren.border_max_y*360)==250,'integer intended native crop bounds')
  def crop_off():
   ren.use_border=False;ren.use_crop_to_border=False;ren.border_min_x,ren.border_max_x,ren.border_min_y,ren.border_max_y=oldBounds
  def state():
   return dict(camera=list(map(list,cam.matrix_world)),lens=cd.lens,sensor=[cd.sensor_width,cd.sensor_height],clip=[cd.clip_start,cd.clip_end],resolution=[ren.resolution_x,ren.resolution_y,ren.resolution_percentage],engine=ren.engine,cyclesDevice=scene.cycles.device,seed=scene.cycles.seed,threads=ren.threads,threadMode=ren.threads_mode,bounces=[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],denoising=scene.cycles.use_denoising,adaptive=scene.cycles.use_adaptive_sampling,compositing=ren.use_compositing,sequencer=ren.use_sequencer,filmTransparent=ren.film_transparent,color=[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],world=tuple(bg.inputs[0].default_value)+(float(bg.inputs[1].default_value),),lights=[lighting(o)for o in oldlights+additions],geometry=geomsig(),source=base.digest(originals),right=base.digest(right),rich=base.digest(rich),floor=oak.snap(fm),clamp=[scene.cycles.sample_clamp_direct,scene.cycles.sample_clamp_indirect],border=[ren.use_border,ren.use_crop_to_border,ren.dither_intensity,ren.border_min_x,ren.border_max_x,ren.border_min_y,ren.border_max_y])
  def memory():
   return [int(next(q.split()[1]for q in P('/proc/meminfo').read_text().splitlines()if q.startswith('MemAvailable:'))),int(next(q.split()[1]for q in P('/proc/self/status').read_text().splitlines()if q.startswith('VmRSS:')))]
  frozen=state();need(frozen['source']==originalObjectsDigest and frozen['clamp']==[0,10] and frozen['border'][:3]==[False,False,1] and H(json.dumps(frozen,sort_keys=True,default=str).encode())==v1rec['frames'][0]['stateDigest']=='131adf8a3a7e2386b312c3e4361959f5fc57912d7869b593ac65bd0778d025bd','existing exact frozen state matches V1 before current captures')
  runtime=False
  for arm in ('B2','A1'):
   on=arm=='B2'
   if on:scene.collection.objects.link(ob)
   bpy.context.view_layer.update();full=bt if on else orig
   _,_,preMask=dense(v,640,360,runtime);expect=bm if on else hm
   need(np.array_equal(preMask,expect)and state()==frozen and sorted(o.name for o in scene.objects)==sorted(originalNames+([name]if on else [])),'exact arm source + geometry and only B scene link')
   activecheck(runtime);preMem=memory();need(preMem[0]>=4194304 and shutil.disk_usage('/tmp').free>=50*1024**2,'per-arm resource floor')
   vf0=cd.view_frame(scene=scene);crop_on();vf1=cd.view_frame(scene=scene);need(max((x-y).length for x,y in zip(vf0,vf1))<=2e-6,'same camera frustum')
   fixed=state();need(all(fixed[k]==frozen[k]for k in fixed if k!='border') and H(json.dumps(fixed,sort_keys=True,default=str).encode())==v1rec['frames'][0]['cropStateDigest']=='5fc26949db4fc867cd1924df2c9780d524667336c2ec36e2471f24caf2b8f70a','crop-only state delta exact V1')
   scene.cycles.samples=96;need(scene.cycles.samples==96,'fixed sample count96')
   p=out/(arm+'.png');e=out/(arm+'.exr');need(not p.exists()and not e.exists(),'fresh arm output');ren.filepath=str(p)
   stop=threading.Event();trace=[preMem];errors=[]
   def watch():
    while not stop.wait(.25):
     try:trace.append(memory())
     except Exception as exc:errors.append(str(exc));return
   watcher=threading.Thread(target=watch,daemon=True);watcher.start();start=time.monotonic()
   try:
    bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
    resultImage=bpy.data.images.get('Render Result');need(resultImage is not None,'same actual render result')
    ims=ren.image_settings;oldfmt=(ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management);need(oldfmt[:3]==('PNG','RGB','8')and oldfmt[4]=='FOLLOW_SCENE','source PNG policy')
    try:
     ims.file_format='OPEN_EXR';ims.color_mode='RGB';ims.color_depth='32';ims.exr_codec='ZIP';resultImage.save_render(str(e),scene=scene)
    finally:ims.file_format=oldfmt[0];ims.color_mode=oldfmt[1];ims.color_depth=oldfmt[2];ims.exr_codec=oldfmt[3]
    need((ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management)==oldfmt and e.exists(),'same result EXR and original PNG policy inverse')
   finally:stop.set();watcher.join();trace.append(memory())
   need(not errors and len(trace)>=3 and min(x[0]for x in trace)>=3145728,'memory actual minimum3GiB')
   capture=time.monotonic()-start;raw=p.read_bytes();need(raw[:8]==bytes.fromhex('89504e470d0a1a0a') and struct.unpack('>II',raw[16:24])==(440,105),'native exact true crop size')
   need(scene.cycles.samples==96 and state()==fixed,'same arm after render');scene.cycles.samples=32;crop_off();runtime=True
   _,_,postMask=dense(v,640,360,True);need(np.array_equal(postMask,expect)and state()==frozen and activecheck(True)['sourceImagesExact'],'post-render source and ownership retained')
   if on:scene.collection.objects.unlink(ob);bpy.context.view_layer.update();full=orig
   read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);gitread(P('/tmp/atelier-right2-rich-v1/mesh-recipe.json'),'a2a47f730c0257b397bfa59abdcea2bd1d176a3c')
   rr0['frames'].append(dict(arm=arm,file=p.name,sha256=H(raw),bytes=len(raw),exrFile=e.name,exrSHA=H(e.read_bytes()),exrBytes=e.stat().st_size,exrSameRenderResult=True,samples=96,seconds=elapsed,captureSeconds=capture,rssPeakKiB=max(x[1]for x in trace),memAvailableBeforeKiB=preMem[0],memAvailableMinKiB=min(x[0]for x in trace),processHighWaterKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,stateDigest=H(json.dumps(frozen,sort_keys=True,default=str).encode()),cropStateDigest=H(json.dumps(fixed,sort_keys=True,default=str).encode()),ownerDigest=H(expect.tobytes()),newSceneMeshes=int(on),sourceImagesExact=True,sourceFingerprintUnchanged=True));recB(rr0)
  bpy.data.objects.remove(ob,do_unlink=True);need(me.users==0,'candidate object inverse');bpy.data.meshes.remove(me);need(mat.users==0,'candidate mesh inverse');bpy.data.materials.remove(mat)
  need(sorted(o.name for o in scene.objects)==originalNames and sorted(m.name for m in bpy.data.meshes)==origMeshs and sorted(m.name for m in bpy.data.materials)==origMats and base.digest(originals)==originalObjectsDigest and activecheck(True)['sourceImagesExact'],'exact final source object/material/mesh inverse')
  rr0['sourceInverseExact']=True;rr0['terminal']='CAPTURED_B2_WEST_WALL_BASEBOARD_PALETTE_V2_TWO_FRESH_PENDING_INDEPENDENT';recB(rr0)"""
s=s[:a]+tail+s[b:];ast.parse(s)
exec(compile(s,'<b2-west-baseboard-palette-v2-wrapper>','exec'),{'__name__':'__main__'})
