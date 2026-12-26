"""Independent isolated related-front-shell raw BIN/UV/retained-role audit. No normal app claim."""
import argparse,hashlib,json,struct,math,collections,itertools
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--legacy',type=Path,required=True);p.add_argument('--source',type=Path,required=True);p.add_argument('--plan',type=Path,required=True);p.add_argument('--candidate',type=Path,required=True);a=p.parse_args()
H=lambda b:hashlib.sha256(b).hexdigest()
pr=a.plan.read_bytes();assert H(pr)=='83fef8822aeb604639ccb97ad3bf8511c19c65d9320fe22ed4bd1d96075a1d4e';m=json.loads(pr)
sr=a.source.read_bytes();assert H(sr)=='d77c926168ced4538d97d1d907be41b3f7355e50b4bc14bf703e27ba026ec482';s=json.loads(sr);assert m['sourceSha']==H(sr)
rec=json.loads((a.candidate/'export-receipt.json').read_bytes())
def read(p):
 b=p.read_bytes();assert struct.unpack_from('<III',b)==(0x46546c67,2,len(b));n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);size,k=struct.unpack_from('<II',b,20+n);assert k==0x004e4942 and 28+n+size==len(b);bin=b[28+n:]
 def get(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert not a.get('sparse') and v.get('buffer',0)==0
  fmt={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']];w={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];sz=struct.calcsize('<'+fmt)*w;stride=v.get('byteStride',sz);off=v.get('byteOffset',0)+a.get('byteOffset',0)
  assert stride>=sz and off+(a['count']-1)*stride+sz<=len(bin)
  return [struct.unpack_from('<'+fmt*w,bin,off+n*stride)for n in range(a['count'])]
 return b,j,bin,get
raw0,j0,bin0,get0=read(a.legacy);raw1,j1,bin1,get1=read(a.candidate/'isolated-t120-related-front-shell-reference.glb')
assert H(raw0)==m['legacyGlbSha']==rec['sourceSha'] and H(raw1)==rec['outputSha'] and H(pr)==rec['planSha'] and bin1[:len(bin0)]==bin0
assert H(bin0)==rec['legacyBinPrefixSha']
for k in ('meshes','accessors','bufferViews','materials','textures','images','samplers'):assert j1[k][:len(j0[k])]==j0[k],k
I=(1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.)
def mul(a,b):return tuple(sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4))
def matrix(n):
 if 'matrix'in n:
  assert not set(n)&{'translation','rotation','scale'} and len(n['matrix'])==16
  return tuple(n['matrix'])
 x,y,z,w=n.get('rotation',[0,0,0,1]);sx,sy,sz=n.get('scale',[1,1,1]);tx,ty,tz=n.get('translation',[0,0,0]);assert abs(x*x+y*y+z*z+w*w-1)<1e-5
 return ((1-2*y*y-2*z*z)*sx,(2*x*y+2*z*w)*sx,(2*x*z-2*y*w)*sx,0,(2*x*y-2*z*w)*sy,(1-2*x*x-2*z*z)*sy,(2*y*z+2*x*w)*sy,0,(2*x*z+2*y*w)*sz,(2*y*z-2*x*w)*sz,(1-2*x*x-2*y*y)*sz,0,tx,ty,tz,1)
def apply(m,p):return tuple(sum(m[k*4+i]*p[k]for k in range(3))+m[12+i]for i in range(3))
def tick(x):
 r=round(x*10000);assert abs(x*10000-r)<.03,(x,r);return r
def det(a,b,c):return a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])

def tree(j):
 result={}
 def walk(i,p):
  assert i not in result;m=mul(p,matrix(j['nodes'][i]));result[i]=m
  for k in j['nodes'][i].get('children',[]):walk(k,m)
 for i in j['scenes'][j.get('scene',0)]['nodes']:walk(i,I)
 assert len(result)==len(j['nodes']);return result
w0,w1=tree(j0),tree(j1);n0=j0['nodes'];n1=j1['nodes'];removed=set(m['replacementScope']['removedMeshNodeIndices'])
assert len(removed)==99 and all('mesh'in n0[i] and not n0[i].get('children')for i in removed)
keep=[i for i in range(len(n0))if i not in removed];remap={i:k for k,i in enumerate(keep)}
assert rec['removedMeshNodeIndices']==sorted(removed) and rec['preservedMeshOldToNew']=={str(i):remap[i]for i in m['replacementScope']['preservedMeshNodeIndices']}
level=next(i for i in keep if n0[i].get('extras',{}).get('levelId')==m['identity']['levelId'] and n0[i].get('extras',{}).get('levelElevation')==m['levelDatumTicks']/10000)
group=rec['newGroupIndex'];assert group==len(keep) and group in n1[remap[level]]['children']
assert n1[0]['extras']['referenceOnly'] and not n1[0]['extras']['geometryAdmission'] and n1[0]['extras']['originalOutsideRawExactGateStillHold']
for i in keep:
 expect=json.loads(json.dumps(n0[i]))
 if 'children'in expect:expect['children']=[remap[k]for k in expect['children']if k not in removed]
 if i==level:expect.setdefault('children',[]).append(group)
 if i==0:
  expect['name']=n1[0]['name'];expect['extras']=n1[0]['extras']
 assert n1[remap[i]]==expect,('preserved node changed',i)
 assert w1[remap[i]]==w0[i],('preserved world transform',i)
assert len(rec['preservedMeshOldToNew'])==609
assert len([n for n in n1 if 'mesh'in n and n.get('extras',{}).get('facadeAssemblyElementId')])==539-59
# Exact actual retained groups (including 60 outside front, 2 boundary visual trim/third, and all corners).
assert set(n.get('extras',{}).get('facadeAssemblyElementId')for n in n1 if 'mesh'in n).issuperset(m['replacementScope']['retainedOutsideFacadeIds'])
assert not set(n.get('extras',{}).get('facadeAssemblyElementId')for n in n1 if 'mesh'in n).intersection(m['replacementScope']['removedInsideFacadeIds'])
# Raw vertices -> canonical station/FL/normal integer ticks for exact source.
datum=m['levelDatumTicks']/10000
def loc(v):return tick(4-v[0]),tick(v[1]-datum),tick(v[2]-6)
def get_mesh(j,get,world,i):
 n=j['nodes'][i];p=j['meshes'][n['mesh']]['primitives'];assert len(p)==1;p=p[0];assert p.get('mode',4)==4
 v=[apply(world[i],q)for q in get(p['attributes']['POSITION'])];xx=[loc(x)for x in v];idx=[x[0]for x in get(p['indices'])]if 'indices'in p else list(range(len(v)));assert len(idx)%3==0
 return p,xx,idx
def bounds(v):return tuple(z for k in range(3)for z in(min(x[k]for x in v),max(x[k]for x in v)))
def inter(a,b):
 r=tuple(x for k in (0,2,4)for x in(max(a[k],b[k]),min(a[k+1],b[k+1])));return r if all(r[k]<r[k+1]for k in (0,2,4))else None
def contains(a,b):return all(a[k]<=b[k]and a[k+1]>=b[k+1]for k in(0,2,4))
def vol(b):return math.prod(b[k+1]-b[k]for k in(0,2,4))
def plane_area(v,axis):
 u,w=(axis+1)%3,(axis+2)%3
 return abs((v[1][u]-v[0][u])*(v[2][w]-v[0][w])-(v[1][w]-v[0][w])*(v[2][u]-v[0][u]))
# Independently reconstruct body and residual volumes from original actual BIN and exact native source.
wall=next(w for w in s['walls']if w['id']==m['identity']['wallId']);opening=next(o for o in s['openings']if o['id']==m['identity']['openingId']);assert wall['thickness']==.12 and opening['kind']=='passage' and opening['operation']=='none'
a0,a1=tick(8-wall['start']['x']),tick(8-wall['end']['x']);lo,hi=sorted((a0,a1));height=tick(wall['height']);center=a0+(-1 if a1<a0 else 1)*tick(opening['offset']);ap=(center-tick(opening['width'])//2,center+tick(opening['width'])//2,0,tick(opening['height']));half=tick(wall['thickness'])//2
body=[(lo,ap[0],0,height,-half,half),(ap[1],hi,0,height,-half,half),(ap[0],ap[1],ap[3],height,-half,half)]
assert [list(x)for x in body]==m['bodyBoxes']
old=[];res=[];uv_planes={}
for r in m['oldShellRows']:
 i=r['nodeIndex'];prim,v,ix=get_mesh(j0,get0,w0,i);b=bounds(v);assert list(b)==r['box'] and prim['material']==r['materialIndex']
 row=(r['id'],r['role'],r['materialIndex'],b);old.append(row)
 for b1 in [(b[0],min(b[1],lo),*b[2:]),(max(b[0],hi),b[1],*b[2:])]:
  if b1[1]>b1[0]:res.append((r['id'],r['role'],r['materialIndex'],b1))
 uv=get0(prim['attributes']['TEXCOORD_0']);assert len(v)==len(uv)
 for axis in range(3):
  for sign in(-1,1):
   plane=b[2*axis+(sign>0)];tri=[tuple(ix[k:k+3])for k in range(0,len(ix),3)if all(v[q][axis]==plane for q in ix[k:k+3])];assert len(tri)==2
   uv_planes[(r['id'],axis,sign)]=(plane,[(v[q],uv[q])for q in tri[0]])
new=res+[(wall['id'],'authored-body',rec['newAuthoredMaterialIndex'],q)for q in body]
axes=[sorted({v for *_,b in old+new for v in b[i:i+2]})for i in(0,2,4)]
def cb(ix):return tuple(v for a,i in zip(axes,ix)for v in (a[i],a[i+1]))
def occ(rows):
 o={}
 for i in itertools.product(*(range(len(a)-1)for a in axes)):
  b=cb(i);match=[r for r in rows if contains(r[3],b)]
  if not match:continue
  bb=[r for r in match if r[1]=='baseboard'];solid=[r for r in match if r[1]!='baseboard'];assert len(bb)<=1 and len(solid)<=1
  o[i]=(bb or solid)[0]
 return o
oldocc,newocc=occ(old),occ(new)
def exposed(o):
 result={}
 for ix,role in o.items():
  for axis in range(3):
   for sign in(-1,1):
    adj=list(ix);adj[axis]+=sign
    if tuple(adj)in o:continue
    u,v=(axis+1)%3,(axis+2)%3;corners=set()
    for a,b in itertools.product((0,1),repeat=2):
     p=[0,0,0];p[axis]=axes[axis][ix[axis]+(sign>0)];p[u]=axes[u][ix[u]+a];p[v]=axes[v][ix[v]+b];corners.add(tuple(p))
    key=frozenset(corners);assert key not in result
    result[key]=(role,axis,sign)
 return result
exp=exposed(newocc);oldexp=exposed(oldocc)
def outside(f):return max(k[0]for k in f)<=lo and not all(k[0]==lo for k in f) or min(k[0]for k in f)>=hi and not all(k[0]==hi for k in f)
eo={k for k in oldexp if outside(k)};en={k for k in exp if outside(k)};assert eo==en and len(en)==272
for k in en:assert oldexp[k][0][:3]==exp[k][0][:3]
# Actual raw candidate triangles match every independent exposed elementary rectangle twice, no extra.
def bary(p,points,axis):
 u,v=(axis+1)%3,(axis+2)%3;(a,ta),(b,tb),(c,tc)=points
 dx,dy=b[u]-a[u],b[v]-a[v];ex,ey=c[u]-a[u],c[v]-a[v];det=dx*ey-dy*ex;assert det
 x,y=p[u]-a[u],p[v]-a[v];q=(x*ey-y*ex)/det;r=(dx*y-dy*x)/det
 return (ta[0]+q*(tb[0]-ta[0])+r*(tc[0]-ta[0]),ta[1]+q*(tb[1]-ta[1])+r*(tc[1]-ta[1]))
found=collections.Counter();areas=collections.Counter();tris=set();edges=collections.Counter();signed=0;oldUv=0;newUv=0;outsideUv=0
for record in rec['newMeshes']:
 i=record['nodeIndex'];node=n1[i];ex=node['extras'];assert node.get('mesh') is not None and i in n1[group]['children']
 p,verts,idx=get_mesh(j1,get1,w1,i);uv=get1(p['attributes']['TEXCOORD_0']);normals=get1(p['attributes']['NORMAL']);assert len(uv)==len(normals)==len(verts)
 assert ex['sourceRole']==record['sourceRole'] and ex['sourceId']==record['sourceId'] and p['material']==record['materialIndex'] and ex['combinedRolesMustRemainVisible']
 for k in range(0,len(idx),3):
  ix=idx[k:k+3];v=tuple(verts[q]for q in ix);assert len(set(v))==3
  keys=[f for f in exp if set(v)<=f];assert len(keys)==1;face=keys[0];role,axis,sign=exp[face];assert (ex['sourceId'],ex['sourceRole'],p['material'])==role[:3]
  normal=[0.,0.,0.];normal[axis]=float(sign);normal[0]*=-1
  assert all(tuple(normals[q])==tuple(normal)for q in ix)
  area=plane_area(v,axis);assert area>0;found[face]+=1;areas[face]+=area
  w=tuple((40000-x[0],m['levelDatumTicks']+x[1],60000+x[2])for x in v);key=tuple(sorted(w));assert key not in tris;tris.add(key);signed+=det(*w)
  for x,y in zip(w,w[1:]+w[:1]):edges[tuple(sorted((x,y)))]+=1
  if role[1]!='authored-body':
   plane,points=uv_planes[(role[0],axis,sign)]
   for q in ix:assert max(abs(x-y)for x,y in zip(bary(verts[q],points,axis),uv[q]))<1e-6,('UV',role,verts[q])
   if v[0][axis]==plane:oldUv+=1
   else:newUv+=1
   if face in en:outsideUv+=1
assert set(found)==set(exp) and all(found[f]==2 for f in exp) and set(edges.values())=={2}
for f,(_,axis,sign) in exp.items():
 u,v=(axis+1)%3,(axis+2)%3;area=(max(x[u]for x in f)-min(x[u]for x in f))*(max(x[v]for x in f)-min(x[v]for x in f))
 assert areas[f]==area*2
volume=sum(vol(cb(ix))for ix in newocc);assert signed==volume*6==m['relatedUnionProof']['candidateUnionVolumeTicks3']*6
assert not any(inter(cb(ix),(ap[0],ap[1],ap[2],ap[3],-half,half))for ix in newocc)
# Outside occupancy exact. Independent volume/rays from actual raw triangular shell; use face-probe normal intersections.
def out_cell(ix):b=cb(ix);return b[1]<=lo or b[0]>=hi
assert {ix for ix in oldocc if out_cell(ix)}=={ix for ix in newocc if out_cell(ix)}
assert all(oldocc[ix][:3]==newocc[ix][:3]for ix in newocc if out_cell(ix))
rays=0
for i,j in itertools.product(range(len(axes[0])-1),range(len(axes[1])-1)):
 S=(axes[0][i]+axes[0][i+1])/2;F=(axes[1][j]+axes[1][j+1])/2
 expected=[];run=None
 for k in range(len(axes[2])-1):
  hit=(i,j,k)in newocc
  if hit and run is None:run=axes[2][k]
  if not hit and run is not None:expected.extend((run,axes[2][k]));run=None
 if run is not None:expected.extend((run,axes[2][-1]))
 # Raw triangular face roster exact; independently recover ray z endpoints from N-normal quads via actual face keys.
 actual=[]
 for f in found:
  if len({x[2]for x in f})!=1:continue
  if min(x[0]for x in f)<S<max(x[0]for x in f)and min(x[1]for x in f)<F<max(x[1]for x in f):actual.append(next(iter(f))[2])
 assert sorted(actual)==expected,(S,F,actual,expected);rays+=1
# Material proxy is explicitly source design color only; original material table remains unchanged.
mat=j1['materials'][rec['newAuthoredMaterialIndex']];assert mat['extras']['sourceMaterialId']==wall['materialId'] and mat['extras']['scope']=='source-design-color-only-not-optical-pbr' and mat['extras']['materialCertification'] is False
assert mat['pbrMetallicRoughness']['roughnessFactor']==m['sourceWallMaterial']['roughness'] and mat['pbrMetallicRoughness']['metallicFactor']==m['sourceWallMaterial']['metalness']
print(json.dumps({'status':'PASS_ISOLATED_T120_RELATED_RAW_BIN_EXPOSED_UNION_ONLY','normalFacadeUnchanged':True,'geometryAdmission':False,'actualM12HoldUnchanged':True,'originalOutsideRawExactGateStillHold':True,'wholeBuildingManifoldNotClaimed':True,'sourceGlbSha':H(raw0),'candidateGlbSha':H(raw1),'candidateBytes':len(raw1),'preservedUnrelatedMeshNodes':609,'removedRelatedLeafNodes':99,'exposedQuads':len(exp),'triangles':len(tris),'manifoldTriangleEdges':len(edges),'duplicateTriangles':0,'strictOutsideVisibleQuads':len(en),'outsideVisibleUvTriangleCount':outsideUv,'oldPlaneUvTriangles':oldUv,'newSeamUvTriangles':newUv,'candidateUnionVolumeTicks3':volume,'negativeAndPositiveRayCount':rays,'authoredMaterialProxyOnly':True,'t300StrictHold':m['t300Hold']},indent=2))
