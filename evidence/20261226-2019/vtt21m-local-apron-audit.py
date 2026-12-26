"""Independent VT-T21M apron delta. Original verifier code loaded by exact hash,
only prescribed expected triangle counts updated; all original other gates run."""
import argparse,hashlib,json,struct,math,collections
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--verifier',type=Path,required=True);p.add_argument('--old',type=Path,required=True);p.add_argument('--new',type=Path,required=True);a=p.parse_args()
sha=lambda b:hashlib.sha256(b).hexdigest()
ID='glory-vtt21m-closed-d371-reference';W='pale_matte_shell_proxy'
PIN={'near':('a23bd39512c531f6da67a40fee4397c5ceb3decd8c71d0687be90ce65c90bca2',940,952,288),'mid':('071af5d37a03beb0069a2f70c5086c2dd40e7afd72f334cbb2885603e6452a54',588,600,192),'far':('38f00e08ca745b89e6b63fa33f0c29430c71665409acf070f5bb5fa011c3e5ab',420,432,160)}
assert sha((a.old/'raw-audit.json').read_bytes())=='c22c97e70e31a5561ab157dc29ae2d2b545ae0b25ea07c3ad6fec0b390d9803d'
raw=a.verifier.read_bytes();assert sha(raw)=='b267d8b4087d1c664be8644016bb0c660ec51ef6441ff7d18fa25800e19839c6'
v={'__name__':'original_frozen_verifier'};exec(compile(raw,'original_frozen_verifier.py','exec'),v)
assert v['EXPECTED']=={k:x[1]for k,x in PIN.items()}
assert all(v['EXPECTED_ROLES'][k][0]==x[3]for k,x in PIN.items())
# No source assertion removed, no geometry thresholds altered.
v['EXPECTED']={k:x[2]for k,x in PIN.items()}
v['EXPECTED_ROLES']={k:[row[0]+12,*row[1:]]for k,row in v['EXPECTED_ROLES'].items()}
v['main'](a.new)
assert json.loads((a.new/'raw-audit.json').read_text())['status']=='PASS'
def glb(path):
 b=path.read_bytes();magic,ver,total=struct.unpack_from('<4sII',b)
 assert (magic,ver,total)==(b'glTF',2,len(b))
 n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON'
 d=json.loads(b[20:20+n]);m,k=struct.unpack_from('<I4s',b,20+n);assert k==b'BIN\x00'
 dat=b[28+n:28+n+m]
 def acc(i):
  q=d['accessors'][i];w=d['bufferViews'][q['bufferView']]
  assert 'sparse' not in q
  fmt='<'+{5126:'f',5123:'H',5125:'I'}[q['componentType']]*{'SCALAR':1,'VEC3':3}[q['type']]
  size=struct.calcsize(fmt);start=w.get('byteOffset',0)+q.get('byteOffset',0);stride=w.get('byteStride',size)
  payload=b''.join(dat[start+j*stride:start+j*stride+size]for j in range(q['count']))
  return tuple(struct.iter_unpack(fmt,payload)),payload
 roles={};mats={x['name']:x for x in d['materials']}
 assert len(mats)==5
 for node in d['nodes']:
  if 'mesh' not in node:continue
  for pr in d['meshes'][node['mesh']]['primitives']:
   k=d['materials'][pr['material']]['name'];assert k not in roles and set(pr['attributes'])=={'POSITION','NORMAL'}
   pp,payload=acc(pr['attributes']['POSITION']);nn,np=acc(pr['attributes']['NORMAL']);ii,ip=acc(pr['indices'])
   xyz=lambda t:(t[0],-t[2],t[1]);p=[xyz(x)for x in pp];n=[xyz(x)for x in nn]
   i=[x[0]for x in ii]
   t=[tuple((p[j],n[j])for j in i[z:z+3])for z in range(0,len(i),3)]
   roles[k]={'tris':t,'payload':[payload,np,ip]}
 return mats,roles
def canonical(t):
 # Exact float POSITION/NORMAL equality, cyclic corner order allowed; no reversed winding.
 return min(tuple(t[i:]+t[:i])for i in range(3))
def counter(t):return collections.Counter(canonical(x)for x in t)
def pts(t):return [p for tri in t for p,n in tri]
def aabb(t):
 p=pts(t);return tuple((min(v[i]for v in p),max(v[i]for v in p))for i in range(3))
def target(t):
 # Paired z-seams isolate only the original and candidate lower apron.
 return all(.615018<=p[2]<=.705002 for p,n in t)
def mm(x):return x/1000
def near(a,b,tol=.000002):return abs(a-b)<=tol
def verify_vertices(t,coords):
 expected={(mm(x),mm(y),mm(z))for x in (-324.98,324.98)for y,z in coords};observed=set(pts(t))
 assert len(observed)==len(expected),(len(observed),len(expected))
 unmatched=set(expected)
 for p in observed:
  found=[q for q in unmatched if max(abs(x-y)for x,y in zip(p,q))<=.000002];assert len(found)==1,p;unmatched.remove(found[0])
 assert not unmatched
old_yz=[(-114.52,615.02),(-185.5,615.02),(-185.5,705),(-114.52,705)]
new_yz=[(-93.52,615.02),(-130,615.02),(-159,620),(-177,630),(-185.5,650),(-185.5,705),(-93.52,705)]
def front(z):
 for (y0,z0),(y1,z1) in zip(new_yz,new_yz[1:]):
  if z0<z<z1:return mm(y0+(y1-y0)*(z-z0)/(z1-z0))
 raise AssertionError(z)
r=[]
for lod,(pin,oldn,newn,oldwhite) in PIN.items():
 op=a.old/f'{ID}-{lod}.glb';np=a.new/f'{ID}-{lod}.glb';assert sha(op.read_bytes())==pin
 m0,o=glb(op);m1,n=glb(np);assert m0==m1 and set(o)==set(n)==set(v['MATS'])
 assert sum(len(x['tris'])for x in o.values())==oldn and sum(len(x['tris'])for x in n.values())==newn
 other=[]
 for k in o:
  if k==W:continue
  assert o[k]['payload']==n[k]['payload'],('non-target accessor payload',lod,k)
  assert counter(o[k]['tris'])==counter(n[k]['tris'])
  other.extend(n[k]['tris'])
 a0=[t for t in o[W]['tris']if target(t)];a1=[t for t in n[W]['tris']if target(t)]
 b0=[t for t in o[W]['tris']if not target(t)];b1=[t for t in n[W]['tris']if not target(t)]
 assert len(a0)==12 and len(a1)==24 and len(o[W]['tris'])==oldwhite and len(n[W]['tris'])==oldwhite+12
 assert counter(b0)==counter(b1),('white non-target winding/normal exact',lod)
 verify_vertices(a0,old_yz);verify_vertices(a1,new_yz)
 old_t=[tuple(p for p,n in t)for t in a0];new_t=[tuple(p for p,n in t)for t in a1]
 comp=v['components'](new_t,False);assert len(comp)==1 and comp[0]['triangles']==24
 # Convex cross-section geometry, closed positive manifold, independently expected area/volume.
 area=abs(sum(y0*z1-y1*z0 for (y0,z0),(y1,z1)in zip(new_yz,new_yz[1:]+new_yz[:1])))/2
 volume=649.96*area/1e9
 assert abs(comp[0]['volume']-volume)<=volume*1e-5,(lod,comp[0]['volume'],volume)
 # Whole target AABB disjoint from each non-target triangle on at least one axis.
 # This is stronger than visual seam inference; no new contacting geometry.
 bb=aabb(a1);minseam=1
 for t in other+b1:
  tb=aabb([t]);gap=max(max(bb[i][0]-tb[i][1],tb[i][0]-bb[i][1])for i in range(3))
  assert gap>.000015,('target noncontact',lod,gap,tb);minseam=min(minseam,gap)
 # Physical rays probe the candidate return at five FLs in all three x positions.
 # Back return is independently fixed at -93.52; existing ray at FL660 remains -185.5.
 probes=[]
 for x in (-250,0,250):
  for z in (617,625,640,655,660,690):
   hits=v['yhits'](mm(x),mm(z),new_t);assert hits
   assert near(min(hits),front(z)) and near(max(hits),mm(-93.52)),(lod,x,z,hits,front(z))
   probes.append({'xMm':x,'flMm':z,'frontMm':min(hits)*1000,'rearMm':max(hits)*1000})
 assert all(near(min(v['yhits'](mm(x),mm(660),old_t)),mm(-185.5))for x in (-250,0,250))
 r.append({'lod':lod,'oldSHA256':pin,'newSHA256':sha(np.read_bytes()),'oldTriangles':oldn,'newTriangles':newn,'otherFourRolesExactAccessorBytes':True,'whiteNonTargetOrientedPositionNormalExact':True,'newTargetVertices':14,'oldTargetTriangles':12,'newTargetTriangles':24,'boundsMm':[[a*1000,b*1000]for a,b in bb],'volumeMm3':comp[0]['volume']*1e9,'minNonTargetSeamMm':minseam*1000,'apronRays':probes})
receipt={'status':'PASS_LOCAL_APRON_GEOMETRY_ONLY','originalVerifierAllGatesWithDeclaredNewCounts':True,'sourcePlanGit':'42682ef2f30cc50986ff4baa6de23ec76a36b6dc','priorWholeVisualHOLD':True,'actualRadiusAndPartDimensionsVerified':False,'installationVerified':False,'normalRegistration':False,'records':r}
(a.new/'local-apron-delta-audit.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
