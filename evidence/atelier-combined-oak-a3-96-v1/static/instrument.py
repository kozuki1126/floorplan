import pathlib,hashlib,ast
P=pathlib.Path
base=P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py')
b=base.read_bytes();assert hashlib.sha256(b).hexdigest()=='e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97'
runner=P('/tmp/atelier-combined-left1-qt300-v2-preview.py');rb=runner.read_bytes();assert hashlib.sha1(b'blob '+str(len(rb)).encode()+b'\0'+rb).hexdigest()=='00c64e2d91c081310b6899f4c76cd9f921bd160d'
s=b.decode().split("  sh=next(x for x in old['cameraProof']")[0];s=s.replace("need(not OUT.exists(),'fresh actual output');OUT.mkdir();r=", "r=").replace(";rec(r)","")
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
  def activecheck():
   need(base.digest(nf)==beforeNonfloor and geomsig()==geo0 and roster()==images0 and tuple(lighting(o)for o in oldlights+additions)==fixedLights and len([o for o in scene.objects if o.type=='LIGHT'])==9 and json.loads(json.dumps(oak.snap(fm)))==st['after'],'exact expected floor graph, all other source and image invariants')
  activecheck()
  rebuilt=src.build(allMeshes);need(rebuilt[3]==64516,'exact full triangle count after material')
  def mask_oak(tt,key):
   row,lens=selected[key];cd.lens=lens;cam.location=Vector(row['position']);cam.rotation_quaternion=(Vector(row['aim'])-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update();activecheck()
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
  print('COMBINED_OAK_STATIC_JSON='+json.dumps(out,ensure_ascii=False,separators=(',',':')))
 except Exception as e:
  import traceback;traceback.print_exc();return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
exec(compile(s+tail,str(base)+':combined-oak-material-static','exec'),{'__name__':'__main__','__file__':str(base)})
