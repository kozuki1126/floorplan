"""Independent strict OFF GLB raw validation; no Blender.
python verify.py OUTPUT_DIR
"""
import json,struct,pathlib,sys,hashlib,collections,math
from geometry import geometry,check
P=pathlib.Path(sys.argv[1])
def read(p):
 b=p.read_bytes();magic,ver,n=struct.unpack_from('<4sII',b);assert (magic,ver,n)==(b'glTF',2,len(b));i=12;chunks={}
 while i<len(b):
  n,k=struct.unpack_from('<I4s',b,i);i+=8;assert k not in chunks;chunks[k]=b[i:i+n];i+=n
 assert set(chunks)=={b'JSON',b'BIN\0'} and i==len(b);return b,json.loads(chunks[b'JSON']),chunks[b'BIN\0']
def acc(d,b,idx):
 a=d['accessors'][idx];v=d['bufferViews'][a['bufferView']];fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];sz=struct.calcsize('<'+fmt*k);o=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',sz)
 assert 'sparse' not in a and o+(a['count']-1)*stride+sz<=len(b)
 return [struct.unpack_from('<'+fmt*k,b,o+i*stride) for i in range(a['count'])]
def key(p):return tuple(round(x,5) for x in p)
def tri(p):
 a,b,c=map(key,p);return min((a,b,c),(b,c,a),(c,a,b))
def hit(zsign,x,y,T):
 hits=[]
 for role,a,b,c in T:
  den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-12:continue
  u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den;v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den
  if u>=-1e-9 and v>=-1e-9 and u+v<=1+1e-9:hits.append((u*a[2]+v*b[2]+(1-u-v)*c[2],role))
 if not hits:return None
 return sorted(hits,reverse=zsign<0)[0]
results=[]
for lod in ('near','mid','far'):
 raw,d,b=read(P/(lod+'.glb'));assert len(raw)<=1048576
 assert len(d['scenes'])==1 and len(d['nodes'])==2 and len(d['meshes'])==2 and len(d['materials'])==2
 assert not d.get('animations') and not d.get('images') and not d.get('skins') and 'KHR_lights_punctual' not in d.get('extensionsUsed',[]) and not d.get('extensions')
 assert all('uri' not in q for q in d['buffers'])
 expect=geometry(lod);rows=[];allpts=[];T=[]
 for no in d['nodes']:
  assert not any(k in no for k in ['translation','scale','rotation','matrix','children','extensions'])
  mesh=d['meshes'][no['mesh']];assert len(mesh['primitives'])==1;pr=mesh['primitives'][0];m=d['materials'][pr['material']];role=m['name'];assert role in expect
  p=m['pbrMetallicRoughness'];color,rough={'white_powder_body_approx':([.78,.78,.76,1],.62),'off_diffuser_approx':([.69,.68,.63,1],.52)}[role]
  assert all(abs(x-y)<1e-6 for x,y in zip(p['baseColorFactor'],color)) and abs(p['roughnessFactor']-rough)<1e-6 and p.get('metallicFactor',1)==0
  assert not m.get('emissiveTexture') and not any(m.get('emissiveFactor',[0,0,0])) and m.get('alphaMode','OPAQUE')=='OPAQUE'
  assert pr.get('mode',4)==4 and set(pr['attributes'])=={'POSITION','NORMAL'}
  vv=[(x*1000,-z*1000,y*1000) for x,y,z in acc(d,b,pr['attributes']['POSITION'])];n=[(x,-z,y)for x,y,z in acc(d,b,pr['attributes']['NORMAL'])];ii=[q[0] for q in acc(d,b,pr['indices'])]
  ev,ef=expect[role];e=collections.Counter(tri([ev[i]for i in f])for f in ef);actual=collections.Counter();minDot=1.;err=0.
  assert len(ii)%3==0 and len(vv)==len(n)
  for i in range(0,len(ii),3):
   aa,bb,cc=[vv[j]for j in ii[i:i+3]];nearest=[]
   for j in ii[i:i+3]:
    q=min(ev,key=lambda p:math.dist(vv[j],p));err=max(err,math.dist(vv[j],q));nearest.append(q)
   actual[tri(nearest)]+=1;u=[bb[k]-aa[k]for k in range(3)];w=[cc[k]-aa[k]for k in range(3)];cr=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);L=math.hypot(*cr);assert L>0
   for j in ii[i:i+3]:
    assert abs(math.hypot(*n[j])-1)<1e-5;minDot=min(minDot,sum(x*y for x,y in zip(n[j],cr))/L)
   T.append((role,aa,bb,cc))
  assert actual==e and err<.0001 and minDot>.99998,(role,err,minDot)
  rows.append(dict(role=role,triangles=sum(actual.values()),maxVertexErrorMM=err,minNormalDot=minDot));allpts+=vv
 assert {q['role']for q in rows}==set(expect)
 lo=[min(p[k]for p in allpts)for k in range(3)];hi=[max(p[k]for p in allpts)for k in range(3)]
 assert all(abs(a-b)<.0001 for a,b in zip([hi[i]-lo[i]for i in range(3)],[100,100,155])) and abs(lo[2])<.0001
 rays=[]
 for ang in range(0,360,45):
  a=math.radians(ang)
  for r,role,z in [(0,'off_diffuser_approx',1.2),(30,'off_diffuser_approx',1.2),(46,'white_powder_body_approx',0)]:
   x,y=r*math.cos(a),r*math.sin(a);q=hit(1,x,y,T)
   assert q is not None and q[1]==role and abs(q[0]-z)<.0001,(lod,ang,r,q)
   rays.append(dict(azimuth=ang,radiusMM=r,hit=q))
  assert hit(1,51*math.cos(a),51*math.sin(a),T) is None
 q=hit(-1,0.,0.,T);assert q and q[1]=='white_powder_body_approx' and abs(q[0]-155)<.0001
 results.append(dict(lod=lod,sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),boundsMM=[lo,hi],triangles=sum(q['triangles']for q in rows),draws=2,roles=rows,downViewRays=rays,outsideRaysClear=8,topCenterRay=q,off=True))
print(json.dumps(dict(terminal='PASS_RAW_EFG5670W_NOMINAL_OFF_EXTERIOR_ONLY_NOT_LIGHTING_OR_ADOPTED',results=results,scope='No mount hole/fixture support/electrical/photometry/physical finish/installation/registry. Source envelope only, inner recess and details authored approximate.'),indent=2))
