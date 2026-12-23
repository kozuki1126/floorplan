"""Read-only raw GLB per-corner world normal parity for material batching."""
import struct,json,math
from pathlib import Path
from mathutils import Vector,Matrix,Quaternion
root=Path(__file__).resolve().parent
def parse(path):
 b=path.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);data=b[28+n:]
 def accessor(i):
  ac=g['accessors'][i];bv=g['bufferViews'][ac['bufferView']];f={5126:'f',5125:'I',5123:'H',5121:'B'}[ac['componentType']];k={'SCALAR':1,'VEC3':3}[ac['type']];s=struct.calcsize('<'+f*k);offset=bv.get('byteOffset',0)+ac.get('byteOffset',0);stride=bv.get('byteStride',s)
  return [struct.unpack_from('<'+f*k,data,offset+i*stride) for i in range(ac['count'])]
 out=[]
 def go(i,parent):
  a=g['nodes'][i]
  if 'matrix' in a:
   z=a['matrix'];mm=Matrix([[z[c*4+r] for c in range(4)] for r in range(4)])
  else:
   q=a.get('rotation',[0,0,0,1]);mm=Matrix.Translation(Vector(a.get('translation',[0,0,0])))@Quaternion((q[3],q[0],q[1],q[2])).to_matrix().to_4x4()@Matrix.Diagonal(Vector(a.get('scale',[1,1,1])+[1]))
  mm=parent@mm;nmm=mm.to_3x3().inverted().transposed()
  if 'mesh' in a:
   for p in g['meshes'][a['mesh']]['primitives']:
    pos=[tuple(mm@Vector(v)) for v in accessor(p['attributes']['POSITION'])]
    norm=[tuple((nmm@Vector(v)).normalized()) for v in accessor(p['attributes']['NORMAL'])]
    ids=[v[0] for v in accessor(p['indices'])];nm=g['materials'][p['material']]['name']
    for k in range(0,len(ids),3):
     keys=[tuple(round(v,5) for v in pos[j]) for j in ids[k:k+3]];normals=[norm[j] for j in ids[k:k+3]]
     rot=min(range(3),key=lambda i:keys[i:]+keys[:i]);keys=keys[rot:]+keys[:rot];normals=normals[rot:]+normals[:rot]
     out.append(((nm,*keys),normals))
  for z in a.get('children',[]):go(z,mm)
 for i in g['scenes'][g.get('scene',0)]['nodes']:go(i,Matrix.Identity(4))
 return sorted(out,key=lambda x:(x[0],x[1]))
results=[]
for aid in ['tanico-tre-pr-150','tanico-tre-wt180nb']:
 a=parse(root/(aid+'-v0.1.0-far.glb'));b=parse(root/(aid+'-v0.1.1-far.glb'))
 assert len(a)==len(b) and all(x[0]==y[0] for x,y in zip(a,b))
 diff=max(abs(v-w) for x,y in zip(a,b) for n,m in zip(x[1],y[1]) for v,w in zip(n,m))
 results.append({'assetId':aid,'triangleCorners':len(a)*3,'maxWorldNormalComponentDifference':diff,'result':'PASS' if diff<=1e-5 else 'FAIL'})
r={'results':results,'result':'PASS' if all(x['result']=='PASS' for x in results) else 'FAIL'}
(root/'normal-parity.json').write_text(json.dumps(r,indent=2)+'\n');print(r)
