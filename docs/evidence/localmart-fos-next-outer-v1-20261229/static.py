"""Root-only actual source static visibility/support of seven previously bare outer packages. No render."""
from pathlib import Path
import hashlib,sys,shutil
P=Path;L=P('/tmp/localmart-fos-outer-link-v1');R=L/'full-scene-e5c.py';raw=R.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='41f4014509bf1e534a6a8947476f443bf5e92697'
mem=int(next(a.split()[1]for a in P('/proc/meminfo').read_text().splitlines()if a.startswith('MemAvailable:')));assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'pre-import budget'
assert '--root-authorized-preflight'in sys.argv and '--root-authorized-render96'not in sys.argv
s=raw.decode();assert s.count('if a.root_authorized_render96:')==1;s=s[:s.index('if a.root_authorized_render96:')]
s+=r'''
# E5C prior scene exact, new experiment is independent of original reference image.
P0=D/'actual-preflight'/'receipt.json';assert sha(P0)=='7534db8e09d2b3398c4b72f099683e98188ca3b64aa1c29237a24d5853d53eb3'
assert json.loads(P0.read_bytes())==result,'exact earlier full-scene preflight source/actors/masks rerun'
(O/'prior-e5c-reference.json').write_bytes((O/'receipt.json').read_bytes())
N=Path('/tmp/localmart-fos-next-outer-v1');J=N/'joint-source.json';bb=J.read_bytes();assert hashlib.sha1(b'blob '+str(len(bb)).encode()+b'\0'+bb).hexdigest()=='1ba08d79ceb48ff0c4ae7640e3f80af773ff88d7'
joint=json.loads(bb);assert joint['terminal']=='PASS_SOURCE_ONLY_SEVEN_CURATED_ADJACENT_OUTER_PROPS' and joint['newProps']==7 and joint['addedTriangles']==1972 and joint['totalTriangles']==110778
qOwner=joint['selectedOwner'];assert qOwner=='fx-mart-gondola1-2';current=tc;origSig=frozen_mesh_signature(src);innerSig=frozen_mesh_signature(old);outerSig=frozen_mesh_signature(new)
c0={'terminal':'HOLD_E5C_ADJACENT_OUTER_SEVEN_ACTUAL_STATIC','actualRender':False,'sourceRawSHA':sha(G),'priorSourceSignature':origSig,'priorInnerSignature':innerSig,'priorOuterSignature':outerSig,'sourceRecipeSHA':sha(J),'priorTriangles':108806,'newProps':7,'actualGeometryGenerated':False,'nativeMutation':False,'registeredInventoryMutation':False,'stockContribution':0,'priceContribution':0,'physicalSupportAdmission':False,'wholeQualityAdmission':False,'actualRouteAdmission':False}
def saveC():(O/'candidate-static.json').write_text(json.dumps(c0,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
saveC()
try:
 more=[];lay2=bpy.data.collections.new('CG_ONLY_ADJACENT_OUTER_SEVEN_NOT_STOCK');s.collection.children.link(lay2);sel={q['id']:q for q in joint['selected']}
 for q in joint['selected']:
  assert q['sourceTemplateOwner']==qOwner and q['id']not in {o.name for o in old+new};t=q['template'];k,mc=t['archetype'],t['material'];key=(k,mc)
  if key not in mesh_cache:
   vv,ff,mm=build(k,pm['geometryTypes'][k]['sizeMm']);m=bpy.data.meshes.new('CG_ONLY_'+k+'_'+mc);m.from_pydata(vv,[],ff);m.update();m.calc_loop_triangles();assert not m.validate(verbose=True)
   for slot in range(max(mm)+1):m.materials.append(mat(k,mc,slot))
   for f,idx in zip(m.polygons,mm):
    f.material_index=idx
    if k=='bottle'and len(f.vertices)==4:f.use_smooth=True
   mesh_cache[key]=m
  ob=bpy.data.objects.new(q['id'],mesh_cache[key]);lay2.objects.link(ob);ob['cgOnly']=True;ob['sourceReferenceOwner']=qOwner;ob['physicalSupportAdmission']=False;pose(ob,qOwner,t['centerLocalMm']);more.append(ob)
 bpy.context.view_layer.update();tm=bt(more,{o:o.name for o in more});tAll=bt(src+old+new+more,{**owners,**{o:o.name for o in old+new+more}})
 assert tm[3]==1972 and tAll[3]==110778 and len(more)==7
 for o in more:
  v=np.asarray([o.matrix_world@q.co for q in o.data.vertices]);assert np.max(abs(np.r_[v.min(0),v.max(0)]-sel[o.name]['worldAabbM']))<=2e-5
 pairs=current[0].overlap(tm[0]);bad=[(current[1][i],current[2][i],tm[1][k])for i,k in pairs if current[1][i]!=qOwner or current[2][i].split('.')[0]!='deck'];assert not bad,bad
 inter=[]
 for i,o in enumerate(more):
  q=bt([o],{o:o.name})
  for prev in more[:i]:assert not q[0].overlap(bt([prev],{prev:prev.name})[0]),'cross prop BVH overlap'
  for w in sel[o.name]['sourceSupportLocalM']:
   v=Vector(world(qOwner,[w['contactM']])[0]);h=hit(ts,v+Vector((0,0,.001)),Vector((0,0,-1)),.003);g=hit(q,v-Vector((0,0,.001)),Vector((0,0,1)),.003)
   assert h and g and h[0]==qOwner and h[1].split('.')[0]=='deck' and (h[2]-v).length<=2e-5 and (g[2]-v).length<=2e-5
   inter.append({'id':o.name,'point':list(v),'sourceOwner':h[0],'sourceRole':h[1],'sourceDistance':h[3],'propBottomDistance':g[3]})
 assert len(inter)==35;c0.update(actualGeometryGenerated=True,addedTriangles=1972,totalTriangles=110778,support35=inter,unexpectedOverlap=0,oldDeckContactPairs=len(pairs));saveC()
 # Exact joint source witnesses rechecked using actual Blender triangles.
 for w in joint['jointWitnesses']:
  x,y=w['pixel'];di=d(x*2/640-1,1-y*2/360);b=hit(current,eye,di);h=hit(tAll,eye,di)
  assert b and h and b[0]==w['baseline'][0]and h[0]==w['candidate'][0] and abs(b[3]-w['baseline'][1])<2e-5 and abs(h[3]-w['candidate'][1])<2e-5
 # Dense actual owner grid all 640*360 pixels, fixed exact existing camera, no unknown mutation.
 roles=sorted(set(current[1]+tAll[1]));code={k:i+1 for i,k in enumerate(roles)};addCodes=[code[q['id']]for q in joint['selected']]
 def dense(tree):
  m=np.zeros((360,640),np.uint16)
  for y in range(360):
   for x in range(640):
    h=hit(tree,eye,d((x+.5)*2/640-1,1-(y+.5)*2/360))
    if h:m[y,x]=code[h[0]]
  return m
 mA=dense(current);mB=dense(tAll);changed=np.isin(mB,addCodes);assert np.array_equal(mA[~changed],mB[~changed]),'all non-new owners exact'
 intercept={k:int((mA[changed]==v).sum())for k,v in code.items()if (mA[changed]==v).any()};own={q['id']:int((mB==code[q['id']]).sum())for q in joint['selected']}
 # Preserve outputs even if the strict original-host-only admission fails.
 np.savez_compressed(O/'owners640.npz',baseline=mA,candidate=mB,roles=np.array(roles))
 gates={'everyNewPixelReplacesSameHost':set(intercept)=={qOwner}and not np.any(changed&(mA==0)),'targetPixelsMin1500':int(changed.sum())>=1500,'eachSevenMin100Px':all(v>=100 for v in own.values())}
 assert frozen_mesh_signature(src)==origSig and frozen_mesh_signature(old)==innerSig and frozen_mesh_signature(new)==outerSig
 assert len(bpy.data.images)==result['existingImages'] and len([o for o in s.objects if o.type=='LIGHT'])==15
 c0.update(terminal='PASS_E5C_ADJACENT_OUTER_SEVEN_ACTUAL_STATIC_ONLY'if all(gates.values())else'HOLD_E5C_ADJACENT_OUTER_SEVEN_LOCAL_OWNER_GATES',jointSourceWitnessesActualExact=len(joint['jointWitnesses']),actualOwnerGates=gates,targetPixels=int(changed.sum()),targetOwnerInterceptions=intercept,newPropOwnerPixels=own,maskSHA256=sha(O/'owners640.npz'),newMeshSignature=frozen_mesh_signature(more),sourceImagesUnchanged=True,actualRender=False);saveC();print('ADJACENT_OUTER_SEVEN_STATIC',json.dumps(c0,separators=(',',':')),flush=True)
 assert all(gates.values()),'strict local owner gate HOLD'
except Exception as ex:
 c0.update(failure=str(ex));saveC();raise
'''
assert 'bpy.ops.render.render'not in s
exec(compile(s,'<localmart-next-outer-static>','exec'),{'__name__':'__main__','__file__':str(R)})
