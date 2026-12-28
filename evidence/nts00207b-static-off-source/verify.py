"""Strict NTS00207B LE1 source head phi75x149 and approximate stasis geometry; no physical optic/fit.
python verify.py OUTPUT_DIR
No Blender dependency, no functional or installation claims.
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
 H='black_diecast_shell_arm_approx';R='black_pbt_rotor_approx';P='black_pc_plug_approx';O='transparent_acrylic_off_proxy';L='inactive_lens_reflector_proxy'
 checks=[('inactive_panel_center',(-130,0,37.5),(1,0,0),O,16),('rotor_rim',(-130,36,37.5),(1,0,0),R,12),
 ('internal_lens',(-112.5,0,37.5),(1,0,0),L,2.5),('reflector_ring',(-112.5,29.6,37.5),(1,0,0),L,1.5),
 ('front_shade_L',(-100,-50,37.5),(0,1,0),H,12.5),('front_shade_R',(-100,50,37.5),(0,-1,0),H,12.5),
 ('rear_shade_L',(-10,-50,37.5),(0,1,0),H,12.5),('rear_shade_R',(-10,50,37.5),(0,-1,0),H,12.5),
 ('head_top',(-50,0,89),(0,0,-1),H,14),('head_bottom',(-50,0,-10),(0,0,1),H,10),
 ('rear_cap',(45,0,37.5),(-1,0,0),H,14),('arm',(-30,0,90),(1,0,0),H,19.5),
 ('plug_width_L',(0,-25,120),(0,1,0),P,9),('plug_width_R',(0,25,120),(0,-1,0),P,9),
 ('plug_top_proxy',(0,0,155),(0,0,-1),P,10.5)]
 clear=[((-100,38,-5),(0,0,1)),((-119,0,-5),(0,0,1)),((-100,-50,-1),(0,1,0))]
 return checks,clear
results=[]
for lod in ('near','mid','far'):
 raw,d,b=read(P/(lod+'.glb'));assert len(raw)<=1048576
 assert len(d['scenes'])==1 and len(d['nodes'])==5 and len(d['meshes'])==5 and len(d['materials'])==5
 assert not d.get('animations') and not d.get('images') and not d.get('skins') and 'KHR_lights_punctual' not in d.get('extensionsUsed',[]) and not d.get('extensions') and all('uri'not in q for q in d['buffers'])
 expect=combine(lod);rows=[];allpts=[];T=[]
 for no in d['nodes']:
  assert not any(k in no for k in ['translation','scale','rotation','matrix','children','extensions'])
  mesh=d['meshes'][no['mesh']];assert len(mesh['primitives'])==1;pr=mesh['primitives'][0];m=d['materials'][pr['material']];role=m['name'];assert role in expect
  p=m['pbrMetallicRoughness'];color,rough={'black_diecast_shell_arm_approx':([.026,.026,.028,1],.48),'black_pbt_rotor_approx':([.017,.017,.018,1],.62),'black_pc_plug_approx':([.032,.032,.035,1],.56),'transparent_acrylic_off_proxy':([.76,.79,.79,.22],.24),'inactive_lens_reflector_proxy':([.61,.63,.62,1],.32)}[role]
  assert all(abs(x-y)<1e-6 for x,y in zip(p['baseColorFactor'],color)) and abs(p['roughnessFactor']-rough)<1e-6 and p.get('metallicFactor',1)==0
  assert not m.get('emissiveTexture') and not any(m.get('emissiveFactor',[0,0,0])) and m.get('alphaMode','OPAQUE')==('BLEND' if role=='transparent_acrylic_off_proxy' else 'OPAQUE')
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
 assert all(abs(a-b)<.0001 for a,b in zip([hi[i]-lo[i]for i in range(3)],[149,75,144.5])) and abs(lo[2])<.0001
 rays=[];checks,clear=check_rays(lod)
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001,(lod,name,z,dist)
  rays.append(dict(name=name,firstRole=role,distanceMM=z[0],scope='nominal OFF empty static geometry only'))
 for o,d in clear:assert first(T,o,d) is None
 headpts=[p for role,*f in T for p in f if p[2]<=75.0001]
 assert all(abs(max(p[k]for p in headpts)-min(p[k]for p in headpts)-s)<.0001 for k,s in enumerate((149,75,75)))
 plugpts=[p for role,*f in T if role=='black_pc_plug_approx'for p in f];assert abs(max(p[1]for p in plugpts)-min(p[1]for p in plugpts)-32)<.0001
 assert abs(lo[0]+118)<.0001
 proof=check(lod)
 results.append(dict(lod=lod,nominalHeadLWDHmm=[149,75,75],modeledApproximateEnvelopeMM=[149,75,144.5],drawingDatumFLmm=138.5,drawingPivotMarkerFLmm=59.5,sourceArmConstructionXmm=0,sourcePlugWidthMM=32,concentricNestedAabbPairs=proof['concentricNestedAabbPairs'],sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),boundsMM=[lo,hi],triangles=sum(q['triangles']for q in rows),draws=5,roles=rows,roleRays=rays,outsideRaysClear=len(clear),off=True))
print(json.dumps(dict(terminal='PASS_RAW_NTS00207B_LE1_HORIZONTAL_OFF_HEAD_REFERENCE_ONLY_OPTICS_MOUNT_UNVERIFIED',results=results,scope='Nominal head phi75×149, front-to-drawing construction axis118, plug width32 and source horizontal datum reference. Approximate rotor, inactive lens/cover, arm, plug projection; not actual installed envelope. No optical, aim, motion, rail/electric, support/install, placement or registration. Source price excluded.'),indent=2))
