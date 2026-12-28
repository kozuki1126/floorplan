#!/usr/bin/env python3
"""Private LOCAL MART native OFF XFX12 A0/B/A1. Exact source model, B-only attributed analytic lights."""
import hashlib,sys
from pathlib import Path
a0idx=sys.argv.index('--stock-manifest');stockpath=Path(sys.argv[a0idx+1]);del sys.argv[a0idx:a0idx+2]
graphicidx=sys.argv.index('--graphic-manifest');graphicpath=Path(sys.argv[graphicidx+1]);del sys.argv[graphicidx:graphicidx+2]
graphicbytes=graphicpath.read_bytes();assert hashlib.sha1(b'blob '+str(len(graphicbytes)).encode()+b'\x00'+graphicbytes).hexdigest()=='ad0ab00e44c487888c7e730197dcdbde77cc18b9'
stockbytes=stockpath.read_bytes();assert hashlib.sha1(b'blob '+str(len(stockbytes)).encode()+b'\x00'+stockbytes).hexdigest()=='35bab94ec7faffe59e5ca324d2dd72908e29de70'
p=Path('/tmp/render_industry_source_stills_hibiki.py');raw=p.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
s=raw.decode();start=s.index('  for sh in shots:\n   cam.location=');end=s.index('  exact(a.glb,src[',start)
replacement=r'''
  actors=plan['xfxActors'];need(actors==cr['actors'] and len(actors)==12 and len({v['sourceOwnerId']for v in actors})==12,'exact independent source actor manifest')
  need(len(shots)==2 and [sh['id']for sh in shots]==['LOCALMART-sales-whole','LOCALMART-cold-bank-close'] and plan['fixtureCount']==33 and len(tris)==103406,'exact current native OFF source/camera')
  sourceLightIds={x['id']for x in doc['fixtures']if x.get('assetPresetId')=='panasonic-xfx450denle9'}
  need(sourceLightIds=={v['sourceOwnerId']for v in actors} and len(rig)==3,'exact source IDs and original illustrative external rig')
  for a0 in actors:
   need(a0['sizeM']==[1.21,.076]and a0['illustrativeEnergyW']==36 and a0['colorRGB']==[1,1,1]and a0['rotationDeg']in(0,90)and abs(a0['centerWorldM'][2]-2.589)<1e-9 and len(a0['witnesses'])==3,'fixed source analytic dimensions/pose/CG units')
   for w0 in a0['witnesses']:
    e=Vector(w0['positionWorldM']);up=rayproof(e,Vector((0,0,1)),.01);down=rayproof(e,Vector((0,0,-1)),3.)
    need(up['raw'] and up['raw']['uniqueSourceOwner']==a0['sourceOwnerId'] and up['actual']['owner']==a0['sourceOwnerId'] and abs(up['actual']['pointM'][2]-2.59)<=EPS,'actual OFF source diffuser first hit')
    need(same_ray(w0['up'],up['actual'])and same_ray(w0['down'],down['actual']),'independent raw receiver witnesses match actual import')
  def rig_all_signature(objects):
   return [{'name':o.name,'locationM':vec(o.location),'rotationRad':vec(o.rotation_euler),'shape':o.data.shape,'sizeM':[o.data.size,o.data.size_y],'CGReferenceEnergy':o.data.energy,'colorRGB':vec(o.data.color),'sourceOwnerId':o.get('cgSourceOwnerId')}for o in objects]
  r['actorScope']={'currentNativeSource':src['nativeSha256'],'currentRaw':src['glbSha256'],'nativeOFFFixtures':12,'originalExternalLights':3,'BExplicitAnalyticActors':12,'analyticEnergyTotalReferenceUnits':432,'sourceGeometryAndMaterialsUnchanged':True,'physicalElectricalLoadIESLuxInstallationUnverified':True,'noHiddenFill':True,'sourceWitnesses':36}
  # Native Blender's OIDN is unavailable (binary proven); use only genuine linear guides.
  import _cycles
  cap=exact(P('/tmp/industry-native-quality-v1-capability.json'),'17b05d25dc829aa8970bf4d8493041abb2f0aad4a0721fa07660d3614d874085')
  need(json.loads(cap)['terminal']=='HOLD_NATIVE_CYCLES_OIDN_UNAVAILABLE' and not _cycles.with_openimagedenoise,'no native OIDN substitution')
  hist=json.loads(exact(P('/tmp/localmart-xfx12-actor-actual-v2/receipt.json'),'4f2677122f8138bb54c423f8884c683170fccd74b6dfc73c673471f067f65d08'))
  need(fp=='5b7c871fb788d7977e2f216d32c168aabb9821dbc50b902e73b781f562023d92' and hist['import']['sourceFingerprint']==fp and plan['fixtureCount']==33 and a.expected_plan_sha=='86347214e2bc8f44fc7d87aca33e82a44f63b0a771bbdf0c2022914d730f3bd6','same accepted ON actual raw source and plan')
  qpath=P('/tmp/industry-native-quality-v1/quality.py');exact(qpath,'c677d9acc8eea35b95dfc33b1d19170c472c59fa9ad493929a9e9047c9127bda');spec0=importlib.util.spec_from_file_location('fixed_png_decoder',qpath);dec=importlib.util.module_from_spec(spec0);spec0.loader.exec_module(dec)
  hp=P('/tmp/localmart-xfx12-actor-actual-v2/B-LOCALMART-sales-whole.png');exact(hp,'fe42e1f63cddcc516ce4c5c9cc52487efe2ee855f67d61783ad0ebd041c774ac');need(H(dec.png(hp))=='3b533057e062f5739949c6a7b984dbe6defb0fb9179db4636ff30e99242defd9','historical noisy ON image exact')
  props=[]
  for a0 in actors:
   d=bpy.data.lights.new('CG_ONLY_XFX_SOURCE_'+a0['sourceOwnerId'],'AREA');d.shape='RECTANGLE';d.size=a0['sizeM'][0];d.size_y=a0['sizeM'][1];d.energy=a0['illustrativeEnergyW'];d.color=tuple(a0['colorRGB'])
   o=bpy.data.objects.new(d.name,d);s.collection.objects.link(o);o.location=a0['centerWorldM'];o.rotation_euler=(0,0,-math.radians(a0['rotationDeg']));o['cgSourceOwnerId']=a0['sourceOwnerId'];props.append(o)
  bpy.context.view_layer.update();actorSig=rig_all_signature(props);need(actorSig==hist['actorScope']['phases'][1]['sourceActors'],'all native source-linked actors identical previous B')
  sh=shots[0];cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
  camFP=(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)
  bg=s.world.node_tree.nodes['Background'];worldFP=(tuple(bg.inputs[0].default_value),bg.inputs[1].default_value)
  def cfg():return(s.render.engine,s.cycles.device,s.cycles.samples,s.cycles.seed,s.cycles.max_bounces,s.cycles.diffuse_bounces,s.cycles.glossy_bounces,s.cycles.transmission_bounces,s.render.resolution_x,s.render.resolution_y,s.render.threads,s.view_settings.view_transform,s.view_settings.look,s.view_settings.exposure,s.view_settings.gamma,s.cycles.use_adaptive_sampling,s.cycles.use_denoising,s.render.use_persistent_data,s.render.use_motion_blur,s.render.film_transparent)
  fixed=cfg();need(fixed==('CYCLES','CPU',32,17,6,3,3,4,640,360,1,'AgX','None',0.,1.,False,False,False,False,False),'exact historical 32spp and denoising OFF')
  fixed32=fixed;s.cycles.samples=96;fixed=cfg();need(fixed[:2]+fixed[3:]==fixed32[:2]+fixed32[3:] and fixed[2]==96 and fixed32[2]==32,'only samples32to96')
  stockObjects=[];graphicObjects=[]
  def guard():
   need(cfg()==fixed and base.digest(native)==fp and rig_signature()==frozenRig and rig_all_signature(props)==actorSig and len([o for o in s.objects if o.type=='LIGHT'])==15 and len([o for o in s.objects if o.type=='MESH'])==len(meshes)+len(stockObjects)+len(graphicObjects)and camFP==(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start)and worldFP==(tuple(bg.inputs[0].default_value),bg.inputs[1].default_value),'native/source actor/camera/world/profile exact')

  specification=json.loads(stockbytes);rows=specification['props'];need(specification['schema']=='localmart-fictional-cg-cold-stock-v1'and specification['sourceRawSha']==src['glbSha256']and specification['sourceNativeSha']==src['nativeSha256']and specification['sourcePlanSha']=='f51b341a57096f7065be31a6d2a7fad782aa27b0755f4dab1c5dd36e54a0f094','stock exact lineage')
  need(len(rows)==126 and len({q['id']for q in rows})==126 and len(specification['tiers'])==18 and len(specification['rawVisibleCenterIds'])==121,'bounded source manifest')
  owners={x['id']for x in doc['fixtures']if x.get('model')=='SAR-350TVC'};need(owners=={q['ownerFixtureId']for q in rows}and len(owners)==6,'six existing cold cases only')
  mn=tris.min(axis=1);mx=tris.max(axis=1);groups=collections.defaultdict(list)
  for q in rows:
   lo=np.array(q['minM']);hi=np.array(q['maxM']);need(np.all(hi>lo),'positive package')
   need(not (np.all(mx>lo+.0002,axis=1)&np.all(mn<hi-.0002,axis=1)).any(),'all raw triangle AABB clear')
   need(len(q['supportWitnessM'])==5 and q['frontAxis']=='-Y','source orientation/support points')
   for x,y,z in q['supportWitnessM']:
    hit=actual_ray(tree,Vector((x,y,z+.002)),Vector((0,0,-1)),.01);need(hit and hit['owner']==q['ownerFixtureId']and abs(hit['pointM'][2]-z)<=EPS,'actual shelf support witness')
   groups[(q['ownerFixtureId'],q['tier'])].append(q)
  need(len(groups)==18 and all(len(v)==7 for v in groups.values()),'18 original shelves x7')
  for i,q in enumerate(rows):
   for prior in rows[:i]:need(not np.all(np.minimum(q['maxM'],prior['maxM'])-np.maximum(q['minM'],prior['minM'])>0),'no prop overlap')
  colors={}
  def linear(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
  def material(color):
   if color in colors:return colors[color]
   mm=bpy.data.materials.new('CG_ONLY_FICTIONAL_PACKAGE_'+color);mm.use_nodes=True;bs=mm.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=tuple(linear(int(color[i:i+2],16)/255)for i in (1,3,5))+(1,);bs.inputs['Roughness'].default_value=.62;colors[color]=mm;return mm
  def add_stock():
   col=bpy.data.collections.new('CG_ONLY_FICTIONAL_COLD_STOCK_NOT_NATIVE');s.collection.children.link(col);stock=[];actual=[]
   for (owner,tier),group in sorted(groups.items()):
    vs=[];faces=[];materials=[];ranges=[]
    for q in group:
     x,y,z=q['minM'];X,Y,Z=q['maxM'];off=len(vs);cx=(x+X)/2;cy=(y+Y)/2;h=Z-z;label=q['labelSRGB'];cream='#ECE7DC';dark='#434D49'
     if q['shape']=='bottle':
      sides=12;profile=[(0,1),(.12,1),(.20,1),(.60,1),(.73,1),(.88,.4),(.94,.4),(1,.4)];bandIndex={2};capIndex={6};points=lambda rad:[(cx+(X-x)/2*rad*math.cos(2*math.pi*k/sides),cy+(Y-y)/2*rad*math.sin(2*math.pi*k/sides))for k in range(sides)]
     else:
      sides=4;profile=[(0,1),(.18,1),(.72,1),(.93,1),(1,1)];bandIndex={1};capIndex={3};points=lambda rad:[(x,y),(X,y),(X,Y),(x,Y)]
     for f0,rad in profile:vs.extend((px,py,z+f0*h)for px,py in points(rad))
     faces.append(tuple(off+k for k in range(sides-1,-1,-1)));materials.append(cream)
     for i0 in range(len(profile)-1):
      aa=off+i0*sides;bb=aa+sides
      for k in range(sides):
       n0=(k+1)%sides;faces.append((aa+k,aa+n0,bb+n0,bb+k));materials.append(label if i0 in bandIndex else dark if q['shape']=='bottle' and i0 in capIndex else cream)
     top=off+(len(profile)-1)*sides;faces.append(tuple(top+k for k in range(sides)));materials.append(dark if q['shape']=='bottle'else cream);ranges.append((q,off,len(vs)))
    me=bpy.data.meshes.new('CG_ONLY_PACKAGES_'+owner+'_'+str(tier));me.from_pydata(vs,[],faces);me.update()
    ob=bpy.data.objects.new(me.name,me);col.objects.link(ob);ob['cgOnly']=True;ob['sourceShelfOwnerId']=owner;ob['sourceTier']=tier;need('selectableId'not in ob and 'assetPresetId'not in ob,'no native identity impostor')
    unique=sorted(set(materials));need(len(unique)<=10,'bounded procedural color roles')
    for c0 in unique:me.materials.append(material(c0))
    for p0,c0 in zip(me.polygons,materials):p0.material_index=unique.index(c0)
    me.calc_loop_triangles();edges=collections.Counter(tuple(sorted((p0.vertices[k],p0.vertices[(k+1)%len(p0.vertices)])))for p0 in me.polygons for k in range(len(p0.vertices)));need(set(edges.values())=={2},'closed mesh every edge twice')
    for q,off,end in ranges:
     vv=np.array([vec(me.vertices[i].co)for i in range(off,end)]);bb=bounds(vv);need(max(abs(x-y)for x,y in zip(sum(bb,[]),q['minM']+q['maxM']))<2e-6,'actual package bounds exact')
     actual.append({'id':q['id'],'ownerFixtureId':owner,'tier':tier,'actualBoundsM':bb,'shape':q['shape'],'labelSRGB':q['labelSRGB']})
    stock.append(ob)
   bpy.context.view_layer.update();need(len(stock)==18 and len(actual)==126,'actual 18 meshes/126 render props');nt=sum(len(o.data.loop_triangles)for o in stock);need(nt==10920 and nt<=12000,'exact and bounded stock triangles');return col,stock,actual,nt
  r['stockScope']={'manifestGit':'35bab94ec7faffe59e5ca324d2dd72908e29de70','nativeStockCountChanged':False,'nativePriceChanged':False,'sourceGeometryUnchanged':True,'ownerCount':6,'shelfCount':18,'fictionalRenderPropCount':126,'sourceSupportWitnessCount':630,'rawVisibleCenterCount':121,'physicalLoadCoolingHygieneNotAssessed':True,'noGondolaShelfAddition':True,'historicalNoisyOnDecodedSHA':'3b533057e062f5739949c6a7b984dbe6defb0fb9179db4636ff30e99242defd9','sameLightingAllArms':True,'sourceActorSignature':actorSig,'phaseRows':[]};save(rp,r)
  previous=json.loads(exact(P('/tmp/localmart-cold-stock-actual-v2/receipt.json'),'9cfc5a24c74ae3a6060826bca89dc7bb166936c715b5b612a3d52343f4bd25b5'));need(previous['terminal']=='LOCALMART_XFX12_FICTIONAL_COLD_STOCK_LOCAL_RENDER_ONLY_REVIEW_PENDING'and previous['frames'][1]['decodedRGBSHA']=='7061013af95ed8771319164007c0a4b7f2d164b8569376e867e8ee0b703fea0d','previous exact stocked still')
  stockcol,stockObjects,actual,nt=add_stock();need(actual==previous['stockScope']['actualRows']and nt==previous['stockScope']['actualTriangles'],'same all 126 actual prior prop rows and triangle count')
  r['stockScope'].update(actualRows=actual,actualTriangles=nt,priorStockReceiptSHA='9cfc5a24c74ae3a6060826bca89dc7bb166936c715b5b612a3d52343f4bd25b5',allStockArms=True)

  baseline=json.loads(exact(P('/tmp/localmart-close-cold-actual-v2/receipt.json'),'adeb91a64ef6bc6da6f4cd055a95493aca9ecbbaa547d376ffe65f0acf10cba9'));need(baseline['terminal']=='LOCALMART_COLD_BANK_CAMERA_ONLY_ACTUAL_REVIEW_PENDING'and baseline['frames'][1]['decodedRGBSHA']=='d8cced5e7696440a9e35c37f4ba4669a46f16372b9761d175581cf0bf135da7c'and baseline['stockScope']['actualRows']==actual,'same accepted close B32 actual')
  sh=shots[1];cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
  camFP=(tuple(map(tuple,cam.matrix_world)),camd.lens,camd.sensor_width,camd.sensor_height,camd.sensor_fit,camd.clip_start);need(json.loads(json.dumps(camFP))==baseline['cameraOnlyScope']['phaseCameraSignatures'][1]['signature'],'same exact close camera, 32spp unchanged')
  gm=json.loads(graphicbytes);proof=gm['sourceProof'];need(gm['schema']=='localmart-cg-only-chilled-wall-graphic-v1'and proof['rawSha']==src['glbSha256']and proof['nativeSha']==src['nativeSha256']and gm['word']=='CHILLED'and gm['sourceProofGit']=='ed5c76eb37a00431050e43759cb21f55d15b3a09','exact independent source wall/sign scope')
  need(doc['project']['facade']['frameColor']==gm['sourceFrameSRGB'] and doc['project']['facade']['accentColor']==gm['sourceAccentSRGB']and gm['sourceProof']['sourceZoneName']=='冷蔵チルド','source colors and zone text identity')
  need(len(proof['sourceWallSurfaceWitnesses'])==33 and len(gm['cells'])==134 and len(gm['letterRectangles'])==7,'bounded conceptual graphic')
  for w0 in proof['sourceWallSurfaceWitnesses']:
   e=Vector(w0['pointM']);e.y=4.7;h0=rayproof(e,Vector((0,1,0)),.1);need(h0['raw'] and h0['raw']['uniqueSourceOwner']==w0['sourceOwner'] and h0['actual']['owner']==w0['sourceOwner'] and np.linalg.norm(np.array(h0['actual']['pointM'])-np.array(w0['pointM']))<=EPS,'same actual source back wall surface')
  lo=np.array([-.8,4.7185,1.63]);hi=np.array([1.53,4.7195,1.91]);need(not(np.all(mx>lo+.0002,axis=1)&np.all(mn<hi-.0002,axis=1)).any(),'no source raw slab triangle intrusion')
  cs=gm['cells'];area=0.
  for i,q in enumerate(cs):
   a0,b0,c0,d0=q['rect'];need(4.6-1e-9<=a0<c0<=6.93+1e-9 and 1.63-1e-9<=b0<d0<=1.91+1e-9 and q['role']in ('background','text','accent'),'valid painted grid cell')
   area+=(c0-a0)*(d0-b0)
   for old0 in cs[:i]:
    x,z,X,Z=old0['rect'];need(not(min(c0,X)-max(a0,x)>1e-9 and min(d0,Z)-max(b0,z)>1e-9),'nonoverlapping coplanar paint cells')
  need(abs(area-.6524)<1e-9,'complete contiguous graphic area; no native geometry')
  def graphic():
   col=bpy.data.collections.new('CG_ONLY_PAINTED_GRAPHIC_NOT_NATIVE');s.collection.children.link(col);vs=[];quads=[];role=[]
   for q in cs:
    x,z,X,Z=q['rect'];off=len(vs);vs.extend([(x-5.4,4.719,z),(X-5.4,4.719,z),(X-5.4,4.719,Z),(x-5.4,4.719,Z)]);quads.append(tuple(off+i for i in range(4)));role.append(q['role'])
   me=bpy.data.meshes.new('CG_ONLY_PAINTED_CHILLED_GRAPHIC');me.from_pydata(vs,[],quads);me.update();ob=bpy.data.objects.new(me.name,me);col.objects.link(ob);ob['cgOnly']=True;ob['sourceWallId']='wall-mart-back';need('selectableId'not in ob and 'assetPresetId'not in ob,'no native fixture/selection impostor')
   roles=['background','text','accent'];hexes=[gm['sourceFrameSRGB'],gm['proposedLetterSRGB'],gm['sourceAccentSRGB']]
   for id0,srgb in zip(roles,hexes):
    mat=bpy.data.materials.new('CG_ONLY_MATTE_PAINT_'+id0);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=tuple(linear(int(srgb[k:k+2],16)/255)for k in (1,3,5))+(1,);bs.inputs['Roughness'].default_value=.9;bs.inputs['Metallic'].default_value=0.;need(bs.inputs['Emission Strength'].default_value==0.,'no graphic light emission');me.materials.append(mat)
   for p0,role0 in zip(me.polygons,role):p0.material_index=roles.index(role0);need(p0.normal.y<-.999 and p0.area>0,'front paint plane normal and positive area')
   me.calc_loop_triangles();need(len(me.loop_triangles)==268 and len(me.materials)==3,'exact bounded graphic 268 triangles /3 roles')
   bpy.context.view_layer.update();bb=bounds(np.array([vec(ob.matrix_world@v.co)for v in me.vertices]));need(np.max(np.abs(np.array(bb)-np.array([[-.8,4.719,1.63],[1.53,4.719,1.91]])))<2e-6,'actual exact graphic plane bounds');return col,ob,bb
  # Actual complete source + stock + optional graphics BVH, stable object names, no scene modifications.
  def complete_ray_tree(objects):
   vv=[];tri=[];owners=[]
   for ob in objects:
    ob.data.calc_loop_triangles();off=len(vv);vv.extend(ob.matrix_world@v.co for v in ob.data.vertices);tri.extend(tuple(off+i for i in q.vertices)for q in ob.data.loop_triangles);owners.extend([ob.name]*len(ob.data.loop_triangles))
   return BVHTree.FromPolygons(vv,tri,all_triangles=True),owners
  ev=cam.location.copy();q0=cam.rotation_quaternion.copy();forward=q0@Vector((0,0,-1));right=q0@Vector((1,0,0));up=q0@Vector((0,1,0));scale=18/camd.lens
  nonTarget=[{'id':str((x,y)),'direction':forward+x*scale*right+y*scale*9/16*up}for y in (-.66,0,.33)for x in (-.8,-.4,0,.4,.8)]+[{'id':'outer-left','direction':forward-.9*scale*right+.8*scale*9/16*up},{'id':'outer-right','direction':forward+.9*scale*right+.8*scale*9/16*up}]
  target=[{'id':str((x,z)),'direction':Vector((x-5.4,4.719,z))-ev}for x in (4.65,5.765,6.88)for z in (1.65,1.77,1.89)]
  def ray_sig(objects):
   bv,ow=complete_ray_tree(objects);out={}
   for k,rs0 in [('nonTarget',nonTarget),('graphicTarget',target)]:
    rows0=[]
    for rr in rs0:
     loc,norm,ind,dist=bv.ray_cast(ev,rr['direction'].normalized(),100.);need(loc is not None,'actual camera witness hit');rows0.append({'id':rr['id'],'object':ow[ind],'pointM':vec(loc),'distanceM':float(dist)})
    out[k]=rows0
   return out
  def same_list(a0,b0):
   return len(a0)==len(b0)and all(x['id']==y['id']and x['object']==y['object']and abs(x['distanceM']-y['distanceM'])<=EPS and np.linalg.norm(np.array(x['pointM'])-np.array(y['pointM']))<=EPS for x,y in zip(a0,b0))

  accepted=json.loads(exact(P('/tmp/localmart-cold-graphic-actual-v1/receipt.json'),'0cbcee80713cb88d03573b14368d579416705c88a950e6a462bdbf965bd85f54'));verified=json.loads(exact(P('/tmp/localmart-cold-graphic-actual-v1-audit.json'),'8c611618c5b0e4ca7873362b3e774edab2056d68cea8ad2dd543213271337f04'));need(accepted['terminal']=='LOCALMART_COLD_GRAPHIC_B32_ACTUAL_REVIEW_PENDING'and verified['terminal']=='LOCALMART_COLD_GRAPHIC_B32_LOCAL_SIGNAL_PASS_HUMAN_REVIEW_PENDING'and accepted['frames'][1]['decodedRGBSHA']=='e6fe27f506551d0564fcb6d39bf292ae38c61f504c69cbc5f36858452f3d7896','accepted graphic B32 exact actual baseline')
  need(accepted['stockScope']['actualRows']==actual and accepted['graphicScope']['manifestGit']=='ad0ab00e44c487888c7e730197dcdbde77cc18b9'and accepted['graphicScope']['phaseRows'][1]['cameraSignature']==json.loads(json.dumps(camFP)),'same actual stock/graphic source/camera')
  graphiccol,obj0,bb0=graphic();graphicObjects=[obj0];need(accepted['graphicScope']['actualGraphicBoundsM']==bb0 and accepted['graphicScope']['actualGraphicTriangles']==268,'same actual prior graphic geometry')
  guard();hit=ray_sig(meshes+stockObjects+graphicObjects);prior=accepted['graphicScope']['phaseRows'][1]['rays'];need(same_list(hit['nonTarget'],prior['nonTarget'])and same_list(hit['graphicTarget'],prior['graphicTarget']),'same prior actual source/graphic first hit rays')
  r['graphicScope']={'manifestGit':'ad0ab00e44c487888c7e730197dcdbde77cc18b9','sameAcceptedCloseB32Graphic':True,'nativeUnchanged':True,'stockAllArms':True,'illustrativePaintOnly':True,'matteNoEmission':True,'actualGraphicBoundsM':bb0,'actualGraphicTriangles':268,'phaseRows':[{'phase':'B96','graphicCount':1,'stockMeshCount':len(stockObjects),'sourceFingerprint':base.digest(native),'sourceActorsExact':rig_all_signature(props)==actorSig,'cameraSignature':camFP,'rays':hit}]}
  r['samplingScope']={'onlySampleCount32to96':True,'baselineActualReceiptSHA':'0cbcee80713cb88d03573b14368d579416705c88a950e6a462bdbf965bd85f54','baselineActualAuditSHA':'8c611618c5b0e4ca7873362b3e774edab2056d68cea8ad2dd543213271337f04','baselineImageSHA':'38e9e1c2be3d6f66f638c0543019296dfbe0c09b766d84f69fc47be51b71d5b3','cfg32':fixed32,'cfg96':fixed,'oneActualRender':True,'sourceStockGraphicRaysExact':True,'nativeDenoiseOff':True};save(rp,r)
  dst=a.out/'B96-LOCALMART-cold-bank-close.png';need(not dst.exists(),'fresh 96 sample-only output');s.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t0;guard();r['frames'].append({'phase':'B96','id':sh['id'],'file':dst.name,'sha256':H(dst.read_bytes()),'decodedRGBSHA':H(dec.png(dst)),'secondsObserved':dt});save(rp,r)
  ob=graphicObjects[0];me=ob.data;bpy.data.objects.remove(ob,do_unlink=True);need(me.users==0,'private graphic cleanup');bpy.data.meshes.remove(me);bpy.data.collections.remove(graphiccol);graphicObjects=[];bpy.context.view_layer.update()
  need(not graphicObjects,'graphic cleanup')
  for ob in stockObjects:
   me=ob.data;bpy.data.objects.remove(ob,do_unlink=True);need(me.users==0,'private mesh removal');bpy.data.meshes.remove(me)
  bpy.data.collections.remove(stockcol);stockObjects=[];bpy.context.view_layer.update();need(base.digest(native)==fp,'native immutable cleanup')
'''
s=s[:start]+replacement+s[end:];s=s.replace('INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING','LOCALMART_COLD_GRAPHIC_B96_SAMPLE_ONLY_ACTUAL_REVIEW_PENDING');exec(compile(s,str(p),'exec'),globals(),globals())
