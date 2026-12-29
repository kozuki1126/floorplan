import pathlib,hashlib,ast
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes();assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
runner=P('/tmp/atelier-combined-left1-qt300-v2-preview.py');rb=runner.read_bytes();assert hashlib.sha1(b'blob '+str(len(rb)).encode()+b'\0'+rb).hexdigest()=='00c64e2d91c081310b6899f4c76cd9f921bd160d'
s=b.decode().split("  sh=next(x for x in old['cameraProof']")[0]
s=s.replace("OUT=P('/tmp/atelier-facility-xfx6-cg-actual-v1')","OUT=P('/tmp/atelier-master-camera-u4-32-v1-actual')").replace("'terminal':'HOLD_ATELIER_XFX6_CG'","'terminal':'HOLD_ASSEMBLED_U4_MASTER_32_V1'")
astp=ast.parse(rb.decode());tt=next(n.value.value for n in astp.body if isinstance(n,ast.Assign)and isinstance(n.targets[0],ast.Name)and n.targets[0].id=='tail')
tail=tt.split('  shots=[];masks={}')[0]
assert 'bpy.ops.render.render' not in tail and 'np.savez_compressed' not in tail and 'rec(r)' not in tail
tail+=r'''  histP=P('/tmp/atelier-combined-left1-qt300-v2-preview-actual')
  hist=json.loads(read(histP/'receipt.json','ca5c0b208ad58e1cf48156159a65269e5ae78490a78e8e3c3019af9371226df0'))
  need(hist['terminal']=='CAPTURED_COMBINED_LEFT1_QT300_THREE_STILLS_PENDING_INDEPENDENT_VISUAL_REVIEW'and hist['preflight']['combinedFingerprint']==combinedfp and combined[3]==64516,'exact actual combined base')
  st=json.loads(read(P('/tmp/atelier-oak-board-tone-static-v1.json'),'c39899a2adaf73b97c7ec044448e50d4b1ce9e71315c0a7d860117b37c536f20'));need(st['terminal']=='PASS_STATIC_OAK_BOARD_ALBEDO_ONLY_NODE_GRAPH','exact prior graph')
  oldoak=json.loads(read(P('/tmp/atelier-oak-board-tone-actual-v2/independent.json'),'4df123352b8626bd741c187ef52089e9107c50a0bb02fab633f95667c9a8d348'))
  recompute=json.loads(read(P('/tmp/atelier-oak-tone-v2-independent-recompute.json'),'8832bbf36a6ab2b7bc249fdd93d7e2b0569d8256e5754c54d676a686c540cf66'))
  need(recompute['terminal']=='INDEPENDENT_RECOMPUTE_OAK_LOCAL_BOARD_TONE_PASS_WHOLE_VISUAL_HOLD'and recompute['A0A1DecodedExact']and recompute['allArms39SourceImagesExact'],'prior local evidence not transferred to combined visual')
  oak=module(P('/tmp/atelier-oak-board-tone-source-v1/oak-board.py'),'cf50788bc4b5e1a1df9cd8407a3a04c3e79917e5ce3d3e8b6404a0ec42a456f4','oak')
  floor=next(o for o in native if o.name=='Shell_Floor');fm=floor.material_slots[0].material
  allObjs=allgeo+left+d['objects'];allMeshes=[o for o in allObjs if o.type=='MESH']
  need(sum(any(sl.material==fm for sl in o.material_slots)for o in allMeshes)==1,'exact one floor material mesh owner')
  nf=[o for o in allObjs if o!=floor]
  beforeNonfloor=base.digest(nf)
  def geomsig():
   out=[]
   for o in sorted(allObjs,key=lambda x:x.name):
    a=[o.name,o.type,[list(q)for q in o.matrix_world],o.hide_render,o.parent.name if o.parent else None]
    if o.type=='MESH':
     me=o.data;a.extend([me.name,[list(v.co)for v in me.vertices],[(list(x.vertices),x.material_index)for x in me.polygons],[(u.name,[list(k.uv)for k in u.data])for u in me.uv_layers]])
    out.append(a)
   return H(json.dumps(out,separators=(',',':'),ensure_ascii=False).encode())
  def roster():
   rows=[]
   for im in bpy.data.images:
    rows.append({'name':im.name,'pointer':int(im.as_pointer()),'type':im.type,'source':im.source,'size':list(im.size),'colorSpace':im.colorspace_settings.name,'packedSha256':H(bytes(im.packed_file.data))if im.packed_file else None})
   links=sorted((m.name,n.name,n.image.name,int(n.image.as_pointer()))for m in bpy.data.materials if m.use_nodes for n in m.node_tree.nodes if getattr(n,'image',None))
   return {'rows':sorted(rows,key=lambda x:x['name']),'materialImageLinks':links}
  geo0=geomsig();images0=roster();frozen=json.loads(read(P('/tmp/atelier-oak-image-roster-static-v1.json'),'b50f311253e6c43a7adbe8e891ba1549f0e1b750e8e9d93ebf685d834b159128'))
  need(len(images0['rows'])==39 and [dict((k,v)for k,v in x.items()if k!='pointer')for x in images0['rows']]==frozen['rows'],'39 exact prior source image rows')
  need(json.loads(json.dumps(oak.snap(fm)))==st['before'],'exact old floor graph')
  masks={};meta=[]
  for key in selected:
   a=mask(combined,key);w=next(x for x in hist['preflight']['shots']if x['key']==key);p=histP/(key+'-owners.npz');read(p,w['maskSHA'])
   with np.load(p,allow_pickle=False)as z:
    need(z['roles'].tolist()==rolelist and np.array_equal(z['B'],a),'exact combined actual owner mask '+key)
   masks[key]=a
  change=oak.apply(fm);need(json.loads(json.dumps(change['after']))==st['after']and change['addedImages']==0,'exact prior floor graph derivative')
  bpy.context.view_layer.update()
  # Material application changes known floor graph only. New independent full geometry/nonfloor/image/light checks replace deliberately inappropriate whole-scene material-equality check.
  def activecheck(runtime=False):
   current=roster();orig={x['name']:x for x in images0['rows']};now={x['name']:x for x in current['rows']};new=[now[k]for k in now.keys()-orig.keys()]
   sourceExact=all(now.get(k)==v for k,v in orig.items())and current['materialImageLinks']==images0['materialImageLinks']
   runtimeOnly=(len(new)==1 and new[0]['name']=='Render Result'and new[0]['type']=='RENDER_RESULT'and new[0]['source']=='VIEWER'and new[0]['size']==[0,0]and new[0]['colorSpace']==''and new[0]['packedSha256'] is None and all(x[2]!='Render Result'for x in current['materialImageLinks']))
   need(base.digest(nf)==beforeNonfloor and geomsig()==geo0 and sourceExact and (runtimeOnly if runtime else not new) and tuple(lighting(o)for o in oldlights+additions)==fixedLights and len([o for o in scene.objects if o.type=='LIGHT'])==9 and json.loads(json.dumps(oak.snap(fm)))==st['after'],'exact expected floor graph, other source and image/runtime invariants')
   return dict(sourceImagesExact=sourceExact,runtimeOnly=runtimeOnly,allImageRows=current)
  activecheck()
  rebuilt=src.build(allMeshes);need(rebuilt[3]==64516,'exact full triangle count after material')
  def mask_oak(tt,key,runtime=False):
   row,lens=selected[key];cd.lens=lens;cam.location=Vector(row['position']);cam.rotation_quaternion=(Vector(row['aim'])-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update();activecheck(runtime)
   m=np.zeros((360,640),np.uint16);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];l,rt=min(xs),max(xs);btm,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(360):
    for x in range(640):
     dr=mat@Vector((l+(x+.5)*(rt-l)/640,top-(y+.5)*(top-btm)/360,-1));p,n,i,d0=tt[0].ray_cast(e,dr.normalized(),100)
     if p is not None:m[y,x]=lookup[tt[1][i]]
   return m
  for key in selected:
   b=mask_oak(rebuilt,key);a=masks[key];need(np.array_equal(a,b),'material-only no primary-owner mask change '+key)
   meta.append(dict(key=key,pixels=int(b.size),ownerDigest=H(b.tobytes()),floorPixels=int((b==lookup['Shell_Floor']).sum()),ownerExact=True))
  activecheck()
  out=dict(terminal='PASS_COMBINED_OAK_MATERIAL_GRAPH_SOURCE_COMPATIBILITY_ONLY',combinedFingerprintBefore=combinedfp,nonFloorDigestBefore=beforeNonfloor,nonFloorDigestAfter=base.digest(nf),geometryDigestBefore=geo0,geometryDigestAfter=geomsig(),floorGraphBefore=change['before'],floorGraphAfter=change['after'],addedNodes=change['addedNodes'],addedImages=0,linearMultiplierRange=change['linearMultiplierRange'],sourceImagesBefore=images0,sourceImagesAfter=roster(),sameLights=True,masks=meta,triangles=rebuilt[3],actualRender=False,frames=0,nativeMutation=False,qualityAdmission=False,videoAdmission=False)
  comp=gitread(P('/tmp/atelier-combined-oak-a3-96-v1/static-actual.json'),'d4b8890195f7f61e8f22355f79c6c2627c894467')
  need(comp['terminal']=='PASS_COMBINED_OAK_MATERIAL_GRAPH_SOURCE_COMPATIBILITY_ONLY'and comp['combinedFingerprintBefore']==combinedfp and comp['geometryDigestBefore']==geo0 and comp['nonFloorDigestBefore']==beforeNonfloor and comp['floorGraphAfter']==json.loads(json.dumps(change['after'])),'exact prior assembled material proof')
  R=P('/tmp/atelier-master-camera-u4-32-v1')
  master=gitread(R/'U4.json','001a09bc39a49acf2ca311d32070c4b9c87350bb');row=master['row'];need(master['sourceMasterBlob']=='a640083ba188d8e4dc7677c40d8043d2f7ab8af1'and row['id']=='U4'and row['passed']and all(row['gates'].values())and row['lens']==24,'exact selected master camera')
  inp=gitread(R/'static-actual.json','a900c6dbe3f4f51b210c563447c960a846c4d1f4');uproof=inp['masterU4'];need(uproof['terminal']=='PASS_U4_ACTUAL_STATIC_SOURCE_ONLY'and inp['combinedFingerprintBefore']==combinedfp and inp['geometryDigestBefore']==geo0 and inp['nonFloorDigestBefore']==beforeNonfloor and inp['floorGraphAfter']==json.loads(json.dumps(change['after'])),'exact U4 actual source proof')
  e=Vector(row['position']);f=(Vector(row['aim'])-e).normalized();q=f.to_track_quat('-Z','Y');right=q@Vector((1,0,0));up=q@Vector((0,1,0));actualRays=[];diff=[]
  for oldray in row['rays']:
   x,y=oldray['ndc'];h=src.hit(rebuilt,e,f+right*x*36/48+up*y*20.25/48);w=oldray['hit']
   need(h and w and h['owner']==w['role']and abs(h['distanceM']-w['distance'])<=2e-5,'U4 actual owner/distance '+str((x,y)))
   actualRays.append(h);diff.append(abs(h['distanceM']-w['distance']))
  need(len(actualRays)==531,'U4 actual 531')
  pathproof=[]
  for source in row['pathSamples']:
   v=Vector(source['point']);dn=src.hit(rebuilt,v,Vector((0,0,-1)));u=src.hit(rebuilt,v,Vector((0,0,1)))
   for h,w in [(dn,source['down']),(u,source['up'])]:need(h and h['owner']==w['role']and abs(h['distanceM']-w['distance'])<=2e-5,'U4 actual floor/head')
   nearest=[]
   for z in np.linspace(.35,1.82,31):
    h=rebuilt[0].find_nearest(Vector((v.x,v.y,4.2+float(z))));need(h[0]is not None and h[3]>=.34998,'U4 body-nearest')
    nearest.append(float(h[3]))
   pathproof.append(dict(point=source['point'],floor=dn,above=u,minBodyNearest=min(nearest)))
  need(len(pathproof)==30 and any(uproof['projected'][k]['full']for k in('left1','left2'))and any(uproof['projected'][k]['full']for k in('right1','right2')),'exact full rack source projection')
  selected['U4']=(row,24);scene.cycles.samples=32
  need(scene.cycles.samples==32 and scene.cycles.seed==17 and scene.render.threads==1 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.resolution_x==640 and scene.render.resolution_y==360,'fixed master quick32 params')
  expected=mask_oak(rebuilt,'U4');need(H(expected.tobytes())==uproof['ownerDigest'],'U4 full dense owner mask exact actual')
  counts={k:int((expected==i).sum())for k,i in lookup.items()};need(counts==uproof['perRole'],'U4 exact per-role counts')
  p=OUT/'U4-owner.npz';np.savez_compressed(p,owner=expected,roles=np.array(rolelist))
  r.update(dict(scope='One current U4 master quick32 still; no comparison/causal or temporal claim',combinedOakStaticBlob='d4b8890195f7f61e8f22355f79c6c2627c894467',masterRawBlob='a640083ba188d8e4dc7677c40d8043d2f7ab8af1',masterActualStaticBlob='a900c6dbe3f4f51b210c563447c960a846c4d1f4',preflight=out,masterProof=dict(actualRays=actualRays,maxRawDistanceErrorM=max(diff),pathProof=pathproof,groups=uproof['groups'],perRole=counts,projected=uproof['projected'],ownerDigest=uproof['ownerDigest']),maskSHA=H(p.read_bytes()),preRenderInvariant=activecheck(),qualityAdmission=False,videoAdmission=False,nativePlacementAdmission=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0));rec(r)
  p=OUT/'U4.png';scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);need(p.exists(),'actual one U4 PNG')
  r['frames'].append(dict(name='U4',path=p.name,sha256=H(p.read_bytes()),seconds=time.monotonic()-start,samples=32));r['postRenderInvariant']=activecheck(True);need(np.array_equal(mask_oak(rebuilt,'U4',True),expected),'U4 owner unchanged after actual')
  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha)
  r['terminal']='CAPTURED_ASSEMBLED_U4_MASTER_32_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW';rec(r)
 except Exception as e:
  import traceback;r['failure']=str(e);r['traceback']=traceback.format_exc();rec(r);return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
exec(compile(s+tail,str(base)+':master-u4-camera-only-preview','exec'),{'__name__':'__main__','__file__':str(base)})
