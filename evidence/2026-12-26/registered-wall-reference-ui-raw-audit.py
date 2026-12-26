"""Independent raw GLB geometry audit for general wall design reference, synthetic source only.
No app renderer or normal output access. Re-derive wall/opening station geometry from source JSON.
"""
import argparse,hashlib,json,struct,collections,math
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],required=True);a=p.parse_args()
sha=lambda x:hashlib.sha256(x).hexdigest()
def grid(x):
 z=round(x*10000);assert abs(x*10000-z)<1e-5;return z
def rawgrid(p):
 r=tuple(round(x*10000)for x in p);assert max(abs(x*10000-v)for x,v in zip(p,r))<.02,(p,r);return r
def qpoint(p):return(grid(p['x']),grid(p['y']))
def axis(a,b):
 dx=b[0]-a[0];dy=b[1]-a[1];assert (dx==0)!=(dy==0);length=abs(dx)+abs(dy);return (dx//length,dy//length),length
def readglb(path):
 b=path.read_bytes();assert struct.unpack_from('<III',b)==(0x46546c67,2,len(b));n,k=struct.unpack_from('<II',b,12);assert k==0x4e4f534a;j=json.loads(b[20:20+n]);length,k=struct.unpack_from('<II',b,20+n);assert k==0x004e4942 and 28+n+length==len(b);raw=b[28+n:]
 def get(i):
  acc=j['accessors'][i];buf=j['bufferViews'][acc['bufferView']];assert not acc.get('sparse')and buf.get('buffer',0)==0
  typ={5126:'f',5125:'I',5123:'H',5121:'B'}[acc['componentType']];width={'SCALAR':1,'VEC3':3}[acc['type']];size=struct.calcsize('<'+typ)*width;stride=buf.get('byteStride',size);off=buf.get('byteOffset',0)+acc.get('byteOffset',0)
  return [struct.unpack_from('<'+typ*width,raw,off+n*stride)for n in range(acc['count'])]
 return b,j,get
def cyc(t):return min(t,t[1:]+t[:1],t[2:]+t[:2])
def det(a,b,c):return a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
def ray(ts,s,f):
 hits=[]
 for tri in ts:
  a,b,c=tri;u=tuple(b[i]-a[i]for i in range(3));v=tuple(c[i]-a[i]for i in range(3));d=u[0]*v[1]-u[1]*v[0]
  if not d:continue
  x,y=s-a[0],f-a[1];w=(x*v[1]-y*v[0])/d;z=(u[0]*y-u[1]*x)/d
  if w>=-1e-10 and z>=-1e-10 and w+z<=1+1e-10:hits.append(round(a[2]+w*u[2]+z*v[2],5))
 return sorted(set(hits))
results={}
for width in a.widths:
 p=a.out/'B'/str(width);base=a.out/'A0'/str(width)
 sourceRaw=(p/'reference.source.json').read_bytes();source=json.loads(sourceRaw);before=json.loads((p/'before.json').read_bytes());assert source=={k:before[k]for k in ('project','levels','walls','openings','materials')}
 b,j,get=readglb(p/'reference.glb')
 assert j['asset']['version']=='2.0' and not j.get('images') and not j.get('textures')
 nodes=j['nodes'];roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(roots)==1 and len(nodes)==2
 root=nodes[roots[0]];x=root['extras'];assert x['scope']=='registered-wall-design-dimension-reference-v1' and x['sourceSnapshotSha']==sha(sourceRaw)and x['upperShell']=='not-in-reference-scope'and x['referenceOnly']and x['normalFacadeUnchanged']and x['coordinateFrame']=='document-world'
 assert len(root['children'])==1 and root['children'][0]!=roots[0];node=nodes[root['children'][0]];e=node['extras']
 for node0 in nodes:assert not any(k in node0 for k in ('matrix','translation','rotation','scale'))
 wall=next(w for w in source['walls']if w['id']==x['wallId']);level=next(l for l in source['levels']if l['id']==x['levelId']);ctx=source['project']['tenantContext'];edge=next(z for z in ctx['edges']if z['id']==x['edgeId'])
 assert wall['id']=='wall-main'and wall['locked']and edge['owner']in ('tenant','shared')and x['commonAreaId']=='common-ref'
 a0,b0=qpoint(wall['start']),qpoint(wall['end']);tangent,L=axis(a0,b0);h,t,datum=grid(wall['height']),grid(wall['thickness']),grid(level['elevation']);assert t%2==0
 verts={z['id']:qpoint(z)for z in ctx['vertices']};ring=list(verts.values());positive=sum(x0[0]*y[1]-x0[1]*y[0]for x0,y in zip(ring,ring[1:]+ring[:1]))>0
 et,_=axis(verts[edge['startVertexId']],verts[edge['endVertexId']]);normal=(et[1],-et[0])if positive else(-et[1],et[0])
 def local(p):
  dx,dy=p[0]-a0[0],p[2]-a0[1];return (dx*tangent[0]+dy*tangent[1],p[1]-datum,dx*normal[0]+dy*normal[1])
 opens=[]
 for o in source['openings']:
  if o['hostWallId']!=wall['id']:continue
  center,w,oh,sill=grid(o['offset']),grid(o['width']),grid(o['height']),grid(o['sillHeight']);assert w%2==0
  opens.append((o['id'],o['kind'],[center-w//2,center+w//2,sill,sill+oh]))
 opens.sort(key=lambda o:o[2][0]);assert x['negativeApertures']==[{'id':i,'kind':k,'rectTicks':r}for i,k,r in opens]
 area=L*h-sum((r[1]-r[0])*(r[3]-r[2])for _,_,r in opens);volume=area*t
 assert L==x['lengthTicks']==42000 and h==x['heightTicks']==30000 and t==x['thicknessTicks']==2000 and datum==x['datumTicks']==-4505 and volume==1902000000000==int(x['volumeTicks3'])
 assert x['sourceFrame']['startTicks']==list(a0) and x['sourceFrame']['tangent']==list(tangent)and x['sourceFrame']['outwardNormal']==list(normal)
 assert e['role']=='registered-wall-design-reference'and e['wallId']==wall['id']and e['openingIds']==[o[0]for o in opens]and e['materialId']==wall['materialId']and e['sourceSnapshotSha']==sha(sourceRaw)
 prim=j['meshes'][node['mesh']]['primitives'];assert len(prim)==1;pr=prim[0];assert pr.get('mode',4)==4 and j['materials'][pr['material']]['name']==e['role']
 pos=[rawgrid(v)for v in get(pr['attributes']['POSITION'])];inds=[v[0]for v in get(pr['indices'])];assert len(inds)%3==0 and all(0<=i<len(pos)for i in inds)
 ts=[tuple(pos[i]for i in inds[ix:ix+3])for ix in range(0,len(inds),3)]
 assert all(len(set(t0))==3 for t0 in ts)and len(ts)==x['expectedTriangles']==120 and len(set(tuple(sorted(t0))for t0 in ts))==len(ts)
 edges=collections.Counter()
 for tri in ts:
  for k in range(3):edges[tuple(sorted((tri[k],tri[(k+1)%3])))]+=1
 assert len(edges)==180 and all(v==2 for v in edges.values()) and sum(det(*tri)for tri in ts)==6*volume
 localTs=[tuple(local(v)for v in tri)for tri in ts];vv=[v for tri in localTs for v in tri];assert [(min(v[d]for v in vv),max(v[d]for v in vv))for d in range(3)]==[(0,L),(0,h),(-t//2,t//2)]
 ss=sorted({0,L,*[n for _,_,r in opens for n in r[:2]]});ff=sorted({0,h,*[n for _,_,r in opens for n in r[2:]]});nn=[-t//2,t//2];axes=[ss,ff,nn];occupied=set();probes=[]
 for i,(s0,s1)in enumerate(zip(ss,ss[1:])):
  for k,(f0,f1)in enumerate(zip(ff,ff[1:])):
   st=(s0+s1)/2;fl=(f0+f1)/2;negative=any(r[0]<st<r[1]and r[2]<fl<r[3]for _,_,r in opens)
   hits=ray(localTs,st,fl);assert hits==([]if negative else[-t//2,t//2]),(width,st,fl,hits,negative);probes.append({'sTicks':st,'flTicks':fl,'hitsNormalTicks':hits,'negative':negative})
   if not negative:occupied.add((i,k,0))
 # Independent expected grid boundary: two triangles per exposed quad, exact integer vertices.
 faces={}
 for index in occupied:
  for d in range(3):
   for sign in(-1,1):
    other=list(index);other[d]+=sign
    if tuple(other)in occupied:continue
    u=(d+1)%3;v=(d+2)%3;corners=[]
    for aa,bb in ((0,0),(1,0),(1,1),(0,1)):
     z=[0,0,0];z[d]=axes[d][index[d]+(sign>0)];z[u]=axes[u][index[u]+aa];z[v]=axes[v][index[v]+bb];corners.append(tuple(z))
    key=frozenset(corners);assert key not in faces;faces[key]=[]
 assert len(faces)*2==len(ts)
 for tri in localTs:
  candidates=[f for f in faces if set(tri).issubset(f)];assert len(candidates)==1;faces[candidates[0]].append(set(tri))
 assert all(len(t0)==2 and len(t0[0]|t0[1])==4 and len(t0[0]&t0[1])==2 for t0 in faces.values())
 normal={}
 for ext in ('json','svg','dxf','pdf','csv','spec.csv','glb'):
  r=(p/('before.'+ext)).read_bytes();assert r==(p/('after.'+ext)).read_bytes()==(base/('before.'+ext)).read_bytes()==(base/('after.'+ext)).read_bytes();normal[ext]=sha(r)
 assert normal['glb']!=sha(b)
 results[str(width)]={'referenceGlbSha':sha(b),'referenceBytes':len(b),'sourceSnapshotSha':sha(sourceRaw),'triangles':len(ts),'signedVolumeTicks3':str(volume),'manifoldEdges':len(edges),'duplicateTriangles':0,'independentExposedQuads':len(faces),'negativeAndPositiveRayProbes':probes,'ordinary7RawByteExact':normal}
print(json.dumps({'state':'PASS_ACTUAL_PUBLIC_REGISTERED_WALL_REFERENCE_RAW_ONLY','scope':'Actual public reference download audited from source snapshot and raw BIN; ordinary7 outputs unchanged. No normal facade/physical/upper shell/JIS certification.','results':results},indent=2))
