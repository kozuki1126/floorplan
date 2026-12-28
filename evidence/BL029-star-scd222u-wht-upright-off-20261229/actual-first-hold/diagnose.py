"""Inspect immutable first SCD222U raw geometry without repairing/waiving original gate."""
import pathlib,struct,json,math,sys,hashlib
p=pathlib.Path(sys.argv[1])
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
rows=[]
for lod in ['near','mid','far']:
 f=p/f'star-scd222u-wht-upright-off-{lod}.glb'
 b=f.read_bytes();n=struct.unpack_from('<I',b,12)[0];d=json.loads(b[20:20+n]);data=b[28+n:]
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 def read(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];start=v.get('byteOffset',0)+a.get('byteOffset',0);fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];w=struct.calcsize('<'+fmt*k);stride=v.get('byteStride',w);return [struct.unpack_from('<'+fmt*k,data,start+j*stride) for j in range(a['count'])]
 nodes=[]
 for node in d['nodes']:
  bad=[];tri_count=0;min_val=1.
  for pi,pr in enumerate(d['meshes'][node['mesh']]['primitives']):
   P=read(pr['attributes']['POSITION']);I=[i[0] for i in read(pr['indices'])]
   for j in range(0,len(I),3):
    t=[P[i] for i in I[j:j+3]];v=cross(sub(t[1],t[0]),sub(t[2],t[0]));a=dot(v,v);min_val=min(min_val,a);tri_count+=1
    if a<=1e-16:bad.append(dict(primitive=pi,triangleIndex=j//3,indexAccessor=pr['indices'],positionAccessor=pr['attributes']['POSITION'],indices=I[j:j+3],material=d['materials'][pr['material']]['name'],crossNormSquaredM4=a,verticesMeters=t,triangleAreaMm2=math.sqrt(a)*500000))
  nodes.append(dict(name=node['name'],triangleCount=tri_count,minCrossNormSquaredM4=min_val,strictGateFailures=bad))
 rows.append(dict(lod=lod,sha256=hashlib.sha256(b).hexdigest(),materials=[m['name'] for m in d['materials']],nodes=nodes))
bad=[r for o in rows for n in o['nodes'] for r in n['strictGateFailures']]
assert len(bad)==14 and all(0<x['crossNormSquaredM4']<=1e-16 for x in bad)
assert all(x['material']=='unlit_LCD_blank_reflectance_estimate' and all(abs(v[2]+.0294)<1e-8 for v in x['verticesMeters']) for x in bad)
print(json.dumps(dict(terminal='FIRST_ACTUAL_NEAR_LCD_CAP_SMALL_TRIANGLE_HOLD',strictThresholdM4=1e-16,zeroAreaCount=sum(x['crossNormSquaredM4']==0 for x in bad),failedNearTriangles=len(bad),scope='all14 nonzero planar front LCD cap triangles smaller than preregistered quality threshold; strict original HOLD, no render. Additional mid/far role material suffix drift observed but original stopped earlier; no claim subsequent gates passed.',rows=rows),indent=2))
