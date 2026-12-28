# Executed from exact current-sales source setup after camera, rig and source preflight replay.
import importlib.util,zlib
from pathlib import Path
SP=Path('/tmp/mugi-current1255-packaged-stock-source')
assert H(SP/'props.py')=='dd304bbfcd24d5b13bb3f6c2374c0ab45b4b3923ede0be0ae5d3cc0635728a0d' and H(SP/'static-receipt.json')=='7559fd4851e1c91aeeb07824dca8e4f71ba59a9584a324d959c6bb2ac77a5770'
sp=importlib.util.spec_from_file_location('packaged_stock_exact',SP/'props.py');package=importlib.util.module_from_spec(sp);sp.loader.exec_module(package)
ref=Path('/tmp/mugi-current1255-sales-render-actual/sales.png');assert H(ref)=='565429ec46d1f88cbab9ae5087cf8327e4d04a5ef6c4067c854d666dc9d8d61b'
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
expectedRGB='122cd5715806c7b47b0b796c2a1a5994a5bc249e76f91a52b391b14c3744d27c'
assert hashlib.sha256(png_rgb(ref)).hexdigest()==expectedRGB
p=source['poses']['sales'];setup_pose(p);guard()
proof['terminal']='HOLD_CURRENT1255_MUGI_PACKAGES_PENDING';proof['packageScope']={'currentRawSHA':H(glb),'priorCurrentSalesPNG':H(ref),'priorCurrentSalesRGB':expectedRGB,'staticSupportSHA':H(SP/'static-receipt.json'),'cgOnly':True,'nativeStockChanged':False,'nativeFixtureChanged':False,'nativePriceChanged':False,'sourceSupportStatus':'excluded-reference-only','productFoodHygieneLoadUnverified':True};save()
# Actual candidate mesh/support preflight before any B image. Scope only new presentation collection.
C,props,rows=package.build(scene,bvh,triangle_owners,ancestor_value);guard()
pv=[];pt=[];pi=[]
for i,o in enumerate(props):
 start0=len(pv);pv.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices);pt.extend(tuple(start0+k for k in tr.vertices)for tr in o.data.loop_triangles);pi.extend([i]*len(o.data.loop_triangles))
assert len(pt)==3648 and len(pi)==3648
pbvh=BVHTree.FromPolygons(pv,pt,all_triangles=True)
e,f,rt,u,hf,vf=setup_pose(p);ownerMap=np.full((360,640),-1,dtype=np.int16);nativeControl=np.zeros((360,640),dtype=np.uint8)
for yy in range(360):
 for xx in range(640):
  d0=(f+rt*((xx+.5)/320-1)*hf+u*(1-(yy+.5)/180)*vf).normalized();q=bvh.ray_cast(e,d0,100);z=pbvh.ray_cast(e,d0,100)
  if z[0]is not None and (q[0]is None or z[3]<q[3]-1e-6):ownerMap[yy,xx]=pi[z[2]]
  if q[0]is not None and ancestor_value(triangle_owners[q[2]],'selectableId')==byShort['cash']:nativeControl[yy,xx]=1
counts=np.bincount(ownerMap[ownerMap>=0],minlength=48);visible=[i for i,n in enumerate(counts)if n>=4]
byhost={}
for i in visible:byhost.setdefault(rows[i]['host'],[]).append(rows[i]['id'])
gate={'propTriangleBudget':len(pt)==3648,'sourceSupport432':sum(len(q['supportRayDistancesMm'])for q in rows)==432,'sourceDigestExact':digest()==initial,'visiblePropsAtLeast12':len(visible)>=12,'propFirstHitPixelsAtLeast300':int((ownerMap>=0).sum())>=300,'bothVisibleNativeHostsAtLeast5':all(len(byhost.get(byShort[x],[]))>=5 for x in ('bread-b','bread-c')),'checkoutNoPropOcclusion':not bool(np.any((ownerMap>=0)&(nativeControl>0)))}
np.savez_compressed(out/'source-owner-masks.npz',propIndex=ownerMap,checkoutNativeMask=nativeControl)
proof['stockPreRender']={'rows':rows,'visiblePropCount':len(visible),'visibleByHost':byhost,'firstHitPixelCounts':counts.tolist(),'propFirstHitPixels':int((ownerMap>=0).sum()),'checkoutSourcePixels':int(nativeControl.sum()),'gates':gate,'maskSha':H(out/'source-owner-masks.npz'),'scope':'actual source/prop BVH straight first-hit only; not optics or physical operation/load'};save()
assert all(gate.values()),('actual packaged goods source gate HOLD',gate)
# A0 fresh source without props, B only collection, A1 removal. No source reallocation or light change.
package.remove(scene,C,props);bpy.context.view_layer.update();guard()
def capture(role):
 setup_pose(p);guard();file=out/(role+'.png');assert not file.exists();scene.render.filepath=str(file);t0=time.monotonic();bpy.ops.render.render(write_still=True);guard();rgb=png_rgb(file);proof['frames'].append({'role':role,'file':file.name,'pngSHA':H(file),'decodedRGBSHA':hashlib.sha256(rgb).hexdigest(),'seconds':time.monotonic()-t0});save();return rgb
A0=capture('A0');assert hashlib.sha256(A0).hexdigest()==expectedRGB,'fresh current source A0 historical-current exact'
C,props,rows2=package.build(scene,bvh,triangle_owners,ancestor_value);assert rows2==rows;guard()
B=capture('B');assert B!=A0,'actual CG-only image changed'
# Local source-supported appearance visibility gate, separate whole visual. Preserve prior threshold.
a=np.frombuffer(A0,dtype=np.uint8).reshape(360,640,3).astype(np.int16);b=np.frombuffer(B,dtype=np.uint8).reshape(360,640,3).astype(np.int16);d=np.abs(b-a);mask=ownerMap>=0;ctrl=nativeControl>0
assert int(ctrl.sum())>=100
proof['stockLocalVisual']={'visiblePropMedianAbsoluteComponentDN':float(np.median(d[mask])),'visiblePropChangedPixels':int(np.any(d[mask]>0,axis=1).sum()),'checkoutMeanAbsoluteComponentDN':float(d[ctrl].mean()),'checkoutMedianAbsoluteComponentDN':float(np.median(d[ctrl])),'outsidePropFirstHitChangedPixels':int(np.any(d[~mask]>0,axis=1).sum()),'scope':'outside projected prop may legitimately change indirect light/shadow; source control plane/checkout unchanged geometry, no whole frame permission to hide changes'}
v=proof['stockLocalVisual'];v['gates']={'visiblePropMedianAtLeast3DN':v['visiblePropMedianAbsoluteComponentDN']>=3,'visiblePropChangedAtLeast300Pixels':v['visiblePropChangedPixels']>=300,'checkoutMedianAtMost1DN':v['checkoutMedianAbsoluteComponentDN']<=1,'checkoutMeanAtMost3DN':v['checkoutMeanAbsoluteComponentDN']<=3};save()
package.remove(scene,C,props);bpy.context.view_layer.update();guard()
A1=capture('A1');assert A1==A0,'A1 decoded exact'
proof['A0A1DecodedExact']=True;proof['terminal']='MUGI_CURRENT1255_CG_ONLY_PACKAGES_LOCAL_PASS_WHOLE_VISUAL_REVIEW'if all(v['gates'].values())else'HOLD_MUGI_CURRENT1255_CG_ONLY_PACKAGES_LOCAL_VISUAL';save()
print(proof['terminal'],flush=True)
if not all(v['gates'].values()):raise SystemExit(2)
