"""Private exact replay of old LOCAL MART cold-stock B, plus 3 anonymous standard-stage CG packages. Root only."""
import hashlib,pathlib,sys
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
p=P('/tmp/localmart-cold-stock-render-v2.py');s=p.read_bytes()
assert H(s)=='af985c92e8d1925dd3653a8f0329c6ecfa317d21ade4adc607e98e84969b5011'
q=P('/tmp/localmart-base-stage-merch1-source/static-receipt.json');assert H(q.read_bytes())=='270b2fdeb2108d0278ec366889e53c90dca648cf4b78eef03b2eaf51122e85b9'
s=s.decode()
old="  stockcol=None\n  for phase in ('A0','B','A1'):"
i=s.index(old);j=s.index('  need(not stockObjects,',i);j=s.index('\n',j)
rep=r'''  coldHist=json.loads(exact(P('/tmp/localmart-cold-stock-actual-v2/receipt.json'),'9cfc5a24c74ae3a6060826bca89dc7bb166936c715b5b612a3d52343f4bd25b5'))
  oldB=P('/tmp/localmart-cold-stock-actual-v2/B-LOCALMART-sales-whole.png');exact(oldB,'be572c4aea6b715845ebfedc2ac77f57870ed00ed3a9964d3e6f03779a19130a')
  oldRGB='7061013af95ed8771319164007c0a4b7f2d164b8569376e867e8ee0b703fea0d'
  need(H(dec.png(oldB))==oldRGB and coldHist['frames'][1]['decodedRGBSHA']==oldRGB,'old cold B exact')
  spec3=json.loads(exact(P('/tmp/localmart-base-stage-merch1-source/static-receipt.json'),'270b2fdeb2108d0278ec366889e53c90dca648cf4b78eef03b2eaf51122e85b9'))
  need(spec3['terminal']=='PASS_LOCALMART_BASE_STAGE_MERCH1_STATIC_ONLY'and all(spec3['gates'].values())and spec3['sourceFingerprint']==fp and spec3['sourceRawSHA']==src['glbSha256'],'exact source admission')
  cand=spec3['candidateObjects'];need(len(cand)==3 and all(x['visualHostFixtureId']=='fx-mart-gondola2-1'and x['brandOrSku'] is None for x in cand),'one standard board only')
  coldCol,stockObjects,actual,nt=add_stock()
  need(actual==coldHist['stockScope']['actualRows']and nt==coldHist['stockScope']['actualTriangles'],'exact old 126 actual geometry witness rows')
  cold=list(stockObjects)
  for q0 in cand:
   for w in q0['supportWitnesses']:
    x,y,z=w['pointM'];h0=actual_ray(tree,Vector((x,y,z+.002)),Vector((0,0,-1)),.01)
    need(h0 and h0['owner']=='fx-mart-gondola2-1'and abs(h0['pointM'][2]-z)<=EPS,'all 15 actual imported board support witnesses exact')
  def add3():
   co=bpy.data.collections.new('CG_ONLY_BASE_BOARD_PACKAGES');s.collection.children.link(co);oo=[]
   profiles=[[(0,.96),(.06,1),(.30,1),(.73,1),(.94,1),(1,.96)],[(0,1),(.18,1),(.69,1),(.92,1),(1,.91)],[(0,.87),(.15,1),(.72,1),(.92,.94),(1,.72)]]
   for k,q0 in enumerate(cand):
    lo,hi=q0['boxM'];cx=(lo[0]+hi[0])/2;cy=(lo[1]+hi[1])/2;w=(hi[0]-lo[0])/2;d=(hi[1]-lo[1])/2;vs=[];fs=[];mi=[]
    for t,rad in profiles[k]:vs.extend([(cx-w*rad,cy-d*rad,lo[2]+t*(hi[2]-lo[2])),(cx+w*rad,cy-d*rad,lo[2]+t*(hi[2]-lo[2])),(cx+w*rad,cy+d*rad,lo[2]+t*(hi[2]-lo[2])),(cx-w*rad,cy+d*rad,lo[2]+t*(hi[2]-lo[2]))])
    fs.append((3,2,1,0));mi.append(0)
    for t in range(len(profiles[k])-1):
     for v in range(4):fs.append((t*4+v,t*4+(v+1)%4,(t+1)*4+(v+1)%4,(t+1)*4+v));mi.append(int(t==2 if k==0 else t==1))
    top=(len(profiles[k])-1)*4;fs.append(tuple(range(top,top+4)));mi.append(0)
    me=bpy.data.meshes.new(q0['presentationId']);me.from_pydata(vs,[],fs);me.update();me.calc_loop_triangles()
    ed=collections.Counter(tuple(sorted((f.vertices[i],f.vertices[(i+1)%len(f.vertices)])))for f in me.polygons for i in range(len(f.vertices)));need(set(ed.values())=={2},'closed package edge manifold')
    need(np.max(abs(np.asarray(bounds(np.array([vec(v.co)for v in me.vertices])))-np.asarray(q0['boxM'])))<=2e-6,'exact proposal bbox')
    ob=bpy.data.objects.new(me.name,me);co.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']=q0['visualHostFixtureId']
    for c0 in [q0['baseColorSrgb'],q0['bandColorSrgb']]:me.materials.append(material(c0))
    for f,idx in zip(me.polygons,mi):f.material_index=idx
    oo.append(ob)
   bpy.context.view_layer.update();return co,oo
  def rolemask(new):
   ps=dict(ownerByPtr)
   for o in cold:ps[o.as_pointer()]='COLD'
   for k,o in enumerate(new):ps[o.as_pointer()]=cand[k]['presentationId']
   tr=actual_tree(meshes+cold+new,ps);m=np.zeros((360,640),dtype=np.uint8)
   vf=camd.view_frame(scene=s);xs=[v.x/-v.z for v in vf];ys=[v.y/-v.z for v in vf];mat=cam.matrix_world.to_3x3();eye=cam.matrix_world.translation
   left,right=min(xs),max(xs);bot,top=min(ys),max(ys)
   for yy in range(360):
    for xx in range(640):
     dr=mat@Vector((left+(xx+.5)*(right-left)/640,top-(yy+.5)*(top-bot)/360,-1));hit=actual_ray(tr,eye,dr,100)
     if hit and hit['owner']=='COLD':m[yy,xx]=1
     elif hit and hit['owner'] in [q0['presentationId']for q0 in cand]:m[yy,xx]=2+[q0['presentationId']for q0 in cand].index(hit['owner'])
   return m
  aMask=rolemask([]);newCo,new3=add3();stockObjects=cold+new3;guard();bMask=rolemask(new3)
  counts=[int((bMask==k).sum())for k in (2,3,4)];need(sum(counts)>=1800 and min(counts)>=400 and np.array_equal(aMask==1,bMask==1),'actual new ownership and old cold direct visibility')
  mp=a.out/'owner-mask.npz';np.savez_compressed(mp,A0=aMask,B=bMask);r['baseStageScope']={'oldCold126Exact':True,'oldCold630SupportRays':630,'new15SupportRays':15,'newCount':3,'visibleCounts':counts,'oldColdMaskExact':True,'maskSHA':H(mp.read_bytes()),'nativeMutation':False,'physicalSupportVerified':False,'nativeInventoryChanged':False,'nativePriceChanged':False,'wholeVisualAdmission':False,'phaseRows':[]};save(rp,r)
  def remove3():
   nonlocal stockObjects
   for ob in new3:
    me=ob.data;bpy.data.objects.remove(ob,do_unlink=True);need(me.users==0,'private package removal');bpy.data.meshes.remove(me)
   bpy.data.collections.remove(newCo);stockObjects=list(cold);bpy.context.view_layer.update()
  # remove all newly created material datablocks before A0 so prior cold B can be reproduced, then rebuild exact.
  extraColors=set(colors)-set(c for o in cold for mm in o.data.materials for c in colors if colors[c]==mm)
  remove3()
  for c0 in extraColors:
   mm=colors.pop(c0);need(mm.users==0,'private material remove');bpy.data.materials.remove(mm)
  for phase in ('A0','B','A1'):
   if phase=='B':
    newCo,new3=add3();stockObjects=cold+new3;need(np.array_equal(rolemask(new3),bMask),'recreated new mask exact')
   elif phase=='A1':
    remove3()
    for c0 in extraColors:
     mm=colors.pop(c0);need(mm.users==0,'private material remove');bpy.data.materials.remove(mm)
    need(np.array_equal(rolemask([]),aMask),'A1 owner mask exact')
   guard();dst=a.out/(phase+'-LOCALMART-sales-whole.png');need(not dst.exists(),'fresh render');s.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t0;guard()
   imageSHA=H(dec.png(dst));r['frames'].append({'phase':phase,'id':'LOCALMART-sales-whole','file':dst.name,'sha256':H(dst.read_bytes()),'decodedRGBSHA':imageSHA,'secondsObserved':dt});r['baseStageScope']['phaseRows'].append({'phase':phase,'coldMeshCount':len(cold),'newMeshCount':len(stockObjects)-len(cold),'sourceFingerprint':base.digest(native)});save(rp,r)
   if phase!='B':need(imageSHA==oldRGB,'historical cold B decoded exact '+phase)
  need(stockObjects==cold,'old cold source preserved')
'''
s=s[:i]+rep+s[j:];s=s.replace('LOCALMART_XFX12_FICTIONAL_COLD_STOCK_LOCAL_RENDER_ONLY_REVIEW_PENDING','CAPTURED_LOCALMART_BASE_STAGE_MERCH1_PENDING_INDEPENDENT_REVIEW')
# no top-level source run until Blender root calls wrapper
exec(compile(s,str(p),'exec'),globals(),globals())
