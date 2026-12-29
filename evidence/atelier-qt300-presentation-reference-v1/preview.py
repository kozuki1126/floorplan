# Source-only checkout QT300 presentation-only A0/B/A1 runner.
import pathlib,hashlib
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes()
assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
s=b.decode();assert s.count("  sh=next(x for x in old['cameraProof']")==1
prefix=s.split("  sh=next(x for x in old['cameraProof']")[0]
prefix=prefix.replace("OUT=P('/tmp/atelier-facility-xfx6-cg-actual-v1')","OUT=P('/tmp/atelier-checkout-qt300-cg-v1-preview-actual')")
prefix=prefix.replace("'terminal':'HOLD_ATELIER_XFX6_CG'","'terminal':'HOLD_ATELIER_CHECKOUT_QT300_CG_V1_PREVIEW'")
tail=r'''  R=P('/tmp/atelier-checkout-qt300-cg-v1')
  def gitread(p,sha):
   b=p.read_bytes();need(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==sha,'Git blob exact '+str(p));return json.loads(b)
  stc=gitread(R/'actual.json','7e78a1765e61afe2db4b33e97e90ca854d9d98e3')
  vv=gitread(P('/tmp/atelier-facility-entry-checkout-v6/actual.json'),'f252b26804131b9bd30b03c065dd97280e6a78b1')
  need(stc['terminal']=='PASS_QT300_ATELIER_SOURCE_ONLY_CG_PROJECTION_CANDIDATE' and all(stc['gates'].values()) and not stc['nativePlacementAdmission'] and not stc['physicalSupportAdmission'] and vv['chosenPair']['arrival']=='A3' and vv['chosenPair']['checkout']=='C1','exact separate static candidate only')
  pos=Vector(stc['projection']['worldCenter']);expectedBounds=stc['projection']['worldBounds'];need(list(pos)==[float(np.float32(x))for x in [2.6,-3.65,5.1]],'fixed world pose')
  device=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored/src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb')
  dsha='d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c';read(device,dsha)
  r.update(dict(staticBlob='7e78a1765e61afe2db4b33e97e90ca854d9d98e3',deviceSha=dsha,v6Blob='f252b26804131b9bd30b03c065dd97280e6a78b1',physicalSupportAdmission=False,nativePlacementAdmission=False,pricingAdmission=False,videoAdmission=False,qualityAdmission=False,scope='CG-only exact source POS what-if, no canonical fixture or support/cost.'))
  support=[]
  for w in stc['supportProbes']:
   dn=src.hit(t,Vector((w['x'],w['y'],5.75)),Vector((0,0,-1)));up=src.hit(t,Vector((w['x'],w['y'],5.1001)),Vector((0,0,1)))
   need(dn and dn['owner']=='fx-atelier-checkout'and abs(dn['distanceM']-w['down']['distance'])<=2e-5 and up and up['owner']==w['up']['role']and abs(up['distanceM']-w['up']['distance'])<=2e-5 and up['distanceM']>.439,'actual 9 host geometry-only support probes')
   support.append(dict(down=dn,up=up))
  additions=[]
  for a in actorrows:
   name='CG_ONLY_ANALYTIC_'+a['sourceOwnerId'];da=bpy.data.lights.new(name,'AREA');da.shape='RECTANGLE';da.size=1.21;da.size_y=.076;da.energy=36;da.color=(1,1,1);ob=bpy.data.objects.new(name,da);scene.collection.objects.link(ob);ob.location=a['centerWorldM'];ob.rotation_euler=(0,0,0);ob['sourceOwnerId']=a['sourceOwnerId'];additions.append(ob)
  bpy.context.view_layer.update()
  def lighting(o):return (o.name,tuple(o.location),tuple(o.rotation_euler),float(o.data.energy),o.data.shape,float(o.data.size),float(o.data.size_y),tuple(o.data.color))
  fixedLights=tuple(lighting(o)for o in oldlights+additions)
  cd.lens=35;cam.rotation_mode='QUATERNION'
  def fixed():
   need(base.digest(native)==fp and base.digest(allgeo)==fullfp and len([o for o in scene.objects if o.type=='LIGHT'])==9 and tuple(lighting(o)for o in oldlights+additions)==fixedLights,'no native or prior CG/light mutation')
   need(cd.lens==35 and scene.cycles.samples==32 and scene.render.resolution_x==640 and scene.render.resolution_y==360 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.threads==1,'fixed render params')
  rows={x['id']:x for x in vv['rows']if x['id']in ('A3','C1')}
  roles=['CG_ONLY_QT300::'+n for n in stc['deviceIdentity']['materialNames']]
  lookup={k:i+1 for i,k in enumerate(sorted(set(t[1])|set(roles)))}
  rolelist=sorted(lookup,key=lookup.get)
  def pose(ident):
   row=rows[ident];cam.location=Vector(row['position']);cam.rotation_quaternion=(Vector(row['aim'])-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update();fixed()
  def grid(tt,ident,after):
   row=rows[ident];delta={q['index']:q['after']for q in next(x for x in stc['views']if x['id']==ident)['changes']}if after else {}
   e=Vector(row['position']);f=(Vector(row['aim'])-e).normalized();q=f.to_track_quat('-Z','Y');right=q@Vector((1,0,0));up=q@Vector((0,1,0));hits=[]
   for i,ra in enumerate(row['rays']):
    x,y=ra['ndc'];h=src.hit(tt,e,f+right*x*36/(2*row['lens'])+up*y*20.25/(2*row['lens']))
    w=delta.get(i,ra['hit']);need(h and w and h['owner']==w['role']and abs(h['distanceM']-w['distance'])<=2e-5,'actual typed owner/distance '+ident+str((after,x,y)))
    hits.append(h)
   return hits
  def mask(tt,ident):
   pose(ident);m=np.zeros((360,640),np.uint16);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];left,right=min(xs),max(xs);bottom,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(360):
    for x in range(640):
     dr=mat@Vector((left+(x+.5)*(right-left)/640,top-(y+.5)*(top-bottom)/360,-1));p,n,i,l=tt[0].ray_cast(e,dr.normalized(),100)
     if p is not None:m[y,x]=lookup[tt[1][i]]
   return m
  def counts(m):return {k:int((m==i).sum())for k,i in lookup.items()}
  def grouped(m,b):return int(np.isin(m,[v for k,v in lookup.items()if b(k)]).sum())
  def writeMask(name,m):
   p=OUT/(name+'-owner.npz');np.savez_compressed(p,owner=m,roles=np.array(rolelist));return dict(maskSHA=H(p.read_bytes()),perRole=counts(m))
  def importDevice():
   before=set(bpy.data.objects);bm=set(bpy.data.meshes);bmat=set(bpy.data.materials);bi=set(bpy.data.images)
   bpy.ops.import_scene.gltf(filepath=str(device));objs=list(set(bpy.data.objects)-before);roots=[x for x in objs if x.parent not in objs]
   need(len(roots)==1 and not any(x.type in ('CAMERA','LIGHT')for x in objs),'one device root no lights/cam')
   for root in roots:
    need(root.location.length<1e-7,'local source root unshifted');root.location=pos
   dmesh=[x for x in objs if x.type=='MESH'];need(len(dmesh)==4,'exact four source mesh batches')
   for o in dmesh:
    need(len(o.material_slots)==1 and o.material_slots[0].material is not None,'one material each')
    m=o.material_slots[0].material;newname='CG_ONLY_QT300::'+m.name;need(newname in roles,'exact source material name');o.name=newname;o['cgOnly']=True;o['sourceAssetSHA256']=dsha;o['supportRefOnly']='fx-atelier-checkout';o['nativePlacementAdmission']=False
    bs=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1,'source bsdf');ec=bs[0].inputs['Emission Color'];es=bs[0].inputs['Emission Strength'];need(not ec.is_linked and not es.is_linked and all(float(x)*float(es.default_value)==0 for x in ec.default_value[:3]),'OFF source material')
   bpy.context.view_layer.update()
   vvtx=[o.matrix_world@v.co for o in dmesh for v in o.data.vertices];lo=[min(p[i]for p in vvtx)for i in range(3)];hi=[max(p[i]for p in vvtx)for i in range(3)]
   need(max(abs(x-y)for x,y in zip(lo+hi,expectedBounds[0]+expectedBounds[1]))<=2e-5,'device actual world bounds')
   only=src.build(dmesh);need(only[3]==1020 and set(only[1])==set(roles),'device exact triangles/material owners')
   bvh=src.build(geo+dmesh);need(bvh[3]==60756,'same source+1020 triangles')
   z=stc['frontBack']['z'];loY,hiY=expectedBounds[0][1],expectedBounds[1][1];front=src.hit(only,Vector((pos.x,loY-.5,z)),Vector((0,1,0)));back=src.hit(only,Vector((pos.x,hiY+.5,z)),Vector((0,-1,0)))
   for actual,k in [(front,'front'),(back,'back')]:
    w=stc['frontBack'][k];need(actual and actual['owner']==w['role'] and abs(actual['distanceM']-w['distance'])<=2e-5,'actual staff front/back '+k)
   fixed()
   return dict(objects=objs,meshes=list(set(bpy.data.meshes)-bm),materials=list(set(bpy.data.materials)-bmat),images=list(set(bpy.data.images)-bi),tree=bvh,proof=dict(worldBounds=[lo,hi],triangles=only[3],front=front,back=back),fingerprint=base.digest(dmesh))
  def removeDevice(d):
   for o in d['objects']:bpy.data.objects.remove(o,do_unlink=True)
   for collection,key in [(bpy.data.meshes,'meshes'),(bpy.data.materials,'materials'),(bpy.data.images,'images')]:
    for x in d[key]:
     need(x.users==0,'candidate unused datablock only');collection.remove(x)
   bpy.context.view_layer.update();fixed()
  A0=mask(t,'C1');A3=mask(t,'A3');ag={ident:grid(t,ident,False)for ident in ('A3','C1')}
  d=importDevice();B=mask(d['tree'],'C1');B3=mask(d['tree'],'A3');bg={ident:grid(d['tree'],ident,True)for ident in ('A3','C1')}
  need(np.array_equal(A3,B3),'actual full A3 negative control exact')
  changed=A0!=B;dev=grouped(B,lambda k:k.startswith('CG_ONLY_QT300::'));scr=grouped(B,lambda k:k=='CG_ONLY_QT300::Inactive touch screen surface')
  need(int(changed.sum())==dev and np.isin(B[changed],[lookup[x]for x in roles]).all(),'all dense changed owners candidate only')
  need(dev>=2000 and scr>=500 and grouped(B,lambda k:k=='fx-atelier-checkout')>=11520,'dense visible candidate/screen/host')
  for m in (A0,B,A3,B3):
   need(int((m==0).sum())==0 and grouped(m,lambda k:k in ('opening-atelier-left-glass','opening-atelier-right-glass'))==0 and grouped(m,lambda k:k=='Shell_Floor')>=1000 and grouped(m,lambda k:k.startswith('wall-atelier-'))>=1000,'bounded dense context')
  r['preflight']=dict(support=support,device=d['proof'],deviceFingerprint=d['fingerprint'],A0=writeMask('A0',A0),B=writeMask('B',B),A3=writeMask('A3-control',A3),B3=writeMask('B3-control',B3),A3ControlExact=True,actualSourceRaysA=ag,actualSourceRaysB=bg,changedPixels=int(changed.sum()),devicePixels=dev,screenPixels=scr,nativeFingerprint=fp,allGeoFingerprint=fullfp)
  rec(r);expectedDeviceFingerprint=d['fingerprint'];removeDevice(d);need(np.array_equal(mask(t,'C1'),A0),'A0 mask exact after preflight device removal')
  for arm,expected in [('A0',A0),('B',B),('A1',A0)]:
   if arm=='B':
    d=importDevice();need(d['fingerprint']==expectedDeviceFingerprint,'reimport identical source candidate')
   elif arm=='A1':removeDevice(d)
   use=d['tree']if arm=='B'else t
   need(np.array_equal(mask(use,'C1'),expected),'same dense owner mask before render '+arm);fixed()
   p=OUT/(arm+'.png');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);fixed();need(p.exists()and np.array_equal(mask(use,'C1'),expected),'actual PNG and unchanged owner mask after render '+arm)
   r['frames'].append(dict(name=arm,path=p.name,sha256=H(p.read_bytes()),seconds=time.monotonic()-start));rec(r)
  r['A1Mask']=writeMask('A1',A0);read(device,dsha);read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS)
  r['terminal']='CAPTURED_ATELIER_CHECKOUT_QT300_CG_V1_A0_B_A1_PENDING_INDEPENDENT_OPTICS'
 except Exception as e:
  import traceback;r['failure']=str(e);r['traceback']=traceback.format_exc()
 rec(r);return 0 if r['terminal'].startswith('CAPTURED')else 2
if __name__=='__main__':raise SystemExit(main())
'''
exec(compile(prefix+tail,str(base)+':checkout-qt300-cg-v1-preview','exec'),{'__name__':'__main__','__file__':str(base)})
