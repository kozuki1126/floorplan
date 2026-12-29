# Source-only V6 two-still actual preview driver; parent schedules after serial render gate.
import pathlib,hashlib
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes()
assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
s=b.decode()
assert s.count("  sh=next(x for x in old['cameraProof']")==1
prefix=s.split("  sh=next(x for x in old['cameraProof']")[0]
prefix=prefix.replace("OUT=P('/tmp/atelier-facility-xfx6-cg-actual-v1')","OUT=P('/tmp/atelier-facility-entry-checkout-v6-preview-actual')")
prefix=prefix.replace("'terminal':'HOLD_ATELIER_XFX6_CG'","'terminal':'HOLD_ATELIER_ENTRY_CHECKOUT_V6_PREVIEW'")
tail=r'''  R=P('/tmp/atelier-facility-entry-checkout-v6')
  def gitread(p,sha):
   b=p.read_bytes();need(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==sha,'Git blob exact '+str(p));return json.loads(b)
  source=gitread(R/'actual.json','f252b26804131b9bd30b03c065dd97280e6a78b1')
  cross=gitread(R/'cross.json','282a68e418b2f45ac5d3e4721df745a238cc9714')
  instrument=gitread(R/'instrument-actual.json','4421242c5e5ac59eb7f10e351e373c62832cbfc1')
  need(source['terminal']=='PASS_SEPARATE_INTERIOR_ARRIVAL_CHECKOUT_CUT_SOURCE_ONLY'and cross['terminal']=='PASS_V6_INTERIOR_CUT_STATIC_RAW_AND_IMPORTED_BVH_ONLY'and cross['sameC1AllFieldsJSON'] and source['chosenPair']['arrival']=='A3'and source['chosenPair']['checkout']=='C1'and source['chosenPair']['hardCut']and not source['chosenPair']['continuousViewAdmission'] and source['entryMeshCount']==0,'exact bounded source cut')
  need(instrument['terminal']=='MEASURED_ONLY_NO_ADMISSION'and cross['importedCross']['n']==1062 and cross['importedCross']['max']<=2e-5 and not cross['importedCross']['diffs']and not cross['importedCross']['pathDiff']and instrument['nativeFingerprint']==fp and instrument['allGeoFingerprint']==fullfp and instrument['presentationTriangles']==59736,'same imported static instrument/fingerprints')
  r.update(dict(routeBlob='f252b26804131b9bd30b03c065dd97280e6a78b1',crossBlob='282a68e418b2f45ac5d3e4721df745a238cc9714',instrumentBlob='4421242c5e5ac59eb7f10e351e373c62832cbfc1',qualityAdmission=False,videoAdmission=False,packageAdmission=False,sharedCorridorUnknown=True,entryPortalMeshAbsent=True,scope='Two interior actual stills with hard cut only; no camera through opening, no rendered movement'))
  pair=next(x for x in source['paths']if x['arrival']=='A3'and x['checkout']=='C1')
  need(pair['passed']and len(pair['samples'])==38,'exact raw path')
  def same(actual,expected):return actual and expected and actual['owner']==expected['role'] and abs(actual['distanceM']-expected['distance'])<=2e-5
  path=[];views=[]
  for row in pair['samples']:
   e=Vector(row['point']);down=src.hit(t,e,Vector((0,0,-1)));up=src.hit(t,e,Vector((0,0,1)))
   need(same(down,row['down'])and same(up,row['up']),'same actual floor/head owner/distance')
   nearest=[]
   for h in np.linspace(.35,1.82,31):
    hit=t[0].find_nearest(Vector((e.x,e.y,4.2+float(h))));need(hit[0]is not None and hit[3]>=.34998,'actual body-center nearest incl floor')
    nearest.append(float(hit[3]))
   path.append(dict(point=row['point'],floor=down,above=up,minBodyNearest=min(nearest)))
  cuts=[next(x for x in source['rows']if x['id']==ident)for ident in ('A3','C1')]
  for row in cuts:
   need(row['passed'] and all(row['gates'].values()) and row['lens']==35,'exact 35mm accepted cut')
   e=Vector(row['position']);f=(Vector(row['aim'])-e).normalized();q=f.to_track_quat('-Z','Y');right=q@Vector((1,0,0));up=q@Vector((0,1,0));hits=[]
   for ray in row['rays']:
    x,y=ray['ndc'];actual=src.hit(t,e,f+right*x*36/(2*row['lens'])+up*y*20.25/(2*row['lens']))
    need(same(actual,ray['hit']),'exact raw ownership/distance '+row['id']+str((x,y)))
    hits.append(actual)
   need(len(hits)==531,'each raw grid+corner 531')
   views.append(dict(id=row['id'],hits=hits))
  r['actualStatic']={'path':path,'views':views,'nativeFingerprint':fp,'allGeoFingerprint':fullfp,'triangles':t[3]};rec(r)
  additions=[]
  for a in actorrows:
   name='CG_ONLY_ANALYTIC_'+a['sourceOwnerId'];da=bpy.data.lights.new(name,'AREA');da.shape='RECTANGLE';da.size=1.21;da.size_y=.076;da.energy=36;da.color=(1,1,1);ob=bpy.data.objects.new(name,da);scene.collection.objects.link(ob);ob.location=a['centerWorldM'];ob.rotation_euler=(0,0,0);ob['sourceOwnerId']=a['sourceOwnerId'];additions.append(ob)
  bpy.context.view_layer.update()
  def lighting(o):return (o.name,tuple(o.location),tuple(o.rotation_euler),float(o.data.energy),o.data.shape,float(o.data.size),float(o.data.size_y),tuple(o.data.color))
  fixedLights=tuple(lighting(o)for o in oldlights+additions)
  def fixed():
   need(base.digest(native)==fp and base.digest(allgeo)==fullfp and len([o for o in scene.objects if o.type=='LIGHT'])==9 and tuple(lighting(o)for o in oldlights+additions)==fixedLights,'no geometry/light mutation')
   need(cd.lens==35 and abs(cd.sensor_width-36)<1e-6 and abs(cd.sensor_height-20.25)<1e-6 and scene.cycles.samples==32 and scene.render.resolution_x==640 and scene.render.resolution_y==360 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.threads==1,'fixed camera/render params')
  cd.lens=35;cam.rotation_mode='QUATERNION';rolelist=sorted(set(t[1]));lookup={k:i+1 for i,k in enumerate(rolelist)}
  def mask():
   m=np.zeros((360,640),np.uint16);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];left,right=min(xs),max(xs);bottom,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(360):
    for x in range(640):
     dr=mat@Vector((left+(x+.5)*(right-left)/640,top-(y+.5)*(top-bottom)/360,-1));p,n,i,l=t[0].ray_cast(e,dr.normalized(),100)
     if p is not None:m[y,x]=lookup[t[1][i]]
   return m
  def counts(m):return {k:int((m==i).sum()) for k,i in lookup.items()}
  def grouped(m,b):
   ids=[v for k,v in lookup.items()if b(k)];return int(np.isin(m,ids).sum())
  rackids={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3','fx-atelier-right1','fx-atelier-right2'}
  shots=[];masks=[]
  for row in cuts:
   e=Vector(row['position']);aim=Vector(row['aim']);cam.location=e;cam.rotation_quaternion=(aim-e).to_track_quat('-Z','Y');bpy.context.view_layer.update();fixed()
   m=mask();masks.append(m);p=OUT/(row['id']+'-owner.npz');np.savez_compressed(p,owner=m,roles=np.array(rolelist))
   groups={'floor':grouped(m,lambda k:k=='Shell_Floor'),'wall':grouped(m,lambda k:k.startswith('wall-atelier-')),'cloth':grouped(m,lambda k:k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')),'rack':grouped(m,lambda k:k in rackids),'checkout':grouped(m,lambda k:k=='fx-atelier-checkout'),'front':grouped(m,lambda k:k=='wall-atelier-front'),'outerGlass':grouped(m,lambda k:k in ('opening-atelier-left-glass','opening-atelier-right-glass')),'unknownRay':int((m==0).sum())}
   shot=dict(id=row['id'],kind=row['kind'],position=list(cam.location),quaternion=list(cam.rotation_quaternion),aim=row['aim'],groups=groups,perRole=counts(m),maskSHA=H(p.read_bytes()))
   shots.append(shot)
  r['shots']=shots;rec(r)
  need(all(x['groups']['floor']>=1000 and x['groups']['wall']>=1000 and x['groups']['unknownRay']==0 and x['groups']['outerGlass']==0 for x in shots),'bounded visible floor/wall; no unknown or exterior glazing owner')
  A,C=shots
  need(A['perRole'].get('fx-atelier-left2',0)>=500 and A['perRole'].get('fx-atelier-left3',0)>=500 and A['groups']['rack']+A['groups']['cloth']>=2304,'arrival dense source rack+cloth invariant')
  need(C['groups']['checkout']>=11520,'checkout dense source coverage>=5%')
  for row,shot,m in zip(cuts,shots,masks):
   cam.location=Vector(row['position']);cam.rotation_quaternion=(Vector(row['aim'])-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update();fixed();need(np.array_equal(mask(),m),'exact owner mask before render')
   p=OUT/(shot['id']+'.png');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);fixed();need(p.exists()and np.array_equal(mask(),m),'actual PNG and same source owner mask after render')
   r['frames'].append(dict(name=shot['id'],path=p.name,sha256=H(p.read_bytes()),seconds=time.monotonic()-start));rec(r)
  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS)
  r['terminal']='CAPTURED_ATELIER_ENTRY_CHECKOUT_V6_TWO_STILLS_PENDING_INDEPENDENT_VISUAL_REVIEW'
 except Exception as e:
  import traceback;r['failure']=str(e);r['traceback']=traceback.format_exc()
 rec(r);return 0 if r['terminal'].startswith('CAPTURED')else 2
if __name__=='__main__':raise SystemExit(main())
'''
exec(compile(prefix+tail,str(base)+':entry-checkout-v6-preview','exec'),{'__name__':'__main__','__file__':str(base)})
