# Current1255 exact sales setup already replayed. Same prior CG packages ALL arms, only camera changes.
import importlib.util,zlib
from pathlib import Path
CP=Path('/tmp/mugi-current1255-sales-composition-source');SP=Path('/tmp/mugi-current1255-packaged-stock-source');OLD=Path('/tmp/mugi-current1255-packaged-stock-actual')
assert H(CP/'static-camera.json')=='b2a12000f299a03ab0a10bbb65186f9197041ac7a2d1fce4b49a8d9e644848c3' and H(SP/'props.py')=='dd304bbfcd24d5b13bb3f6c2374c0ab45b4b3923ede0be0ae5d3cc0635728a0d'
assert H(OLD/'receipt.json')=='a992bd1a796b36075a2a6570a4c44a359fa5536896172f1b659ed0fce6e297fa'and H(OLD/'source-owner-masks.npz')=='d1cdc4ff7cfc82f3bd08ec389d9371fcb772e1219b7a25a9db42551eb1662e24'
prior=json.loads((OLD/'receipt.json').read_text());plan=json.loads((CP/'static-camera.json').read_text());assert plan['terminal']=='PASS_MUGI_MERCH_VIEW_SOURCE_CAMERA_STATIC_ONLY'and all(plan['gates'].values())
sp=importlib.util.spec_from_file_location('exact_previous_packages',SP/'props.py');package=importlib.util.module_from_spec(sp);sp.loader.exec_module(package)
C,props,rows=package.build(scene,bvh,triangle_owners,ancestor_value);guard();assert rows==prior['stockPreRender']['rows']
def package_digest():
 rr=[]
 for o in props:
  rr.append((o.name,tuple(tuple(float(v)for v in a)for a in o.matrix_world),tuple(tuple(float(v)for v in q.co)for q in o.data.vertices),tuple((tuple(p.vertices),p.material_index)for p in o.data.polygons),tuple((m.name,tuple(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value),float(m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value),float(m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value),float(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value))for m in o.data.materials),tuple((k,str(o[k]))for k in sorted(o.keys()))))
 return hashlib.sha256(repr(rr).encode()).hexdigest()
pf=package_digest();pv=[];pt=[];pi=[]
for i,o in enumerate(props):
 start0=len(pv);pv.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices);pt.extend(tuple(start0+k for k in t.vertices)for t in o.data.loop_triangles);pi.extend([i]*len(o.data.loop_triangles))
assert len(pt)==3648;pbvh=BVHTree.FromPolygons(pv,pt,all_triangles=True)
A=plan['oldPose'];B=plan['newPose'];assert A==source['poses']['sales']
def camera_mask(p):
 e,f,rt,u,hf,vf=setup_pose(p);guard();assert package_digest()==pf
 # Independent actual source projection for all three (new experiment margin fixed 2.5%; previous G1 5% gate unchanged).
 proj={}
 for short in ('bread-b','bread-c','cash'):
  vals=[]
  for q in bbox_points(fixtures_actual[byShort[short]]):
   d=q-e;z=d.dot(f);assert z>.35;vals.append([.5+d.dot(rt)/(2*z*hf),.5+d.dot(u)/(2*z*vf)])
  a=np.array(vals);box=[a.min(0).tolist(),a.max(0).tolist()];expected=(plan['oldSourceBoxes']if p==A else plan['newSourceBoxes'])[short]['box']
  drift=float(np.max(abs(np.array(box)-np.array(expected))));assert drift<=2e-5 and all(.025<=x<=.975 for row in box for x in row)
  proj[short]={'box':box,'projectionDrift':drift,'areaFraction':float((a.max(0)-a.min(0)).prod())}
 closest=min(float(bvh.find_nearest(e)[3]),float(pbvh.find_nearest(e)[3]));assert closest>=.23
 for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  d=(f+rt*h*hf+u*v*vf).normalized();assert bvh.ray_cast(e,d,.35)[0]is None and pbvh.ray_cast(e,d,.35)[0]is None
 ownerMap=np.full((360,640),-1,dtype=np.int16);nativeMask=np.zeros((360,640),dtype=np.uint8);shelfMap=np.zeros((360,640),dtype=np.uint8)
 for yy in range(360):
  for xx in range(640):
   d=(f+rt*((xx+.5)/320-1)*hf+u*(1-(yy+.5)/180)*vf).normalized();q=bvh.ray_cast(e,d,100);z=pbvh.ray_cast(e,d,100)
   if q[0]is not None:
    ob=triangle_owners[q[2]];sid=ancestor_value(ob,'selectableId');typ=ancestor_value(ob,'selectableType')
    if sid==byShort['cash']:nativeMask[yy,xx]=1
    if sid==byShort['bread-b']:shelfMap[yy,xx]=1
    if sid==byShort['bread-c']:shelfMap[yy,xx]=2
    if sid=='ceiling-fictional-bakery-mugi-reference-v1':nativeMask[yy,xx]=2
    if ob.name.startswith('Shell_Floor'):nativeMask[yy,xx]=3
   if z[0]is not None and(q[0]is None or z[3]<q[3]-1e-6):ownerMap[yy,xx]=pi[z[2]]
 counts=np.bincount(ownerMap[ownerMap>=0],minlength=48);vis=[i for i,n in enumerate(counts)if n>=4];host={}
 for i in vis:host.setdefault(rows[i]['host'],[]).append(rows[i]['id'])
 return ownerMap,nativeMask,shelfMap,{'projection':proj,'nearestActualSourceOrPropM':closest,'visibleProps':len(vis),'firstHitPixels':int((ownerMap>=0).sum()),'visibleByHost':host,'checkoutSourcePixels':int((nativeMask==1).sum()),'ceilingSourcePixels':int((nativeMask==2).sum()),'floorSourcePixels':int((nativeMask==3).sum()),'checkoutPropOcclusionPixels':int(np.sum((nativeMask==1)&(ownerMap>=0)))}
proof['terminal']='HOLD_MUGI_CURRENT1255_MERCH_COMPOSITION_PENDING';proof['compositionScope']={'cameraOnly':True,'rawSha':H(glb),'sourcePackageFingerprint':pf,'previousActualStockReceiptSha':H(OLD/'receipt.json'),'staticCameraSha':H(CP/'static-camera.json'),'sourceStockUnchanged':True,'original48PropsUnchanged':True,'noNativeFixtureOrPriceChange':True};save()
am,an,ash,ar=camera_mask(A);bm,bn,bsh,br=camera_mask(B)
prev=np.load(OLD/'source-owner-masks.npz')
assert np.array_equal(am,prev['propIndex'])and np.array_equal(an==1,prev['checkoutNativeMask']>0),'old actual camera first-hit masks exact'
# Strict current experiment camera projected/readability eligibility: 1.5x actual direct packaged pixel coverage,
# ≥20 visible distinct packages, ≥8 on each B/C, checkout remains at least 80% of prior source first-hit area.
gates={'oldActualMaskExact':True,'primaryShelfAreaAtLeast1p45':br['projection']['bread-b']['areaFraction']>=1.45*ar['projection']['bread-b']['areaFraction'],'sameTrueCheckoutProjectionNotSmaller':br['projection']['cash']['areaFraction']>=ar['projection']['cash']['areaFraction'],'actualPackagePixelsAtLeast1p5x':br['firstHitPixels']>=1.5*ar['firstHitPixels'],'actualVisiblePropsAtLeast20':br['visibleProps']>=20,'bothVisibleShelfOwnersAtLeast8':all(len(br['visibleByHost'].get(byShort[k],[]))>=8 for k in ('bread-b','bread-c')),'checkoutFirstHitAtLeast80Pct':br['checkoutSourcePixels']>=.8*ar['checkoutSourcePixels'],'checkoutNoPropOcclusion':br['checkoutPropOcclusionPixels']==0}
np.savez_compressed(out/'composition-masks.npz',Aprop=am,Anative=an,Ashelf=ash,Bprop=bm,Bnative=bn,Bshelf=bsh)
proof['compositionSourcePreflight']={'A':ar,'B':br,'gates':gates,'maskSha':H(out/'composition-masks.npz'),'scope':'actual imported source+same props; camera-only projection/first-hit, not actual operational clearance, no quality admission'};save();assert all(gates.values()),('actual composition source HOLD',gates)
def png_rgb(path):
 raw=path.read_bytes();assert raw[:8]==b'\x89PNG\r\n\x1a\n';off=8;data=[]
 while off<len(raw):
  n,tag=struct.unpack_from('>I4s',raw,off);b=raw[off+8:off+8+n];assert zlib.crc32(tag+b)&0xffffffff==struct.unpack_from('>I',raw,off+8+n)[0];off+=12+n
  if tag==b'IHDR':assert struct.unpack('>IIBBBBB',b)==(640,360,8,2,0,0,0)
  if tag==b'IDAT':data.append(b)
  if tag==b'IEND':break
 d=zlib.decompress(b''.join(data));assert len(d)==360*1921;last=bytearray(1920);out=bytearray()
 for y in range(360):
  row=bytearray(d[y*1921+1:(y+1)*1921]);f=d[y*1921]
  for x in range(1920):
   a=row[x-3]if x>=3 else 0;b=last[x];c=last[x-3]if x>=3 else 0
   if f==0:v=0
   elif f==1:v=a
   elif f==2:v=b
   elif f==3:v=(a+b)//2
   elif f==4:
    q=a+b-c;pa,pb,pc=abs(q-a),abs(q-b),abs(q-c);v=a if pa<=pb and pa<=pc else b if pb<=pc else c
   else:raise ValueError('PNG filter')
   row[x]=(row[x]+v)&255
  out.extend(row);last=row
 return bytes(out)
assert H(OLD/'B.png')=='e078789bd4b6dddc9e731bde5ffe997507e203b546399550b78cc87df97145ac' and hashlib.sha256(png_rgb(OLD/'B.png')).hexdigest()=='dd640be20958da763bcb4dee9441f78b2462e3a1a16be221d12af78eefff3f3c'
def capture(role,p):
 setup_pose(p);guard();assert package_digest()==pf
 file=out/(role+'.png');assert not file.exists();scene.render.filepath=str(file);t0=time.monotonic();bpy.ops.render.render(write_still=True);guard();assert package_digest()==pf
 rgb=png_rgb(file);proof['frames'].append({'role':role,'file':file.name,'pngSHA':H(file),'decodedRGBSHA':hashlib.sha256(rgb).hexdigest(),'seconds':time.monotonic()-t0,'pose':p});save();return rgb
a=capture('A0',A);assert a==png_rgb(OLD/'B.png'),'exact prior packaged actual A0'
b=capture('B',B);assert b!=a
# Actual whole frame failure gates: brightness/clip/shadow, native checkout readability and source-role highpass diagnostic.
# Highpass includes texture/geometry, this is a non-degradation bound, not a noise variance claim.
aa=np.frombuffer(a,dtype=np.uint8).reshape(360,640,3).astype(float);bb=np.frombuffer(b,dtype=np.uint8).reshape(360,640,3).astype(float);L=np.array([.2126,.7152,.0722])
def measures(im,owner,native):
 l=im@L;res={'wholeLumaMean':float(l.mean()),'darkBelow20':float((l<20).mean()),'allChannel250Clip':float(np.all(im>=250,axis=2).mean()),'checkoutLumaMean':float(l[(native==1)&(owner<0)].mean()),'sourceRoleHighpass':{}}
 for k,name in [(2,'ceiling'),(3,'floor')]:
  mask=(native==k)&(owner<0);m=mask[1:-1,1:-1]&mask[:-2,1:-1]&mask[2:,1:-1]&mask[1:-1,:-2]&mask[1:-1,2:];assert int(m.sum())>=100
  hp=l[1:-1,1:-1]-(l[:-2,1:-1]+l[2:,1:-1]+l[1:-1,:-2]+l[1:-1,2:])/4
  res['sourceRoleHighpass'][name]={'eligiblePixels':int(m.sum()),'rms':float(np.sqrt(np.mean(hp[m]**2)))}
 dif=[]
 for dx,dy in [(1,0),(0,1),(-1,0),(0,-1)]:
  mm=(owner[1:-1,1:-1]>=0)&(owner[1+dy:359+dy,1+dx:639+dx]<0)
  dif.extend(abs(l[1:-1,1:-1][mm]-l[1+dy:359+dy,1+dx:639+dx][mm]).tolist())
 assert len(dif)>=100;res['packageBoundaryMedianLumaDN']=float(np.median(dif));return res
M0,M1=measures(aa,am,an),measures(bb,bm,bn)
v={'wholeLumaDriftAtMost20DN':abs(M1['wholeLumaMean']-M0['wholeLumaMean'])<=20,'darkFractionIncreaseAtMost2Pct':M1['darkBelow20']<=M0['darkBelow20']+.02,'highlightClipIncreaseAtMostHalfPct':M1['allChannel250Clip']<=M0['allChannel250Clip']+.005,'trueCheckoutMeanAtLeast85Pct':M1['checkoutLumaMean']>=.85*M0['checkoutLumaMean'],'ceilingFloorHighpassAtMost1p25':all(M1['sourceRoleHighpass'][k]['rms']<=1.25*M0['sourceRoleHighpass'][k]['rms']for k in ('ceiling','floor')),'packageBoundaryMedianAtLeast10DNAnd75Pct':M1['packageBoundaryMedianLumaDN']>=max(10,.75*M0['packageBoundaryMedianLumaDN'])}
proof['compositionVisual']={'A':M0,'B':M1,'gates':v,'scope':'whole frame non-degradation and source-specific silhouette/material control; highpass includes texture, camera comparison not independent noise variance or AAA certification'};save()
a1=capture('A1',A);assert a1==a,'restored actual camera A1 decoded RGB exact'
proof['A0A1DecodedExact']=True;proof['terminal']='MUGI_MERCH_VIEW_CAMERA_LOCAL_PASS_WHOLE_VISUAL_REVIEW'if all(v.values())else'HOLD_MUGI_MERCH_VIEW_CAMERA_VISUAL_GATES';proof['qualityAdmission']=False;save()
print(proof['terminal'],flush=True)
if not all(v.values()):raise SystemExit(2)
