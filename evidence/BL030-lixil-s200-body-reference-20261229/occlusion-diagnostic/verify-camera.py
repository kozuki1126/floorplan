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

# Separate readonly diagnostic; original render remains whole-quality HOLD.
# argv: raw-dir studio-receipt
studio=pathlib.Path(sys.argv[2])
assert sha(studio)=='d62b4b6c2bfa30c373bce80fa5133dbdfae902b23360c7a594cda84144288806'
near=p/'lixil-s200-bw1-body-near.glb'
assert sha(near)=='3a3d09e4918af6d58490133b811716339cfdfc9e05b8a37e41700a44269ed4a5'
_,tris,pos=glb(near)
st=json.loads(studio.read_text())
def nearest(o,dr):
 hits=[]
 for a,b,c in tris:
  e1=sub(b,a);e2=sub(c,a);h=cross(dr,e2);det=dot(e1,h)
  if abs(det)<1e-12:continue
  s=sub(o,a);u=dot(s,h)/det;q=cross(s,e1);v=dot(dr,q)/det;t=dot(e2,q)/det
  if -1e-7<=u<=1+1e-7 and -1e-7<=v and u+v<=1+1e-7 and t>0:
   n=cross(e1,e2);n=tuple(x/math.sqrt(dot(n,n)) for x in n)
   hits.append((t,tuple(o[i]+t*dr[i] for i in range(3)),n))
 return min(hits,key=lambda h:h[0]) if hits else None
points=[('bore',(0,.007,0))]
for name,x,z in [('left',-.07,0),('right',.07,0),('rear',0,.07),('front',0,-.07)]:
 v=vertical_hits(tris,x,z);assert len(v)==2
 points.append((name,(x,v[-1],z)))
rows=[]
for c in st['images']+[{'name':'high_oblique_prospective','camera':[.65,.75,2.9],'target':[0,0,.27]}]:
 assert c['target']==[0,0,.27]
 x,y,z=c['camera'];dr=(x,z-.27,-y);dr=tuple(i/math.sqrt(dot(dr,dr)) for i in dr)
 probes=[]
 for nm,q in points:
  a=nearest(tuple(q[i]+2*dr[i] for i in range(3)),tuple(-z for z in dr))
  delta=(2-a[0])*1e3 if a else None
  probes.append({'id':nm,'pointMm':[round(1000*i,3) for i in q],
    'distanceFrontOfTargetMm':round(delta,4) if a else None,
    'hitMm':[round(1000*i,4) for i in a[1]] if a else None,
    'normal':[round(i,6) for i in a[2]] if a else None})
 if c['name']=='high_oblique_prospective':
  assert probes[0]['distanceFrontOfTargetMm'] is None
  assert all(abs(q['distanceFrontOfTargetMm'])<.1 and q['normal'][1]>.9 for q in probes[1:])
 else:
  assert all(q['distanceFrontOfTargetMm']>100 for q in probes)
 rows.append(dict(name=c['name'],camera=c['camera'],target=c['target'],elevationDeg=math.degrees(math.asin(dr[1])),probes=probes))
section=[{'xMm':0,'zMm':round(z*1000),'verticalHitHeightsMm':[round(h*1000,3) for h in vertical_hits(tris,0,z)]} for z in [-.21,-.19,-.16,-.12,-.08,-.04,.04,.08,.12,.16,.19,.21]]
print(json.dumps(dict(terminal='S200_EXISTING_CAMERA_OCCLUSION_GEOMETRY_DIAGNOSTIC_ONLY',rawSHA=sha(near),studioReceiptSHA=sha(studio),actualPriorCameras=rows[:2],prospectiveCamera=rows[-1],actualRawSection=section,scope='Raw triangle ray check. Source prior full appearance HOLD, no actual new render. Inner depth and roll/rim radii versus maker unknown; do not adjust geometry by invented target. No installation/plumbing/render acceptance.'),indent=2))
