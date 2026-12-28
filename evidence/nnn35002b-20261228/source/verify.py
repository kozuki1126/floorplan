"""Strict NNN35002B LE1 nominal OFF black body and explicit approximate adapter/opal roles.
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
checks=[]
for x in (-500,0,500):
 checks.extend([(f'opal_{x}',(x,0,-5),(0,0,1),'milky_polycarbonate_off_approx',6.5),(f'left_edge_{x}',(x,-18,-5),(0,0,1),'black_aluminium_shell_approx',5),(f'right_edge_{x}',(x,18,-5),(0,0,1),'black_aluminium_shell_approx',5),(f'top_body_{x}',(x,0,75),(0,0,-1),'black_aluminium_shell_approx',18),(f'side_left_{x}',(x,-30,30),(0,1,0),'black_aluminium_shell_approx',8),(f'side_right_{x}',(x,30,30),(0,-1,0),'black_aluminium_shell_approx',8)])
for x in (-400,400):
 checks.extend([(f'adapter_envelope_{x}',(x,0,75),(0,0,-1),'adapter_lever_envelope_approx',11),(f'plate_{x}',(x,18,75),(0,0,-1),'mount_plate_t08_reference',17.2)])
checks.extend([('left_end',(-610,0,30),(1,0,0),'offblack_ASA_end_approx',10),('right_end',(610,0,30),(-1,0,0),'offblack_ASA_end_approx',10)])
clear=[((0,-23,-5),(0,0,1)),((0,23,-5),(0,0,1)),((601,0,-5),(0,0,1))]
results=[]
for lod in ('near','mid','far'):
 raw,d,b=read(P/(lod+'.glb'));assert len(raw)<=1048576
 assert len(d['scenes'])==1 and len(d['nodes'])==5 and len(d['meshes'])==5 and len(d['materials'])==5
 assert not d.get('animations') and not d.get('images') and not d.get('skins') and 'KHR_lights_punctual' not in d.get('extensionsUsed',[]) and not d.get('extensions') and all('uri'not in q for q in d['buffers'])
 expect=combine(lod);rows=[];allpts=[];T=[]
 for no in d['nodes']:
  assert not any(k in no for k in ['translation','scale','rotation','matrix','children','extensions'])
  mesh=d['meshes'][no['mesh']];assert len(mesh['primitives'])==1;pr=mesh['primitives'][0];m=d['materials'][pr['material']];role=m['name'];assert role in expect
  p=m['pbrMetallicRoughness'];color,rough={'black_aluminium_shell_approx':([.022,.022,.024,1],.47),'offblack_ASA_end_approx':([.026,.026,.028,1],.58),'milky_polycarbonate_off_approx':([.70,.70,.67,1],.58),'mount_plate_t08_reference':([.16,.16,.15,1],.55),'adapter_lever_envelope_approx':([.032,.032,.034,1],.62)}[role]
  assert all(abs(x-y)<1e-6 for x,y in zip(p['baseColorFactor'],color)) and abs(p['roughnessFactor']-rough)<1e-6 and p.get('metallicFactor',1)==0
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
 assert all(abs(a-b)<.0001 for a,b in zip([hi[i]-lo[i]for i in range(3)],[1200,44,64])) and abs(lo[2])<.0001
 rays=[]
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001,(lod,name,z,dist)
  rays.append(dict(name=name,firstRole=role,distanceMM=z[0],scope='nominal static geometry only, not source photometry'))
 for o,d in clear:assert first(T,o,d) is None
 bodypts=[p for role,*f in T if role in ('black_aluminium_shell_approx','offblack_ASA_end_approx','milky_polycarbonate_off_approx')for p in f]
 assert all(abs(max(p[k]for p in bodypts)-min(p[k]for p in bodypts)-s)<.0001 for k,s in enumerate((1200,44,57)))
 results.append(dict(lod=lod,nominalLWHmm=[1200,44,64],bodyLWHmm=[1200,44,57],sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),boundsMM=[lo,hi],triangles=sum(q['triangles']for q in rows),draws=5,roles=rows,roleRays=rays,outsideRaysClear=3,off=True))
print(json.dumps(dict(terminal='PASS_RAW_NNN35002B_LE1_BLACK_NOMINAL_OFF_ONLY_OPTICS_MOUNT_UNVERIFIED',results=results,scope='Nominal L1200 W44 H64, body H57 and two mount zones; approximate OFF opal aperture/section, black finish and adapter detail. No track or real mounting, electrical, photometric, lighting, support/installation/placement/registry. Price source metadata only.'),indent=2))
