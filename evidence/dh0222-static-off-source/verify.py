"""Strict DH0222 bare black source nominal geometry; no energized/installation model.
python verify.py OUTPUT_DIR
No Blender dependency, no light distribution or installation claims.
"""
import json,struct,pathlib,sys,hashlib,collections,math
from geometry import combine,check
P=pathlib.Path(sys.argv[1])
def read(p):
 b=p.read_bytes();magic,ver,n=struct.unpack_from('<4sII',b);assert (magic,ver,n)==(b'glTF',2,len(b));i=12;chunks={}
 while i<len(b):
  n,k=struct.unpack_from('<I4s',b,i);i+=8;assert k not in chunks;chunks[k]=b[i:i+n];i+=n
 assert set(chunks)=={b'JSON',b'BIN\0'} and i==len(b);return b,json.loads(chunks[b'JSON']),chunks[b'BIN\0']
def acc(d,b,idx):
 a=d['accessors'][idx];v=d['bufferViews'][a['bufferView']];fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];sz=struct.calcsize('<'+fmt*k);o=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',sz)
 assert 'sparse' not in a and o+(a['count']-1)*stride+sz<=len(b)
 return [struct.unpack_from('<'+fmt*k,b,o+i*stride)for i in range(a['count'])]
def key(p):return tuple(round(x,5)for x in p)
def tri(p):
 a,b,c=map(key,p);return min((a,b,c),(b,c,a),(c,a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def first(T,o,d):
 hits=[]
 for role,a,b,c in T:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-9:continue
  inv=1/det;s=sub(o,a);u=dot(s,h)*inv;q=cross(s,e1);v=dot(d,q)*inv;t=dot(e2,q)*inv
  if u>=-1e-8 and v>=-1e-8 and u+v<=1+1e-8 and t>=0:hits.append((t,role))
 return min(hits)if hits else None
def check_rays(lod):
 P='black_pvc_sheath_approx';G='steel_core_cutface_approx';C='copper_visible_strips_approx'
 roof=P if lod=='far'else G
 checks=[('top',(-600,0,25),(0,0,-1),P,6),('open_slot',(-600,0,-5),(0,0,1),roof,21),
 ('slot_inner_L',(-600,-6.99,-5),(0,0,1),roof,21),('slot_inner_R',(-600,6.99,-5),(0,0,1),roof,21),
 ('slot_lip_L',(-600,-7.01,-5),(0,0,1),P,7),('slot_lip_R',(-600,7.01,-5),(0,0,1),P,7),
 ('unmarked_bottom',(-600,-15,-5),(0,0,1),P,7),('marked_bottom',(-600,15,-5),(0,0,1),P,5),
 ('left_outer',(-600,-25,10),(0,1,0),P,8.5),('right_outer',(-600,25,10),(0,-1,0),P,8.5),
 ('inside_copper_L',(-600,0,9),(0,-1,0),C,11.5),('inside_copper_R',(-600,0,9),(0,1,0),C,11.5),
 ('cut_end_roof',(-1010,0,18),(1,0,0),P,10),('cut_end_core_L',(-1010,-15.2,12),(1,0,0),G,10)]
 # True holes; outside round nominal5 boundary top PVC hit, inner center and cardinal2.4mm checks remain clear.
 for x in (-750,750):checks.append((f'hole_outer_{x}',(x,2.6,25),(0,0,-1),P,6))
 clear=[((x,0,25),(0,0,-1))for x in (-750,0,750,8)]+[((x,2.4,25),(0,0,-1))for x in (-750,750)]+[((-1010,0,9),(1,0,0)),((1001,0,25),(0,0,-1)),((0,17,25),(0,0,-1))]
 return checks,clear
results=[]
for lod in ('near','mid','far'):
 raw,d,b=read(P/(lod+'.glb'));assert len(raw)<=1048576
 assert len(d['scenes'])==1 and len(d['nodes'])==3 and len(d['meshes'])==3 and len(d['materials'])==3
 assert not d.get('animations') and not d.get('images') and not d.get('skins') and 'KHR_lights_punctual' not in d.get('extensionsUsed',[]) and not d.get('extensions') and all('uri'not in q for q in d['buffers'])
 expect=combine(lod);rows=[];allpts=[];T=[]
 for no in d['nodes']:
  assert not any(k in no for k in ['translation','scale','rotation','matrix','children','extensions'])
  mesh=d['meshes'][no['mesh']];assert len(mesh['primitives'])==1;pr=mesh['primitives'][0];m=d['materials'][pr['material']];role=m['name'];assert role in expect
  p=m['pbrMetallicRoughness'];color,rough,metal={'black_pvc_sheath_approx':([.018,.018,.020,1],.55,0.),'steel_core_cutface_approx':([.30,.31,.30,1],.43,.55),'copper_visible_strips_approx':([.34,.14,.055,1],.46,.65)}[role]
  assert all(abs(x-y)<1e-6 for x,y in zip(p['baseColorFactor'],color)) and abs(p['roughnessFactor']-rough)<1e-6 and abs(p.get('metallicFactor',1)-metal)<1e-6
  assert not m.get('emissiveTexture') and not any(m.get('emissiveFactor',[0,0,0])) and m.get('alphaMode','OPAQUE')=='OPAQUE'
  assert pr.get('mode',4)==4 and set(pr['attributes'])=={'POSITION','NORMAL'}
  vv=[(x*1000,-z*1000,y*1000)for x,y,z in acc(d,b,pr['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(d,b,pr['attributes']['NORMAL'])];ii=[q[0]for q in acc(d,b,pr['indices'])]
  ev,ef=expect[role];e=collections.Counter(tri([ev[i]for i in f])for f in ef);actual=collections.Counter();minDot=1.;err=0.
  assert len(ii)%3==0 and len(vv)==len(nn)
  for i in range(0,len(ii),3):
   aa,bb,cc=[vv[j]for j in ii[i:i+3]];nearest=[]
   for j in ii[i:i+3]:
    q=min(ev,key=lambda p:math.dist(vv[j],p));err=max(err,math.dist(vv[j],q));nearest.append(q)
   actual[tri(nearest)]+=1;cr=cross(sub(bb,aa),sub(cc,aa));L=math.hypot(*cr);assert L>0
   for j in ii[i:i+3]:
    assert abs(math.hypot(*nn[j])-1)<1e-5;minDot=min(minDot,dot(nn[j],cr)/L)
   T.append((role,aa,bb,cc))
  assert actual==e and err<.0001 and minDot>.99998,(role,err,minDot)
  rows.append(dict(role=role,triangles=sum(actual.values()),maxVertexErrorMM=err,minNormalDot=minDot));allpts+=vv
 assert {q['role']for q in rows}==set(expect)
 lo=[min(p[k]for p in allpts)for k in range(3)];hi=[max(p[k]for p in allpts)for k in range(3)]
 assert all(abs(a-b)<.0001 for a,b in zip([hi[i]-lo[i]for i in range(3)],[2000,33,19])) and abs(lo[2])<.0001
 rays=[];checks,clear=check_rays(lod)
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001,(lod,name,z,dist)
  rays.append(dict(name=name,firstRole=role,distanceMM=z[0],scope='nominal static geometry only, not source mounting or electrical operation'))
 for o,d in clear:assert first(T,o,d) is None
 bodypts=[p for role,*f in T for p in f if p[2]>1.9999]
 assert all(abs(max(p[k]for p in bodypts)-min(p[k]for p in bodypts)-s)<.0001 for k,s in enumerate((2000,33,17)))
 results.append(dict(lod=lod,nominalLWHmm=[2000,33,19],unmarkedBodyLWHmm=[2000,33,17],sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),boundsMM=[lo,hi],triangles=sum(q['triangles']for q in rows),draws=3,roles=rows,roleRays=rays,outsideRaysClear=len(clear),off=True))
print(json.dumps(dict(terminal='PASS_RAW_DH0222_BARE_BLACK_NOMINAL_OFF_ONLY_MOUNT_ELECTRIC_UNVERIFIED',results=results,scope='Nominal bare black 2000×33×19, unmarked H17, source slot14/18 and hole locations; approximate layers, contacts and keyhole. No energized track, adapter fit, structure, electrical/safety/install/placement/registry. Price source metadata only.'),indent=2))
