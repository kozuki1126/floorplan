from pathlib import Path
import hashlib,json,struct,collections
import numpy as np
p=Path('/tmp/shiori-1255-A-raw/offline-diagnostic.glb');b=p.read_bytes();assert hashlib.sha256(b).hexdigest()=='490f2e51d8baba49d4bc35397fa97b86ebbc8a6c143481dff94bb4324d021176';n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);bin=memoryview(b)[28+n:]
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];typ={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];sz=np.dtype(typ).itemsize;off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],k),dtype=typ,buffer=bin,offset=off,strides=(v.get('byteStride',sz*k),sz)).copy()
faces=collections.defaultdict(list);rows=[]
for mi,ns in [(852,[949,956]),(853,[950,957])]:
 p=j['meshes'][mi]['primitives'][0];assert all(j['nodes'][i]['mesh']==mi for i in ns);positions=arr(p['attributes']['POSITION']);ix=arr(p['indices']).reshape(-1).astype(int);groups=collections.Counter(tuple(sorted(map(int,t))) for t in ix.reshape(-1,3));assert not any(v>1 for v in groups.values());assert set(p['attributes'])=={'POSITION','NORMAL'}
 rows.append({'mesh':mi,'nodes':ns,'material':p['material'],'doubleSided':j['materials'][p['material']]['doubleSided'],'triangles':len(ix)//3,'duplicateUnorderedIndexTriples':0})
 for ti,inds in enumerate(ix.reshape(-1,3)):
  v=np.rint(positions[inds]*1e6).astype(np.int64);vs=[tuple(map(int,x)) for x in v];ss=sorted(vs)
  if len(set(vs))!=3:continue
  o=[ss.index(x) for x in vs];sign=(-1 if sum(o[a]>o[c] for a,c in [(0,1),(0,2),(1,2)])%2 else 1)
  faces[tuple(ss)].append({'mesh':mi,'triangleIndex':ti,'indices':list(map(int,inds)),'sign':sign})
opp=[]
for k,items in faces.items():
 for a in items:
  for d in items:
   if a['sign']==1 and d['sign']==-1:
    sameMesh=a['mesh']==d['mesh'];shared=len(set(a['indices'])&set(d['indices'])) if sameMesh else None
    opp.append({'verticesMicrometre':k,'positive':a,'negative':d,'sameMesh':sameMesh,'sharedVertexIndices':shared})
assert len(opp)==16 and sum(x['sameMesh'] for x in opp)==8 and all(x['sharedVertexIndices']==0 for x in opp if x['sameMesh'])
print(json.dumps({'terminal':'SHIORI_INVERSE_FACES_ALREADY_DISJOINT_INDEX_TOPOLOGY','rawSha256':hashlib.sha256(b).hexdigest(),'quantizationMicrometre':1,'meshRows':rows,'pairsPerStockInstance':16,'withinMeshDistinctVertexIndexPairs':8,'crossMeshPairs':8,'instances':2,'expandedInversePairs':32,'sameIndexDuplicatePairs':0,'pairs':opp,'implication':'YORU disconnect-index adapter not warranted: within-mesh pairs already disjoint, cross-mesh pairs separate. Actual Blender static import strict count/attribute/owner audit first; no derivative before observed loss.'},indent=2))
