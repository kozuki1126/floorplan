"""MRN-63RGBSPS local rear-louver raw delta. Original verifier UNCHANGED."""
import argparse,hashlib,json,struct,sys,math,collections
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--verifier',type=Path,required=True);p.add_argument('--old',type=Path,required=True);p.add_argument('--new',type=Path,required=True);a=p.parse_args()
sha=lambda b:hashlib.sha256(b).hexdigest()
ID='galilei-mrn63rgbsps-open-no-cover-chassis1790900890-reference';M='Satin_edge_rail_proxy';I='White_display_liner_proxy'
PIN={'near':('223d50f0df196af01ae49ff193356ac4cf6ebc599988f4e696ce74e60144eb5c','f5e8733d61967791deff2ff0423ad7359f17cf7d48c2a30004e8f2e16804a9f9',3816,4),'mid':('cbbe664490c2d5531ea4612831f3a29b09d50a3b21edcb21751ebe99f682ba29','b4fac6b45f77332910690c043d5cb709a9248b87ea92b45ca2ee7956dfcc86dd',1552,4),'far':('4a1165de0ae6bcb2cf9f7b63be9a7e11ed6100aff57539fa33c2f6874b91be4f','5a40f62b7d9d7084f4fccbc548c1b028b36c7a33aa11c10d6a2727a2011f0934',396,2)}
assert sha((a.old/'raw-verification.json').read_bytes())=='922d7441646b498868f544eef8c92e3ff092027b9035318f17070e37d275efaf'
for lod,(h,parts,tri,n)in PIN.items():
 assert sha((a.old/f'{ID}-{lod}.glb').read_bytes())==h and sha((a.old/f'{lod}-parts.json').read_bytes())==parts
raw=a.verifier.read_bytes();assert sha(raw)=='a2f6bf7f7f606f63986318d83b5d965d45c7d18191400d0bc1a6efbe1919e459'
# Execute original verifier verbatim with new root only.
sys.argv=['verify',str(a.new)];v={'__name__':'original_independent_verifier'};exec(compile(raw,'original_independent_verifier.py','exec'),v)
assert json.loads((a.new/'raw-verification.json').read_text())['status']=='PASS_STATIC_CHASSIS_ONLY'
def glb(path):
 b=path.read_bytes();magic,ver,total=struct.unpack_from('<4sII',b);assert(magic,ver,total)==(b'glTF',2,len(b))
 pos=12;chunks={}
 while pos<len(b):
  L,typ=struct.unpack_from('<II',b,pos);pos+=8;assert typ not in chunks;chunks[typ]=b[pos:pos+L];pos+=L
 assert pos==len(b);d=json.loads(chunks[0x4E4F534A]);dat=chunks[0x004E4942]
 def acc(i):
  q=d['accessors'][i];w=d['bufferViews'][q['bufferView']];assert 'sparse' not in q and w['buffer']==0
  fmt='<'+{5126:'f',5123:'H',5125:'I',5121:'B'}[q['componentType']]*{'SCALAR':1,'VEC3':3}[q['type']]
  size=struct.calcsize(fmt);start=w.get('byteOffset',0)+q.get('byteOffset',0);stride=w.get('byteStride',size)
  payload=b''.join(dat[start+j*stride:start+j*stride+size]for j in range(q['count']))
  assert len(payload)==q['count']*size
  return tuple(struct.iter_unpack(fmt,payload)),payload
 mats={x['name']:x for x in d['materials']};roles={}
 for mesh in d['meshes']:
  for pr in mesh['primitives']:
   k=d['materials'][pr['material']]['name'];assert k not in roles and set(pr['attributes'])=={'POSITION','NORMAL'}
   pp,pb=acc(pr['attributes']['POSITION']);nn,nb=acc(pr['attributes']['NORMAL']);ii,ib=acc(pr['indices'])
   xyz=lambda t:(t[0]*1000,-t[2]*1000,t[1]*1000)
   nxyz=lambda t:(t[0],-t[2],t[1])
   p=[xyz(x)for x in pp];n=[nxyz(x)for x in nn];ix=[x[0]for x in ii]
   t=[tuple((p[j],n[j])for j in ix[z:z+3])for z in range(0,len(ix),3)]
   roles[k]={'tris':t,'payload':[pb,nb,ib]}
 return mats,roles
def canon(t):return min(tuple(t[i:]+t[:i])for i in range(3))
def counter(ts):return collections.Counter(canon(t)for t in ts)
def pts(ts):return [p for t in ts for p,n in t]
def bb(ts):
 p=pts(ts);return [(min(q[i]for q in p),max(q[i]for q in p))for i in range(3)]
def plain(ts):return [tuple(p for p,n in t)for t in ts]
F={775:322,794:316,813:309,832:300}
def target(t,z):return all(z-.001<=p[2]<=z+5.001 and -835.001<=p[0]<=835.001 and 299.999<=p[1]<=330.001 for p,n in t)
def expectbox(ts,y,z):
 assert len(ts)==12
 expected={(x,d,h)for x in (-835,835)for d in (y,330)for h in (z,z+5)};actual=set(pts(ts))
 assert len(actual)==len(expected)==8
 for p in actual:
  q=[t for t in expected if max(abs(x-y)for x,y in zip(p,t))<=.001];assert len(q)==1,p;expected.remove(q[0])
 assert not expected
 comp=v['components'](plain(ts));assert len(comp)==1
 # Positive manifold and flat normal guaranteed by unchanged original verifier.
def seqhit(ts,x,z,expect):
 h=v['hit'](ts,(x,250,z),(x,340,z),1);assert len(h)==len(expect) and all(abs(x-y)<=.001 for x,y in zip(sorted(h),expect)),(x,z,h,expect)
 return sorted(h)
rows=[]
for lod,(pin,ps,tri,n)in PIN.items():
 op=a.old/f'{ID}-{lod}.glb';np=a.new/f'{ID}-{lod}.glb';m0,o=glb(op);m1,nr=glb(np)
 assert m0==m1 and set(o)==set(nr)==v['MAT'] and len(o)==5
 assert sum(len(x['tris'])for x in o.values())==sum(len(x['tris'])for x in nr.values())==tri
 oldparts=json.loads((a.old/f'{lod}-parts.json').read_text());newparts=json.loads((a.new/f'{lod}-parts.json').read_text())
 def nonparts(m):return [x for x in m['parts']if not x['role'].startswith('rear-louver-')]
 assert nonparts(oldparts)==nonparts(newparts)
 for k in ('sourceBodyConnectionPermitted','actualCoolingVerified','actualInstallationVerified','normalAssetRegistered','fulfillsDemand'):assert oldparts[k] is False and newparts[k] is False
 other=[]
 for k in o:
  if k==M:continue
  assert o[k]['payload']==nr[k]['payload'],('non-target role raw bytes',lod,k)
  assert counter(o[k]['tris'])==counter(nr[k]['tris'])
  other.extend(nr[k]['tris'])
 zs=(794,832)if lod=='far'else(775,794,813,832);assert len(zs)==n
 prev=[t for t in o[M]['tris']if not any(target(t,z)for z in zs)];after=[t for t in nr[M]['tris']if not any(target(t,z)for z in zs)]
 assert counter(prev)==counter(after),('Satin non-target oriented triangle/normal exact',lod)
 assert len(o[M]['tris'])-len(prev)==len(nr[M]['tris'])-len(after)==12*n
 allnew=[t for r in nr.values()for t in r['tris']]
 local=[];rays=[]
 for z in zs:
  old=[t for t in o[M]['tris']if target(t,z)];new=[t for t in nr[M]['tris']if target(t,z)]
  expectbox(old,326.2,z);expectbox(new,F[z],z)
  nt=[t for t in allnew if t not in new];q=bb(new)
  gap=min(max(max(q[i][0]-t[i][1],t[i][0]-q[i][1])for i in range(3))for t in (bb([t])for t in nt))
  assert gap>.19,('positive separation',lod,z,gap)
  for x in (-600,0,600):
   seqhit(plain(old),x,z+2.5,[326.2,330]);seqhit(plain(new),x,z+2.5,[F[z],330])
   # No air-flow claim: closed liner still immediately behind every modeled louver.
   hits=seqhit(plain(new+nr[I]['tris']),x,z+2.5,[F[z],330,330.2,339]);rays.append({'x':x,'fl':z+2.5,'yHits':hits})
  local.append({'fl':z,'newFrontY':F[z],'minNonTargetSeparationMm':gap,'oldAndNewTriangles':12})
 gaps=[]
 for z0,z1 in zip(zs,zs[1:]):
  h=(z0+5+z1)/2
  for x in (-600,0,600):
   # Include every Satin triangle and liner: gap remains empty before modeled liner.
   hits=seqhit(plain(nr[M]['tris']+nr[I]['tris']),x,h,[330.2,339]);gaps.append({'x':x,'fl':h,'yHits':hits})
 rows.append({'lod':lod,'oldSHA256':pin,'newSHA256':sha(np.read_bytes()),'triangles':tri,'draws':5,'sameFourOtherRoleAccessors':True,'sameSatinNonTargetOrientedPositionNormal':True,'sameNonTargetPartsRecords':True,'localLouverComponents':local,'louverRays':rays,'gapRays':gaps})
receipt={'status':'PASS_LOCAL_LOUVER_PROJECTION_GEOMETRY_ONLY','sourcePlanGit':'8ddd24cd82ca9d7b0ff5477483f10b01f1014719','originalIndependentVerifierUnchanged':True,'priorWholeVisualHOLD':True,'actualLouverProfileVerified':False,'coolingVerified':False,'installationVerified':False,'bodyConnectionPermitted':False,'normalRegistry':False,'rows':rows}
(a.new/'local-louver-delta-audit.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
