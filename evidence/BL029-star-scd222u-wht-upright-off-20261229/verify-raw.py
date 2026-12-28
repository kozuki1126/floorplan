"""Independent GLB raw verifier for source upright SCD222U WHT."""
import sys,pathlib,json,struct,hashlib,math,collections
root=pathlib.Path(sys.argv[1])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def bounds(P):return [(min(p[i] for p in P),max(p[i] for p in P)) for i in range(3)]
def exact(B,expected):
 assert all(abs(a-b)<.0001 for aa,bb in zip(B,expected) for a,b in zip(aa,bb)),(B,expected)
def parse(f):
 b=f.read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,tag=struct.unpack_from('<I4s',b,12);assert tag==b'JSON'
 d=json.loads(b[20:20+n]);nb,tag=struct.unpack_from('<I4s',b,20+n);assert tag==b'BIN\0' and 28+n+nb==len(b)
 data=b[28+n:]
 def read(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']]
  assert v.get('buffer',0)==0 and not a.get('sparse')
  start=v.get('byteOffset',0)+a.get('byteOffset',0);fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']]
  k={'SCALAR':1,'VEC3':3}[a['type']];w=struct.calcsize('<'+fmt*k);stride=v.get('byteStride',w)
  assert stride>=w and start>=v.get('byteOffset',0) and start+max(0,a['count']-1)*stride+w<=v.get('byteOffset',0)+v['byteLength']<=len(data)
  return [struct.unpack_from('<'+fmt*k,data,start+j*stride) for j in range(a['count'])]
 assert len(d['nodes'])==len(d['meshes'])==3 and len(d['materials'])==3
 assert not d.get('images') and not d.get('textures')
 assert len(d['scenes'][d.get('scene',0)]['nodes'])==3
 mats=[m['name'] for m in d['materials']]
 assert set(mats)=={'snow_white_case_estimate','black_gloss_bezel_estimate','unlit_LCD_blank_reflectance_estimate'}
 assert all(not any(m.get('emissiveFactor',[0,0,0])) and 'emissiveTexture' not in m for m in d['materials'])
 rows={};alltris=[];allpos=[];draws=0
 for node in d['nodes']:
  assert node.get('translation',[0,0,0])==[0,0,0] and node.get('rotation',[0,0,0,1])==[0,0,0,1] and node.get('scale',[1,1,1])==[1,1,1] and 'matrix' not in node and not node.get('children')
  name=node['name'];assert name not in rows
  tris=[];pos=[]
  for pr in d['meshes'][node['mesh']]['primitives']:
   assert pr.get('mode',4)==4
   P=read(pr['attributes']['POSITION']);N=read(pr['attributes']['NORMAL']);I=[v[0] for v in read(pr['indices'])]
   assert len(P)==len(N) and all(math.isfinite(z) for v in P+N for z in v) and all(abs(dot(n,n)-1)<.005 for n in N)
   assert len(I)%3==0 and all(0<=i<len(P) for i in I)
   for i in range(0,len(I),3):
    tri=tuple(P[j] for j in I[i:i+3])
    n=cross(sub(tri[1],tri[0]),sub(tri[2],tri[0]));assert dot(n,n)>1e-16
    tris.append(tri);alltris.append((tri,mats[pr['material']],name))
   pos.extend(P);draws+=1
  # Weld mesh positions across material splits; sealed role surfaces, no duplicate faces.
  e=collections.Counter();seen=set()
  for tri in tris:
   v=[tuple(round(x,7) for x in p) for p in tri];f=tuple(sorted(v));assert f not in seen
   seen.add(f)
   for i in range(3):e[tuple(sorted([v[i],v[(i+1)%3]]))]+=1
  assert all(x==2 for x in e.values()),(name,collections.Counter(e.values()))
  rows[name]={'bounds':bounds(pos),'triangles':len(tris),'edges':len(e)}
  allpos.extend(pos)
 return rows,alltris,allpos,draws
def ray(tris,o,dr):
 hits=[]
 for (a,b,c),mat,name in tris:
  e1=sub(b,a);e2=sub(c,a);h=cross(dr,e2);det=dot(e1,h)
  if abs(det)<1e-12:continue
  s=sub(o,a);u=dot(s,h)/det;q=cross(s,e1);v=dot(dr,q)/det;t=dot(e2,q)/det
  if -1e-7<=u<=1+1e-7 and -1e-7<=v and u+v<=1+1e-7 and t>0:
   hits.append((t,mat,name))
 return min(hits) if hits else None
rows=[]
for lod,cap in [('near',12000),('mid',3000),('far',500)]:
 f=root/f'star-scd222u-wht-upright-off-{lod}.glb'
 ob,T,P,draws=parse(f)
 assert len(T)<=cap and draws==5 and f.stat().st_size<=1048576
 exact(bounds(P),[(-.0705,.0705),(0,.079),(-.03,.03)])
 exact(ob['SCD222U_upright_panel']['bounds'],[(-.0705,.0705),(.014,.079),(-.03,-.017)])
 exact(ob['SCD222U_base']['bounds'],[(-.05735,.05735),(0,.010),(-.030,.030)])
 exact(ob['SCD222U_support']['bounds'],[(-.0215,.0215),(.010,.014),(-.0265,-.0115)])
 # Actual blank unlit screen recessed 0.6mm relative bezel; rear white panel.
 probes=[]
 for name,o,dr,role,t in [
  ('screen_center',(0,.053,-.1),(0,0,1),'unlit_LCD_blank_reflectance_estimate',.0706),
  ('screen_left',(-.04,.053,-.1),(0,0,1),'unlit_LCD_blank_reflectance_estimate',.0706),
  ('screen_right',(.04,.053,-.1),(0,0,1),'unlit_LCD_blank_reflectance_estimate',.0706),
  ('lower_bezel',(0,.027,-.1),(0,0,1),'black_gloss_bezel_estimate',.07),
  ('upper_bezel',(0,.074,-.1),(0,0,1),'black_gloss_bezel_estimate',.07),
  ('rear_case',(0,.05,.10),(0,0,-1),'snow_white_case_estimate',.117)]:
  h=ray(T,o,dr);assert h and h[1]==role and abs(h[0]-t)<.0001,(lod,name,h,t)
  probes.append({'name':name,'role':h[1],'distanceMm':round(h[0]*1000,4)})
 rows.append({'lod':lod,'triangles':len(T),'draws':draws,'bytes':f.stat().st_size,'sha256':sha(f),'roleGeometry':ob,'probes':probes})
assert rows[0]['triangles']>rows[1]['triangles']>rows[2]['triangles']
print(json.dumps({'terminal':'SCD222U_UPRIGHT_OFF_RAW_REFERENCE_PASS_ONLY','scope':'source outer sizes / inferred profiles and LCD reflectance; cable, actual power, tilt motion, host/support/physical/visibility and operation unverified. Not payment terminal or automatic POS fulfillment','rows':rows},indent=2))
