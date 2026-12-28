import ast,collections,hashlib,json,struct,sys
from pathlib import Path as P
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
root=P('/tmp/offline-cg-result-localmart-raw-industry-1255');raw=(root/'worker/offline-diagnostic.glb').read_bytes();rr=(root/'worker/receipt.json').read_bytes();canonical=P('/tmp/offline-cg-result-localmart-phase0-industry-1255/worker/canonical-source.json').read_bytes();native=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json').read_bytes()
expected=['5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b','e58c36e9e5a4ec146a794b362c3099368c031b5e8803a9a7ad124409b3242ca1','71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068','c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0']
need([H(x)for x in [raw,rr,canonical,native]]==expected,'exact source quartet')
r=json.loads(rr);doc=json.loads(native);need(r['terminal']=='LOCALMART_PHASE1_RAW_DISCOVERY_ONLY_NOT_ADMITTED'and r['sourceInventory']['files']==1255 and r['sourceInventory']['sha256']=='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','source receipt')
# Canonical source deliberately normalizes view-only state, not physical content.
c=json.loads(canonical);need(doc['updatedAt']=='2026-12-27T09:40:00.000Z'and c['updatedAt']=='1970-01-01T00:00:00.000Z','exact timestamp normalization')
need(doc['viewSettings']['exposure']==1.08 and c['viewSettings']['exposure']==1,'exact exposure normalization')
need(doc['viewSettings']['sectionBox']=={'enabled':False,'maxX':100,'maxY':20,'maxZ':100,'minX':-100,'minY':-1,'minZ':-100} and c['viewSettings']['sectionBox']=={'enabled':False,'maxX':1000,'maxY':1000,'maxZ':1000,'minX':-1000,'minY':-1000,'minZ':-1000},'exact disabled section box normalization')
cc=json.loads(native);cc['updatedAt']=c['updatedAt'];cc['viewSettings']['exposure']=c['viewSettings']['exposure'];cc['viewSettings']['sectionBox']=c['viewSettings']['sectionBox'];need(cc==c,'all other native canonical parsed fields exact')
driver=P('/tmp/render_industry_source_stills_hibiki.py').read_bytes();need(H(driver)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8','exact parser source')
ctx=dict(np=np,json=json,struct=struct,collections=collections,need=need,bounds=lambda v:[v.min(axis=0).tolist(),v.max(axis=0).tolist()],EPS=2e-5)
exec(compile(ast.Module(body=[x for x in ast.parse(driver.decode()).body if isinstance(x,ast.FunctionDef) and x.name in ('quat','localmat','owner_props','glb_raw','raw_ray')],type_ignores=[]),'source-only-raw-parser','exec'),ctx)
j,n,t,l,pts=ctx['glb_raw'](raw)
ids={x['id']for x in doc['fixtures']};need(ids=={x['id']for x in r['fixtureRows']}and len(ids)==21 and len(r['assetRoster'])==10,'exact fixture/asset roster')
fixture=[];assetMap={x['id']:x for x in r['assetRoster']}
for q in r['fixtureRows']:
 a=t[l==q['id']];bb=[a.min(axis=(0,1)).tolist(),a.max(axis=(0,1)).tolist()];mn=q['worldAabbM']['min'];mx=q['worldAabbM']['max'];expectedbb=[mn[0],-mx[2],mn[1],mx[0],-mn[2],mx[1]]
 need(max(abs(x-y)for x,y in zip(sum(bb,[]),expectedbb))<=1e-4 and len(a)==q['triangleCount'],'source fixture raw AABB / triangles '+q['id'])
 need(assetMap[q['asset']]['sha']==q['sha'],'source asset SHA')
 fixture.append({'id':q['id'],'assetSha':q['sha'],'triangles':len(a),'boundsM':bb})
# position-order antisymmetric duplicates (quantized world coords 1um); retain owner scope and counts
quant=np.rint(t*1e6).astype(np.int64);pos={};inv=collections.Counter();same=collections.Counter();deg=0
for tri,own in zip(quant,l):
 vs=[tuple(v)for v in tri]
 if len(set(vs))!=3:deg+=1;continue
 order=sorted(vs);perm=[order.index(v)for v in vs];par=sum(perm[i]>perm[k]for i in range(3)for k in range(i+1,3))%2;key=tuple(order)
 if key in pos:
  for p,old in pos[key]:
   target=inv if p!=par else same;target[tuple(sorted((old,own)))]+=1
 pos.setdefault(key,[]).append((par,own))
# unordered triangle index exact pairs by raw mesh/primitive (position duplicate is not same index duplicate)
ln=struct.unpack_from('<I',raw,12)[0];b=raw[28+ln:]
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);dim=3 if a['type']=='VEC3' else 1;stride=v.get('byteStride',dt.itemsize*dim);off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],dim),dtype=dt,buffer=b,offset=off,strides=(stride,dt.itemsize)).copy()
idx=[];localDisjoint=[];rawMeshes=collections.defaultdict(list)
for ni,row in n.items():rawMeshes[j['nodes'][ni]['mesh']].append({'node':ni,'owner':row['owner']})
for mi,m in enumerate(j['meshes']):
 for pi,p in enumerate(m['primitives']):
  if p.get('mode',4)!=4:continue
  vs=acc(p['attributes']['POSITION']);ix=acc(p['indices']).ravel() if 'indices'in p else np.arange(len(vs));ix=ix.reshape(-1,3)
  idxmap={};pmap={};pairx=[];paird=[]
  for k,tri in enumerate(ix):
   q=tuple(map(int,tri));key=tuple(sorted(q));ordr=[key.index(v)for v in q];sgn=sum(ordr[i]>ordr[v]for i in range(3)for v in range(i+1,3))%2
   for kk,oq,os in idxmap.get(key,[]):pairx.append({'triangles':[kk,k],'indices':[list(oq),list(q)],'inverse':os!=sgn})
   idxmap.setdefault(key,[]).append((k,q,sgn))
   vv=[tuple(v)for v in np.rint(vs[tri]*1e6).astype(np.int64)]
   if len(set(vv))!=3:continue
   ky=tuple(sorted(vv));ordr=[ky.index(v)for v in vv];ss=sum(ordr[i]>ordr[v]for i in range(3)for v in range(i+1,3))%2
   for kk,oq,os in pmap.get(ky,[]):
    if os!=ss:paird.append({'triangles':[kk,k],'sharedIndexCount':len(set(q)&set(oq))})
   pmap.setdefault(ky,[]).append((k,q,ss))
  if pairx:idx.append({'mesh':mi,'primitive':pi,'nodes':rawMeshes[mi],'pairs':pairx})
  if paird:localDisjoint.append({'mesh':mi,'primitive':pi,'nodes':rawMeshes[mi],'pairs':paird})
result={'terminal':'LOCALMART_CURRENT1255_RAW_INDEPENDENT_SOURCE_GEOMETRY_ONLY','sourceRawSha':H(raw),'sourceNativeSha':H(native),'canonicalSha':H(canonical),'sourceRawReceiptSha':H(rr),'physicalTriangles':len(t),'nodesWithMesh':len(n),'rawLineSegments':sum(x['lineSegments']for x in n.values()),'sourceFixtureTriangles':sum(x['triangles']for x in fixture),'fixtures':fixture,'sameFacingPositionPairs':sum(same.values()),'inverseFacingPositionPairs':sum(inv.values()),'inverseOwners':[{'ownerPair':list(k),'count':v}for k,v in inv.items()],'quantizedDegenerateTriangles':deg,'unorderedIndexDuplicatePairs':idx,'localInversePositionPairs':localDisjoint,'noNativeRendererQualityAdmission':True}
print(json.dumps(result,ensure_ascii=False,separators=(',',':')))
