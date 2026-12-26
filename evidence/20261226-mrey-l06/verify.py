"""Independent exact raw GLB verifier for MREY-L06 reference. No bpy import or generator coupling; generic math adopted from strict prior audit."""
import json,struct,math,sys,hashlib,collections
from pathlib import Path
ID='maruzen-mreyl06-fixed-lift1215-reference'
LIM={'near':12000,'mid':3000,'far':500}
def vsub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def raw(p):
 b=p.read_bytes();magic,v,size=struct.unpack_from("<4sII",b);assert magic==b"glTF" and v==2 and size==len(b)
 n,k=struct.unpack_from("<I4s",b,12);assert k==b"JSON";d=json.loads(b[20:20+n]);s=20+n
 m,k=struct.unpack_from("<I4s",b,s);assert k==b"BIN\x00";data=b[s+8:s+8+m]
 def acc(i):
  q=d["accessors"][i];w=d["bufferViews"][q["bufferView"]];fmt="<"+{5126:"f",5123:"H",5125:"I",5121:"B"}[q["componentType"]]*{"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[q["type"]]
  a=w.get("byteOffset",0)+q.get("byteOffset",0);step=w.get("byteStride",struct.calcsize(fmt))
  return [struct.unpack_from(fmt,data,a+j*step) for j in range(q["count"])]
 def xyz(v):return [(x,-z,y) for x,y,z in v]
 v=[];t=[];draw=0;normal_min=1;role_counts={};role_points={};role_triangles={}
 for q in d["nodes"]:
  if "mesh" not in q:continue
  assert q.get("translation",[0,0,0])==[0,0,0] and q.get("rotation",[0,0,0,1])==[0,0,0,1] and q.get("scale",[1,1,1])==[1,1,1] and "matrix" not in q
  for prm in d["meshes"][q["mesh"]]["primitives"]:
   assert prm.get("mode",4)==4
   vv=xyz(acc(prm["attributes"]["POSITION"]));nn=xyz(acc(prm["attributes"]["NORMAL"]));ind=[i[0] for i in acc(prm["indices"])]
   assert len(ind)%3==0 and max(ind)<len(vv);v.extend(vv);draw+=1
   mat=d["materials"][prm["material"]];name=mat["name"];assert name not in role_counts;role_counts[name]=len(ind)//3;role_points[name]=vv;role_triangles[name]=[]
   assert mat.get("alphaMode","OPAQUE")=="OPAQUE" and mat.get("doubleSided")==True and not mat.get("emissiveTexture") and not mat.get("normalTexture") and not mat["pbrMetallicRoughness"].get("baseColorTexture")
   for j in range(0,len(ind),3):
    ids=ind[j:j+3];a,b,c=[vv[i] for i in ids];t.append((a,b,c));role_triangles[name].append((a,b,c))
    face=cross(vsub(b,a),vsub(c,a));ln=norm(face);assert ln>1e-12
    for i in ids:
     qn=nn[i];score=dot(face,qn)/(ln*norm(qn));normal_min=min(normal_min,score)
     assert score>.99,("normal",score,ids)
 return d,v,t,draw,normal_min,role_counts,role_points,role_triangles
def zhits(x,y,ts):
 result=[]
 for a,b,c in ts:
  den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-14:continue
  u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den
  v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den
  if min(u,v,1-u-v)>=-1e-8:result.append(u*a[2]+v*b[2]+(1-u-v)*c[2])
 return result
def cross2(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def area(p):return abs(sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p))))/2 if len(p)>2 else 0
def overlap(a,b):
 # Sutherland-Hodgman clip of triangle a against triangle b.
 if cross2(*b)<0:b=b[::-1]
 poly=list(a)
 for j in range(3):
  s,e=b[j],b[(j+1)%3];out=[]
  if not poly:return 0
  for i,x in enumerate(poly):
   y=poly[(i+1)%len(poly)];cx=cross2(s,e,x);cy=cross2(s,e,y);ix=cx>=-1e-11;iy=cy>=-1e-11
   if ix:out.append(x)
   if ix!=iy and abs(cx-cy)>1e-18:
    h=cx/(cx-cy);out.append(tuple(x[k]+h*(y[k]-x[k]) for k in range(2)))
  poly=out
 return area(poly)
def axis_overlap(ts):
 bins={}
 for i,t in enumerate(ts):
  for axis in range(3):
   if max(p[axis] for p in t)-min(p[axis] for p in t)<1e-7:
    k=(axis,round(t[0][axis],6));bins.setdefault(k,[]).append((i,tuple(tuple(p[j] for j in range(3) if j!=axis) for p in t)))
 maxa=0
 for arr in bins.values():
  for i,(aid,a) in enumerate(arr):
   for bid,b in arr[i+1:]:
    if any(max(p[k] for p in a)<=min(p[k] for p in b)+1e-9 or max(p[k] for p in b)<=min(p[k] for p in a)+1e-9 for k in range(2)):continue
    z=overlap(a,b);maxa=max(maxa,z);assert z<1e-9,("axis coplanar area mm2",z*1e6,aid,bid)
 return maxa*1e6
# Reuse vertical ray intersection on rotated coordinate system for front/back tests.
def yhits(x,z,ts):
 rotated=[tuple((a,c,b) for a,b,c in t) for t in ts]
 return zhits(x,z,rotated)


def xhits(y,z,ts):return zhits(y,z,[tuple((b,c,a)for a,b,c in t)for t in ts])
def has(h,v,tol=.00008):return any(abs(x-v)<tol for x in h)

# Generic coplanar overlap in arbitrary planes, quantized normal+plane key.
def plane_overlap(ts):
 bins={}
 for i,t in enumerate(ts):
  e=vsub(t[1],t[0]);n=cross(e,vsub(t[2],t[0]));ln=norm(n);n=tuple(a/ln for a in n)
  j=max(range(3),key=lambda k:abs(n[k]))
  if n[j]<0:n=tuple(-a for a in n)
  key=(*[round(a,6)for a in n],round(dot(n,t[0]),6));u=tuple(a/norm(e)for a in e)
  bins.setdefault(key,[]).append((i,t,n,j))
 maximum=0
 for arr in bins.values():
  for k,(aid,a,n,j) in enumerate(arr):
   pa=[tuple(p[q]for q in range(3)if q!=j)for p in a]
   for bid,b,_,_ in arr[k+1:]:
    pb=[tuple(p[q]for q in range(3)if q!=j)for p in b]
    if any(max(p[q]for p in pa)<=min(p[q]for p in pb)+1e-9 or max(p[q]for p in pb)<=min(p[q]for p in pa)+1e-9 for q in range(2)):continue
    z=overlap(pa,pb)/abs(n[j]);maximum=max(maximum,z);assert z<1e-9,('coplanar positive mm2',z*1e6,aid,bid)
 return maximum*1e6

def approx(a,b,tol=1e-6):return abs(a-b)<=tol
def bounds(v):
 assert v
 return [min(a[i]for a in v)for i in range(3)],[max(a[i]for a in v)for i in range(3)]

# Mesh connectivity by exact 1um welded vertices; each solid independently closed and outward.
# Clear glass intentionally separate single surface, exactly two triangles/4 boundary edges.
def components(ts,is_pane):
 verts={};par=list(range(len(ts)))
 def find(i):
  while par[i]!=i:par[i]=par[par[i]];i=par[i]
  return i
 def union(a,b):
  a,b=find(a),find(b)
  if a!=b:par[b]=a
 for i,tr in enumerate(ts):
  for q in tr:
   k=tuple(round(x,6)for x in q)
   if k in verts:union(verts[k],i)
   else:verts[k]=i
 groups=collections.defaultdict(list)
 for i,t in enumerate(ts):groups[find(i)].append(t)
 ret=[]
 for t in groups.values():
  e=collections.Counter();w=collections.Counter();vol=0;vs=[]
  for tri in t:
   a,b,c=tri;vol+=dot(a,cross(b,c))/6;vv=[tuple(round(x,6)for x in q)for q in tri];vs.extend(tri)
   for a,b in zip(vv,vv[1:]+vv[:1]):
    assert a!=b;k=tuple(sorted((a,b)));e[k]+=1;w[k]+=1 if a<b else -1
  if is_pane:assert len(t) in (8,12,20) and list(e.values()).count(1)==len(t) and list(e.values()).count(2)==len(t) and all(w[k]==0 for k,n in e.items()if n==2)
  else:assert all(n==2 and w[k]==0 for k,n in e.items()) and vol>1e-12,('welded or signed volume',len(t),vol)
  lo,hi=bounds(vs);ret.append(dict(lo=lo,hi=hi,triangles=len(t),volume=vol))
 return ret
def eq(a,b):return all(approx(x,y)for x,y in zip(a,b))
def count_box(cs,l,h):return sum(eq(q['lo'],l)and eq(q['hi'],h)for q in cs)

MATS={
 'body_sus430_no4_source_proxy':([.47,.49,.51,1],.36,.58),
 'guard_lift_sus304_source_proxy':([.54,.56,.58,1],.30,.65),
 'basket_wire_finish_unknown_proxy':([.45,.47,.49,1],.34,.60),
 'slate_control_panel_proxy':([.28,.34,.38,1],.46,.06),
 'dark_off_controls_proxy':([.055,.064,.073,1],.42,.02),
}
EXPECTED={'near':7988,'mid':2988,'far':496}
EXPECTED_ROLES={'near':[92,3600,3648,120,528],'mid':[92,1696,960,56,184],'far':[48,196,144,24,84]} # froze after V2 pure strict pass
def inspect(lod,rt):
 assert set(rt)==set(MATS)
 allts=[t for ts in rt.values()for t in ts];v=[p for t in allts for p in t]
 lo,hi=bounds(v)
 assert all(math.isfinite(c)for a in v for c in a)and eq(lo,[-.300,-.300,0])and eq(hi,[.300,.300,1.215]),(lod,'model reference AABB',lo,hi)
 assert len(allts)<=LIM[lod],(lod,'triangle budget',len(allts),LIM[lod])
 assert len(allts)==EXPECTED[lod] and [len(rt[k])for k in MATS]==EXPECTED_ROLES[lod],(lod,'exact triangle/role counts',len(allts),EXPECTED[lod])
 assert len({tuple(sorted(tuple(round(a,8)for a in q)for q in tr))for tr in allts})==len(allts),('duplicate triangles',lod)
 comps={k:components(ts,False)for k,ts in rt.items()}
 body,ss,bsk,blue,dark=(comps[k]for k in MATS)
 # Exact source body/backguard and independent static whole extent.
 blo,bhi=bounds([p for t in rt['body_sus430_no4_source_proxy']for p in t]);assert eq(blo,[-.300,-.297,.150])and eq(bhi,[.300,.300,.855]),(lod,'body proxy limits',blo,bhi)
 assert count_box(ss,[-.229,.290,.85501],[.229,.29999,.950])==1,(lod,'BG950')
 rays={}
 # Manufacturer foot centers: W340, D380, offsets L/R130 F105 B115, H150.
 for x in(-.170,.170):
  for y in(-.195,.185):
   ray=zhits(x,y,rt['guard_lift_sus304_source_proxy']);assert has(ray,0),(lod,'foot bottom',x,y,ray)
   assert has(ray,.14999),(lod,'foot upper',x,y,ray)
 rays['footSourcePitch']=4
 # Exactly six independent lift caps in fixed one-high right-front drawing pose.
 for x in(-.260,.260):
  for y in(-.145,.005,.155):
   high=x>0 and y==-.145;top=1.215 if high else 1.055;rim=1.005 if high else .855;cx=-.100 if x<0 else .100
   assert count_box(dark,[x-.011,y-.011,top-.036],[x+.011,y+.011,top])==1,(lod,'lift cap',x,y,top)
   assert has(zhits(x,y,rt['dark_off_controls_proxy']),top),(lod,'cap top ray',x,y)
   assert has(zhits(x,y,rt['guard_lift_sus304_source_proxy']),.85501),(lod,'shaft bottom ray',x,y)
   if lod=='far'and not high:
    assert count_box(bsk,[cx-.066,y-.066,.80002],[cx+.066,y+.066,rim])==1,(lod,'low far basket cue',cx,y)
    assert has(zhits(cx,y,rt['basket_wire_finish_unknown_proxy']),rim)
   else:
    assert count_box(bsk,[cx-.066,y-.066,rim-.003],[cx+.066,y+.066,rim])==1,(lod,'basket rim',cx,y)
    center=zhits(cx,y,rt['basket_wire_finish_unknown_proxy'])
    assert not has(center,rim)and not has(center,rim-.003),(lod,'open basket rim center',cx,y,center)
    rimray=zhits(cx+.0645,y,rt['basket_wire_finish_unknown_proxy']);assert has(rimray,rim)and has(rimray,rim-.003),(lod,'basket ring ray',cx,y,rimray)
    if lod!='far':
     assert count_box(bsk,[cx-.049,y-.049,rim-.170],[cx+.049,y+.049,rim-.167])==1,(lod,'basket base ring',cx,y)
     assert count_box(ss,[cx-.072,y-.072,rim-.00605],[cx+.072,y+.072,rim-.00005])==1,(lod,'receiver ring',cx,y)
     rx=zhits(cx+.069,y,rt['guard_lift_sus304_source_proxy']);assert has(rx,rim-.00605)and has(rx,rim-.00005),(lod,'receiver rod ring ray',cx,y,rx)
     centerdeck=zhits(cx,y,rt['guard_lift_sus304_source_proxy'])
     assert not has(centerdeck,.795)and not has(centerdeck,.800),(lod,'true deck opening center',cx,y,centerdeck)
     adjacent=zhits(cx+.075,y,rt['guard_lift_sus304_source_proxy']);assert has(adjacent,.795)and has(adjacent,.800),(lod,'deck outside opening',cx,y,adjacent)
 rays['distinctLiftCaps']=6;rays['sixBasketRimsOrFarCues']=6;rays['nearMidTrueDeckOpenings']=0 if lod=='far'else 6
 # Source no gas chimney; only narrow lift components above the body/guard.
 for c in body:assert c['hi'][2]<=.855001
 for c in ss: 
  if c['hi'][2]>1.05:assert c['hi'][0]-c['lo'][0]<.15 and c['hi'][1]-c['lo'][1]<.15,(lod,'unexpected broad high component',c)
 # Fix no manufacturing/load/contact certification; strict geometry output only.
 coplanar=axis_overlap(allts);plane=plane_overlap(allts)
 return {'triangles':len(allts),'roleTriangles':{k:len(v)for k,v in rt.items()},'roleComponents':{k:len(v)for k,v in comps.items()},'AABBmm':[[x*1000 for x in lo],[x*1000 for x in hi]],'maxAxisCoplanarMm2':coplanar,'maxPlaneCoplanarMm2':plane,'sourceRays':rays,'scope':'reference geometry only, no physical validation'}
def main(root):
 result={}
 assert EXPECTED,'freeze independent pure verified counts before raw export'
 for lod,lim in LIM.items():
  p=root/(ID+'-'+lod+'.glb');d,v,t,draw,nmin,roles,pts,rt=raw(p)
  assert draw==5 and len(d['materials'])==5 and p.stat().st_size<=1024*1024 and not d.get('textures')and not d.get('images')and not d.get('animations')
  assert set(roles)==set(MATS)and sum(roles.values())==len(t)
  assert any(n.get('extras',{}).get('assetId')==ID and n.get('extras',{}).get('lod')==lod and n.get('extras',{}).get('supportSurface')==False and n.get('extras',{}).get('installationVerified')==False and n.get('extras',{}).get('staticOff')==True for n in d['nodes'])
  for m in d['materials']:
   rgba,rough,metal=MATS[m['name']];pb=m['pbrMetallicRoughness'];assert all(abs(a-b)<1e-5 for a,b in zip(pb.get('baseColorFactor',[1]*4),rgba))and abs(pb.get('metallicFactor',1)-metal)<1e-5 and abs(pb.get('roughnessFactor',1)-rough)<1e-5 and not any(m.get('emissiveFactor',[0,0,0]))
  result[lod]={**inspect(lod,rt),'draws':draw,'minimumNormalAgreement':nmin,'glbBytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
 (root/'raw-audit.json').write_text(json.dumps({'status':'PASS','sourceNominal':[600,600,800],'sourceStaticReference':[600,600,1215],'installedEnvelope':None,'sourceDoorOpenProjectionMm':430,'sourceAdjustMm':[-5,30],'actualSafety':None,'raw':result},indent=2)+'\n')
 print(json.dumps(result,indent=2))
if __name__=='__main__':main(Path(sys.argv[1]))
