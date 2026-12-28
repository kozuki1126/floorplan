#!/usr/bin/env python3
"""Independent actual GLB byte and raw triangle audit. No Blender or generator import."""
import collections,hashlib,json,math,struct,sys
from pathlib import Path
P=Path(sys.argv[1]);ID='horkos-f1-530s-unmounted-rigid-reference'
MATS={'chamber_top_open','chamber_rear_open','chamber_side_pair','chamber_front_header','chamber_front_inclined_frame','oil_pan_bottom_open','oil_pan_front_lip','rigid_drain_reference','F530_primary_frame','F530_secondary_frame','F530_primary_9_blades','F530_secondary_10_blades'}
EXPECT={'near':1532,'mid':1100,'far':668}
def H(b):return hashlib.sha256(b).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def near(a,b,tol=.025):return abs(a-b)<=tol
def bounds(tt):
 return [min(v[k]for t in tt for v in t)for k in range(3)]+[max(v[k]for t in tt for v in t)for k in range(3)]
def size(b):return [b[k+3]-b[k]for k in range(3)]
def close(a,b,tol=.025):return len(a)==len(b) and all(near(x,y,tol)for x,y in zip(a,b))
def parse(lod):
 f=P/f'{ID}-{lod}.glb';raw=f.read_bytes()
 assert raw[:4]==b'glTF'and struct.unpack_from('<II',raw,4)==(2,len(raw))and len(raw)<=1048576
 n,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a;j=json.loads(raw[20:20+n]);n2,t=struct.unpack_from('<II',raw,20+n);assert t==0x004e4942 and 28+n+n2==len(raw);buf=raw[28+n:]
 assert not j.get('images') and not j.get('textures')and not j.get('animations')and all('uri'not in b for b in j['buffers'])
 assert len(j['nodes'])==13 and len(j['meshes'])==12
 for nd in j['nodes']:assert not any(k in nd for k in ('matrix','translation','scale','rotation')),nd
 roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(roots)==1
 e=j['nodes'][roots[0]]['extras'];assert e['assetId']==ID and e['sku']=='F1-530S' and e['lod']==lod and e['nominalRigidExtentMm']==[505,270,355.1] and e['cartridgeNominalMm']==[500,300,30] and e['cartridgeActualMm']==[498,298,30] and e['cartridgeSourceId']=='F-530' and e['slopeDegreesReferenceEstimate']==60 and e['hoseCupBlindplateDamperOmitted'] and e['mountHolesOmitted'] and e['notMountedOrFunctional'] and e['sourcePrimaryBladeCount']==9 and e['sourceSecondaryBladeCount']==10 and e['farBladeProfileFlattened']==(lod=='far')
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert not a.get('sparse')and v['buffer']==0
  fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];n=struct.calcsize('<'+fmt*k)
  off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',n);assert off+(a['count']-1)*stride+n<=v.get('byteOffset',0)+v['byteLength']<=len(buf)
  return [struct.unpack_from('<'+fmt*k,buf,off+stride*i)for i in range(a['count'])]
 per={};mn=1
 for mesh in j['meshes']:
  assert len(mesh['primitives'])==1
  q=mesh['primitives'][0];assert q.get('mode',4)==4
  mat=j['materials'][q['material']];name=mat['name'];assert name in MATS and name not in per
  assert mat.get('alphaMode','OPAQUE')=='OPAQUE'and mat['pbrMetallicRoughness']['baseColorFactor'][-1]==1
  pp=[(1000*x,-1000*z,1000*y)for x,y,z in acc(q['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(q['attributes']['NORMAL'])];assert len(pp)==len(nn)and all(math.isfinite(x)for v in pp+nn for x in v)
  ids=[x[0]for x in acc(q['indices'])];assert len(ids)%3==0 and all(0<=i<len(pp)for i in ids);tris=[]
  for i in range(0,len(ids),3):
   a,b,c=ids[i:i+3];f=(pp[a],pp[b],pp[c]);v=cross(sub(f[1],f[0]),sub(f[2],f[0]));L=norm(v);assert L>1e-5,('degenerate',lod,name,f)
   for k in (a,b,c):x=dot(v,nn[k])/(L*norm(nn[k]));mn=min(mn,x);assert x>.999,(lod,name,x)
   tris.append(f)
  per[name]=tris
 assert set(per)==MATS and sum(map(len,per.values()))==EXPECT[lod]
 return raw,per,mn
def components(tt):
 # Independent position weld at one micron; actual direction, component positive volume.
 keys=[tuple(tuple(round(v*1000)for v in p)for p in t)for t in tt];E=collections.defaultdict(list);adj=collections.defaultdict(set)
 for j,k in enumerate(keys):
  assert len(set(k))==3
  for a,b in zip(k,k[1:]+k[:1]):E[tuple(sorted((a,b)))].append((j,a,b))
 for edge,L in E.items():
  assert len(L)==2 and L[0][1:]==L[1][1:][::-1],('nonmanifold or winding',edge,L)
  a,b=L[0][0],L[1][0];adj[a].add(b);adj[b].add(a)
 left=set(range(len(tt)));out=[]
 while left:
  q=[left.pop()];seen=[q[0]]
  while q:
   a=q.pop()
   for b in adj[a]&left:left.remove(b);q.append(b);seen.append(b)
  ts=[tt[i]for i in seen];bb=bounds(ts);origin=tuple(bb[k]for k in range(3));vol=sum(dot(sub(t[0],origin),cross(sub(t[1],origin),sub(t[2],origin)))/6 for t in ts)
  assert vol>1e-6,('nonpositive solid',bb,vol)
  out.append({'triangles':ts,'bounds':bb,'triangleCount':len(ts),'signedVolumeMm3':vol})
 return out
def first(tt,o,d):
 hits=[]
 for a,b,c in tt:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-8:continue
  v=sub(o,a);u=dot(v,h)/det
  if u<-1e-7 or u>1+1e-7:continue
  q=cross(v,e1);w=dot(d,q)/det
  if w<-1e-7 or u+w>1+1e-7:continue
  t=dot(e2,q)/det
  if t>=0:hits.append(t)
 return min(hits)if hits else None


S=.5;C=math.sqrt(3)/2
def cassette(p):
 x,y,z=p;v=z-315.1;return (x,y*S-v*C,y*C+v*S)
def world(x,p,q):return (x,p*S+q*C,315.1-p*C+q*S)
def map_tris(tt,f):return [tuple(f(p)for p in t)for t in tt]
counts={'chamber_top_open':1,'chamber_rear_open':1,'chamber_side_pair':2,'chamber_front_header':1,'chamber_front_inclined_frame':1,'oil_pan_bottom_open':1,'oil_pan_front_lip':1,'rigid_drain_reference':1,'F530_primary_frame':1,'F530_secondary_frame':1,'F530_primary_9_blades':9,'F530_secondary_10_blades':10}
out=[]
for lod in ('near','mid','far'):
 raw,per,nm=parse(lod);tt=[t for v in per.values()for t in v];b=bounds(tt)
 assert close(b,[-252.5,0,0,252.5,270,355.1]),(lod,b)
 seen=set()
 for t in tt:
  k=tuple(sorted(tuple(round(v*1000)for v in p)for p in t));assert k not in seen,('duplicate triangle',lod,k);seen.add(k)
 cc={k:components(v)for k,v in per.items()};assert {k:len(v)for k,v in cc.items()}==counts,(lod,{k:len(v)for k,v in cc.items()})
 assert close(bounds(per['chamber_top_open']),[-251.5,0,354.5,251.5,270,355.1])
 assert close(bounds(per['oil_pan_bottom_open']),[-252.5,167,18,252.5,270,30.1])
 assert close(bounds(per['rigid_drain_reference'])[:2],[217,227.5]) and close(bounds(per['rigid_drain_reference'])[3:5],[238,248.5])
 # Separate top/rear opening absolute edge checks deliberately examine only their nominated physical plates,
 # not simulated air or whole-assembly clearance. No hidden blind closure generated.
 rays=[]
 def test(role,o,d,hit):
  t=first(per[role],o,d);assert (t is not None)==hit,(lod,role,o,d,t,hit);rays.append({'role':role,'originMm':o,'direction':d,'hit':t})
 for x in(-210,0,210):
  for y in(41,130,224):test('chamber_top_open',(x,y,400),(0,0,-1),False)
 for x,y in [(-212,130),(212,130),(0,39),(0,226)]:test('chamber_top_open',(x,y,400),(0,0,-1),True)
 for x in(-210,0,210):
  for z in(109,200,314):test('chamber_rear_open',(x,300,z),(0,-1,0),False)
 for x,z in [(-212,200),(212,200),(0,107),(0,316)]:test('chamber_rear_open',(x,300,z),(0,-1,0),True)
 for role in ('oil_pan_bottom_open','rigid_drain_reference'):
  test(role,(227.5,238,-20),(0,0,1),False)
  test(role,(219.5,238,-20),(0,0,1),True)
 # Source left/right pan bottom B and C from top, plus 18mm drain lower datum.
 for x,expected in [(-251.5,29.577029703),(251.5,18.022970297)]:
  t=first(per['oil_pan_bottom_open'],(x,180,-10),(0,0,1));assert t is not None and near(t-10,expected)
 front=map_tris(per['F530_primary_frame'],cassette);rear=map_tris(per['F530_secondary_frame'],cassette)
 assert close(bounds(front+rear),[-249,15,0,249,313,30])
 assert close(bounds(front),[-249,15,0,249,313,14.9]) and close(bounds(rear),[-249,15,15.1,249,313,30])
 frontSupport=map_tris(per['chamber_front_inclined_frame'],cassette)
 for x,p,hit in [(0,164,False),(-249.2,164,False),(249.2,164,False),(0,14.8,False),(0,313.2,False),(-249.6,164,True),(249.6,164,True),(0,14.4,True),(0,313.6,True)]:
  t=first(frontSupport,(x,p,-10),(0,0,1));assert (t is not None)==hit,(lod,x,p,t,hit)
 bladeProof=[]
 for stage,n in [('primary',9),('secondary',10)]:
  role=f'F530_{stage}_{n}_blades';c=cc[role];local=[bounds(map_tris(v['triangles'],cassette))for v in c];cent=sorted((v[0]+v[3])/2 for v in local);expect=[(i-(n-1)/2)*50 for i in range(n)]
  assert close(cent,expect), (lod,role,cent,expect)
  assert all(near(q[1],34)and near(q[4],294) and q[0]>=-247 and q[3]<=247 and q[2]>=0 and q[5]<=30 for q in local)
  # Component-stage visibility occupancy from source count/pitch, NOT a through-flow or performance proof.
  localT=map_tris(per[role],cassette)
  for x in expect:
   t=first(localT,(x,164,-10),(0,0,1));assert t is not None;bladeProof.append({'role':role,'xMm':x,'localQFirstMm':t-10,'expectedHit':True})
  for x in [(a+b)/2 for a,b in zip(expect,expect[1:])]:
   t=first(localT,(x,164,-10),(0,0,1));assert t is None;bladeProof.append({'role':role,'xMm':x,'expectedHit':False})
  for v in local:
   assert (v[2]>=0 and v[5]<15) if stage=='primary' else (v[2]>15 and v[5]<=30)
 out.append({'lod':lod,'sha256':H(raw),'bytes':len(raw),'triangles':len(tt),'draws':len(per),'rigidReferenceBoundsMm':b,'openingTopMm':[423,185],'openingRearMm':[423,207],'normalMinCosine':nm,'componentCounts':counts,'componentProof':{k:[{a:v for a,v in c.items()if a!='triangles'}for c in vv]for k,vv in cc.items()},'isolatedOpeningAndDrainRays':rays,'cassetteLocalBoundsMm':bounds(front+rear),'visualFrontFrameClearanceEstimateMmPerEdge':.4,'frontFrameLocalOpeningRays':9,'bladeStageRays':bladeProof,'farProfileFlattened':lod=='far','visualAndMountLimits':'slope, exact bend radius and drain bore unmeasured; bolt holes/hose/cup/blind plate/fire shutter omitted; component sheet interface contacts may exist; no global penetration, flow, removal, grease/fire or installation certification','pass':True})
print(json.dumps({'terminal':'HORKOS_F1_530S_RAW_RIGID_REFERENCE_ONLY_PASS','assetId':ID,'scope':'raw shape and source datum only; no support/installation/flow/fire/operation certification, candidate whole visual HOLD absent exact1連 photograph, no registry or native changes','lods':out},indent=2))
