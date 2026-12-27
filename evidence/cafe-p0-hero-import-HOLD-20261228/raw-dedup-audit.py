import json,hashlib,struct,sys,math,collections
from pathlib import Path
import numpy as np
F=Path(sys.argv[1]); R=Path(sys.argv[2]); raw=F.read_bytes(); sha=lambda b:hashlib.sha256(b).hexdigest(); H=sha(raw); assert H=='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'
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

def quant_hash(tris):
 # 0.01mm (=1e-5m) world-coordinate integer quantization, signed int64 LE.
 # Coordinate collision within this resolution is explicitly not bitwise geometry/normal equality.
 a=np.rint(tris*1e5).astype('<i8')
 order=np.lexsort((a[:,:,2],a[:,:,1],a[:,:,0]),axis=1)
 a=np.take_along_axis(a,order[:,:,None],axis=1).reshape((-1,9));order=np.lexsort(tuple(a[:,i] for i in range(8,-1,-1)))
 return sha(a[order].astype('<i8',copy=False).tobytes())
def rolekey(g):return g['role']+'|'+str(g['sourceId'])
roletris=collections.defaultdict(list);rawcounts=collections.Counter();dups=[];modes=collections.Counter()
for g in groups:
 idx=g['indices'];sortedidx=np.sort(idx,axis=1);_,keep,inv=np.unique(sortedidx,axis=0,return_index=True,return_inverse=True);keep=np.sort(keep);drop=np.setdiff1d(np.arange(len(idx)),keep)
 if len(drop):
  # match each removed face with retained exact index identity; report oriented triple parity but do not certify normals.
  retained={tuple(sortedidx[k]):int(k) for k in keep}
  rows=[]
  for i in drop:
   k=retained[tuple(sortedidx[i])];a=idx[k].tolist();b=idx[i].tolist();same=any(b==a[s:]+a[:s] for s in range(3))
   rows.append({'removedTriangleIndex':int(i),'retainedTriangleIndex':k,'removedIndices':b,'retainedIndices':a,'sameCyclicWinding':same,'positionsEqualAsUnorientedTriangle':bool(np.array_equal(np.sort(g['tris'][i],axis=0),np.sort(g['tris'][k],axis=0)))})
  dups.append({'node':g['node'],'name':g['name'],'role':g['role'],'sourceId':g['sourceId'],'primitive':g['primitive'],'triangleCount':len(idx),'duplicateCount':len(drop),'duplicates':rows})
 # exact triangle source positions before conversion; glTF y-up -> Blender world [x,-z,y]
 t=g['tris'][keep][:,:,[0,2,1]].copy();t[:,:,1]*=-1
 roletris[rolekey(g)].append(t);rawcounts[rolekey(g)]+=len(idx)
expected={}
for k,t in sorted(roletris.items()):
 a=np.concatenate(t,axis=0);expected[k]={'rawTriangles':rawcounts[k],'expectedDedupTriangles':len(a),'duplicatesRemoved':rawcounts[k]-len(a),'worldBoundsM':[a.min((0,1)).tolist(),a.max((0,1)).tolist()],'unorderedSurfaceDigestQuantized001mm':quant_hash(a)}
assert sum(x['rawTriangles'] for x in expected.values())==187098 and sum(x['duplicatesRemoved'] for x in expected.values())==64 and len(dups)==16 and all('chair' in d['name'].lower() or d['sourceId'].split('-')[-1] in ('c0n','c0s','c1n','c1s') for d in dups)
result={'scope':'raw GLB predicted importer duplicate index face removal; no Blender actual result; source unchanged','glbSha':H,'receiptSha':sha(R.read_bytes()),'rawTriangles':187098,'predictedDedupTriangles':187034,'duplicateFaceCount':64,'duplicates':dups,'linePrimitivesNoSurface':line_count,'lineSegmentsNoSurface':line_segments,'expectedRoles':expected,'quantizationM':1e-5,'digestScope':'unordered triangle vertices within 0.01mm quantization, not normals/winding/material/radiance; all duplicate raw index groups explicit','checkout':expected['fixture|'+target],'sourceIdRoleCount':len(expected)}
print(json.dumps(result,ensure_ascii=False,indent=2))
