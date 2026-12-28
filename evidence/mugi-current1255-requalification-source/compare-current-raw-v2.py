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
out=pathlib.Path('/tmp/mugi-current1255-independent-raw-compare-v2.json')
assert not out.exists()
assert H(out.with_name('mugi-current1255-independent-raw-compare-v1.json'))=='414dd9eddcf74c9249b76c1760893caf971d3002a620bfaf5bdb63f5a8e6a9b9'
assert H(old)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
r=json.loads(receipt.read_text())
assert r['terminal']=='MUGI_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and r['outputSha']==H(new) and not r['rendererAdmission']
def rows(path):
 j,b=v.read(path);walk=list(v.walk(j,v.scene_roots(j)));ids=[i for i,*_ in walk];assert len(set(ids))==len(ids),'unique scene tree'
 roots={n['extras']['selectableId']:(i,n,m)for i,n,m,_ in walk if n.get('extras',{}).get('importedAssetTransformAuditVersion')=='imported-fixture-transform-v1'}
 assert len(roots)==29
 owner_by_i={r[0]:k for k,r in roots.items()}
 fixtures={}
 for key,(i,n,m) in roots.items():
  t,materials,count=v.tris(j,b,[i],m@np.linalg.inv(v.matrix(n)));fixtures[key]=(t,materials,count,n['extras'],m)
 paths={}
 def visit(i,parents,slots):
  assert i not in paths,'unique scene path';paths[i]=tuple(slots)
  for k,ch in enumerate(j['nodes'][i].get('children',[])):visit(ch,parents+(i,),slots+(k,))
 for k,i in enumerate(v.scene_roots(j)):visit(i,(),(k,))
 architecture={};anon=[]
 rolekeys=('levelId','selectableType','selectableId','exteriorOpeningElementId','sourceOpeningId','sourceWallId','facadeElementId','facadeRole')
 for i,n,m,parents in walk:
  if 'mesh' not in n or any(x in owner_by_i for x in parents+(i,)):continue
  # Exact structural child-slot path; retain full leaf name/extras, all ancestor source roles/names.
  # Anonymous polygons in source opening groups distinguished by child ordinal. No guessed ownership.
  key=paths[i];assert key not in architecture and not n.get('children'),'unique mesh leaf path'
  lineage=[{'name':j['nodes'][k].get('name',''),'role':{x:j['nodes'][k].get('extras',{})[x]for x in rolekeys if x in j['nodes'][k].get('extras',{})}}for k in parents]
  own={'name':n.get('name',''),'extras':n.get('extras',{}),'lineage':lineage,'modes':tuple(q.get('mode',4)for q in j['meshes'][n['mesh']]['primitives'])}
  if not own['name']and not own['extras']:
   assert any(x['role']for x in lineage),'anonymous mesh has no source ancestor role'
   anon.append({'path':list(key),'lineage':lineage})
  mesh=j['meshes'][n['mesh']]
  if all(q.get('mode',4)==4 for q in mesh['primitives']):
   t,materials,count=v.tris(j,b,[i],m@np.linalg.inv(v.matrix(n)));architecture[key]={'owner':own,'triangles':v.sig(t),'materials':materials,'count':count}
  else:
   lines=[]
   for q in mesh['primitives']:
    pts=v.trans(v.accessor(j,b,q['attributes']['POSITION']).astype(float),m);idx=v.accessor(j,b,q['indices']).ravel() if 'indices'in q else np.arange(len(pts));lines.append([q.get('mode',4),np.rint(pts[idx]*1e5).astype(int).tolist()])
   architecture[key]={'owner':own,'lines':lines}
 return fixtures,architecture,anon
result={'terminal':'HOLD_MUGI_CURRENT1255_INDEPENDENT_RAW_COMPARISON_V2','priorV1Hold':str(out.with_name('mugi-current1255-independent-raw-compare-v1.json')),'historicalSHA':H(old),'currentSHA':H(new),'scope':'fixture actual world geometry + source materials factors and all architecture leaf structural paths/ancestor roles/triangle/line signatures; texture image binary equivalence and Blender admission NOT claimed','rows':[],'rendererAdmission':False,'videoAdmission':False}
try:
 A,aa,an=rows(old);B,bb,bn=rows(new);assert set(A)==set(B),'fixture owner roster'
 for key in sorted(A):
  a,am,ac,ae,ap=A[key];b,bm,bc,be,bp=B[key];row={'id':key,'oldTriangles':len(a),'currentTriangles':len(b)}
  try:
   assert len(a)==len(b) and ac==bc and np.max(abs(ap-bp))<=1e-6,('fixture count/pose',key)
   row['proof']=v.exact_triangles_with_tolerance(a,b)
   assert collections.Counter(map(lambda x:json.dumps(x,sort_keys=True),am))==collections.Counter(map(lambda x:json.dumps(x,sort_keys=True),bm)),('fixture material factors',key)
   assert ae==be,('fixture source metadata',key);row['pass']=True
  except Exception as ex:row.update(pass_=False,error=str(ex))
  result['rows'].append(row)
 result['fixturePassCount']=sum(x.get('pass',False)for x in result['rows']);result['fixtureTerminal']='PASS_29_FIXTURE_ONLY'if result['fixturePassCount']==29 else 'HOLD_FIXTURE'
 result['architectureOldCount']=len(aa);result['architectureCurrentCount']=len(bb);result['anonymousOld']=an;result['anonymousCurrent']=bn
 assert len(aa)==len(bb)==830 and len(an)==len(bn)==27 and an==bn,'architecture exact anonymous source lineage roster'
 assert set(aa)==set(bb),('architecture structural path roster changed',len(set(aa)-set(bb)),len(set(bb)-set(aa)))
 bad=[]
 for key in aa:
  if aa[key]!=bb[key]:bad.append({'path':list(key),'oldOwner':aa[key]['owner'],'currentOwner':bb[key]['owner'],'differentFields':[f for f in set(aa[key])|set(bb[key])if aa[key].get(f)!=bb[key].get(f)]})
 result['architectureDifferentNodes']=bad;result['architectureTerminal']='PASS_830_ARCHITECTURE_ONLY'if not bad else 'HOLD_ARCHITECTURE'
 if result['fixturePassCount']==29 and not bad:result['terminal']='PASS_MUGI_CURRENT1255_INDEPENDENT_FIXTURE_ARCHITECTURE_ONLY_V2'
except Exception as ex:result['error']=str(ex)
finally:out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(result['terminal'],result.get('fixturePassCount'),result.get('architectureTerminal'));sys.exit(0 if result['terminal'].startswith('PASS')else 2)
