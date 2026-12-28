"""Strict SAR-V660K nominal D650 and modeled D670 canopy, OFF empty geometry and source-role checks.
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
 checks=[('canopy_front',(0,-370,1550),(0,1,0),'white_cabinet_approx',25),
 ('nominal_panel_front',(0,-400,400),(0,1,0),'white_cabinet_approx',75),
 ('deck',(0,-220,470),(0,0,-1),'white_shelf_approx',45),
 ('left_side',(-950,0,900),(1,0,0),'side_transparency_proxy',60),
 ('right_side',(950,0,900),(-1,0,0),'side_transparency_proxy',60),
 ('rear',(0,400,900),(0,-1,0),'white_cabinet_approx',75)]
 for k,z in enumerate((580,760,955,1150,1330),1):
  for side,x in [('L',-450),('R',450)]:
   checks.append((f'shelf_{k}_{side}',(x,-400,z-4),(0,1,0),'white_shelf_approx'if lod=='far' else 'grey_trim_support_approx',240))
   checks.append((f'open_above_{k}_{side}',(x,-400,z+50),(0,1,0),'white_cabinet_approx',540))
 for label,z0,z1 in [('lower',42,145),('upper',180,310)]:
  cols=24 if lod=='near'else 12 if lod=='mid'else 1;rows=6 if lod=='near'else 4 if lod=='mid'else 1
  checks.append((label+'_vent',( -580+1160/cols/2,-400,z0+(z1-z0)/rows/2),(0,1,0),'dark_vent_and_display_approx',84))
 if lod!='far':checks.append(('off_controller',(770,-400,206),(0,1,0),'dark_vent_and_display_approx',75))
 for x in (-826.5,826.5):
  for y in (-190,205):checks.append((f'caster_{x}_{y}',(x,y,-10),(0,0,1),'grey_trim_support_approx',10))
 for x in (-853,853):checks.append((f'foot_{x}',(x,-282,-10),(0,0,1),'grey_trim_support_approx',10))
 clear=[((0,-400,15),(0,1,0)),((0,-400,1660),(0,1,0)),((900,-400,900),(0,1,0))]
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
  p=m['pbrMetallicRoughness'];color,rough={'white_cabinet_approx':([.82,.84,.83,1],.58),'white_shelf_approx':([.83,.85,.83,1],.61),'grey_trim_support_approx':([.64,.66,.65,1],.52),'dark_vent_and_display_approx':([.055,.061,.063,1],.48),'side_transparency_proxy':([.52,.59,.60,.27],.24)}[role]
  assert all(abs(x-y)<1e-6 for x,y in zip(p['baseColorFactor'],color)) and abs(p['roughnessFactor']-rough)<1e-6 and p.get('metallicFactor',1)==0
  assert not m.get('emissiveTexture') and not any(m.get('emissiveFactor',[0,0,0])) and m.get('alphaMode','OPAQUE')==('BLEND' if role=='side_transparency_proxy' else 'OPAQUE')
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
 assert all(abs(a-b)<.0001 for a,b in zip([hi[i]-lo[i]for i in range(3)],[1790,670,1650])) and abs(lo[2])<.0001
 rays=[];checks,clear=check_rays(lod)
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001,(lod,name,z,dist)
  rays.append(dict(name=name,firstRole=role,distanceMM=z[0],scope='nominal OFF empty static geometry only'))
 for o,d in clear:assert first(T,o,d) is None
 bodypts=[p for role,*f in T for p in f if p[2]<1484.99]
 assert all(abs(max(p[k]for p in bodypts)-min(p[k]for p in bodypts)-s)<.0001 for k,s in enumerate((1790,650)))
 sourceProof=check(lod)
 results.append(dict(lod=lod,nominalMm=[1790,650,1650],drawingModeledMm=[1790,670,1650],sourceShelfPairBounds=sourceProof['shelfReference'],sourceDeckBoundsMM=sourceProof['deckMM'],sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),boundsMM=[lo,hi],triangles=sum(q['triangles']for q in rows),draws=5,roles=rows,roleRays=rays,outsideRaysClear=3,off=True))
print(json.dumps(dict(terminal='PASS_RAW_SAR_V660K_NOMINAL_D650_DRAWING_D670_OFF_EMPTY_REFERENCE_ONLY_NOT_ADOPTED',results=results,scope='Nominal 1790×650×1650 and drawing canopy D670, source 5 paired upper shelves plus lower deck. Side opacity, profile, ventilation, feet and actual electrical/cooling/support/load/installation/operation/finish unknown. OFF empty static reference, no registration or fulfillment. Price unknown.'),indent=2))
