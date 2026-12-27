import json,hashlib,struct,sys,math,collections,argparse,importlib.util,itertools
import bpy
from pathlib import Path
import numpy as np
ap=argparse.ArgumentParser()
for k in ['glb','raw-receipt','raw-dedup','previous-probe','base','out']:ap.add_argument('--'+k,type=Path,required=True)
a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);assert not a.out.exists();F=a.glb; R=a.raw_receipt; raw=F.read_bytes(); sha=lambda b:hashlib.sha256(b).hexdigest(); H=sha(raw); assert H=='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'
receipt=json.loads(R.read_bytes()); assert receipt['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY' and receipt['output']['fileSha']==H and receipt['nativeSha']=='6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244' and receipt['canonicalSha']=='641ed633a374cdc409e2581ef3ec1819cd9811e68464cd37e5dd1c2f96a3826d' and len(receipt['fixtureRows'])==31 and len(receipt['assetRoster'])==13 and not any(receipt[k] for k in ('rendererAdmission','videoAdmission','packageAdmission'))
assert receipt['cgEvidence']['registeredCeilingIds']==[] and receipt['cgEvidence']['includedCeilingIds']==[] and len(receipt['cgEvidence']['removedPlanningRows'])==11
assert raw[:4]==b'glTF' and struct.unpack_from('<II',raw,4)==(2,len(raw))
l,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a; j=json.loads(raw[20:20+l]);bl,bt=struct.unpack_from('<II',raw,20+l);assert bt==0x004e4942;buf=memoryview(raw)[28+l:28+l+bl]
assert len(j['buffers'])==1 and not j.get('animations') and not j.get('skins')
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert 'sparse' not in a and v.get('buffer',0)==0 and not a.get('normalized',False)
 n={'SCALAR':1,'VEC3':3}[a['type']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',n*dt.itemsize)
 return np.ndarray((a['count'],n),dtype=dt,buffer=buf,offset=off,strides=(stride,dt.itemsize)).copy()
def mat(n):
 if 'matrix' in n:return np.asarray(n['matrix'],float).reshape((4,4),order='F')
 x,y,z,w=n.get('rotation',[0,0,0,1]);m=np.eye(4);m[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);return m
target='fixture-fictional-cafe-service-redesign-bl005-reference'; groups=[];line_count=0;line_segments=0;visited=set(); target_nodes=[]
def visit(i,parent,props):
 global line_count,line_segments
 assert i not in visited;visited.add(i);n=j['nodes'][i];w=parent@mat(n);extras=n.get('extras',{});props={**props,**{k:v for k,v in extras.items() if k in ['selectableType','selectableId','facadeRole','sourceOpeningId','sourceWallId','importedAssetVerifiedSha256']}}
 if extras.get('selectableId')==target and extras.get('importedAssetVerifiedSha256'):target_nodes.append((i,extras))
 for k,p in enumerate(j['meshes'][n['mesh']]['primitives'] if 'mesh' in n else []):
  mode=p.get('mode',4)
  if mode==1:line_count+=1;line_segments+=(j['accessors'][p['indices']]['count'] if 'indices' in p else j['accessors'][p['attributes']['POSITION']]['count'])//2;continue
  assert mode==4 and not p.get('targets') and not p.get('extensions')
  a=acc(p['attributes']['POSITION']).astype(float);a=a@w[:3,:3].T+w[:3,3];idx=acc(p['indices']).reshape(-1).astype(int) if 'indices'in p else np.arange(len(a)); assert len(idx)%3==0
  t=a[idx.reshape(-1,3)];g={'node':i,'name':n.get('name',f'node-{i}'),'role':props.get('selectableType',props.get('facadeRole','unclassified')),'sourceId':props.get('selectableId',props.get('sourceOpeningId',props.get('sourceWallId'))),'material':j['materials'][p['material']].get('name','') if 'material' in p else '', 'tris':t}
  g['indices']=idx.reshape(-1,3);g['primitive']=k;g['lo']=t.min((0,1));g['hi']=t.max((0,1));g['v0']=t[:,0];g['e1']=t[:,1]-t[:,0];g['e2']=t[:,2]-t[:,0];groups.append(g)
 for c in n.get('children',[]):visit(c,w,props)
for i in j['scenes'][j.get('scene',0)]['nodes']:visit(i,np.eye(4),{})
assert len(target_nodes)==1;tex=target_nodes[0][1];assert tex['importedAssetVerifiedSha256']=='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2' and tex['importedAssetRotationMilliDegrees']==0 and tex['importedAssetFrontCorrectionMilliDegrees']==180000 and tex['importedAssetStaffWorktopElevationMm']==900 and tex['importedAssetCustomerSmalltopElevationMm']==1100


# A qualified separate metric, never a replacement of earlier exact quantized hash HOLD.
# 0.001 mm absolute Euclidean error PER vertex, preserving triangle multiplicity and role.
TOL=1e-6;TOL2=TOL*TOL
DEDUP='3334ec02a0fbbbb6e66d3e493d6c3d802820c55dcf5653ff6d32b92eab3a88a6'
PRIOR='bcd03af54ed47d1675869b4947c115ff4d72d6b8e04e7f64ea7f46d08cbe64fb'
BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
IMPORT_FP='61846c945ec95bac3c77aa51f75034092d9007472aedec9801c9b172b6c8a4a5'
def pin(p,h):
 b=p.read_bytes();assert sha(b)==h,(p,sha(b));return b
dedup=json.loads(pin(a.raw_dedup,DEDUP));prev=json.loads(pin(a.previous_probe,PRIOR))
assert prev['terminal']=='HOLD_IMPORT_GEOMETRY_PROBE_MEASURED' and prev['actualTriangles']==187034 and prev['importedFingerprint']==IMPORT_FP and not prev['gates']['allRoleUnorderedSurfaceDigestsExact001mm'] and all(v for k,v in prev['gates'].items() if k!='allRoleUnorderedSurfaceDigestsExact001mm')
assert dedup['rawTriangles']==187098 and dedup['predictedDedupTriangles']==187034 and len(dedup['duplicates'])==16 and dedup['duplicateFaceCount']==64 and all(not q['sameCyclicWinding'] for d in dedup['duplicates'] for q in d['duplicates'])
raw_roles=collections.defaultdict(list);raw_known=collections.defaultdict(list);raw_origin=collections.defaultdict(list)
for g in groups:
 idx=g['indices'];sortidx=np.sort(idx,axis=1);uniq,keep,ct=np.unique(sortidx,axis=0,return_index=True,return_counts=True);order=np.argsort(keep);keep=keep[order];ct=ct[order];assert all(ct<=2)
 t=g['tris'][keep][:,:,[0,2,1]].copy();t[:,:,1]*=-1;k=g['role']+'|'+str(g['sourceId']);raw_roles[k].append(t);raw_known[k].append(ct>1)
 raw_origin[k].extend((g['node'],g['primitive'],int(i)) for i in keep)
raw_roles={k:np.concatenate(v) for k,v in raw_roles.items()};raw_known={k:np.concatenate(v) for k,v in raw_known.items()}
assert set(raw_roles)==set(dedup['expectedRoles']) and sum(len(x) for x in raw_roles.values())==187034 and sum(int(x.sum()) for x in raw_known.values())==64
assert all(len(v)==dedup['expectedRoles'][k]['expectedDedupTriangles'] for k,v in raw_roles.items())
assert bpy.app.version_string=='4.3.2';pin(a.base,BASE);spec=importlib.util.spec_from_file_location('reviewed_bvh',a.base);base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(F));bpy.context.view_layer.update();imported=list(bpy.context.scene.objects);mesh=[o for o in imported if o.type=='MESH']
assert not any(o.type in ('LIGHT','CAMERA') for o in imported) and all(not o.hide_render for o in mesh)
actual_roles=collections.defaultdict(list);actual_origin=collections.defaultdict(list);ids=set();lines=[]
for o in mesh:
 role=base.object_role(o);k=role['role']+'|'+str(role['sourceId']);o.data.calc_loop_triangles();n=len(o.data.loop_triangles)
 if role['sourceProps'].get('importedAssetVerifiedSha256'):ids.add(role['sourceId'])
 if not n:lines.append((o.name,len(o.data.edges)));continue
 verts=np.array([tuple(o.matrix_world@v.co) for v in o.data.vertices],dtype=float)
 idx=np.array([tuple(t.vertices) for t in o.data.loop_triangles],dtype=int)
 actual_roles[k].append(verts[idx]);actual_origin[k].extend((o.name,i) for i in range(n))
actual_roles={k:np.concatenate(v) for k,v in actual_roles.items()}
assert ids=={x['id'] for x in receipt['fixtureRows']} and len(lines)==3 and sum(x[1] for x in lines)==36
fp=base.digest(imported);assert fp==IMPORT_FP,'imported geometry/material fingerprint differs from previous measured HOLD'
PERMS=list(itertools.permutations(range(3)));EVEN=[sum(p[i]>p[j] for i in range(3) for j in range(i+1,3))%2==0 for p in PERMS];NEIGHBORS=list(itertools.product((-1,0,1),repeat=3))
def compare(k,A,B,known):
 # A expected ordered raw triangle vertices, B actual ordered imported vertices. Every edge in
 # bipartite graph independently checks all 6 vertex permutations and max Euclidean distance.
 # No nearest-only heuristic, no merging geometry; augmenting-path complete matching.
 out={'role':k,'expected':len(A),'actual':len(B),'maxAllowedVertexDistanceM':TOL}
 if len(A)!=len(B):return {**out,'matched':0,'unmatchedExpected':len(A),'unmatchedActual':len(B),'reason':'count-mismatch','pass':False}
 centA=np.mean(A,axis=1);centB=np.mean(B,axis=1);bins=collections.defaultdict(list)
 for i,v in enumerate(np.floor(centA/TOL).astype(np.int64)):bins[tuple(v)].append(i)
 adj=[];amb=0;missing=0
 for bi,v in enumerate(np.floor(centB/TOL).astype(np.int64)):
  cand=[]
  for dx,dy,dz in NEIGHBORS:
   for ai in bins.get((int(v[0])+dx,int(v[1])+dy,int(v[2])+dz),()):
    # Euclidean distances between all vertex pairs; exact one-to-one permutation.
    d=A[ai][:,None,:]-B[bi][None,:,:];m=np.sum(d*d,axis=2)
    opts=[]
    for p,even in zip(PERMS,EVEN):
     e=max(m[0,p[0]],m[1,p[1]],m[2,p[2]])
     if e<=TOL2:opts.append((float(e),not even,p))
    if opts:
     e,rev,perm=min(opts);cand.append((ai,e,rev,perm))
  cand.sort(key=lambda x:(x[1],x[2],x[0],x[3]))
  adj.append(cand);amb+=len(cand)>1;missing+=not cand
 matchB=[-1]*len(B);matchA=[-1]*len(A)
 # Initial deterministic greedy then augment from all unmatched. BFS finds augmenting path
 # of arbitrary length; repeating until no progress gives maximum matching.
 for bi,c in enumerate(adj):
  for ai,*_ in c:
   if matchA[ai]<0:matchA[ai]=bi;matchB[bi]=ai;break
 aug=0
 def augment(start):
  q=collections.deque([start]);parents={start:None};seen=set()
  while q:
   bi=q.popleft()
   for ai,*_ in adj[bi]:
    if ai in seen:continue
    seen.add(ai);owner=matchA[ai]
    if owner<0:
     while True:
      old=matchB[bi];matchB[bi]=ai;matchA[ai]=bi
      if old<0:return True
      ai=old;bi=parents[bi]
    elif owner not in parents:parents[owner]=bi;q.append(owner)
  return False
 while True:
  changed=0
  for bi in range(len(B)):
   if matchB[bi]<0 and augment(bi):changed+=1;aug+=1
  if not changed:break
 matched=sum(i>=0 for i in matchB);badA=[i for i,k in enumerate(matchA) if k<0];badB=[i for i,k in enumerate(matchB) if k<0];maxerr=0.;worst=None;orient=collections.Counter();unexpected=[];assignment=hashlib.sha256()
 for bi,ai in enumerate(matchB):
  if ai<0:continue
  item=next(x for x in adj[bi] if x[0]==ai);_,e,rev,perm=item;err=math.sqrt(e);assignment.update(struct.pack('<IId?BBB',bi,ai,err,rev,*perm))
  if err>maxerr:maxerr=err;worst={'actualIndex':bi,'rawIndex':ai,'actualObjectTriangle':actual_origin[k][bi],'rawNodePrimitiveTriangle':raw_origin[k][ai],'maxVertexErrorM':err,'vertexPermutation':perm}
  if rev:
   orient['reversedKnownOppositeDuplicateRepresentative' if known[ai] else 'reversedOther']+=1
   if not known[ai] and len(unexpected)<20:unexpected.append({'actual':actual_origin[k][bi],'raw':raw_origin[k][ai]})
  else:orient['sameOrientation']+=1
 return {**out,'matched':matched,'unmatchedExpected':len(badA),'unmatchedActual':len(badB),'unmatchedExamplesExpected':[raw_origin[k][i] for i in badA[:20]],'unmatchedExamplesActual':[actual_origin[k][i] for i in badB[:20]],'actualWithMultipleCandidateFaces':amb,'actualWithNoCandidateFace':missing,'augmentingPathCount':aug,'maxVertexEuclideanErrorM':maxerr,'worstMatch':worst,'assignmentSha256':assignment.hexdigest(),'orientation':dict(orient),'unexpectedReversedExamples':unexpected,'pass':matched==len(A)==len(B) and maxerr<=TOL}
results=[]
for k in sorted(set(raw_roles)|set(actual_roles)):
 A=raw_roles.get(k);B=actual_roles.get(k)
 if A is None or B is None:results.append({'role':k,'expected':len(A) if A is not None else 0,'actual':len(B) if B is not None else 0,'pass':False,'reason':'missing-role'})
 else:results.append(compare(k,A,B,raw_known[k]))
targetrow=next(x for x in results if x['role']=='fixture|'+target)
unexpected=sum(x.get('orientation',{}).get('reversedOther',0) for x in results)
gates={'roleKeysExact':set(raw_roles)==set(actual_roles),'allRoleBijectionsWithin0001mm':all(x['pass'] for x in results),'allCountsExact':sum(x['expected'] for x in results)==sum(x['actual'] for x in results)==187034,'checkoutExactTargetBijection':targetrow['pass'] and targetrow['matched']==1832,'noUnexpectedReversedOrientation':unexpected==0,'sourceFingerprintExactPreviousImport':base.digest(imported)==IMPORT_FP,'sourceGlbByteExact':sha(F.read_bytes())==H}
out={'terminal':'BLENDER_IMPORT_BIJECTIVE_SURFACE_REFERENCE_PASS_ONLY' if all(gates.values()) else 'HOLD_IMPORT_BIJECTIVE_SURFACE_REFERENCE','scope':'separate raw exact index-dedup vs actual imported surface multiset one-to-one per triangle/vertex max Euclidean tolerance0.001mm; orientation comparison separately; no materials/normals/visual/renderer/video/app parity','glbSha':H,'rawReceiptSha':sha(R.read_bytes()),'rawDedupSha':DEDUP,'previousQuantizationHOLD':PRIOR,'sourceImportedFingerprint':fp,'rawTriangleCount':187098,'expectedDedupTriangles':187034,'actualTriangles':sum(len(v) for v in actual_roles.values()),'roleCount':len(results),'gates':gates,'totalMatched':sum(x.get('matched',0) for x in results),'maxVertexErrorM':max(x.get('maxVertexEuclideanErrorM',0) for x in results),'unexpectedReversedOrientationCount':unexpected,'knownOppositeDuplicateRepresentativeReversedCount':sum(x.get('orientation',{}).get('reversedKnownOppositeDuplicateRepresentative',0) for x in results),'comparison':results,'limitations':['raw exact64 reverse-winding duplicate faces removed under witnessed importer count; normal/radiance consequences not determined','all vertex correspondence per triangle only, not material/UV/normal or physical operation','previous strict quantized hash HOLD preserved, not relabeled'],'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
a.out.write_text(json.dumps(out,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
print(json.dumps({k:out[k] for k in ('terminal','gates','actualTriangles','totalMatched','maxVertexErrorM','unexpectedReversedOrientationCount','knownOppositeDuplicateRepresentativeReversedCount')},ensure_ascii=False))
raise SystemExit(0 if all(gates.values()) else 2)
