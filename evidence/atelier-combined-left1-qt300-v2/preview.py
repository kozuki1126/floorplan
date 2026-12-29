# Source-only representative combined ATELIER scene driver; no execution here.
import pathlib,hashlib
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes();assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
s=b.decode();assert s.count("  sh=next(x for x in old['cameraProof']")==1
prefix=s.split("  sh=next(x for x in old['cameraProof']")[0].replace("OUT=P('/tmp/atelier-facility-xfx6-cg-actual-v1')","OUT=P('/tmp/atelier-combined-left1-qt300-v2-preview-actual')").replace("'terminal':'HOLD_ATELIER_XFX6_CG'","'terminal':'HOLD_COMBINED_LEFT1_QT300_V2_PREVIEW'")
tail=r'''  R=P('/tmp/atelier-combined-left1-qt300-v1')
  def gitread(p,sha):
   b=p.read_bytes();need(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==sha,'Git blob exact '+str(p));return json.loads(b)
  combo=gitread(R/'actual.json','58e3b25f29944b488b6dd578a330ef17d99e30e6')
  stc=gitread(P('/tmp/atelier-checkout-qt300-cg-v1/actual.json'),'7e78a1765e61afe2db4b33e97e90ca854d9d98e3')
  v6=gitread(P('/tmp/atelier-facility-entry-checkout-v6/actual.json'),'f252b26804131b9bd30b03c065dd97280e6a78b1')
  v4=gitread(P('/tmp/atelier-facility-interior-route-v4b/actual.json'),'3afddc82ca5a86aa9c7a973c311c15b3882c9f2d')
  left1=json.loads(read(P('/tmp/atelier-left1-props-static-v1/receipt.json'),'ccdce5c7c24c1d0173742abe6dacae7e64571c99b119a1e3ec569584f67989f9'))
  leftvis=json.loads(read(P('/tmp/atelier-left1-props-actual-v1/independent.json'),'b5af7b7d341a33aa7539ba868b4aecd1f0350da47c8683f040135f09753b9881'))
  qtprior=json.loads(read(P('/tmp/atelier-checkout-qt300-cg-v1-preview-actual/receipt.json'),'05051c2bfd27259425bd064fed157dd0345c5725e4388a6408babc5e22fc65f2'))
  need(combo['terminal']=='PASS_ATELIER_COMBINED_CG_LAYER_STATIC_ONLY'and all(combo['gates'].values())and left1['terminal']=='PASS_LEFT1_PRESENTATION_STATIC_SUPPORT_OWNERSHIP_ONLY'and all(leftvis['gates'].values())and qtprior['terminal'].startswith('CAPTURED'),'exact independent local sources')
  need(left1['baselineFingerprint']==fullfp and left1['nativeFingerprint']==fp,'same native and garment baseline')
  support=[]
  for w in left1['sourceSupportRays']:
   h=src.hit(tree,Vector(w['rayOriginM']),Vector(w['direction']));need(h and h['owner']=='fx-atelier-left1'and (Vector(h['pointM'])-Vector(w['expectedPointM'])).length<=2e-5,'left1 actual16 support witnesses');support.append(h)
  for w in stc['supportProbes']:
   dn=src.hit(t,Vector((w['x'],w['y'],5.75)),Vector((0,0,-1)));up=src.hit(t,Vector((w['x'],w['y'],5.1001)),Vector((0,0,1)))
   need(dn and dn['owner']=='fx-atelier-checkout'and abs(dn['distanceM']-w['down']['distance'])<=2e-5 and up and up['owner']==w['up']['role']and abs(up['distanceM']-w['up']['distance'])<=2e-5,'QT actual9 host geometry support only');support.append(dict(down=dn,up=up))
  additions=[]
  for a in actorrows:
   name='CG_ONLY_ANALYTIC_'+a['sourceOwnerId'];da=bpy.data.lights.new(name,'AREA');da.shape='RECTANGLE';da.size=1.21;da.size_y=.076;da.energy=36;da.color=(1,1,1);ob=bpy.data.objects.new(name,da);scene.collection.objects.link(ob);ob.location=a['centerWorldM'];ob.rotation_euler=(0,0,0);ob['sourceOwnerId']=a['sourceOwnerId'];additions.append(ob)
  left=[]
  for q in spec['objects']:
   name=q['name'].replace('ATELIER_GARMENT_','ATELIER_LEFT1_GARMENT_');vs=np.asarray(q['verticesM'])+np.asarray(Vector((0,2.15,0)))
   me=bpy.data.meshes.new(name);me.from_pydata(vs.tolist(),[],q['triangles']);me.update();me.calc_loop_triangles();need(len(me.loop_triangles)==len(q['triangles'])and np.max(abs(np.array([tuple(v.co)for v in me.vertices])-vs))<5e-7,'exact translated left1 recipe')
   ob=bpy.data.objects.new(me.name,me);scene.collection.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']='fx-atelier-left1';mat=bpy.data.materials.new(name+'_mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');ms=q['material'];c=ms['baseColorSrgb'];bs.inputs['Base Color'].default_value=tuple(linear(int(c[i:i+2],16)/255)for i in(1,3,5))+(1,);bs.inputs['Roughness'].default_value=ms['roughness'];bs.inputs['Metallic'].default_value=ms['metallic'];me.materials.append(mat);left.append(ob)
  bpy.context.view_layer.update();leftfp=base.digest(allgeo+left);need(leftfp==left1['candidateFingerprint'] and src.build(geo+left)[3]==63496,'exact previously validated left1 geometry/material')
  pos=Vector(stc['projection']['worldCenter']);expectedBounds=stc['projection']['worldBounds'];device=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored/src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb');dsha='d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c';read(device,dsha)
  roles=['CG_ONLY_QT300::'+n for n in stc['deviceIdentity']['materialNames']]
  def lighting(o):return (o.name,tuple(o.location),tuple(o.rotation_euler),float(o.data.energy),o.data.shape,float(o.data.size),float(o.data.size_y),tuple(o.data.color))
  fixedLights=tuple(lighting(o)for o in oldlights+additions);cd.lens=35;cam.rotation_mode='QUATERNION'
  def fixed():
   need(base.digest(native)==fp and base.digest(allgeo)==fullfp and base.digest(allgeo+left)==leftfp and len([o for o in scene.objects if o.type=='LIGHT'])==9 and tuple(lighting(o)for o in oldlights+additions)==fixedLights,'no native or old or left1 CG/light mutation')
   need(cd.lens in (24,35) and scene.cycles.samples==32 and scene.render.resolution_x==640 and scene.render.resolution_y==360 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.threads==1,'fixed render params')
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
   bvh=src.build(geo+left+dmesh);need(bvh[3]==64516,'same source+1020 triangles')
   z=stc['frontBack']['z'];loY,hiY=expectedBounds[0][1],expectedBounds[1][1];front=src.hit(only,Vector((pos.x,loY-.5,z)),Vector((0,1,0)));back=src.hit(only,Vector((pos.x,hiY+.5,z)),Vector((0,-1,0)))
   for actual,k in [(front,'front'),(back,'back')]:
    w=stc['frontBack'][k];need(actual and actual['owner']==w['role'] and abs(actual['distanceM']-w['distance'])<=2e-5,'actual staff front/back '+k)
   fixed()
   return dict(objects=objs,meshes=list(set(bpy.data.meshes)-bm),materials=list(set(bpy.data.materials)-bmat),images=list(set(bpy.data.images)-bi),tree=bvh,proof=dict(worldBounds=[lo,hi],triangles=only[3],front=front,back=back),fingerprint=base.digest(dmesh))
  d=importDevice();need(d['fingerprint']==qtprior['preflight']['deviceFingerprint'],'same actual QT candidate fingerprint')
  combined=d['tree'];combinedfp=base.digest(allgeo+left+d['objects'])
  lpts=[o.matrix_world@v.co for o in left for v in o.data.vertices];lb=[[min(x[k]for x in lpts)for k in range(3)],[max(x[k]for x in lpts)for k in range(3)]];need(np.max(abs(np.asarray(lb)-np.asarray(combo['left1Bounds'])))<=2e-5,'left1 world bounds')
  gap=float(np.linalg.norm(np.maximum(np.maximum(np.asarray(d['proof']['worldBounds'][0])-np.asarray(lb[1]),np.asarray(lb[0])-np.asarray(d['proof']['worldBounds'][1])),0)));need(abs(gap-combo['positiveAABBSeparationM'])<=2e-5 and gap>0,'left1/QT disjoint positive separation')
  r.update(dict(sourceComboBlob='58e3b25f29944b488b6dd578a330ef17d99e30e6',sourceScope='CG-only composed representative stills; no canonical place/price/physical support/stock/operation/video',deviceSourceSHA=dsha,physicalSupportAdmission=False,nativePlacementAdmission=False,qualityAdmission=False,videoAdmission=False,priceContribution=0,stockContribution=0))
  # Revalidate all source path positions, imported actual floor/head owner and body nearest.
  pathProof=[]
  for path in combo['paths']:
   vals=[]
   for row in path['samples']:
    e=Vector(row['point']);dn=src.hit(combined,e,Vector((0,0,-1)));up=src.hit(combined,e,Vector((0,0,1)))
    for h,k in [(dn,'down'),(up,'up')]:
     w=row[k];need(h and h['owner']==w['role']and abs(h['distanceM']-w['distance'])<=2e-5,'actual combined path floor/head')
    nearest=[]
    for z in np.linspace(.35,1.82,31):
     h=combined[0].find_nearest(Vector((e.x,e.y,4.2+float(z))));need(h[0] is not None and h[3]>=.34998,'combined body-nearest')
     nearest.append(float(h[3]))
    vals.append(dict(point=row['point'],floor=dn,above=up,minBodyNearest=min(nearest)))
   pathProof.append(dict(name=path['name'],positions=vals))
  dense=[(float(x),float(y),'grid')for y in np.linspace(-.95,.95,17)for x in np.linspace(-.95,.95,31)]+[(x,y,'corner')for x in(-1.,1.)for y in(-1.,1.)]
  # Actual A/B source grid comparison, all expected new owner distances and unchanged rays.
  proofs=[]
  def grid(ident,row,lens,nd,ev,prior=None):
   e=Vector(row['position']);f=(Vector(row['aim'])-e).normalized();q=f.to_track_quat('-Z','Y');right=q@Vector((1,0,0));up=q@Vector((0,1,0));delta={x['index']:x for x in ev['changes']};out=[]
   for i,(x,y,kind)in enumerate(nd):
    direction=f+right*x*36/(2*lens)+up*y*20.25/(2*lens);a=src.hit(t,e,direction);b=src.hit(combined,e,direction)
    need(a and b,'no source-ray void')
    if prior is not None:
     w=prior[i];need(a['owner']==w['role']and abs(a['distanceM']-w['distance'])<=2e-5,'baseline owner/distance')
    if i in delta:
     w=delta[i];need(a['owner']==w['before']['role']and abs(a['distanceM']-w['before']['distance'])<=2e-5 and b['owner']==w['after']['role']and abs(b['distanceM']-w['after']['distance'])<=2e-5,'actual new owner/distance '+ident+str((x,y)))
    else:need(a['owner']==b['owner']and abs(a['distanceM']-b['distanceM'])<=2e-5,'actual non-target exact owner/distance')
    out.append(dict(a=a,b=b))
   proofs.append(dict(id=ident,rays=out))
  cr={x['id']:x for x in combo['views']+combo['route']}
  selected={}
  for ident in ('A3','C1'):
   row=next(x for x in v6['rows']if x['id']==ident);key='V6-'+ident;nd=[(x['ndc'][0],x['ndc'][1],x['kind'])for x in row['rays']]
   grid(key,row,35,nd,cr[key],[x['hit']for x in row['rays']]);selected[key]=(row,35)
  for k,row in enumerate(v4['views']):
   key='V4b-'+str(row['arc']);nd=[(x['ndc'][0],x['ndc'][1],'grid')for x in row['rays']];grid(key,row,24,nd,cr[key],[x['hit']for x in row['rays']])
   if k in(0,4,8):
    key='V4b-key-'+str(row['arc']);grid(key,row,24,dense,cr[key]);selected[key]=(row,24)
  lookup={k:i+1 for i,k in enumerate(sorted(set(t[1])|set(combined[1])))};rolelist=sorted(lookup,key=lookup.get)
  def pose(key):
   row,lens=selected[key];cd.lens=lens;cam.location=Vector(row['position']);cam.rotation_quaternion=(Vector(row['aim'])-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update();fixed()
   need(base.digest(allgeo+left+d['objects'])==combinedfp,'all combined fingerprints immutable')
  def mask(tt,key):
   pose(key);m=np.zeros((360,640),np.uint16);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];l,rt=min(xs),max(xs);btm,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(360):
    for x in range(640):
     dr=mat@Vector((l+(x+.5)*(rt-l)/640,top-(y+.5)*(top-btm)/360,-1));p,n,i,d0=tt[0].ray_cast(e,dr.normalized(),100)
     if p is not None:m[y,x]=lookup[tt[1][i]]
   return m
  def counts(m):return {k:int((m==i).sum())for k,i in lookup.items()}
  def group(m,b):return int(np.isin(m,[v for k,v in lookup.items()if b(k)]).sum())
  rackids={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3','fx-atelier-right1','fx-atelier-right2'}
  shots=[];masks={}
  for key in selected:
   a=mask(t,key);b=mask(combined,key);diff=a!=b;target=np.isin(b,[i for k,i in lookup.items()if k.startswith(('CG_ONLY_QT300::','CG_ONLY_ATELIER_LEFT1_GARMENT_'))])
   need(np.array_equal(diff,target),'actual dense changed pixels only new target '+key)
   groups={'floor':group(b,lambda k:k=='Shell_Floor'),'wall':group(b,lambda k:k.startswith('wall-atelier-')),'oldCloth':group(b,lambda k:k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')),'newCloth':group(b,lambda k:k.startswith('CG_ONLY_ATELIER_LEFT1_GARMENT_')and k.endswith('_cloth')),'rack':group(b,lambda k:k in rackids),'checkout':group(b,lambda k:k=='fx-atelier-checkout'),'qt':group(b,lambda k:k.startswith('CG_ONLY_QT300::')),'screen':group(b,lambda k:k=='CG_ONLY_QT300::Inactive touch screen surface'),'outerGlass':group(b,lambda k:k in ('opening-atelier-left-glass','opening-atelier-right-glass')),'unknown':int((b==0).sum())}
   need(groups['floor']>=1000 and groups['wall']>=1000 and groups['unknown']==groups['outerGlass']==0,'bounded context all cameras')
   if key=='V6-A3':need(counts(b)['fx-atelier-left2']>=500 and counts(b)['fx-atelier-left3']>=500 and groups['rack']+groups['oldCloth']+groups['newCloth']>=2304 and groups['newCloth']>=100 and groups['qt']==0,'A3 useful source occupancy')
   if key=='V6-C1':
    need(groups['checkout']>=11520 and groups['qt']>=2000 and groups['screen']>=500 and groups['newCloth']==0,'C1 QT useful occupancy')
    oldmask=P('/tmp/atelier-checkout-qt300-cg-v1-preview-actual/B-owner.npz');read(oldmask,'fdae69f7cdd9cd20cff0174f4d778f8ccc917608aca4d92d37eb9c88286e8b8f')
    with np.load(oldmask,allow_pickle=False)as z:
     remap=np.array([0]+[lookup[k]for k in z['roles'].tolist()],dtype=np.uint16);need(np.array_equal(remap[z['owner']],b),'C1 combined full owner semantics equals prior QT-only B')
   if key=='V4b-key-0.5':need(groups['newCloth']>=100 and groups['oldCloth']>=500,'midpoint useful old/new cloth')
   p=OUT/(key+'-owners.npz');np.savez_compressed(p,A=a,B=b,roles=np.array(rolelist));masks[key]=b
   shots.append(dict(key=key,groups=groups,Aroles=counts(a),Broles=counts(b),changedPixels=int(diff.sum()),maskSHA=H(p.read_bytes())))
  r['preflight']=dict(support=support,device=d['proof'],triangles=combined[3],left1Fingerprint=leftfp,combinedFingerprint=combinedfp,positiveSeparationM=gap,pathProof=pathProof,gridProof=proofs,shots=shots);rec(r)
  for key in ('V6-A3','V6-C1','V4b-key-0.5'):
   expected=masks[key];need(np.array_equal(mask(combined,key),expected),'same actual combined owner mask prior '+key)
   p=OUT/(key+'.png');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);fixed();need(p.exists()and np.array_equal(mask(combined,key),expected),'actual PNG exact mask post '+key)
   r['frames'].append(dict(name=key,path=p.name,sha256=H(p.read_bytes()),seconds=time.monotonic()-start));rec(r)
  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha)
  r['terminal']='CAPTURED_COMBINED_LEFT1_QT300_THREE_STILLS_PENDING_INDEPENDENT_VISUAL_REVIEW'
 except Exception as e:
  import traceback;r['failure']=str(e);r['traceback']=traceback.format_exc()
 rec(r);return 0 if r['terminal'].startswith('CAPTURED')else 2
if __name__=='__main__':raise SystemExit(main())
'''
exec(compile(prefix+tail,str(base)+':combined-left1-qt300-v2-preview','exec'),{'__name__':'__main__','__file__':str(base)})
