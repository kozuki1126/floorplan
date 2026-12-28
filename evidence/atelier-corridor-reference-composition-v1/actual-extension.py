  # New authored context view, not the previously cropped view; same A0/B/A1.
  import numpy as np,zlib,os as env_os
  C=P('/tmp/atelier-corridor-reference-composition-v1')
  S=json.loads(read(C/'sign-prereg.json','9a1256aacd721e9cae64b9a39330b74d7ba4373b6fd29f09d3cb60c8512e1105'))
  r['signDriverHashes']={'wrapper':H((C/'actual.py').read_bytes()),'extension':H((C/'actual-extension.py').read_bytes())}
  need(S['terminal']=='PASS_ATELIER_SIGN1_SOURCE_RECTANGLE_PREPARATION_ONLY'and S['sourceNativeSHA']==NS and S['sourceRawSHA']==GS and not S['corridorFloorIncluded'],'exact sign prereg')
  previous=json.loads(read(P('/tmp/atelier-facility-same-camera-actual/receipt.json'),env_os.environ['ATELIER_SIGN1_PRIOR_SHA']))
  need(previous['terminal']=='PASS_ATELIER_B_DIAGNOSTIC_STILLS_ONLY_UNKNOWN_BOUNDARIES_VISUAL_REVIEW_REQUIRED'and previous['import']['fingerprint']==fp and previous['settings']==r['settings'],'previous exact source/rig')
  e=Vector(S['newCamera']['eyeM']);t=Vector(S['newCamera']['aimM']);f=(t-e).normalized();q=f.to_track_quat('-Z','Y');rt=q@Vector((1,0,0));up=q@Vector((0,1,0));hf=18/19;vf=hf*9/16
  cam.location=e;cam.rotation_mode='QUATERNION';cam.rotation_quaternion=q;cd.lens=19;bpy.context.view_layer.update()
  near=tree[0].find_nearest(e);need(near[0]is not None and near[3]>=.23,'new pose source clearance')
  for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:need(hit(tree,e,f+x*hf*rt+y*vf*up,.35)is None,'new pose near5')
  expected=S['newCamera']['projection'];proj={}
  for k,rect in {'entry':[3,0,5.4,2.25],'completeRightWindow':[5.7,.2,8.1,2.25],'signConcept':[3,2.38,5.4,2.7]}.items():
   xy=[]
   for x in [rect[0],rect[2]]:
    for z in [rect[1],rect[3]]:
     dv=Vector((x-4.2,-5.46,4.2+z))-e;depth=dv.dot(f);need(depth>.35,'actual front projection depth')
     xy.append([.5+dv.dot(rt)/(2*depth*hf),.5+dv.dot(up)/(2*depth*vf)])
   a0=np.array(xy);box=[a0.min(0).tolist(),a0.max(0).tolist()]
   need(float(np.max(abs(a0.min(0)-expected[k][0])))<=2e-5 and float(np.max(abs(a0.max(0)-expected[k][1])))<=2e-5 and all(.05<=j<=.95 for row in box for j in row),'actual projection margin '+k);proj[k]=box
  def settings():
   return (scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.view_settings.view_transform,scene.view_settings.exposure,tuple(bg.inputs[0].default_value),bg.inputs[1].default_value,tuple((o.name,tuple(o.location),tuple(o.rotation_euler),o.data.energy,o.data.size)for o in scene.objects if o.type=='LIGHT'))
  fixed=settings()
  def guard():
   need(base.digest(native)==fp and settings()==fixed and all(not o.hide_render for o in meshes),'source rig/settings unchanged')
   need((cam.location-e).length<=EPS and abs(cd.lens-19)<=EPS and abs(cam.rotation_quaternion.dot(q))>=1-EPS,'camera fixed')
  # Original fictional text only. Blender bundled Bfont; no external texture/font.
  curve=bpy.data.curves.new('SIGN1 concept ATELIER 8.4','FONT');curve.body=S['text'];curve.size=1;curve.align_x='CENTER';curve.align_y='CENTER';curve.extrude=.02;curve.bevel_depth=0;curve.resolution_u=8
  label=bpy.data.objects.new('CG_ONLY_SIGN1_unlit_reference',curve);scene.collection.objects.link(label)
  label.rotation_euler=(math.pi/2,0,0);bpy.context.view_layer.update()
  bpy.ops.object.select_all(action='DESELECT');label.select_set(True);bpy.context.view_layer.objects.active=label;bpy.ops.object.convert(target='MESH');label=bpy.context.object
  # Exact height from the real generated mesh, centered in explicit source rect; uniform scale only.
  z0=min((label.matrix_world@v.co).z for v in label.data.vertices);z1=max((label.matrix_world@v.co).z for v in label.data.vertices);need(z1-z0>0,'font bbox')
  scale=.2/(z1-z0);label.scale=(scale,scale,scale);bpy.context.view_layer.update()
  vv=[label.matrix_world@v.co for v in label.data.vertices];lo=[min(v[k]for v in vv)for k in range(3)];hi=[max(v[k]for v in vv)for k in range(3)]
  label.location+=Vector((-(lo[0]+hi[0])/2,-5.461-hi[1],6.74-(lo[2]+hi[2])/2));bpy.context.view_layer.update()
  vv=[label.matrix_world@v.co for v in label.data.vertices];lo=[min(v[k]for v in vv)for k in range(3)];hi=[max(v[k]for v in vv)for k in range(3)]
  need(lo[0]>=-1.14 and hi[0]<=1.14 and lo[2]>=6.64-2e-5 and hi[2]<=6.84+2e-5 and abs(hi[2]-lo[2]-.2)<=2e-5 and hi[1]<=-5.4609 and lo[1]>=-5.49,'exact conceptual sign footprint and no wall penetration')
  m=bpy.data.materials.new('CG_ONLY_SIGN1 original charcoal matte');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.03,.035,.035,1);bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=.65;bs.inputs['Emission Color'].default_value=(0,0,0,1);bs.inputs['Emission Strength'].default_value=0
  label.data.materials.clear();label.data.materials.append(m);label['sourceReference']='FIC-A-04 / atelier-sign-concept';label['scope']='CG-only proposed unlit sign lettering, no attachment approval'
  label.data.calc_loop_triangles();it=len(label.data.loop_triangles);need(1<=it<=12000,'bounded original font triangles')
  st=build([label]);support=[]
  # Every actual letter vertex projects directly onto exact source fascia; no invented support plate, no actual fasteners claimed.
  for v in vv:
   a=hit(tree,Vector(v),Vector((0,1,0)),.05);need(a and a['owner']=='wall-atelier-front'and abs(a['pointM'][1]+5.46)<=EPS,'source fascia projection');support.append(a['distanceM'])
  guard();mask=np.zeros((360,640),np.bool_);ctrl=np.zeros((360,640),np.uint8);bad=[];owners=collections.Counter()
  for yy in range(360):
   for xx in range(640):
    D=f+rt*((xx+.5)/320-1)*hf+up*(1-(yy+.5)/180)*vf;n=hit(tree,e,D);z=hit(st,e,D)
    if n and n['owner']=='opening-atelier-right-glass':ctrl[yy,xx]=1
    if n and n['owner'] in ('wall-atelier-stock-front','wall-atelier-stock-side','opening-atelier-stock'):ctrl[yy,xx]=2
    if z and (not n or z['distanceM']<n['distanceM']-EPS):
     mask[yy,xx]=True;owners[n['owner']if n else'world']+=1
     if not n or n['owner']!='wall-atelier-front' or not(-1.2-EPS<=n['pointM'][0]<=1.2+EPS and 6.58-EPS<=n['pointM'][2]<=6.90+EPS):bad.append([xx,yy,n,z])
  gates={'sourceFasciaOnly':not bad,'visibleGlyphPixelsAtLeast250':int(mask.sum())>=250,'rightGlassControlAtLeast500':int((ctrl==1).sum())>=500,'interiorOwnerControlAtLeast100':int((ctrl==2).sum())>=100,'allActualGlyphVerticesSupported':len(support)==len(vv),'nativeDigestExact':base.digest(native)==fp}
  np.savez_compressed(a.out/'sign-owner-masks.npz',glyph=mask,controls=ctrl)
  r['signSourceProbe']={'sourcePrereqSHA':H((C/'sign-prereg.json').read_bytes()),'nearestM':float(near[3]),'projection':proj,'signActualBoundsM':[lo,hi],'glyphTriangleCount':it,'actualSupportRayCount':len(support),'supportDistanceM':[min(support),max(support)],'visibleGlyphPixels':int(mask.sum()),'nativeBehindGlyph':dict(owners),'rightGlassPixels':int((ctrl==1).sum()),'interiorPixels':int((ctrl==2).sum()),'forbidden':bad,'gates':gates,'maskSHA':H((a.out/'sign-owner-masks.npz').read_bytes())}
  r['terminal']='PASS_ATELIER_SIGN1_ACTUAL_SOURCE_ONLY'if all(gates.values())else'HOLD_ATELIER_SIGN1_ACTUAL_SOURCE';rec(a.out/'receipt.json',r);need(all(gates.values()),'sign source gates')
  if env_os.environ['ATELIER_SIGN1_MODE']=='probe':return 0
  r['terminal']='HOLD_ATELIER_SIGN1_RENDER_PERMIT_PENDING';rec(a.out/'receipt.json',r)
  # Render is separately permitted only after exact source receipt. Compare probe subset,
  # no run-specific path or whole driver metadata ignored in admission.
  old=P('/tmp/atelier-sign1-probe-actual/receipt.json');need(H(old.read_bytes())==env_os.environ['ATELIER_SIGN1_PROBE_SHA'],'frozen probe')
  pr=json.loads(old.read_text());need(pr['terminal']=='PASS_ATELIER_SIGN1_ACTUAL_SOURCE_ONLY'and pr['signSourceProbe']==r['signSourceProbe'],'exact actual probe replay')
  def raw_rgb(path):
   data=path.read_bytes();need(data[:8]==b'\x89PNG\r\n\x1a\n','PNG');off=8;buf=[]
   while off<len(data):
    n,tag=__import__('struct').unpack_from('>I4s',data,off);b=data[off+8:off+8+n];off+=12+n
    if tag==b'IHDR':need(__import__('struct').unpack('>IIBBBBB',b)==(640,360,8,2,0,0,0),'PNG profile')
    if tag==b'IDAT':buf.append(b)
    if tag==b'IEND':break
   b=zlib.decompress(b''.join(buf));need(len(b)==360*1921,'PNG raw length');prev=bytearray(1920);out0=bytearray()
   for y in range(360):
    row=bytearray(b[y*1921+1:(y+1)*1921]);f0=b[y*1921]
    for x in range(1920):
     aa=row[x-3]if x>=3 else 0;bb=prev[x];cc=prev[x-3]if x>=3 else 0
     if f0==0:v0=0
     elif f0==1:v0=aa
     elif f0==2:v0=bb
     elif f0==3:v0=(aa+bb)//2
     elif f0==4:
      v1=aa+bb-cc;pa,pb,pc=abs(v1-aa),abs(v1-bb),abs(v1-cc);v0=aa if pa<=pb and pa<=pc else bb if pb<=pc else cc
     else:raise ValueError('PNG filter')
     row[x]=(row[x]+v0)&255
    out0.extend(row);prev=row
   return bytes(out0)
  # Unlink visual CG-only sign for A0/A1: original native nodes never hidden.
  scene.collection.objects.unlink(label);bpy.context.view_layer.update();guard()
  r['terminal']='HOLD_ATELIER_SIGN1_RENDER_PENDING';rec(a.out/'receipt.json',r)
  def capture(tag):
   guard();p=a.out/(tag+'.png');need(not p.exists(),'fresh PNG');scene.render.filepath=str(p);t0=time.monotonic();bpy.ops.render.render(write_still=True);guard();b0=raw_rgb(p);r['frames'].append({'id':tag,'file':p.name,'sha256':H(p.read_bytes()),'decodedRGBSHA':H(b0),'elapsedSeconds':time.monotonic()-t0});rec(a.out/'receipt.json',r);return b0
  a0=capture('A0');scene.collection.objects.link(label);bpy.context.view_layer.update();b=capture('B');scene.collection.objects.unlink(label);bpy.context.view_layer.update();a1=capture('A1');need(a0==a1,'A0/A1 decoded exact')
  aa=np.frombuffer(a0,dtype=np.uint8).reshape(360,640,3).astype(float);bb=np.frombuffer(b,dtype=np.uint8).reshape(360,640,3).astype(float);l=np.array([.2126,.7152,.0722]);dl=(aa-bb)@l;dr=np.abs(aa-bb)
  metrics={'glyphDarkeningMedianDN':float(np.median(dl[mask])),'glyphDarkenedPixelsAtLeast20DN':int(np.sum(dl[mask]>=20)),'controls':{str(k):{'meanAbsComponentDN':float(dr[ctrl==k].mean()),'medianAbsComponentDN':float(np.median(dr[ctrl==k]))}for k in (1,2)}}
  optical={'medianGlyphContrastAtLeast25DN':metrics['glyphDarkeningMedianDN']>=25,'glyphAtLeast200PixelsMeaningful':metrics['glyphDarkenedPixelsAtLeast20DN']>=200,'nonTargetControls':all(x['meanAbsComponentDN']<=2 and x['medianAbsComponentDN']<=1 for x in metrics['controls'].values()),'A0A1Exact':True}
  r['signOptical']={'metrics':metrics,'gates':optical,'scope':'local legibility and source controls, not whole CG or installation'}
  r['terminal']='PASS_ATELIER_SIGN1_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'if all(optical.values())else'HOLD_ATELIER_SIGN1_LOCAL_OPTICAL';rec(a.out/'receipt.json',r)
