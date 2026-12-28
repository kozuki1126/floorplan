"""Separate RIMG BREAD1-V2 exact actual source/prop gate and staged A0/B/A1. No native writes."""
import pathlib,hashlib,json,sys,importlib.util,traceback,time,struct,zlib
P=pathlib.Path; H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
D=P('/tmp/mugi-rimg-sales-bread1-source');R=P('/tmp/mugi-rimg-fixed-sales-v1.py')
assert H(R)=='4d406705130af58990919d55fb27d65017afe76775d9ca159fca6dda58434899'
src=R.read_text();cut="args=sys.argv[sys.argv.index('--')+1:]";assert src.count(cut)==1
exec(compile(src.split(cut)[0],str(R),'exec'))
assert H(D/'props-V2.py')=='4c7610a0908b8c19acb36e8ccc582d0af06e89c9dd3d6c41c113e13baa53fab9'
assert H(D/'static-V2-receipt.json')=='2e74d78c9ab4d7d85f1943eced41d361df5e0a07134a98be975136b620d3d475'
sr=json.loads((D/'static-V2-receipt.json').read_text())
base=P('/tmp/mugi-rimg-fixed-sales-render-A0-v1/actual.png');br=P('/tmp/mugi-rimg-fixed-sales-render-A0-v1/receipt.json');jp=P('/tmp/mugi-rimg-fixed-sales-joined-render-v1.json')
assert H(base)=='f12946aaa6dc38234b8be361a5ea45ebf6c39ae2f8358d894bf36fb6542ebeca' and H(br)=='f62601f9bf461077360d3291754eb2395459d3a1ab174b20820d6163d5d63921' and H(jp)=='865e95747b2a80262590551b995a64cca956bd70b4a278f56a83c8cd3ccaae3a'
jr=json.loads(jp.read_text());assert jr['terminal']=='PASS_RIMG_FIXED_SALES_ALIAS_ACTUAL_STILL_PIXEL_EXACT_ONLY'and jr['allDecodedRGBAAndNonTimingChunksExact']and jr['actualGeometryCameraMasksExact']
sp=importlib.util.spec_from_file_location('bread1_exact',D/'props-V2.py');prop=importlib.util.module_from_spec(sp);sp.loader.exec_module(prop)
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1;out=P(args[0]);assert str(out)=='/tmp/mugi-rimg-sales-bread1-V2-actual' and not out.exists();out.mkdir()
rec=dict(terminal='HOLD_BREAD1_V2_SOURCE_OR_RENDER',rawSHA=PINS['A0'],nativeSourceSHA=sr['sourceProjectSHA'],scope='original fictional CG visual bread silhouettes only; no SKU/stock/price/hygiene/capacity/physical approval, no source edits, no renderer/video/whole-quality admission',sourceSupportStatus='excluded-reference-only',frames=[])
def save():(out/'receipt.json').write_text(json.dumps(rec,indent=2,sort_keys=True)+'\n')
def anc(o,k):
 while o:
  if k in o:return o[k]
  o=o.parent
 return None
def source_bvh(scene):
 vs=[];ts=[];os=[];h=hashlib.sha256()
 for o in sorted(scene.objects,key=lambda x:x.name):
  if o.type!='MESH'or o.name.startswith('CG_ONLY_BREAD_REFERENCE_'):continue
  me=o.data;me.calc_loop_triangles()
  if not me.loop_triangles:continue
  assert not o.hide_render
  h.update(repr((o.name,owner(o),tuple(v for row in o.matrix_world for v in row),tuple(m.material.name if m.material else None for m in o.material_slots))).encode())
  for v in me.vertices:h.update(struct.pack('<3d',*v.co))
  for pol in me.polygons:h.update(repr((tuple(pol.vertices),pol.material_index)).encode())
  off=len(vs);vs.extend(tuple(o.matrix_world@v.co)for v in me.vertices)
  for tr in me.loop_triangles:ts.append(tuple(off+k for k in tr.vertices));os.append(o)
 assert len(ts)==102162 and h.hexdigest()==jr['meta']['geometryMatrixMaterialSlotSHA']
 return BVHTree.FromPolygons(vs,ts,all_triangles=True),os
def snapshot(scene):
 # Source and fixed rig object transforms/visibility, original material node/socket graph and camera/render.
 objs=[o for o in scene.objects if not o.name.startswith('CG_ONLY_BREAD_REFERENCE_')]
 mats={s.material for o in objs if o.type=='MESH'for s in o.material_slots if s.material}
 obj=tuple((o.name,o.as_pointer(),o.type,tuple(v for row in o.matrix_world for v in row),o.hide_render,
  o.data.as_pointer()if o.data else None,tuple(s.material.as_pointer()if s.material else None for s in o.material_slots)if o.type=='MESH'else (),
  repr((o.data.energy,o.data.shape,o.data.size,o.data.size_y,tuple(o.data.color)))if o.type=='LIGHT'else '')for o in sorted(objs,key=lambda o:o.name))
 def val(x):
  try:return tuple(x)
  except TypeError:return x if isinstance(x,(str,float,int,bool,type(None)))else repr(x)
 mg=tuple((m.name,m.as_pointer(),tuple((n.name,n.bl_idname,tuple((i.name,val(i.default_value))for i in n.inputs if hasattr(i,'default_value')),n.image.as_pointer()if n.type=='TEX_IMAGE'and n.image else None)for n in m.node_tree.nodes),tuple((l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in m.node_tree.links))for m in sorted(mats,key=lambda m:m.name)if m.use_nodes)
 world=tuple((n.name,tuple((i.name,val(i.default_value))for i in n.inputs if hasattr(i,'default_value')))for n in scene.world.node_tree.nodes)
 cfg=(scene.camera.data.lens,scene.camera.data.sensor_width,scene.camera.data.clip_start,scene.camera.data.clip_end,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_adaptive_sampling,scene.cycles.use_denoising,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.threads,scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma)
 return hashlib.sha256(repr((obj,mg,world,cfg)).encode()).hexdigest()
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
 return np.frombuffer(bytes(out),dtype=np.uint8).reshape(360,640,3)
def optical(a,b,m,ctrl,rows):
 d=np.abs(a.astype(np.int16)-b.astype(np.int16));mask=m>=0
 hosts={h:np.isin(m,[i for i,q in enumerate(rows)if q['host']==h])for h in TARGETS[:2]}
 v=dict(propMedianDN=float(np.median(d[mask])),propChangedPixels=int(np.any(d[mask]>0,axis=1).sum()),hostMeanDN={h:float(d[q].mean())for h,q in hosts.items()},checkoutMedianDN=float(np.median(d[ctrl])),checkoutMeanDN=float(d[ctrl].mean()),outsideChangedPixels=int(np.any(d[~mask]>0,axis=1).sum()))
 g=dict(propMedian=v['propMedianDN']>=3,changed=v['propChangedPixels']>=600,hostMeans=all(x>=2 for x in v['hostMeanDN'].values()),checkoutMedian=v['checkoutMedianDN']<=1,checkoutMean=v['checkoutMeanDN']<=3)
 return v,g
try:
 scene,meta=load('A0');assert meta==jr['meta'];setup(scene);bpy.context.view_layer.update()
 bv,os=source_bvh(scene);ss=snapshot(scene);rec['sourceMeta']=meta;rec['sourceSessionSnapshot']=ss;save()
 def guard():
  bpy.context.view_layer.update();assert snapshot(scene)==ss
  assert H(A)==PINS['A0']
 C,props,rows=prop.build(scene,bv,os,anc);guard()
 pv=[];pt=[];pi=[]
 for i,o in enumerate(props):
  o.data.calc_loop_triangles();off=len(pv);pv.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices)
  for tr in o.data.loop_triangles:pt.append(tuple(off+k for k in tr.vertices));pi.append(i)
 assert sum(q['triangles']for q in rows)==len(pt)<=4992
 pb=BVHTree.FromPolygons(pv,pt,all_triangles=True);m=np.full((Ht,W),-1,dtype=np.int16);native=np.full((Ht,W),-1,dtype=np.int16)
 names=meta['ownerNames'];ids={k:i for i,k in enumerate(names)}
 for y in range(Ht):
  for x in range(W):
   di=(F+RT*((2*(x+.5)/W-1)*TAN)+UP*((1-2*(y+.5)/Ht)*TAN*Ht/W)).normalized();q=bv.ray_cast(EYE,di,100);z=pb.ray_cast(EYE,di,100)
   native[y,x]=ids['world'if q[2]is None else owner(os[q[2]])]
   if z[2]is not None and(q[2]is None or z[3]<q[3]-1e-6):m[y,x]=pi[z[2]]
 assert hashlib.sha256(native.tobytes()).hexdigest()==meta['maskSHA']
 counts=np.bincount(m[m>=0],minlength=32);visible=counts>=4
 byhost={h:[i for i,q in enumerate(rows)if q['host']==h]for h in TARGETS[:2]}
 byrole={h:[i for i,q in enumerate(rows)if q['role']==h]for h in ('round_roll','elongated_loaf','paper_sleeve')}
 cp=native==ids[TARGETS[2]];ba=native==ids['fixture-fictional-bakery-mugi-20261227-bread-a']
 gates=dict(sourceMetaExact=True,sourceSupport288=sum(len(q['supportRayDistancesMm'])for q in rows)==288,triangleBudget=len(pt)<=4992,propPixels=int((m>=0).sum())>=600,visibleCount=int(visible.sum())>=20,hostCount=all(int(visible[v].sum())>=6 for v in byhost.values()),roleCount=all(int(visible[v].sum())>=3 for v in byrole.values()),hostPixels=all(int(counts[v].sum())>=100 for v in byhost.values()),cashNotOccluded=not bool(np.any((m>=0)&cp)),breadANotOccluded=not bool(np.any((m>=0)&ba)),cashControl=int(cp.sum())>=100)
 np.savez_compressed(out/'source-owner-masks.npz',propIndex=m,nativeOwner=native)
 rec['sourceMasks']=dict(rows=rows,ownerNames=names,counts=counts.tolist(),visibleByHost={h:int(visible[v].sum())for h,v in byhost.items()},pixelsByHost={h:int(counts[v].sum())for h,v in byhost.items()},visibleByRole={h:int(visible[v].sum())for h,v in byrole.items()},gates=gates,maskSHA=H(out/'source-owner-masks.npz'));save()
 assert all(gates.values()),('source masks HOLD',gates)
 prop.remove(scene,C,props);guard()
 def capture(role):
  guard();f=out/(role+'.png');assert not f.exists();scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();a=png_rgb(f);rec['frames'].append(dict(role=role,pngSHA=H(f),decodedRGBSHA=hashlib.sha256(a.tobytes()).hexdigest(),elapsedSec=time.monotonic()-t));save();return a
 a=capture('A0');assert hashlib.sha256(a.tobytes()).hexdigest()=='dd6e7a084645b96c7f2a105e19aa93ca52793a1ca0da9c9fd92559f3e8f6a950'and np.array_equal(a,png_rgb(base))
 C,props,rows2=prop.build(scene,bv,os,anc);assert rows2==rows;guard()
 b=capture('B');v,g=optical(a,b,m,cp,rows);rec['optical']=dict(values=v,gates=g);save()
 assert all(g.values()),('optical HOLD',g)
 prop.remove(scene,C,props);guard();a1=capture('A1');assert np.array_equal(a,a1)
 source_bvh(scene);rec['A0A1DecodedExact']=True;rec['terminal']='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW';save()
except Exception as e:
 rec['error']=repr(e);rec['traceback']=traceback.format_exc();save()
print(rec['terminal'],flush=True);sys.exit(0 if rec['terminal'].startswith('PASS')else 2)
