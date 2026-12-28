"""Independent V2 actual raw scope comparator, retains original strict geometry gate."""
import pathlib,sys,json,hashlib,struct,collections
A=pathlib.Path(sys.argv[1]);B=pathlib.Path(sys.argv[2])
assert json.loads((B/'raw-verification.json').read_text())['terminal']=='SCD222U_UPRIGHT_OFF_RAW_REFERENCE_PASS_ONLY'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(f,lod,old):
 b=f.read_bytes();n=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+n]);data=b[28+n:]
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];s=v.get('byteOffset',0)+a.get('byteOffset',0)
  fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']]
  w=struct.calcsize('<'+fmt*k);stride=v.get('byteStride',w)
  return [struct.unpack_from('<'+fmt*k,data,s+j*stride) for j in range(a['count'])]
 suffix={'near':'','mid':'.001','far':'.002'}[lod] if old else ''
 names=['snow_white_case_estimate','black_gloss_bezel_estimate','unlit_LCD_blank_reflectance_estimate']
 assert {m['name'] for m in d['materials']}=={a+suffix for a in names}
 # Exact deterministic suffix removal in old mid/far solely to compare material
 # semantic roles and values. Candidate B original strict names must have passed.
 mats={m['name'][:-len(suffix)] if suffix else m['name']:{k:v for k,v in m.items() if k!='name'} for m in d['materials']}
 T=collections.Counter();cap=collections.Counter();P=set()
 for node in d['nodes']:
  for pr in d['meshes'][node['mesh']]['primitives']:
   V=acc(pr['attributes']['POSITION']);I=[x[0] for x in acc(pr['indices'])]
   m=d['materials'][pr['material']]['name'];m=m[:-len(suffix)] if suffix else m
   for j in range(0,len(I),3):
    tri=tuple(sorted(V[i] for i in I[j:j+3]));key=(node['name'],m,tri);P.update(tri)
    t=cap if node['name']=='SCD222U_upright_panel' and m=='unlit_LCD_blank_reflectance_estimate' and all(abs(v[2]+.0294)<1e-8 for v in tri) else T
    t[key]+=1
 return d['nodes'],mats,T,cap,P
rows=[]
for l,n,old in [('near',36,'332b009b9e0efcb036e2b429262c72c2060a014d97d12ef190df2be9e75fcff3'),('mid',20,'ef7bd2ff5122d4f920dc0a748d0f8e8f61618d378198b5b6e84aacbb5b344662'),('far',12,'13bb7eb69ee63266b8e13e1f4a44c34a08e777e8d004c3794d271c5b80eec6a1')]:
 f=A/f'star-scd222u-wht-upright-off-{l}.glb';g=B/f.name;assert sha(f)==old
 a,am,at,ac,ap=read(f,l,True);b,bm,bt,bc,bp=read(g,l,False)
 assert a==b and am==bm and at==bt and ap<=bp and len(bp-ap)==1
 center=next(iter(bp-ap));assert abs(center[0])<1e-8 and abs(center[1]-.053)<1e-8 and abs(center[2]+.0294)<1e-8
 assert sum(ac.values())==n-2 and sum(bc.values())==n
 assert all(center in key[2] for key in bc)
 rows.append(dict(lod=l,Asha=sha(f),Bsha=sha(g),nonCapTrianglesExact=sum(at.values()),APlanarCapTriangles=sum(ac.values()),BPlanarCapTriangles=sum(bc.values()),oldVertices=len(ap),newVertices=len(bp),oneAddedPlanarCenterM=center,materialValuesExact=True,allocationNamesExactCandidate=True))
print(json.dumps(dict(terminal='SCD222U_PLANAR_CAP_V2_RAW_SCOPE_PASS_ONLY',scope='All non-LCD-cap triangles and original vertex positions exact, one extra planar center and two triangles; material values exact, stable role names. Original14-triangle HOLD retained. No physical, actual function or whole appearance admission.',rows=rows),indent=2))
