"""Independent raw GLB parser: S-200 ceramic open drain body reference only."""
import pathlib,sys,struct,json,math,hashlib,collections
p=pathlib.Path(sys.argv[1])
assert p.is_dir()
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def glb(f):
 b=f.read_bytes(); magic,ver,tot=struct.unpack_from('<4sII',b);assert(magic,ver,tot)==(b'glTF',2,len(b))
 n,tag=struct.unpack_from('<I4s',b,12);assert tag==b'JSON'
 d=json.loads(b[20:20+n]); off=20+n
 nb,tag=struct.unpack_from('<I4s',b,off);assert tag==b'BIN\0' and off+8+nb==len(b)
 bin=b[off+8:]
 assert not d.get('images') and not d.get('textures')
 assert len(d['nodes'])==len(d['meshes'])==len(d['materials'])==1
 node=d['nodes'][0];assert node.get('mesh')==0
 assert node.get('translation',[0,0,0])==[0,0,0] and node.get('rotation',[0,0,0,1])==[0,0,0,1] and node.get('scale',[1,1,1])==[1,1,1] and 'matrix' not in node
 assert d['scenes'][d.get('scene',0)]['nodes']==[0]
 pr=d['meshes'][0]['primitives'];assert len(pr)==1 and pr[0].get('mode',4)==4
 def read(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']]
  assert v.get('buffer',0)==0 and not a.get('sparse')
  start=v.get('byteOffset',0)+a.get('byteOffset',0)
  fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']]
  k={'SCALAR':1,'VEC3':3}[a['type']]
  st=struct.calcsize('<'+fmt*k);stride=v.get('byteStride',st)
  assert stride>=st and start>=v.get('byteOffset',0)
  assert start+max(0,a['count']-1)*stride+st<=v.get('byteOffset',0)+v['byteLength']<=len(bin)
  return [struct.unpack_from('<'+fmt*k,bin,start+j*stride) for j in range(a['count'])]
 pos=read(pr[0]['attributes']['POSITION']); normals=read(pr[0]['attributes']['NORMAL']); ix=[i[0] for i in read(pr[0]['indices'])]
 assert len(pos)==len(normals) and all(math.isfinite(x) for v in pos+normals for x in v)
 assert len(ix)%3==0 and all(0<=i<len(pos) for i in ix)
 assert all(abs(dot(n,n)-1)<.005 for n in normals)
 tris=[tuple(pos[i] for i in ix[j:j+3]) for j in range(0,len(ix),3)]
 return d,tris,pos
def vertical_hits(tris,x,z):
 # actual vertical ray in raw glTF space (Y up).
 a=(x,.65,z); dr=(0,-1,0); hits=[]
 for p0,p1,p2 in tris:
  e1=sub(p1,p0);e2=sub(p2,p0);h=cross(dr,e2);det=dot(e1,h)
  if abs(det)<1e-12:continue
  s=sub(a,p0);u=dot(s,h)/det;q=cross(s,e1);v=dot(dr,q)/det;t=dot(e2,q)/det
  if -.0000001<=u<=1.0000001 and -.0000001<=v and u+v<=1.0000001 and 0<t<.75:hits.append(.65-t)
 return sorted(set(round(i,6) for i in hits))
rows=[]
for lod,cap in [('near',12000),('mid',3000),('far',500)]:
 f=p/f'lixil-s200-bw1-body-{lod}.glb';d,tris,pos=glb(f)
 b=[(min(v[i] for v in pos),max(v[i] for v in pos)) for i in range(3)]
 want=[(-.28,.28),(0,.53),(-.23,.23)]
 assert all(abs(x-y)<.0001 for a,w in zip(b,want) for x,y in zip(a,w)),(lod,b)
 assert len(tris)<=cap and f.stat().st_size<=1048576
 # Weld by position; single closed ceramic shell with genuine through-bore, no
 # nonmanifold boundaries, duplicate faces or collapsed triangles.
 edges=collections.Counter(); faces=set()
 for tri in tris:
  assert dot(cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])),cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])))>1e-14
  vs=[tuple(round(x,7) for x in v) for v in tri]
  assert len(set(vs))==3
  face=tuple(sorted(vs));assert face not in faces
  faces.add(face)
  for i in range(3):edges[tuple(sorted([vs[i],vs[(i+1)%3]]))]+=1
 assert all(v==2 for v in edges.values()),(lod,collections.Counter(edges.values()))
 # Some drain dimensions are estimates. Center plus four rays inside assumed
 # bore must pass; off-center four rays must encounter real ceramic.
 through=[vertical_hits(tris,x,z) for x,z in [(0,0),(.01,0),(-.01,0),(0,.01),(0,-.01)]]
 basin=[vertical_hits(tris,x,z) for x,z in [(.07,0),(-.07,0),(0,.07),(0,-.07)]]
 assert all(not a for a in through) and all(a and a[-1]<.2 for a in basin),(lod,through,basin)
 # Source nominal high back/front rim reference measured in distinct ground
 # projection bands, not a forced FL or wall support.
 front=max(v[1] for v in pos if v[2]<-.20)
 rear=max(v[1] for v in pos if v[2]>.20)
 assert abs(front-.33)<.0001 and abs(rear-.53)<.0001
 rows.append(dict(lod=lod,triangles=len(tris),draws=1,boundsMm=[[round(1000*x,4) for x in a] for a in b],bytes=f.stat().st_size,sha256=sha(f),manifoldWeldedEdges=len(edges),modeledBoreClearRays=5,basinHitRays=basin,frontRimReferenceMm=round(front*1000,4),rearTopMm=round(rear*1000,4)))
assert rows[0]['triangles']>rows[1]['triangles']>rows[2]['triangles']
print(json.dumps({'terminal':'S200_BODY_STATIC_RAW_REFERENCE_PASS_ONLY','scope':'body-only, source envelope; inferred curved profile and bore; true hole not capacity or hydraulic verification','nativeAdmission':False,'mountAdmission':False,'installationAdmission':False,'rendererAdmission':False,'rows':rows},indent=2))
