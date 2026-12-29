"""Exact current knit reconstruction + candidate multi-rack actual static BVH; no render; root only."""
import ast,pathlib,hashlib
P=pathlib.Path
raw=P('/tmp/atelier-w1-rack-density-source-v1/static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='b434817427498f83c2ddd2d9f76359da10dc6bc4'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s+t,'<prior-knit-static>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<multirack-static-wrapper>','exec'),ns);s=ns['s'];t=ns['t']
t=t.replace("out=R/'actual-static';need(not out.exists()", "out=P('/tmp/atelier-w1-multirack-safe-left-v2')/'actual-prior-preflight';need(not out.exists()")
needle="saveKn();print('W1_RIGHT2_KNIT_STATIC_PASS:'+str(checks))";assert t.count(needle)==1
t=t.replace(needle,r'''saveKn();print('W1_RIGHT2_KNIT_STATIC_PASS:'+str(checks))
   MP=P('/tmp/atelier-w1-multirack-safe-left-v2');priorReceipt=R/'actual-static'/'receipt.json';need(H(priorReceipt.read_bytes())=='c0680d9582d415797326c98c9cf11287450eebc9d494f2a6a2d90da4a8990b9f' and (out/'receipt.json').read_bytes()==priorReceipt.read_bytes(),'exact accepted knit prior actual static')
   priorMask=R/'actual-static'/'owners.npz';need(H(priorMask.read_bytes())=='2f167f75ab3cfa312c41e8f380ce4b2a1d1f132759161a68eeec1063732cc4cb' and (out/'owners.npz').read_bytes()==priorMask.read_bytes(),'exact accepted knit prior actual NPZ')
   Mout=MP/'actual-static';need(not Mout.exists(),'fresh multi-rack actual static');Mout.mkdir();mr={'terminal':'HOLD_SAFELEFT_LOCAL_DENSITY_ACTUAL_STATIC','actualRender':False,'wholeQualityAdmission':False,'physicalSupportAdmission':False,'nativeMutation':False,'stockContribution':0,'priceContribution':0,'sourceTriangles':73136,'parentFullTargetMinEveryFrame':3456,'parentFullTargetMedian':4032,'parentDensityTargetHOLD':True,'localNetIncreaseMinEveryFrame':250,'localNetMedianIncrease':300,'minOldClothRetention':.95}; 
   def saveM():(Mout/'receipt.json').write_text(json.dumps(mr,indent=2,allow_nan=False)+'\n')
   saveM()
   try:
    recM=gitread(MP/'mesh-recipe.json','97994ef913e3f404f9ed0fe70a8954f95b31f214');need(recM['terminal']=='SOURCE_ONLY_SAFELEFT_FIVE_GARMENT_RECIPE'and recM['garmentCount']==5 and recM['meshCount']==20 and recM['addedTriangles']==4704 and recM['totalTriangles']==77840,'exact frozen multi-rack recipe')
    priorFull=full;priorLookup=dict(lookup);mSupport=[];propsById={g['id']:g for g in recM['garments']}
    need(len(propsById)==5 and len(set(g['shapeSource']for g in recM['garments']))==4,'distinct source garments')
    for g in recM['garments']:
     oldb=props['candidateProps'][g['sourceWitnessBaseIndex']];p0=Vector(oldb['positionWorldM']);p1=Vector(g['railCenterWorldM']);shift=p1-p0;x0,y0,z0=p0
     for e,di,w in zip(([x0,y0,5.39],[x0,y0,5.30],[x0,y0-.065,5.345],[x0,y0+.065,5.345]),((0,0,-1),(0,0,1),(0,1,0),(0,-1,0)),oldb['barFourWitnesses']):
      ee=Vector(e)+shift;exp=Vector(w['pointM'])+shift;h=src.hit(priorFull,ee,Vector(di));need(h and h['owner']=='fx-atelier-'+g['host'] and (Vector(h['pointM'])-exp).length<=2e-5,'actual native rack support '+g['id']);mSupport.append(dict(garment=g['id'],origin=list(ee),direction=list(di),expected=list(exp),actual=h))
    need(len(mSupport)==20,'20 new rail witnesses');mr['supports']=mSupport;saveM();multi=[];scope={}
    for obj in recM['objects']:
     n=obj['name'];vs=np.asarray(obj['verticesM']);me=bpy.data.meshes.new(n);me.from_pydata(vs.tolist(),[],obj['triangles']);me.update();me.calc_loop_triangles();need(len(me.loop_triangles)==len(obj['triangles'])and np.max(abs(np.array([tuple(v.co)for v in me.vertices])-vs))<5e-7,'exact candidate mesh '+n)
     ob=bpy.data.objects.new(n,me);scene.collection.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']=obj['hostId'];ob['physicalSupportAdmission']=False
     mat=bpy.data.materials.new(n+'_mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');ms=obj['material'];c=ms['baseColorSrgb'];bs.inputs['Base Color'].default_value=tuple(linear(int(c[j:j+2],16)/255)for j in(1,3,5))+(1,);bs.inputs['Roughness'].default_value=ms['roughness'];bs.inputs['Metallic'].default_value=ms['metallic'];me.materials.append(mat);multi.append(ob);scope[n]=obj
    bpy.context.view_layer.update();addedM=src.build(multi);full=src.build(allMeshes+right+rich+knit+multi);need(addedM[3]==4704 and full[3]==77840,'frozen triangle budget')
    mOverlap=[];trees=[bv(o)for o in multi]
    for i,(ob,tree) in enumerate(zip(multi,trees)):
     meta=scope[ob.name];pairs=tree.overlap(priorFull[0]);unexpected=[(x,y,priorFull[1][y])for x,y in pairs if not(ob.name.endswith('_hook')and priorFull[1][y]==meta['hostId'])];need(not unexpected,'new non-support intersection '+ob.name)
     for x,y in pairs:
      tri=ob.data.loop_triangles[x];zs=[float((ob.matrix_world@ob.data.vertices[k].co).z)for k in tri.vertices];ys=[float((ob.matrix_world@ob.data.vertices[k].co).y)for k in tri.vertices];g=propsById[meta['garment']];need(max(abs(q-5.345)for q in zs)<.022 and max(abs(q-g['railCenterWorldM'][1])for q in ys)<.022,'localized support hook only')
     for j in range(i):
      if scope[multi[j].name]['garment']!=meta['garment']:need(not tree.overlap(trees[j]),'cross garment mesh intersection')
     mOverlap.append(dict(mesh=ob.name,allowedHostPairs=len(pairs)))
    mr['meshOverlap']=mOverlap;saveM()
    for k in sorted(set(addedM[1])):need(k not in lookup,'unique new owner');lookup[k]=len(lookup)+1
    newKeys=sorted(set(addedM[1]));need(len(newKeys)==20,'20 actual new owners');newCodes=[lookup[k]for k in newKeys];clothNew=[lookup[k]for k in newKeys if k.endswith('_cloth')];clothOld=[v for k,v in priorLookup.items()if k.endswith('_cloth')];groupsObj['MULTI']=[o for o in multi if o.name.endswith('_cloth')];Mframes=[];Mmasks=[];visible={k:[]for k in newKeys if k.endswith('_cloth')};allowedRack={'fx-atelier-left1','fx-atelier-left2','fx-atelier-right1'}
    for i,v in enumerate(plan['wide']['frames']):
     dg,dc,m=dense(v,320,180);before=newMasks[i];newm=np.isin(m,newCodes);need(np.array_equal(m[~newm],before[~newm])and not np.any(m==0),'all non-new actual owner rays exact')
     intercept={k:int((before[newm]==j).sum())for k,j in priorLookup.items()if (before[newm]==j).any()}
     ok=lambda k:k in allowedRack or k=='Shell_Floor' or k.startswith('wall-atelier-') or (k.startswith('CG_ONLY_ATELIER_')and k.endswith(('_cloth','_hook','_hanger_left','_hanger_right')))
     need(all(ok(k)for k in intercept),'no unrelated native owner intercept '+str(intercept))
     oldCount=int(np.isin(before,clothOld).sum());oldRemain=int(np.isin(m,clothOld).sum());newCount=int(np.isin(m,clothNew).sum());total=oldRemain+newCount;pp=projection(('MULTI',))['MULTI'];need(pp['minEdgeMarginPx']>=1.5,'all candidate cloth within frame')
     for k in visible:visible[k].append(int((m==lookup[k]).sum()))
     Mframes.append(dict(frame=i,oldClothPixels=oldCount,oldClothRemaining=oldRemain,newClothPixels=newCount,totalClothPixels=total,oldRetention=oldRemain/oldCount,oldOwnerInterceptions=intercept,projection=pp,ownerDigest=H(m.tobytes())));Mmasks.append(m);mr.update(frames=Mframes,perNewClothPixels=visible);saveM()
    continuous2=[physical(x['pose'])for x in plan['wide']['continuous']];need(len(continuous2)==71 and all(x['passed']for x in continuous2),'all actual continuous path clear');activecheck();need(base.digest(knit)==fingerprint and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'existing garment exact')
    Mfp=base.digest(multi);np.savez_compressed(Mout/'owners.npz',baseline=np.stack(newMasks),candidate=np.stack(Mmasks),roles=np.array(sorted(lookup,key=lookup.get)))
    gates={'minNetNew250EveryFrame':all(x['totalClothPixels']-x['oldClothPixels']>=250 for x in Mframes),'medianNetNew300':float(np.median([x['totalClothPixels']-x['oldClothPixels']for x in Mframes]))>=300,'oldRetention95pctEveryFrame':all(x['oldRetention']>=.95 for x in Mframes),'all5NewClothAtLeast20PxInAFrame':all(max(a)>=20 for a in visible.values())}
    parentGates={'minTotal3456EveryFrame':all(x['totalClothPixels']>=3456 for x in Mframes),'medianTotal4032':float(np.median([x['totalClothPixels']for x in Mframes]))>=4032}
    mr.update(terminal='PASS_SAFELEFT_LOCAL_DENSITY_ACTUAL_STATIC_ONLY'if all(gates.values())else'HOLD_SAFELEFT_LOCAL_DENSITY_OR_VISIBILITY',actualBlenderGeometry=True,garments=5,meshes=20,addedTriangles=4704,totalTriangles=77840,parentDensityGates=parentGates,parentDensityTargetHOLD=True,continuousRouteAll71=True,newFingerprint=Mfp,gates=gates,maskSHA256=H((Mout/'owners.npz').read_bytes()));saveM();print('SAFELEFT_LOCAL_DENSITY_STATIC:'+json.dumps(mr,separators=(',',':')))
    need(all(gates.values()),'predeclared density/retention/individual visibility HOLD')
   except Exception as e:
    mr.update(failure=str(e));saveM();raise
''')
assert 'bpy.ops.render.render'not in s+t
exec(compile(s+t,'<multirack-density-static-only>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
