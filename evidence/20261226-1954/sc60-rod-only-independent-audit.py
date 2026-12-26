"""Independent SC60 rod-only source delta / raw geometry audit. Requires old verifier unchanged run first."""
import argparse,hashlib,json,math,struct
from pathlib import Path
from collections import Counter,defaultdict
p=argparse.ArgumentParser();p.add_argument('--old',type=Path,required=True);p.add_argument('--new',type=Path,required=True);a=p.parse_args()
sha=lambda b:hashlib.sha256(b).hexdigest()
ID='nipponheater-sc60l3-closed-chassis610456622-reference';T='SUS_tray_shelf_proxy'
PINS={'near':('871b83f28a355e773923553998c3d05e785f46a781edd097b3301ae146582bd9',2756,135,4916),'mid':('4dd4c981a491d8f141e084e8eaa0b17b903b6ae3ed87a20abad75613629d1d0c',1592,54,2456),'far':('dbea657c0bbfb43b64fc97b26232ceae5012243099ea96249bea6aa8abe863bc',492,0,492)}
assert sha((a.old/'raw-verification.json').read_bytes())=='6a40b9530fb8c1e370f11a6e0bcb01ce4cc220fc0f9d9a4a25156cc32e27fdec'
def canon(t):return min(t,t[1:]+t[:1],t[2:]+t[:2])
def parse(b):
 magic,ver,n,ln,jt=struct.unpack_from('<4sIII4s',b);assert (magic,ver,n,jt)==(b'glTF',2,len(b),b'JSON')
 j=json.loads(b[20:20+ln]);bln,bt=struct.unpack_from('<I4s',b,20+ln);assert bt==b'BIN\0' and len(b)==28+ln+bln
 raw=b[28+ln:];assert not j.get('textures') and not j.get('images') and not j.get('animations') and all('uri'not in x for x in j['buffers'])
 assert len(j['nodes'])==5 and len(j['materials'])==5 and len(j['meshes'])==5
 assert all('matrix'not in x and not x.get('children') and x.get('translation',[0,0,0])==[0,0,0]and x.get('rotation',[0,0,0,1])==[0,0,0,1]and x.get('scale',[1,1,1])==[1,1,1] for x in j['nodes'])
 def read(i):
  ac=j['accessors'][i];v=j['bufferViews'][ac['bufferView']];f={5126:'f',5123:'H',5125:'I',5121:'B'}[ac['componentType']];n={'VEC3':3,'SCALAR':1}[ac['type']];fmt='<'+f*n;size=struct.calcsize(fmt);stride=v.get('byteStride',size);off=ac.get('byteOffset',0)+v.get('byteOffset',0)
  assert off+(ac['count']-1)*stride+size<=v.get('byteOffset',0)+v['byteLength']<=len(raw)
  data=b''.join(raw[off+k*stride:off+k*stride+size]for k in range(ac['count']))
  return list(struct.iter_unpack(fmt,data)),data,ac['componentType']
 roles={};payload={};mat={x['name']:x for x in j['materials']}
 for me in j['meshes']:
  assert len(me['primitives'])==1;g=me['primitives'][0];assert set(g['attributes'])=={'POSITION','NORMAL'}and g.get('mode',4)==4
  name=j['materials'][g['material']]['name'];assert name not in roles
  P,p0,pt=read(g['attributes']['POSITION']);N,n0,nt=read(g['attributes']['NORMAL']);I,i0,it=read(g['indices']);idx=[x[0]for x in I];assert len(P)==len(N) and len(idx)%3==0
  roles[name]=[canon(tuple((P[i],N[i])for i in idx[k:k+3]))for k in range(0,len(idx),3)]
  payload[name]=(p0,n0,i0,pt,nt,it)
 return mat,roles,payload
def world(p):return (p[0]*1000,-p[2]*1000,p[1]*1000)
def local(p,k):
 x,y,z=world(p);dep=(380,286,286)[k];ang=math.pi/45;c=math.cos(ang);s=math.sin(ang);front=193-dep*c;fl=60.2+380*s+k*168-dep*s
 return (x,(y-front)*c+(z-fl)*s,-(y-front)*s+(z-fl)*c)
def bounds(v):return [[min(p[i]for p in v),max(p[i]for p in v)]for i in range(3)]
def samebounds(a,b,t=.002):return all(abs(x-y)<=t for u,v in zip(a,b)for x,y in zip(u,v))
def comps(ts):
 # recover position-connected components from split-normal raw vertices.
 vf=defaultdict(list)
 for i,t in enumerate(ts):
  for p,n in t:vf[tuple(round(x,4)for x in world(p))].append(i)
 adj=[set()for _ in ts]
 for xs in vf.values():
  for i in xs:adj[i].update(xs)
 seen=set();rows=[]
 for i in range(len(ts)):
  if i in seen:continue
  stack=[i];seen.add(i);ids=[]
  while stack:
   k=stack.pop();ids.append(k)
   for w in adj[k]:
    if w not in seen:seen.add(w);stack.append(w)
  rows.append([ts[k]for k in ids])
 return rows
def descriptor(lod):
 rows=[]
 for k in range(3):
  for j,x in enumerate((-178,0,178)):
   x0=x-87.5;x1=x+87.5;y0=8;y1=268;z0=12.2
   nr=10 if lod=='near'else 4;nc=5 if lod=='near'else 2
   for n in range(nr):
    yy=y0+8+n*244/(nr-1);rows.append((k,j,0,n,[[x0+4,x1-4],[yy-.8,yy+.8],[z0+2,z0+3.6]]))
   for n in range(nc):
    xx=x0+12+n*151/(nc-1);rows.append((k,j,1,n,[[xx-.8,xx+.8],[y0+4,y1-4],[z0+3.8,z0+5.4]]))
 return rows
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def verify_rod(tr,desc,sides):
 k,j,axis,n,bb=desc;pts={p for t in tr for p,n in t};pp=[local(p,k)for p in pts];assert len(tr)==(12 if sides==4 else 28) and len(pts)==2*sides and samebounds(bounds(pp),bb)
 others=[i for i in range(3)if i!=axis];center=[sum(x)/2 for x in bb];r=.8
 section=[(-r,-r),(r,-r),(r,r),(-r,r)]if sides==4 else [(r,0),(r/math.sqrt(2),r/math.sqrt(2)),(0,r),(-r/math.sqrt(2),r/math.sqrt(2)),(-r,0),(-r/math.sqrt(2),-r/math.sqrt(2)),(0,-r),(r/math.sqrt(2),-r/math.sqrt(2))]
 expected=[]
 for e in bb[axis]:
  for u,v in section:
   p=center.copy();p[axis]=e;p[others[0]]+=u;p[others[1]]+=v;expected.append(p)
 # Bijective matching for the exact proposed section (numerical tolerance <0.002mm).
 unused=pp.copy()
 for p in expected:
  hits=[i for i,q in enumerate(unused)if norm(sub(p,q))<=.002]
  assert len(hits)==1,('section mismatch',desc,p,len(hits));unused.pop(hits[0])
 assert not unused
 # Raw normals and oriented triangles; positive signed volume and closed edge census.
 ed=defaultdict(list);volume=0;anchor=local(next(iter(pts)),k);nc=1
 for t in tr:
  v=[p for p,n in t];loc=[local(p,k)for p in v];volume+=dot(sub(loc[0],anchor),cross(sub(loc[1],anchor),sub(loc[2],anchor)))/6
  cr=cross(sub(v[1],v[0]),sub(v[2],v[0]));assert norm(cr)>0
  for _,n in t:cos=dot(cr,n)/(norm(cr)*norm(n));nc=min(nc,cos);assert cos>.999
  vv=[tuple(round(x,4)for x in world(p))for p in v]
  for u,w in zip(vv,vv[1:]+vv[:1]):ed[tuple(sorted((u,w)))].append((u,w))
 assert all(len(v)==2 and v[0]==tuple(reversed(v[1]))for v in ed.values())
 expected_volume=(bb[axis][1]-bb[axis][0])*(4*r*r if sides==4 else 2*math.sqrt(2)*r*r)
 assert volume>0 and abs(volume-expected_volume)<=max(.005,expected_volume*.0002),('volume',desc,volume,expected_volume)
 # Original envelopes are strictly inside the tray interior, preserving gaps.
 xx=(-178,0,178)[j];assert bb[0][0]>=xx-87.5+1.4 and bb[0][1]<=xx+87.5-1.4 and bb[1][0]>=9.4 and bb[1][1]<=266.6 and bb[2][0]>=13.6 and bb[2][1]<=28.2
 return {'volumeMm3':volume,'expectedVolumeMm3':expected_volume,'normalMinCosine':nc,'localBounds':bounds(pp)}
def match(components,rows,sides):
 used=set();records=[]
 for desc in rows:
  k,j,axis,n,bb=desc
  hits=[]
  for i,t in enumerate(components):
   if i in used or len(t)!=(12 if sides==4 else 28):continue
   pp={p for tr in t for p,n in tr}
   if samebounds(bounds([local(p,k)for p in pp]),bb):hits.append(i)
  assert len(hits)==1,('rod match',desc,len(hits));i=hits[0];used.add(i);records.append(verify_rod(components[i],desc,sides))
 keep=Counter(t for i,c in enumerate(components)if i not in used for t in c)
 return records,keep,len(components)-len(used)
r={'scope':'source exact rod-only geometry; inferred 8-sided section; no physical diameter, optical, installation, operation, normal app or whole appearance verification','priorLightingHOLD':True,'actualPhysicalRodDiameterMm':None,'normalRegistry':False,'records':{},'status':'RUNNING'}
try:
 newqa=json.loads((a.new/'raw-verification.json').read_text());assert newqa['status']=='PASS_STATIC_CHASSIS_ONLY' and not newqa['normalAssetRegistered'] and not newqa['fulfillsDemand']
 for lod,(h,oldn,nrod,newn)in PINS.items():
  op=a.old/(ID+'-'+lod+'.glb');np=a.new/(ID+'-'+lod+'.glb');ob=op.read_bytes();nb=np.read_bytes();assert sha(ob)==h
  oldp=json.loads((a.old/(lod+'-parts.json')).read_text());newp=json.loads((a.new/(lod+'-parts.json')).read_text())
  actual=next(q for q in newqa['rows']if q['lod']==lod);assert actual['sha256']==sha(nb)and actual['triangles']==newn and actual['draws']==5 and actual['wireRods']==nrod and actual['trayCount']==9 and actual['glassSolids']==3
  if lod=='far':
   assert nb==ob and (a.new/'far-parts.json').read_bytes()==(a.old/'far-parts.json').read_bytes();r['records'][lod]={'farByteExact':True,'sha256':h,'triangles':newn};continue
  om,ot,opay=parse(ob);nm,nt,npay=parse(nb);assert om==nm and set(ot)==set(nt) and len(ot)==5 and sum(map(len,ot.values()))==oldn and sum(map(len,nt.values()))==newn
  for role in ot:
   if role!=T:assert opay[role]==npay[role] and Counter(ot[role])==Counter(nt[role]),('untouched payload changed',lod,role)
  old_non=[q for q in oldp['parts']if '-mesh-'not in q['role']];new_non=[q for q in newp['parts']if '-mesh-'not in q['role']];assert old_non==new_non
  rows=descriptor(lod);assert len(rows)==nrod
  oo,okeep,oc=match(comps(ot[T]),rows,4);nn,nkeep,nc=match(comps(nt[T]),rows,8)
  assert oc==nc==12 and okeep==nkeep,('nonrod exact triangle normal or component mismatch',lod,len(okeep),len(nkeep))
  for old,new in zip(oo,nn):assert samebounds(old['localBounds'],new['localBounds']) and new['volumeMm3']<old['volumeMm3']
  # Convex inscribed sections + exact old local bounds prove no new volumes outside old rod boxes.
  # Lower/upper local Z envelopes are separated by 0.2mm; same-layer rods separated by source pitch.
  for i,(k,j,ax,n,bb)in enumerate(rows):
   for kk,jj,aa,nnn,bb2 in rows[i+1:]:
    if k!=kk or j!=jj:continue
    assert any(u[1]<v[0]-1e-6 or v[1]<u[0]-1e-6 for u,v in zip(bb,bb2)),('old local rod AABB collision',lod,k,j,ax,n,aa,nnn)
  r['records'][lod]={'oldSHA256':h,'newSHA256':sha(nb),'oldTriangles':oldn,'newTriangles':newn,'rodCount':nrod,'rodTrianglesOldEach':12,'rodTrianglesNewEach':28,'sameExactNonRodOrientedVerticesAndNormals':True,'fourOtherMaterialPayloadsExact':True,'materialsExact':True,'nonRodPartsManifestExact':True,'oldNewLocalBoundsMatched':True,'lowerUpperNoncontactGapMm':.2,'sourceRodDiameterUnknown':True,'minimumNormalCosine':min(q['normalMinCosine']for q in nn),'oldTotalRodVolumeMm3':sum(q['volumeMm3']for q in oo),'newTotalRodVolumeMm3':sum(q['volumeMm3']for q in nn)}
 r['status']='PASS_LOCAL_ROD_GEOMETRY_ONLY'
except Exception as e:r['status']='HOLD';r['error']=repr(e);raise
finally:(a.new/'rod8-delta-audit.json').write_text(json.dumps(r,indent=2)+'\n')
print(r['status'])
