# Source-only preview driver. Do not run until explicit parent scheduling after current render.
import sys, pathlib, hashlib
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes()
assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
s=b.decode()
assert s.count("  sh=next(x for x in old['cameraProof']")==1
prefix=s.split("  sh=next(x for x in old['cameraProof']")[0]
prefix=prefix.replace("OUT=P('/tmp/atelier-facility-xfx6-cg-actual-v1')","OUT=P('/tmp/atelier-facility-interior-route-v4b-preview-actual')")
prefix=prefix.replace("'terminal':'HOLD_ATELIER_XFX6_CG'","'terminal':'HOLD_ATELIER_ROUTE_V4B_PREVIEW'")
tail=r'''  import struct
  routefile=P('/tmp/atelier-facility-interior-route-v4b/actual.json')
  rb=routefile.read_bytes()
  need(hashlib.sha1(b'blob '+str(len(rb)).encode()+b'\0'+rb).hexdigest()=='3afddc82ca5a86aa9c7a973c311c15b3882c9f2d','V4 exact Git blob')
  route=json.loads(rb);need(route['terminal']=='PASS_INTERIOR_ROUTE_STATIC_SOURCE_ONLY' and all(route['gates'].values()) and route['counts']['positions']==65 and route['counts']['viewRays']==225,'V4 static admitted only')
  cb=P('/tmp/atelier-facility-interior-route-v4b/cross.json').read_bytes();need(hashlib.sha1(b'blob '+str(len(cb)).encode()+b'\0'+cb).hexdigest()=='b8e6b83a26c556eb4c3461abd5329e9ea5b9b188','exact instrument-only cross receipt');cross=json.loads(cb);need(cross['terminal']=='PASS_V4B_NEAREST_TYPED_OWNER_ONLY' and all(cross['gates'].values()),'all225 owner/distance and unchanged source geometry cross gate')
  r['routeBlob']='3afddc82ca5a86aa9c7a973c311c15b3882c9f2d';r['crossBlob']='b8e6b83a26c556eb4c3461abd5329e9ea5b9b188';r['qualityAdmission']=False;r['videoAdmission']=False;r['packageAdmission']=False;r['sharedCorridorUnknown']=True;r['scope']='Three actual still previews only; no rendered motion or product readiness'
  rawb=GLB.read_bytes();n=struct.unpack_from('<I',rawb,12)[0];jg=json.loads(rawb[20:20+n]);owners={x.get('name'):x.get('extras',{}).get('selectableId',x.get('name')) for x in jg['nodes'] if x.get('name')}
  def expected(role):return role # exact nearest raw selectableId from V4b; no equivalence mapping
  def same(actual,old):
   return actual and actual['owner']==expected(old['role']) and abs(actual['distanceM']-old['distance'])<=2e-5
  path=[];views=[]
  for row in route['samples']:
   e=Vector(row['point']);down=src.hit(t,e,Vector((0,0,-1)));up=src.hit(t,e,Vector((0,0,1)))
   need(same(down,row['floor']) and same(up,row['above']),'actual floor/head BVH agreement')
   # Independently sample full static body from 0.03 to 1.82 m above FL at 0.05m spacing; BVH nearest >=.35 excludes floor using the source body AABB proof.
   nearest=[]
   for h in np.linspace(.35,1.82,31):
    hit=t[0].find_nearest(Vector((e.x,e.y,4.2+float(h))));need(hit[0] is not None and hit[3]>=.34998,'actual body-center nearest >=.35 including floor')
    nearest.append(float(hit[3]))
   path.append(dict(arc=row['arc'],floor=down,above=up,minBodyNearest=min(nearest)))
  for row in route['views']:
   e=Vector(row['position']);f=(Vector(row['aim'])-e).normalized();q=f.to_track_quat('-Z','Y');right=q@Vector((1,0,0));up=q@Vector((0,1,0));out=[]
   for ray in row['rays']:
    x,y=ray['ndc'];actual=src.hit(t,e,f+right*x*36/48+up*y*20.25/48)
    need(same(actual,ray['hit']),'raw actual BVH owner/distance agreement '+str((row['arc'],x,y)))
    out.append(actual)
   views.append(dict(arc=row['arc'],hits=out))
  r['actualStatic']={'path':path,'views':views,'nativeFingerprint':fp,'allGeoFingerprint':fullfp,'triangles':t[3]};rec(r)
  additions=[]
  for a in actorrows:
   name='CG_ONLY_ANALYTIC_'+a['sourceOwnerId'];da=bpy.data.lights.new(name,'AREA');da.shape='RECTANGLE';da.size=1.21;da.size_y=.076;da.energy=36;da.color=(1,1,1);ob=bpy.data.objects.new(name,da);scene.collection.objects.link(ob);ob.location=a['centerWorldM'];ob.rotation_euler=(0,0,0);ob['sourceOwnerId']=a['sourceOwnerId'];additions.append(ob)
  bpy.context.view_layer.update()
  def lighting(o):return (o.name,tuple(o.location),tuple(o.rotation_euler),float(o.data.energy),o.data.shape,float(o.data.size),float(o.data.size_y),tuple(o.data.color))
  fixedLights=tuple(lighting(o)for o in oldlights+additions)
  def fixed():
   need(base.digest(native)==fp and base.digest(allgeo)==fullfp and len([o for o in scene.objects if o.type=='LIGHT'])==9 and tuple(lighting(o)for o in oldlights+additions)==fixedLights,'no geometry/light mutation')
   need(cd.lens==24 and scene.cycles.samples==32 and scene.render.resolution_x==640 and scene.render.resolution_y==360 and not scene.cycles.use_denoising,'fixed camera/render params')
  cd.lens=24;cam.rotation_mode='QUATERNION';rolelist=sorted(set(t[1]));lookup={k:i+1 for i,k in enumerate(rolelist)}
  def mask():
   m=np.zeros((360,640),np.uint16);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];left,right=min(xs),max(xs);bottom,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(360):
    for x in range(640):
     dr=mat@Vector((left+(x+.5)*(right-left)/640,top-(y+.5)*(top-bottom)/360,-1));p,n,i,l=t[0].ray_cast(e,dr.normalized(),100)
     if p is not None:m[y,x]=lookup[t[1][i]]
   return m
  def counts(m):
   return {k:int((m==i).sum()) for k,i in lookup.items()}
  def grouped(m,b):
   ids=[v for k,v in lookup.items()if b(k)];return int(np.isin(m,ids).sum())
  masks=[];shots=[]
  for k,name in [(0,'start'),(4,'midpoint'),(8,'end')]:
   row=route['views'][k];e=Vector(row['position']);aim=Vector(row['aim']);cam.location=e;cam.rotation_quaternion=(aim-e).to_track_quat('-Z','Y');bpy.context.view_layer.update();fixed()
   m=mask();masks.append(m);p=OUT/(name+'-owner.npz');np.savez_compressed(p,owner=m,roles=np.array(rolelist))
   groups={'floor':grouped(m,lambda k:k=='Shell_Floor'),'wall':grouped(m,lambda k:k.startswith('wall-atelier-')),'cloth':grouped(m,lambda k:k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')),'checkout':grouped(m,lambda k:k=='fx-atelier-checkout'),'front':grouped(m,lambda k:k=='wall-atelier-front'),'unknownRay':int((m==0).sum())}
   shots.append(dict(name=name,arc=row['arc'],position=list(cam.location),quaternion=list(cam.rotation_quaternion),aim=row['aim'],groups=groups,perRole=counts(m),maskSHA=H(p.read_bytes())))
  r['shots']=shots;rec(r)
  # Full-frame measured owner counts; entry/checkout zero remains explicit composition HOLD, not a fabricated role.
  need(all(x['groups']['floor']>=1000 and x['groups']['wall']>=1000 for x in shots),'minimum source context')
  need(shots[-1]['groups']['cloth']>=500 and shots[-1]['groups']['cloth']>shots[0]['groups']['cloth'],'increased cloth visible pixels')
  for k,shot,m in zip((0,4,8),shots,masks):
   row=route['views'][k];cam.location=Vector(row['position']);cam.rotation_quaternion=(Vector(row['aim'])-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update();fixed();need(np.array_equal(mask(),m),'exact owner mask before rendering')
   p=OUT/(shot['name']+'.png');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);fixed();need(p.exists()and np.array_equal(mask(),m),'actual PNG and same owners after render')
   r['frames'].append(dict(name=shot['name'],path=p.name,sha256=H(p.read_bytes()),seconds=time.monotonic()-start));rec(r)
  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS)
  r['terminal']='CAPTURED_ATELIER_ROUTE_V4B_THREE_STILLS_PENDING_INDEPENDENT_VISUAL_REVIEW'
 except Exception as e:
  import traceback;r['failure']=str(e);r['traceback']=traceback.format_exc()
 rec(r);return 0 if r['terminal'].startswith('CAPTURED')else 2
if __name__=='__main__':raise SystemExit(main())
'''
exec(compile(prefix+tail,str(base)+':route-v4b-preview','exec'),{'__name__':'__main__','__file__':str(base)})
