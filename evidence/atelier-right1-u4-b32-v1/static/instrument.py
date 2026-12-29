import pathlib,hashlib,ast
P=pathlib.Path
runner=P('/tmp/atelier-master-camera-u4-32-v1/preview.py')
raw=runner.read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='7716e6e394b7276b24b70e730e5b8abd83d8ece4'
src=raw.decode()
cut=src.index("  p=OUT/'U4-owner.npz';np.savez_compressed")
prefix=src[:cut]
prefix=prefix.replace("tail+=r'''","tail+=r'''",1)
# Stop before any actual capture. Prior source initializes a durable receipt: remove those writes from generated prefix.
prefix=prefix.replace("s=b.decode().split(\"  sh=next(x for x in old['cameraProof']\")[0]", "s=b.decode().split(\"  sh=next(x for x in old['cameraProof']\")[0]\ns=s.replace(\"need(not OUT.exists(),'fresh actual output');OUT.mkdir();\",\"\").replace(\";rec(r)\",\"\")")
# Source-only append to prior exact assembled U4 proof, no heavy render.
tail=r"""  from mathutils.bvhtree import BVHTree
  oldmask=np.load('/tmp/atelier-master-camera-u4-32-v1-actual/U4-owner.npz',allow_pickle=False)
  need(oldmask['roles'].tolist()==rolelist and np.array_equal(oldmask['owner'],expected),'prior actual U4 owner map exact')
  dvec=Vector((5.15,0,0));rays=[]
  for w in left1['sourceSupportRays']:
   e=Vector(w['rayOriginM'])+dvec;exp=Vector(w['expectedPointM'])+dvec;h=src.hit(tree,e,Vector(w['direction']))
   need(h and h['owner']=='fx-atelier-right1'and (Vector(h['pointM'])-exp).length<=2e-5,'right1 actual translated native support')
   rays.append(dict(origin=list(e),direction=w['direction'],expected=list(exp),actual=h))
  need(len(rays)==16,'16 native right1 rays')
  right=[]
  for o in left:
   name=o.name.replace('ATELIER_LEFT1_GARMENT_','ATELIER_RIGHT1_GARMENT_')
   vs=[tuple(v.co+dvec)for v in o.data.vertices];faces=[tuple(f.vertices)for f in o.data.polygons]
   me=bpy.data.meshes.new(name);me.from_pydata(vs,[],faces);me.update();me.calc_loop_triangles()
   need(len(me.loop_triangles)==len(o.data.loop_triangles)and all(tuple(a.co)==b for a,b in zip(me.vertices,vs)),'same translated geometry')
   no=bpy.data.objects.new(name,me);scene.collection.objects.link(no);no['cgOnly']=True;no['visualHostFixtureId']='fx-atelier-right1'
   mat=o.data.materials[0].copy();mat.name=name+'_mat';me.materials.append(mat);right.append(no)
  bpy.context.view_layer.update()
  added=src.build(right);newtree=src.build(allMeshes+right);need(added[3]==3760 and newtree[3]==68276 and len(right)==16,'exact right1 mesh count')
  def bv(o):return BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[tuple(t.vertices)for t in o.data.loop_triangles],all_triangles=True)
  overlap=[];trees=[bv(o)for o in right]
  for o,t0 in zip(right,trees):
   pairs=t0.overlap(rebuilt[0]);unexpected=[(i,j,rebuilt[1][j])for i,j in pairs if not(o.name.endswith('_hook')and rebuilt[1][j]=='fx-atelier-right1')]
   need(not unexpected,'right1 non-support overlap '+o.name)
   for i,j in pairs:
    tri=o.data.loop_triangles[i];zs=[float((o.matrix_world@o.data.vertices[k].co).z)for k in tri.vertices];ys=[float((o.matrix_world@o.data.vertices[k].co).y)for k in tri.vertices];need(max(abs(z-5.345)for z in zs)<.022 and max(abs(y-1.415)for y in ys)<.022,'right1 localized hook contact')
   overlap.append(dict(mesh=o.name,allowedHostPairs=len(pairs)))
  for i,(o,t0)in enumerate(zip(right,trees)):
   for j in range(i):
    if o.name.split('_GARMENT_')[1].split('_')[0]==right[j].name.split('_GARMENT_')[1].split('_')[0]:continue
    need(not t0.overlap(trees[j]),'cross garment overlap')
  for k in sorted(set(added[1])):need(k not in lookup,'new owner');lookup[k]=len(lookup)+1
  candidate=mask_oak(newtree,'U4');new=np.isin(candidate,[v for k,v in lookup.items()if k.startswith('CG_ONLY_ATELIER_RIGHT1_GARMENT_')]);need(np.array_equal(candidate[~new],expected[~new])and not np.any(candidate==0),'unchanged non-new owners, no unknown')
  oldcloth=np.isin(expected,[v for k,v in lookup.items()if k.startswith(('CG_ONLY_ATELIER_GARMENT_','CG_ONLY_ATELIER_LEFT1_GARMENT_'))and k.endswith('_cloth')]);need(not np.any(new&oldcloth),'old left clothing nonoccluded')
  oc=[]
  for k in range(1,5):
   role='CG_ONLY_ATELIER_RIGHT1_GARMENT_'+str(k)+'_cloth';y,x=np.where(candidate==lookup[role]);need(len(x)>=80,'new cloth each >=80px '+role);oc.append(dict(role=role,pixels=len(x),bbox=[int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1]))
  need(sum(x['pixels']for x in oc)>=500,'right1 cloth total >=500')
  body=[]
  for w in pathproof:
   v=Vector(w['point']);dn=src.hit(newtree,v,Vector((0,0,-1)));up=src.hit(newtree,v,Vector((0,0,1)))
   need(dn==w['floor'] and up==w['above'],'same exact route floor/head')
   nearest=[newtree[0].find_nearest(Vector((v.x,v.y,4.2+float(z))))[3]for z in np.linspace(.35,1.82,31)]
   need(min(nearest)>=.34998,'same body clearance')
   body.append(float(min(nearest)))
  activecheck()
  import io,base64
  bio=io.BytesIO();np.savez_compressed(bio,baseline=expected,candidate=candidate,roles=np.array(sorted(lookup,key=lookup.get)),new=new)
  result=dict(terminal='PASS_RIGHT1_CG_ONLY_STATIC_SUPPORT_OWNERSHIP',preregBlob='4c8cd30f9449f0a6492c1e2de84af833d939c76a',baselineOwnerDigest=H(expected.tobytes()),candidateOwnerDigest=H(candidate.tobytes()),maskSHA256=H(bio.getvalue()),maskBase64=base64.b64encode(bio.getvalue()).decode(),triangles=[64516,68276],supportRays=rays,meshOverlap=overlap,occupancy=oc,newOwnerPixels=int(new.sum()),oldClothPixels=int(oldcloth.sum()),baselineOwnerInterceptions={k:int(np.sum(new&(expected==i)))for k,i in lookup.items()if np.any(new&(expected==i))},pathSamples=len(body),minBodyNearestM=min(body),sourceFingerprint=combinedfp,addedFingerprint=base.digest(right),nativeMutation=False,actualRender=False,visualAdmission=False,videoAdmission=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0)
  print('RIGHT1_STATIC_JSON:'+json.dumps(result,separators=(',',':'),allow_nan=False))
 except Exception as e:
  import traceback
  print('RIGHT1_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_RIGHT1_STATIC',failure=str(e),traceback=traceback.format_exc())))
  return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
"""
exec(prefix+tail+"'''\nexec(compile(s+tail,str(base)+':right1-source-static','exec'),{'__name__':'__main__','__file__':str(base)})")
