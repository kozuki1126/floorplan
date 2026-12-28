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

# Compare original immutable raw and separate V2 actual raw. Non-bore geometry
# exact. Four circle ring samples only, with adjacent triangles allowed.
q=pathlib.Path(sys.argv[2]);assert q.is_dir()
assert json.loads((q/'raw-verification.json').read_text())['terminal']=='S200_BODY_STATIC_RAW_REFERENCE_PASS_ONLY'
def ring(v):
 x,y,z=v
 return any(abs(y-h)<1e-7 and abs(math.hypot(x,z)-r)<1e-7 for h,r in [(0,.025),(.007,.025),(.016,.028),(.022,.037)])
def points(P):return {v for v in P if not ring(v)}
def faces(T):return collections.Counter(tuple(sorted(t)) for t in T if not any(ring(v) for v in t))
rows=[]
for lod,n,oldSHA in [('near',44,'3a3d09e4918af6d58490133b811716339cfdfc9e05b8a37e41700a44269ed4a5'),('mid',24,'648a1fbce06d93f3bd96cf34d838c85f49773874196b3fa67bf8f58f25c30d04'),('far',12,'a6890015d400c01c14fc896927976fcc8f7ef59637574d00c96b77e05fe9c67d')]:
 a=p/f'lixil-s200-bw1-body-{lod}.glb';b=q/a.name
 assert sha(a)==oldSHA
 da,ta,pa=glb(a);db,tb,pb=glb(b)
 assert da['materials']==db['materials'] and da['nodes']==db['nodes']
 assert points(pa)==points(pb) and faces(ta)==faces(tb) and len(ta)==len(tb)
 rings=[]
 for h,r in [(0,.025),(.007,.025),(.016,.028),(.022,.037)]:
  def stats(pos):
   pts=sorted(set(round(math.atan2(-z,x),7) for x,y,z in pos if abs(y-h)<1e-7 and abs(math.hypot(x,z)-r)<1e-7))
   assert len(pts)==n
   gaps=[(pts[(i+1)%n]-pts[i])%(2*math.pi) for i in range(n)]
   m=max(gaps)
   return {'gapDegMax':math.degrees(m),'gapDegMin':math.degrees(min(gaps)),'chordSagittaMaxMm':1000*r*(1-math.cos(m/2))}
  old,new=stats(pa),stats(pb)
  assert old['gapDegMax']>80
  assert abs(new['gapDegMax']-360/n)<.001 and abs(new['gapDegMin']-360/n)<.001
  rings.append({'radiusMmModeledNotSource':r*1000,'localHeightMm':h*1000,'A0':old,'B':new})
 rows.append({'lod':lod,'triangles':len(ta),'unchangedNonBoreVertices':len(points(pa)),'unchangedNonBoreTriangles':sum(faces(ta).values()),'rings':rings,'A0RawSha':sha(a),'BRawSha':sha(b)})
print(json.dumps({'terminal':'S200_CIRCULAR_DRAIN_LOCAL_RAW_REFERENCE_PASS_ONLY','scope':'same nominal unknown 50mm bore diameter, four modeled drain rings angular distribution only; adjacent triangles and smooth normals may differ. Original whole visual HOLD remains; source round shape only, no installation/capacity/actual diameter','rows':rows},indent=2))
