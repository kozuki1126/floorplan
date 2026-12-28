"""Independent exact fixture triangles/pose and architecture signature, historical browser vs fresh offline current1255 discovery. No render admission."""
import pathlib,hashlib,json,sys,importlib.util,numpy as np,collections
P=pathlib.Path(__file__).resolve().parent
V=pathlib.Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/MUGI-xfx-public-prereg/rawB/verify.py')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
# exact previously reviewed historical helper (pure geometry primitives; no historical app pins applied)
assert H(V)=='f572729295545a0960d2bbe54b28a0f58dff3e8d96c711e815680b6199e01bc3'
spec=importlib.util.spec_from_file_location('historical_raw_helper',V);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
old=pathlib.Path('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb')
new=pathlib.Path('/tmp/offline-cg-result-mugi-current1255-v1/worker/offline-diagnostic.glb')
receipt=new.parent.parent/'supervisor.json'
out=pathlib.Path('/tmp/mugi-current1255-independent-raw-compare-v1.json')
assert not out.exists()
assert H(old)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
r=json.loads(receipt.read_text())
assert r['terminal']=='MUGI_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and r['outputSha']==H(new) and not r['rendererAdmission']
def rows(path):
 j,b=v.read(path);walk=list(v.walk(j,v.scene_roots(j)))
 roots={n['extras']['selectableId']:(i,n,m)for i,n,m,_ in walk if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
 assert len(roots)==29
 owner_by_i={r[0]:k for k,r in roots.items()}
 fixtures={}
 for key,(i,n,m) in roots.items():
  t,materials,count=v.tris(j,b,[i],m@np.linalg.inv(v.matrix(n)));fixtures[key]=(t,materials,count,n['extras'],m)
 architecture={}
 for i,n,m,parents in walk:
  if 'mesh' not in n or any(x in owner_by_i for x in parents+(i,)):continue
  # Includes line decoration if present; raw primitive semantics explicitly distinguished.
  mesh=j['meshes'][n['mesh']];key=(n.get('name',''),json.dumps(n.get('extras',{}),sort_keys=True),tuple(q.get('mode',4)for q in mesh['primitives']))
  assert key not in architecture,('ambiguous architecture ownership',key)
  if all(q.get('mode',4)==4 for q in mesh['primitives']):
   t,materials,count=v.tris(j,b,[i],m@np.linalg.inv(v.matrix(n)));architecture[key]={'triangles':v.sig(t),'materials':materials,'count':count}
  else:
   # Exact decoded source line topology coordinates, no coercion to triangles.
   lines=[]
   for q in mesh['primitives']:
    pts=v.trans(v.accessor(j,b,q['attributes']['POSITION']).astype(float),m);idx=v.accessor(j,b,q['indices']).ravel() if 'indices'in q else np.arange(len(pts));lines.append([q.get('mode',4),np.rint(pts[idx]*1e5).astype(int).tolist()])
   architecture[key]={'lines':lines}
 return fixtures,architecture
result={'terminal':'HOLD_MUGI_CURRENT1255_INDEPENDENT_RAW_COMPARISON','historicalSHA':H(old),'currentSHA':H(new),'scope':'fixture actual world geometry + source materials factors and architecture triangle/line signatures; texture image binary equivalence and Blender admission NOT claimed','rows':[],'rendererAdmission':False,'videoAdmission':False}
try:
 A,aa=rows(old);B,bb=rows(new);assert set(A)==set(B),'fixture owner roster'
 for key in sorted(A):
  a,am,ac,ae,ap=A[key];b,bm,bc,be,bp=B[key]
  assert len(a)==len(b) and ac==bc and np.max(abs(ap-bp))<=1e-6,('fixture count/pose',key)
  proof=v.exact_triangles_with_tolerance(a,b)
  assert collections.Counter(map(lambda x:json.dumps(x,sort_keys=True),am))==collections.Counter(map(lambda x:json.dumps(x,sort_keys=True),bm)),('fixture material factors',key)
  assert ae==be,('fixture source metadata',key)
  result['rows'].append({'id':key,'triangles':len(a),'proof':proof})
 result['architectureOldCount']=len(aa);result['architectureCurrentCount']=len(bb)
 assert set(aa)==set(bb),('architecture node/role roster changed',len(set(aa)-set(bb)),len(set(bb)-set(aa)))
 bad=[key[0] for key in aa if aa[key]!=bb[key]]
 result['architectureDifferentNodes']=bad;assert not bad,('architecture geometry/material factors changed',bad)
 result['terminal']='PASS_MUGI_CURRENT1255_INDEPENDENT_FIXTURE_ARCHITECTURE_ONLY'
except Exception as ex:result['error']=str(ex)
finally:out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(result['terminal']);sys.exit(0 if result['terminal'].startswith('PASS')else 2)
