#!/usr/bin/env python3
"""Independent actual GLB byte and raw triangle audit. No Blender or generator import."""
import collections,hashlib,json,math,struct,sys
from pathlib import Path
P=Path(sys.argv[1]);ID='maruzen-mew-s350-closed-off-float-stop-unmounted-reference'
MATS={'SUS430_body_number4_proxy','SUS304_wet_lids_pots_drain_proxy','dark_NBR_panel_OFF_proxy','orange_control_graphic_proxy','green_drain_lever_proxy'}
EXPECT={'near':2808,'mid':1740,'far':480}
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
 assert len(j['nodes'])==6 and len(j['meshes'])==5
 for nd in j['nodes']:assert not any(k in nd for k in ('matrix','translation','scale','rotation')),nd
 roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(roots)==1
 e=j['nodes'][roots[0]]['extras'];assert e['assetId']==ID and e['sku']=='MEW-S350' and e['lod']==lod and e['nominalMm']==[350,450,260] and e['modeledReferenceMm']==[350,475,270]and e['referenceHeightEstimated'] and not e['floatStopInstalled'] and e['sourceFloatStopInstalledWidthMm']==370 and e['tabletopLocalZ0NotHost']and not e['operationCertified']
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
def area(poly):return .5*abs(sum(a[0]*b[1]-a[1]*b[0]for a,b in zip(poly,poly[1:]+poly[:1])))if len(poly)>2 else 0
def orient(a,b,p):return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
def intersection(a,b):
 p=list(a);sgn=1 if orient(b[0],b[1],b[2])>=0 else -1
 for c,d in zip(b,b[1:]+b[:1]):
  if not p:return 0.
  q=[]
  for u,v in zip(p,p[1:]+p[:1]):
   fu=orient(c,d,u)*sgn;fv=orient(c,d,v)*sgn;iu,iv=fu>=-1e-8,fv>=-1e-8
   if iu:q.append(u)
   if iu!=iv:
    t=fu/(fu-fv);q.append((u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])))
  p=q
 return area(p)
def coplanar(tt):
 groups=collections.defaultdict(list);m=0;pairs=0
 for t in tt:
  v=cross(sub(t[1],t[0]),sub(t[2],t[0]));L=norm(v);u=tuple(x/L for x in v);ax=max(range(3),key=lambda k:abs(u[k]))
  if u[ax]<0:u=tuple(-x for x in u)
  k=tuple(round(x,6)for x in u)+(round(dot(u,t[0]),3),);keep=[i for i in range(3)if i!=ax];a=[tuple(p[i]for i in keep)for p in t];bb=[min(p[k]for p in a)for k in(0,1)]+[max(p[k]for p in a)for k in(0,1)]
  groups[k].append((a,bb,abs(u[ax])))
 for g in groups.values():
  g.sort(key=lambda x:x[1][0])
  for i,(a,ab,s)in enumerate(g):
   for b,bb,_ in g[i+1:]:
    if bb[0]>=ab[2]-1e-7:break
    if min(ab[3],bb[3])-max(ab[1],bb[1])<=1e-7:continue
    v=intersection(a,b)/s;m=max(m,v);pairs+=1;assert v<.05,('coplanar area mm2',v,a,b)
 return {'maxAreaMm2':m,'candidatePairs':pairs}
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
def groups_select(cc,wd,z0,z1=None):
 return [c for c in cc if close(size(c['bounds'])[:2],wd)and near(c['bounds'][2],z0)and (z1 is None or near(c['bounds'][5],z1))]
ret=[]
for lod in ('near','mid','far'):
 raw,per,nm=parse(lod);tt=[t for ts in per.values()for t in ts]
 b=bounds(tt);assert close(b,[-175,-250,0,175,225,270]),(lod,b)
 body=per['SUS430_body_number4_proxy'];assert close(bounds(body),[-175,-225,17.2,175,225,260])
 seen=set()
 for t in tt:
  k=tuple(sorted(tuple(round(v*1000)for v in p)for p in t));assert k not in seen,('duplicate triangle',lod,k);seen.add(k)
 cc={k:components(ts)for k,ts in per.items()};far=lod=='far'
 expect={'SUS430_body_number4_proxy':3 if far else 9,'SUS304_wet_lids_pots_drain_proxy':9 if far else 14,'dark_NBR_panel_OFF_proxy':8,'orange_control_graphic_proxy':1 if far else 2,'green_drain_lever_proxy':1}
 assert {k:len(v)for k,v in cc.items()}==expect,(lod,{k:len(v)for k,v in cc.items()})
 wet=cc['SUS304_wet_lids_pots_drain_proxy'];dark=cc['dark_NBR_panel_OFF_proxy']
 lids=groups_select(wet,[325,176],260.2,263.7 if far else 264.4);assert len(lids)==2
 centers=sorted((c['bounds'][1]+c['bounds'][4])/2 for c in lids);assert close(centers,[-56,121])
 lidCup=[]
 for c in lids:
  y=(c['bounds'][1]+c['bounds'][4])/2;t=first(c['triangles'],(0,y,300),(0,0,-1));assert t is not None and near(300-t,261.5),(lod,c['bounds'],t);lidCup.append(300-t)
 pans=[];tank=[]
 if not far:
  flanges=groups_select(wet,[325,176],258,260);assert len(flanges)==2
  for c in flanges:
   y=(c['bounds'][1]+c['bounds'][4])/2;assert first(c['triangles'],(0,y,300),(0,0,-1))is None
  pots=groups_select(wet,[310,164],110,257.8);assert len(pots)==2
  for c in pots:
   y=(c['bounds'][1]+c['bounds'][4])/2;t=first(c['triangles'],(0,y,300),(0,0,-1));assert t is not None and near(300-t,111.2);pans.append(300-t)
  tanks=groups_select(wet,[315,370],97.8,257.8);assert len(tanks)==1
  t=first(tanks[0]['triangles'],(0,30,300),(0,0,-1));assert t is not None and near(300-t,99);tank=[300-t]
 feet=[c for c in dark if near(c['bounds'][2],0)and near(c['bounds'][5],17)];assert len(feet)==4
 xy=sorted(((c['bounds'][0]+c['bounds'][3])/2,(c['bounds'][1]+c['bounds'][4])/2)for c in feet)
 assert all(close(a,b)for a,b in zip(xy,[(-149,-174),(-149,202),(149,-174),(149,202)])),(lod,xy)
 nozzle=[c for c in wet if near(c['bounds'][1],-250)];assert len(nozzle)==1
 assert first(nozzle[0]['triangles'],(-135,-270,40),(0,1,0))is None
 nt=first(nozzle[0]['triangles'],(-130.5,-270,40),(0,1,0));assert nt is not None and near(-270+nt,-250),(lod,nt)
 # Separate OFF control faces: all fixed front controls must be visible before recessed body.
 controls=[]
 for x in(-1,28,90):
  t=first(per['dark_NBR_panel_OFF_proxy'],(x,-270,44),(0,1,0));assert t is not None and -270+t<-224.6;controls.append(-270+t)
 plane=coplanar(tt);ret.append({'lod':lod,'sha256':H(raw),'bytes':len(raw),'triangles':len(tt),'draws':len(per),'boundsMm':b,'bodyBoundsMm':bounds(body),'normalMinCosine':nm,'componentCounts':expect,'componentProof':{k:[{a:v for a,v in c.items()if a!='triangles'}for c in vv]for k,vv in cc.items()},'sourceLidCentersYmm':centers,'lidCupFloorMm':lidCup,'truePotCavityFloorMm':pans,'trueTankCavityFloorMm':tank,'farInteriorOmitted':far,'footCentresMm':xy,'openHoseTipYmm':-270+nt,'frontControlFirstHitYmm':controls,'coplanar':plane,'pass':True})
print(json.dumps({'terminal':'MEW_S350_RAW_CLOSED_STATIC_REFERENCE_PASS_ONLY','assetId':ID,'nominalMm':[350,450,260],'modeledReferenceMm':[350,475,270],'heightEstimate':True,'sourceFloatStopInstalledWidthMm':370,'floatStopInstalled':False,'noHoseCordFluidOrOperation':True,'actualSupportAndInstallationUnverified':True,'lods':ret},indent=2))
