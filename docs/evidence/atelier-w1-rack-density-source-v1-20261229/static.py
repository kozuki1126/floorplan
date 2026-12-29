"""Actual scene reconstruction/BVH only. No render. Root authorization required."""
import ast,pathlib,hashlib
P=pathlib.Path
raw=P('/tmp/atelier-right2-successor-v1/static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='04b01dcc79c2e0602b6cf2537e08feee5e27c31b'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<prior-w1-scene>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<w1-rack-density-static-wrapper>','exec'),ns)
s=ns['s'];t=ns['t'];needle="  print('RIGHT2_SUCCESSOR_STATIC_JSON:'+json.dumps(result2,separators=(',',':'),allow_nan=False))";assert t.count(needle)==1
t=t.replace(needle,r'''  baseP=P('/tmp/atelier-right2-successor-v1/static-actual.json');baseline=json.loads(read(baseP,'f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1'))
  need(result2==baseline and baseline['widePass'] and baseline['selectedCheckout'] is None and full[3]==71516,'exact current W1 baseline, checkout HOLD unchanged')
  maskP=P('/tmp/atelier-right2-successor-w1-v1-actual/successor-owners.npz');read(maskP,'12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1')
  with np.load(maskP,allow_pickle=False)as z:need(np.array_equal(z['wideOwner'],np.stack(wm))and z['roles'].tolist()==list(sorted(lookup,key=lookup.get)),'exact actual W1 full source owner masks')
  R=P('/tmp/atelier-w1-rack-density-source-v1');out=R/'actual-static';need(not out.exists(),'fresh static scope');out.mkdir();receipt={'terminal':'HOLD_W1_RIGHT2_KNIT_STATIC','actualRender':False,'nativeMutation':False,'physicalSupportAdmission':False,'qualityAdmission':False,'stockContribution':0,'priceContribution':0}
  def saveKn(): (out/'receipt.json').write_text(json.dumps(receipt,indent=2,allow_nan=False)+'\n')
  saveKn()
  try:
   rp=R/'mesh-recipe.json';recipe=gitread(rp,'114e6a82f7a4737b707b282dc5d5dff80cd29808');need(recipe['status']=='SOURCE_ONLY_ANONYMOUS_RIGHT2_KNIT_RECIPE'and recipe['selectedHost']=='fx-atelier-right2'and recipe['expectedAddedTriangles']==1620 and recipe['expectedTotalTriangles']==73136,'exact source-only derivative recipe')
   oldFull=full;sourceLookup=dict(lookup);baseBar=props['candidateProps'][0];oldX,oldY,oldZ=baseBar['positionWorldM'];need(abs(oldX+2.935)<1e-8 and abs(oldY+.735)<1e-8 and abs(oldZ-5.345)<1e-8,'source rail witness exact');x,y,z=recipe['railCenterWorldM'];delta=Vector((x-oldX,0,0));supports=[]
   for e,di,w in zip(([oldX,oldY,5.39],[oldX,oldY,5.30],[oldX,oldY-.065,5.345],[oldX,oldY+.065,5.345]),((0,0,-1),(0,0,1),(0,1,0),(0,-1,0)),baseBar['barFourWitnesses']):
    ee=Vector(e)+delta;exp=Vector(w['pointM'])+delta;h=src.hit(oldFull,ee,Vector(di));need(h and h['owner']=='fx-atelier-right2'and (Vector(h['pointM'])-exp).length<=2e-5,'actual native right2 rail ray only');supports.append(dict(origin=list(ee),direction=list(di),expected=list(exp),actual=h))
   need(len(supports)==4,'all 4 exact right2 native rail rays');knit=[]
   for obj in recipe['objects']:
    n=obj['name'];vs=np.asarray(obj['verticesM']);me=bpy.data.meshes.new(n);me.from_pydata(vs.tolist(),[],obj['triangles']);me.update();me.calc_loop_triangles();need(len(me.loop_triangles)==len(obj['triangles'])and np.max(abs(np.array([tuple(v.co)for v in me.vertices])-vs))<5e-7,'exact candidate mesh '+n)
    ob=bpy.data.objects.new(n,me);scene.collection.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']='fx-atelier-right2';ob['physicalSupportAdmission']=False
    mat=bpy.data.materials.new(n+'_mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');ms=obj['material'];c=ms['baseColorSrgb'];bs.inputs['Base Color'].default_value=tuple(linear(int(c[j:j+2],16)/255)for j in(1,3,5))+(1,);bs.inputs['Roughness'].default_value=ms['roughness'];bs.inputs['Metallic'].default_value=ms['metallic'];me.materials.append(mat);knit.append(ob)
   bpy.context.view_layer.update();added=src.build(knit);full=src.build(allMeshes+right+rich+knit);need(added[3]==1620 and full[3]==73136 and len(knit)==4,'fixed source triangle budget');overlap=[]
   for ob in knit:
    pairs=bv(ob).overlap(oldFull[0]);unexpected=[(i,j,oldFull[1][j])for i,j in pairs if not(ob.name.endswith('_hook')and oldFull[1][j]=='fx-atelier-right2')];need(not unexpected,'new non-support intersection '+ob.name)
    for i,j in pairs:
     tri=ob.data.loop_triangles[i];zs=[float((ob.matrix_world@ob.data.vertices[k].co).z)for k in tri.vertices];ys=[float((ob.matrix_world@ob.data.vertices[k].co).y)for k in tri.vertices];need(max(abs(q-5.345)for q in zs)<.022 and max(abs(q+.735)for q in ys)<.022,'localized hook rail contact only')
    overlap.append(dict(mesh=ob.name,allowedHostPairs=len(pairs)))
   for k in sorted(set(added[1])):need(k not in lookup,'new unique source owner');lookup[k]=len(lookup)+1
   newNames=sorted(set(added[1]));newCodes=[lookup[k]for k in newNames];clothCode=lookup['CG_ONLY_ATELIER_RIGHT2_KNIT_cloth'];groupsObj['KNIT']=[o for o in knit if o.name.endswith('_cloth')];checks=[];newMasks=[];oldAllowed={'wall-atelier-facility-east-reference','Shell_Floor','fx-atelier-right2','CG_ONLY_ATELIER_RIGHT2_COAT_cloth'}
   for i,v in enumerate(plan['wide']['frames']):
    dg,dc,m=dense(v,320,180);oldm=wm[i];new=np.isin(m,newCodes);need(np.array_equal(m[~new],oldm[~new])and not np.any(m==0),'all non-new actual owner rays exact');intercept={k:int((oldm[new]==j).sum())for k,j in sourceLookup.items()if (oldm[new]==j).any()};need(set(intercept)<=oldAllowed and intercept.get('CG_ONLY_ATELIER_RIGHT2_COAT_cloth',0)<=18,'only prereg wall/floor/rack/coat intercept, coat max18');need(int((m==clothCode).sum())>=230,'min actual 230 new cloth pixels per W1 fixed pose');pr=projection(('KNIT',))['KNIT'];need(pr['minEdgeMarginPx']>=1.5,'candidate entirely within fixed W1 frame (640-equivalent margin >=1.5px)');checks.append(dict(frame=i,newOwnerPixels=int(new.sum()),newClothPixels=int((m==clothCode).sum()),interceptedPriorOwners=intercept,projection=pr,ownerDigest=H(m.tobytes())));newMasks.append(m)
   continuous=[physical(x['pose'])for x in plan['wide']['continuous']];need(len(continuous)==71 and all(x['passed']for x in continuous),'fixed entire native camera route clearance unchanged');activecheck();need(base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'exact existing garments remain');fingerprint=base.digest(knit);np.savez_compressed(out/'owners.npz',baseline=np.stack(wm),candidate=np.stack(newMasks),roles=np.array(sorted(lookup,key=lookup.get)));receipt.update(terminal='PASS_W1_RIGHT2_KNIT_ACTUAL_STATIC_ONLY',sourceRecipeGit='114e6a82f7a4737b707b282dc5d5dff80cd29808',sharedSourceFingerprint=exact['addedFingerprint'],newFingerprint=fingerprint,sourceTriangles=71516,newTriangles=1620,totalTriangles=73136,supports=supports,overlap=overlap,frames=checks,continuousRouteAll71=True,maskSHA256=H((out/'owners.npz').read_bytes()),actualBlenderGeometry=True);saveKn();print('W1_RIGHT2_KNIT_STATIC_PASS:'+str(checks))
  except Exception as e:
   receipt.update(failure=str(e));saveKn();raise
''')
assert 'bpy.ops.render.render'not in s+t
exec(compile(s+t,'<w1-right2-knit-static-only>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
