"""Seed closed-door CG frame V2 target-only raw comparison; no render or placement."""
import sys,json,struct,hashlib,pathlib,math
A,B=map(pathlib.Path,sys.argv[1:3])
def sha(b):return hashlib.sha256(b).hexdigest()
def sfile(p):return sha(p.read_bytes())
aa=json.loads((A/'raw-verification.json').read_text());bb=json.loads((B/'raw-verification.json').read_text())
assert aa['terminal']=='SEED180S_CLOSED_EMPTY_RAW_GEOMETRY_REFERENCE_PASS_ONLY'
assert sfile(A/'raw-verification.json')=='ced495255b9bf940db3737479074bc516cdd24ddf238991cf15733a65deed567'
assert bb['terminal']=='SEED180S_CLOSED_EMPTY_FRAME_V2_RAW_GEOMETRY_REFERENCE_PASS_ONLY'
assert bb['generatorSha256']=='26829f22565efe4d7ff3475aee3324297403c6a4ea9476dc37c3c48ad58f05a1'
assert bb['verifierSha256']=='10e1aad7bcdbc7277e4719b660dee148ea7196bdf1069fae16edbd3ca801a488'
assert bb['heightDatumsVerified'] is False and bb['woodMaterialMeasured'] is False
def decode(p):
 b=p.read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,tag=struct.unpack_from('<I4s',b,12);assert tag==b'JSON';j=json.loads(b[20:20+n])
 nb,tag=struct.unpack_from('<I4s',b,20+n);assert tag==b'BIN\0' and 28+n+nb==len(b);data=b[28+n:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
  assert v.get('buffer',0)==0 and not a.get('sparse');start=v.get('byteOffset',0)+a.get('byteOffset',0)
  fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']]
  w=struct.calcsize('<'+fmt*k);st=v.get('byteStride',w)
  assert st>=w and start+max(0,a['count']-1)*st+w<=v.get('byteOffset',0)+v['byteLength']<=len(data)
  return [data[start+i*st:start+i*st+w] for i in range(a['count'])], '<'+fmt*k
 roles={}
 for node in j['nodes']:
  mesh=j['meshes'][node['mesh']];pr,=mesh['primitives'];assert pr.get('mode',4)==4 and set(pr['attributes'])=={'POSITION','NORMAL'}
  pos,pf=acc(pr['attributes']['POSITION']);norm,nf=acc(pr['attributes']['NORMAL']);ind,fi=acc(pr['indices'])
  assert pf==nf=='<fff';idx=[struct.unpack(fi,i)[0] for i in ind]
  P=[struct.unpack(pf,x) for x in pos]
  Q=[(1000*x,-1000*z,1000*y) for x,y,z in P]
  triangles=[];exact=[]
  for i in range(0,len(idx),3):
   ids=idx[i:i+3];tri=tuple(Q[k] for k in ids);triangles.append(tri)
   t=[(pos[k],norm[k]) for k in ids];exact.append(min(tuple(t[j:]+t[:j]) for j in range(3)))
  roles[node['name']]={'node':{k:v for k,v in node.items() if k!='mesh'},'meshName':mesh['name'],'material':j['materials'][pr['material']],'triangles':triangles,'exactTriangles':exact,'positions':pos,'normals':norm,'indices':ind,'indexFormat':fi}
 return j,roles
def door(t):
 for k,(x0,x1) in enumerate(((-826,-2),(2,826))):
  if all(x0-.002<=x<=x1+.002 and -390.002<=y<=-375.998 and 104.998<=z<=565.002 for x,y,z in t):return k
 return -1
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def ray(T,x,z):
 o=(x,-450,z);d=(0,1,0);hits=[]
 for a,b,c in T:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-10:continue
  s=sub(o,a);u=dot(s,h)/det;q=cross(s,e1);v=dot(d,q)/det;t=dot(e2,q)/det
  if -1e-8<=u<=1+1e-8 and -1e-8<=v and u+v<=1+1e-8 and t>0:hits.append(-450+t)
 return min(hits) if hits else None
out=[]
for i,lod in enumerate(('near','mid','far')):
 name='aichi-seed180s-naturalbrown-closed-empty-reference-'+lod+'.glb';pa,pb=A/name,B/name
 assert sfile(pa)==aa['rows'][i]['sha256'] and sfile(pb)==bb['rows'][i]['sha256']
 assert aa['rows'][i]['boundsMm']==bb['rows'][i]['boundsMm'] and aa['rows'][i]['boxes']==bb['rows'][i]['boxes'] and aa['rows'][i]['draws']==bb['rows'][i]['draws'] and aa['rows'][i]['roleComponentCounts']==bb['rows'][i]['roleComponentCounts']
 ja,a=decode(pa);jb,b=decode(pb);assert a.keys()==b.keys() and ja['materials']==jb['materials']
 exactRoles=[];probes=[]
 if lod=='far':
  assert pa.read_bytes()==pb.read_bytes(),'strict Far raw bytes changed'
 else:
  for k in a:
   x,y=a[k],b[k];assert all(x[f]==y[f] for f in ['node','meshName','material'])
   if k!='SEED_closed_cabinet_and_panels':
    assert all(x[f]==y[f] for f in ('positions','normals','indices','indexFormat','exactTriangles')),(lod,k)
    exactRoles.append(k);continue
   groups=[]
   for arm in (x,y):
    groups.append({i:[(t,e) for t,e in zip(arm['triangles'],arm['exactTriangles']) if door(t)==i] for i in (-1,0,1)})
   assert sorted(e for t,e in groups[0][-1])==sorted(e for t,e in groups[1][-1])
   assert len(groups[0][-1])==len(groups[1][-1])==12
   for d,(x0,x1,yfront) in enumerate(((-826,-2,-390),(2,826,-388))):
    ta=[t for t,e in groups[0][d]];tb=[t for t,e in groups[1][d]]
    assert len(ta)==12 and len(tb)==28
    # Five front-edge and interior sites each fixed relative to source door.
    xc=(x0+x1)/2;zc=335
    sites=[(xc,zc,6),(xc-100,zc,6),(xc+100,zc,6),(xc,zc-100,6),(xc,zc+100,6),
           (x0+18,zc,0),(x1-18,zc,0),(xc,123,0),(xc,547,0)]
    for xx,zz,depth in sites:
     u,v=ray(ta,xx,zz),ray(tb,xx,zz)
     assert u is not None and v is not None and abs(u-yfront)<.002 and abs(v-(yfront+depth))<.002,(lod,d,xx,zz,u,v)
     probes.append({'door':d,'xzMm':[xx,zz],'AFrontMm':u,'BFrontMm':v,'expectedCgRecessMm':depth})
 assert bb['rows'][i]['triangles']-aa['rows'][i]['triangles']==(0 if lod=='far' else 32)
 out.append({'lod':lod,'Asha':sfile(pa),'Bsha':sfile(pb),'triDelta':bb['rows'][i]['triangles']-aa['rows'][i]['triangles'],'exactNonDoorRoleArrays':exactRoles,'nonDoorCabinetTrianglesExact':True,'materialJsonExact':True,'all14BoxesExact':True,'farWholeBytesExact':lod=='far','probes':probes})
print(json.dumps({'terminal':'SEED180S_DOOR_FRAME_LOCAL_RAW_PARITY_PASS_ONLY','scope':'Only estimated 36mm perimeter and 6mm interior depth on two closed visual panels near/mid; original material and non-target geometry exact, far raw bytes exact. No actual door section/motion, physical, mount, placement, native registration or appearance admission.','rows':out},indent=2))
