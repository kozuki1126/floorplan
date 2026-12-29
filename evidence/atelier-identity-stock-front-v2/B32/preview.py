import ast,pathlib,hashlib
P=pathlib.Path
b=P('/tmp/atelier-right1-u4-b32-v1/preview.py').read_bytes()
assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='f02cc030823f44aedd5c877c72e2f7f159a56be3'
# Compile previous actual driver without its final execution, obtaining only the assembled source and B preflight.
a=ast.parse(b.decode());a.body[-1]=ast.parse("exec(prefix+tail+\"'''\")").body[0];ast.fix_missing_locations(a)
ns={};exec(compile(a,'<B-source-wrapper>','exec'),ns)
s=ns['s'].replace("OUT=P('/tmp/atelier-right1-u4-b32-v1-actual')","OUT=P('/tmp/atelier-identity-u4-b32-v2-actual')").replace("HOLD_RIGHT1_U4_B32_V1","HOLD_IDENTITY_U4_B32_V2")
t=ns['tail'].split("  p=OUT/'U4-B-owners.npz';p.write_bytes")[0]
assert 'bpy.ops.render.render' not in s+t
t+=r'''  projection="{\n  \"terminal\": \"PASS_IDENTITY_SOURCE_PROJECTION_ONLY\",\n  \"gates\": {\n    \"staffOpeningClearance\": true,\n    \"leftClearance\": true,\n    \"host31x31\": true,\n    \"denseOnlyHost\": true,\n    \"widthHeight\": true,\n    \"historicWallSupport\": true,\n    \"fontEstimate\": true,\n    \"oldClothNotOccluded\": true,\n    \"nativeSignOffOutOfView\": true\n  },\n  \"preregBlob\": \"95f04020f21dc5c3ec5340b28510d9bd1bab9d51\",\n  \"host\": {\n    \"baseOffset\": 0,\n    \"end\": {\n      \"x\": 2.8,\n      \"y\": 2.5\n    },\n    \"height\": 2.8,\n    \"id\": \"wall-atelier-stock-front\",\n    \"levelId\": \"level_ground\",\n    \"locked\": false,\n    \"materialId\": \"mat_wall_white\",\n    \"name\": \"\\u5728\\u5eab\\u9593\\u4ed5\\u5207\\u308a\\uff08\\u8a2d\\u8a08\\uff09\",\n    \"phase\": \"new\",\n    \"start\": {\n      \"x\": 0,\n      \"y\": 2.5\n    },\n    \"thickness\": 0.12\n  },\n  \"door\": {\n    \"handing\": \"left\",\n    \"height\": 2.1,\n    \"hostWallId\": \"wall-atelier-stock-front\",\n    \"id\": \"opening-atelier-stock\",\n    \"kind\": \"door\",\n    \"leafCount\": 1,\n    \"locked\": false,\n    \"name\": \"\\u30b9\\u30bf\\u30c3\\u30d5\\u5728\\u5eab\\u53e3\",\n    \"offset\": 1.65,\n    \"operation\": \"sliding\",\n    \"sillHeight\": 0,\n    \"width\": 1.1\n  },\n  \"sourceBrand\": {\n    \"signText\": \"ATELIER 8.4\",\n    \"frameColor\": \"#303932\",\n    \"panelColor\": \"#eee9df\",\n    \"accentColor\": \"#a48c67\"\n  },\n  \"proposedCGSurfaceBoundsM\": [\n    [\n      -4.05,\n      2.838,\n      5.8\n    ],\n    [\n      -3.2,\n      2.838,\n      6.45\n    ]\n  ],\n  \"clearanceMm\": {\n    \"west\": 90.00000000000036,\n    \"door\": 99.99999999999987\n  },\n  \"projectedBoundsPx\": [\n    [\n      129.93152880100453,\n      102.48675669048457\n    ],\n    [\n      175.5934266271528,\n      138.7204790563348\n    ]\n  ],\n  \"projectedPatchPixels\": 1598,\n  \"patchOwners\": {\n    \"wall-atelier-stock-front\": 1598\n  },\n  \"sampled31x31\": 961,\n  \"historicalActualWallRays\": [\n    {\n      \"owner\": \"wall-atelier-stock-front\",\n      \"object\": \"Mesh_1\",\n      \"pointM\": [\n        -3.930872678756714,\n        2.8400001525878906,\n        5.826663017272949\n      ],\n      \"distanceM\": 8.55885124206543\n    },\n    {\n      \"owner\": \"wall-atelier-stock-front\",\n      \"object\": \"Mesh_1\",\n      \"pointM\": [\n        -3.539067268371582,\n        2.840001106262207,\n        5.826625347137451\n      ],\n      \"distanceM\": 8.372101783752441\n    },\n    {\n      \"owner\": \"wall-atelier-stock-front\",\n      \"object\": \"Mesh_1\",\n      \"pointM\": [\n        -3.9134862422943115,\n        2.8400001525878906,\n        6.215291500091553\n      ],\n      \"distanceM\": 8.559399604797363\n    },\n    {\n      \"owner\": \"wall-atelier-stock-front\",\n      \"object\": \"Mesh_1\",\n      \"pointM\": [\n        -3.5237886905670166,\n        2.840001106262207,\n        6.213048934936523\n      ],\n      \"distanceM\": 8.374333381652832\n    }\n  ],\n  \"fontRows\": [\n    {\n      \"text\": \"ATELIER\",\n      \"worldWidthM\": 0.76,\n      \"estimatedWorldHeightM\": 0.1363622938715235,\n      \"centerZ\": 6.28,\n      \"projectedPx\": [\n        [\n          132.49979723708222,\n          108.22210511325123\n        ],\n        [\n          172.45663262500997,\n          116.09027719937298\n        ]\n      ],\n      \"estimatedProjectedHeightPx\": 7.868172086121746\n    },\n    {\n      \"text\": \"8.4\",\n      \"worldWidthM\": 0.48,\n      \"estimatedWorldHeightM\": 0.22825595984943536,\n      \"centerZ\": 6.01,\n      \"projectedPx\": [\n        [\n          140.25819365583504,\n          120.77362469435944\n        ],\n        [\n          165.71210145676048,\n          133.45471467968127\n        ]\n      ],\n      \"estimatedProjectedHeightPx\": 12.681089985321833\n    }\n  ],\n  \"sourceClothPixels\": 8842,\n  \"sourceCGOnly\": true,\n  \"actualRender\": false,\n  \"physicalSupportAdmission\": false,\n  \"nativeMutation\": false,\n  \"visualAdmission\": false,\n  \"priceContribution\": 0,\n  \"stockContribution\": 0\n}\n"
  need(hashlib.sha1(b'blob '+str(len(projection.encode())).encode()+b'\0'+projection.encode()).hexdigest()=='292aafa75e7c2fd8839ab0764834245e92bcb664','exact source projection embedded bytes');identity=json.loads(projection)
  need(identity['terminal']=='PASS_IDENTITY_SOURCE_PROJECTION_ONLY'and all(identity['gates'].values()),'exact source projection V2')
  actualB=P('/tmp/atelier-right1-u4-b32-v1-actual')
  bReceipt=json.loads(read(actualB/'receipt.json','6eafec7a7824307acf4d55746ae84fd785b790760740f4584eea82b42104bac1'))
  need(bReceipt['terminal']=='CAPTURED_RIGHT1_U4_B32_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'and bReceipt['right1StaticProof']==prior,'exact prior B actual')
  read(actualB/'U4-B.png','fd0874fb7ac053241b74598e00cebeb4814c6ab15c854a32f7e94ae3dee65627');read(actualB/'U4-B-owners.npz',prior['maskSHA256'])
  with np.load(actualB/'U4-B-owners.npz',allow_pickle=False)as z:need(np.array_equal(z['candidate'],candidate),'exact prior B actual dense owners')
  x0,x1=-4.05,-3.20;z0,z1=5.8,6.45;yy=2.838;center=(x0+x1)/2;host='wall-atelier-stock-front';rawSupports=[]
  for x in (x0+.01,center,x1-.01):
   for zz in (z0+.01,(z0+z1)/2,z1-.01):
    e0=Vector((x,2.70,zz));h=src.hit(newtree,e0,Vector((0,1,0)));need(h and h['owner']==host and abs(h['pointM'][1]-2.84)<=2e-5,'9 identity source wall support')
    rawSupports.append(dict(origin=list(e0),actual=h))
  brand=identity['sourceBrand'];props=[]
  def material(n,color):
   m=bpy.data.materials.new(n);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=tuple(linear(int(color[i:i+2],16)/255)for i in(1,3,5))+(1,);bs.inputs['Roughness'].default_value=.9;bs.inputs['Metallic'].default_value=0.;bs.inputs['Emission Strength'].default_value=0.;return m
  def make(n,vertices,faces,color):
   me=bpy.data.meshes.new(n);me.from_pydata(vertices,[],faces);me.update();me.calc_loop_triangles();need(len(me.loop_triangles)>0,'nonempty graphic mesh');ob=bpy.data.objects.new(n,me);scene.collection.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']=host;ob['physicalSupportAdmission']=False;me.materials.append(material(n+'_mat',color));props.append(ob);return ob
  def plane(n,l,r,b,t,y,col):return make(n,[(l,y,b),(r,y,b),(r,y,t),(l,y,t)],[(0,1,2),(0,2,3)],col)
  plane('CG_ONLY_ATELIER_IDENTITY_BG',x0,x1,z0,z1,yy,brand['frameColor'])
  plane('CG_ONLY_ATELIER_IDENTITY_ACCENT',center-.12,center+.12,6.16,6.18,yy-.0002,brand['accentColor'])
  fontP=P('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf');read(fontP,'21f02ebcea75529d3ed9d26e089cd1b9c59a4b784119ba3a96e9bc83cf755ec7');font=bpy.data.fonts.load(str(fontP))
  for row0 in identity['fontRows']:
   word=row0['text'];nm='CG_ONLY_ATELIER_IDENTITY_'+('TITLE'if word=='ATELIER'else 'NUMBER')
   cv=bpy.data.curves.new(nm+'_tmp','FONT');cv.body=word;cv.font=font;cv.size=1;cv.resolution_u=12;cv.fill_mode='BOTH';ob=bpy.data.objects.new(nm+'_tmp',cv);scene.collection.objects.link(ob);bpy.context.view_layer.update()
   ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh();me.calc_loop_triangles();vs=np.array([tuple(v.co)for v in me.vertices]);tri=[tuple(v.vertices)for v in me.loop_triangles];need(len(tri)>0 and float(np.ptp(vs[:,0]))>0,'nonempty vector font')
   minv,maxv=vs.min(0),vs.max(0);scale=row0['worldWidthM']/(maxv[0]-minv[0]);cx=(minv[0]+maxv[0])/2;cz=(minv[1]+maxv[1])/2
   pts=[(center+(float(v[0])-cx)*scale,yy-.0002,row0['centerZ']+(float(v[1])-cz)*scale)for v in vs]
   ev.to_mesh_clear();bpy.data.objects.remove(ob,do_unlink=True);bpy.data.curves.remove(cv)
   need(all(x0<=x<=x1 and z0<=z<=z1 for x,y,z in pts),'within sign surface')
   make(nm,pts,tri,brand['panelColor'])
  bpy.context.view_layer.update()
  for o in props:need(not bv(o).overlap(newtree[0]),'no identity geometry source intersection')
  for i,o in enumerate(props):
   for other in props[:i]:need(not bv(o).overlap(bv(other)),'no graphic-part triangle overlap')
  graphics=src.build(props);full=src.build(allMeshes+right+props)
  for k in sorted(set(graphics[1])):need(k not in lookup,'new identity owner');lookup[k]=len(lookup)+1
  am=mask_oak(full,'U4');addedMask=np.isin(am,[i for k,i in lookup.items()if k.startswith('CG_ONLY_ATELIER_IDENTITY_')]);need(int(addedMask.sum())==identity['projectedPatchPixels']==1598,'exact identity patch source pixels')
  need(np.array_equal(am[~addedMask],candidate[~addedMask]) and np.all(candidate[addedMask]==lookup[host]),'all non-graphic owners unchanged, only prior wall')
  cloth=np.isin(candidate,[i for k,i in lookup.items()if 'GARMENT_'in k and k.endswith('_cloth')]);need(int(cloth.sum())==8842 and not np.any(cloth&addedMask),'all prior clothes preserved')
  counts=[]
  for ob in props:
   y,x=np.where(am==lookup[ob.name]);need(len(x)>0,'graphic component actual visible')
   counts.append(dict(role=ob.name,pixels=len(x),bbox=[int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1]))
  for role,minimum in [('CG_ONLY_ATELIER_IDENTITY_TITLE',7),('CG_ONLY_ATELIER_IDENTITY_NUMBER',10)]:
   row0=next(x for x in counts if x['role']==role);need(row0['bbox'][3]-row0['bbox'][1]>=minimum,'actual glyph projected height '+role)
  activecheck();need(base.digest(right)==prior['addedFingerprint'],'unchanged right1 source')
  import io,base64
  bio=io.BytesIO();np.savez_compressed(bio,baseline=candidate,candidate=am,roles=np.array(sorted(lookup,key=lookup.get)),new=addedMask)
  result=dict(terminal='PASS_IDENTITY_V2_STATIC_ONLY',prereg='b3956da22bbed21e93cc1269fa3e0b673880a5f3',sourceProjection='292aafa75e7c2fd8839ab0764834245e92bcb664',hostSupportRays=rawSupports,ownerCounts=counts,newPixels=int(addedMask.sum()),sourceClothPixels=int(cloth.sum()),triangles=[68276,full[3]],addedTriangles=graphics[3],graphicsFingerprint=base.digest(props),maskSHA256=H(bio.getvalue()),maskBase64=base64.b64encode(bio.getvalue()).decode(),nativeMutation=False,physicalSupportAdmission=False,visualAdmission=False,actualRender=False,priceContribution=0,stockContribution=0)
  expectedIdentity=gitread(P('/tmp/atelier-identity-u4-b32-v2/static-actual.json'),'8899040f04917051eae1f2d7fd96ead6418756c6')
  need(result==expectedIdentity,'exact identity static proof all fields')
  need(scene.cycles.samples==32 and scene.cycles.seed==17 and scene.render.threads==1 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.resolution_x==640 and scene.render.resolution_y==360,'same exact B32 settings')
  preImage=activecheck();need(base.digest(props)==expectedIdentity['graphicsFingerprint'],'exact new graphics before capture')
  p=OUT/'U4-identity-B-owners.npz';p.write_bytes(bio.getvalue());need(H(p.read_bytes())==expectedIdentity['maskSHA256'],'exact identity mask bytes')
  r.update(dict(preregIdentityBBlob='1cb71ad796e397ec646e949c6d47d9640eeb85b8',identityStaticBlob='8899040f04917051eae1f2d7fd96ead6418756c6',identityIndependentBlob='15454d7b257fbd0bb546cb4a0aa157b4c0796f9a',baselineRight1Archive='c21876d71c2888581793737bfdabc25f9be5db1a',historicalA0SHA=bReceipt['frames'][0]['sha256'],historicalA0SameSession=False,freshA1=False,causalAdmission=False,readabilityAdmission=False,scope='Identity only U4 B32 still; historic A0, no restoration/causal or visual readability claim',right1StaticProof=prior,identityStaticProof=result,baselinePreflight=out,preRenderInvariant=preImage,maskSHA=H(p.read_bytes()),nativePlacementAdmission=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0,qualityAdmission=False,videoAdmission=False))
  rec(r)
  p=OUT/'U4-identity-B.png';scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);need(p.exists(),'actual identity B32 PNG')
  r['frames'].append(dict(name='U4-identity-B',path=p.name,sha256=H(p.read_bytes()),seconds=time.monotonic()-start,samples=32));r['postRenderInvariant']=activecheck(True)
  need(np.array_equal(mask_oak(full,'U4',True),am) and base.digest(props)==expectedIdentity['graphicsFingerprint'] and base.digest(right)==prior['addedFingerprint'],'exact identity B post-render source and owner')
  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);read(fontP,'21f02ebcea75529d3ed9d26e089cd1b9c59a4b784119ba3a96e9bc83cf755ec7')
  r['terminal']='CAPTURED_IDENTITY_U4_B32_STILL_PENDING_INDEPENDENT_READABILITY_AND_VISUAL_REVIEW';rec(r)
 except Exception as e:
  import traceback
  r['failure']=str(e);r['traceback']=traceback.format_exc();rec(r)
  return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
assert (s+t).count('bpy.ops.render.render(write_still=True)')==1
exec(compile(s+t,'<identity-u4-b32-v2-actual>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
