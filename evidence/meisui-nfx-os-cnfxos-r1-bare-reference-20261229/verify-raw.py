"""Independent binary GLB verification: no bpy or generator imports."""
import pathlib,struct,json,hashlib,math,collections,sys
root=pathlib.Path(sys.argv[1]);result=[]
def sub(a,b): return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def length(a):return math.sqrt(dot(a,a))
def bounds(p):return [[min(v[k] for v in p),max(v[k] for v in p)] for k in range(3)]
def approx(a,b,tol=.1):return abs(a-b)<=tol
def parse(f):
 b=f.read_bytes();magic,version,tot,n,t=struct.unpack_from('<5I',b);assert magic==0x46546c67 and version==2 and tot==len(b) and t==0x4e4f534a
 j=json.loads(b[20:20+n]);size,typ=struct.unpack_from('<II',b,20+n);assert typ==0x004e4942 and 28+n+size==len(b);binary=b[28+n:]
 assert len(j['scenes'])==1 and j['scene']==0 and len(j['buffers'])==1 and j['buffers'][0].get('uri') is None and j['buffers'][0]['byteLength']<=size
 assert len(j['nodes'])==3 and len(j['meshes'])==3 and len(j['materials'])==3 and len(b)<1048576
 def acc(i,kind):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['type']==kind and 'sparse' not in a and v['buffer']==0
  fmt,n={'VEC3':('f',3),'SCALAR':({5123:'H',5125:'I'}[a['componentType']] if a['type']=='SCALAR' else 'f',1)}[kind]
  assert (kind!='VEC3' or a['componentType']==5126) and (kind!='SCALAR' or a['componentType'] in [5123,5125])
  stride=struct.calcsize('<'+fmt*n);offset=v.get('byteOffset',0)+a.get('byteOffset',0);assert v.get('byteStride',stride)==stride and offset+a['count']*stride<=v.get('byteOffset',0)+v['byteLength']
  return list(struct.iter_unpack('<'+fmt*n,binary[offset:offset+a['count']*stride]))
 roles={};allxyz=[];total=0;bad=[];triangles={}
 for node in j['nodes']:
  assert set(node).isdisjoint({'matrix','rotation','scale','children'}); t=node.get('translation',[0,0,0]);assert node.get('extras',{}).get('assetId')=='meisui-nfx-os-cnfxos-r1-bare-unit-reference-UNADOPTED'
  p=j['meshes'][node['mesh']]['primitives'];assert len(p)==1;p=p[0];assert p.get('mode',4)==4
  name=node['name'].split('.')[0];xyz=acc(p['attributes']['POSITION'],'VEC3');norm=acc(p['attributes']['NORMAL'],'VEC3');idx=[v[0] for v in acc(p['indices'],'SCALAR')]
  assert len(idx)%3==0 and len(xyz)==len(norm) and min(idx)>=0 and max(idx)<len(xyz)
  # Convert GLTF X,Y-up,Z back to source Blender X,Y-depth,Z-up in mm.
  pos=[((x+t[0])*1000,-(z+t[2])*1000,(y+t[1])*1000) for x,y,z in xyz];allxyz.extend(pos)
  weld=[tuple(round(v*1000) for v in p) for p in pos];adj=collections.defaultdict(set);edges=collections.Counter();faces=collections.Counter();mins=1;areas=[]
  for k in range(0,len(idx),3):
   ii=idx[k:k+3];p0,p1,p2=[xyz[t] for t in ii];c=cross(sub(p1,p0),sub(p2,p0));l=length(c);areas.append(l)
   if l<=1e-10:bad.append((name,'degenerate',k,l));continue
   for t in ii:
    assert all(math.isfinite(v) for v in norm[t]);assert abs(length(norm[t])-1)<1e-5
    mins=min(mins,dot(c,norm[t])/l)
   a,b0,c0=[weld[t] for t in ii];faces[tuple(sorted([a,b0,c0]))]+=1
   for u,v in [(a,b0),(b0,c0),(c0,a)]:edges[tuple(sorted([u,v]))]+=1;adj[u].add(v);adj[v].add(u)
  vertices=set(adj);components=[]
  while vertices:
   stack=[vertices.pop()];comp=set(stack)
   while stack:
    cur=stack.pop();ns=adj[cur]&vertices;vertices-=ns;comp|=ns;stack.extend(ns)
   components.append(bounds([tuple(v/1000 for v in p) for p in comp]))
  roles[name]={'triangles':len(idx)//3,'normalMinCosine':mins,'minCrossLengthM2':min(areas),'nonManifoldWeldEdges':sum(v!=2 for v in edges.values()),'duplicateFaces':sum(v>1 for v in faces.values()),'components':components}
  triangles[name]=[(pos[idx[k]],pos[idx[k+1]],pos[idx[k+2]]) for k in range(0,len(idx),3)]
  total+=len(idx)//3
 return b,j,bounds(allxyz),roles,total,bad,triangles
def ray_hits(tris,x,y):
 hit=[]
 for a,b,c in tris:
  den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-12:continue
  u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den
  v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den
  if min(u,v,1-u-v)>=-1e-9:hit.append(u*a[2]+v*b[2]+(1-u-v)*c[2])
 return sorted(set(round(z,4) for z in hit))



for lod,maxtris in [('near',3000),('mid',1500),('far',800)]:
 f=next(root.glob('*-'+lod+'.glb'));b,j,box,roles,count,bad,triangles=parse(f);exp=[[-52,52],[-52,52],[0,415]];err=max(abs(v-w)for a,e in zip(box,exp)for v,w in zip(a,e))
 sockets=roles['NFX_OS_symbolic_socket_proxy']['components'];centers=sorted([[(x[0]+x[1])/2 for x in c[:2]]for c in sockets])
 rt=[ray_hits(triangles['NFX_OS_symbolic_socket_proxy'],x,0)for x in [0,35]];rr=[ray_hits(triangles['NFX_OS_symbolic_socket_proxy'],x,0)for x in [8,43]]
 allfaces=collections.Counter(tuple(sorted(tuple(round(v*1000)for v in p)for p in t))for ts in triangles.values()for t in ts)
 checks={'sourceBareAabb1um':err<=.001,'budget':count<=maxtris,'nondegenerate':not bad,'positiveNormal':all(v['normalMinCosine']>.999 for v in roles.values()),'manifold':all(v['nonManifoldWeldEdges']==0 for v in roles.values()),'noExactDuplicateWithinOrAcrossMaterials':all(n==1 for n in allfaces.values()),'bareCylinderAndCapSeparate':len(roles['NFX_OS_body_silver_proxy']['components'])==1 and len(roles['NFX_OS_cap_silver_proxy']['components'])==1,'sourcePortCentersAndProjection':centers==[[0,0],[35,0]]and all(c[2]==[388,415]for c in sockets),'symbolicBlindMouthRay':all(x==[388,408]for x in rt)and all(x==[388,415]for x in rr),'noHangerClampPipeOrResin':len(roles)==3 and all(any(k in n for k in ['body_silver','cap_silver','symbolic_socket'])for n in roles)}
 result.append({'lod':lod,'SHA256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'triangles':count,'draws':3,'boundsMm':box,'maxErrorMm':err,'portCentersXYmm':centers,'blindCenterRayMm':rt,'socketRimRayMm':rr,'checks':checks,'roles':roles,'bad':bad})
print(json.dumps({'terminal':'PASS_NFXOS_BARE_RAW_ONLY_NO_HANGER_OR_PLUMBING' if all(all(r['checks'].values())for r in result)else 'HOLD_RAW_GATE','rows':result,'scope':'Bare source reference only, Ø104/H415, fixed ports pitch35/projection27. Symbolic blind unthreaded socket dimensions inferred, no functional connection/fluid path. Actual hanger/maximum installed W/D, service, water, pressure, installation, visual and native admission remain HOLD.'},indent=2))
sys.exit(0 if all(all(r['checks'].values())for r in result)else 2)
