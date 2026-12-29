"""Source geometry only, independent topology/coordinate assertions. No Blender execution."""
import sys,math,collections,json,hashlib
from pathlib import Path
p=Path('/tmp/nfxos-ref');sys.path.insert(0,str(p))
from geometry import geometry,SPECS
src=json.loads((p/'source.json').read_text())
def bounds(v):return [[min(q[i]for q in v),max(q[i]for q in v)]for i in range(3)]
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def area(a,b,c):return math.sqrt(sum(x*x for x in cross(sub(b,a),sub(c,a))))
rows=[]
for lod,n in SPECS.items():
 parts=geometry(lod);v=[q for x in parts for q in x['v']];b=bounds(v);ports=[q for q in parts if 'symbolic' in q['role']]
 def count(part):
  edges=collections.Counter();bad=0;tri=0
  for f in part['f']:
   for a,b in zip(f,f[1:]+f[:1]):edges[tuple(sorted([a,b]))]+=1
   for j in range(1,len(f)-1):
    tri+=1
    if area(*(part['v'][f[k]]for k in [0,j,j+1]))<1e-8:bad+=1
  return {'triangles':tri,'degenerate':bad,'edgeNonmanifold':sum(n!=2 for n in edges.values())}
 topo=[count(q)for q in parts]
 pb=[bounds(q['v'])for q in ports];centers=[[(z[1]+z[0])/2 for z in x[:2]] for x in pb]
 checks={'sourceBareAABB':b==[[-52,52],[-52,52],[0,415]],'source2PortCenterPitchAndHeight':centers==[[0,0],[35,0]]and [x[2]for x in pb]==[[388,415],[388,415]],'threeMaterialFourPart':len({x['mat']for x in parts})==3 and len(parts)==4,'manifoldNoDegenerateSource':all(x['degenerate']==0 and x['edgeNonmanifold']==0 for x in topo),'noClampHangerInternalOrFunctionalParts':all(not any(w in x['role'].lower()for w in ['clamp','hanger','resin','filter','pipe','thread_actual'])for x in parts),'noPhysicalAdmission':not any(src[k]for k in ['rawGenerated','placement','registry','rendered'])}
 rows.append({'lod':lod,'parts':len(parts),'sourceAabbMm':b,'portCentersXYmm':centers,'sourcePortBoundsMm':pb,'topology':topo,'triangles':sum(x['triangles']for x in topo),'checks':checks})
status=all(all(x['checks'].values())for x in rows)
print(json.dumps({'terminal':'PASS_NFXOS_SOURCE_GEOMETRY_ONLY_NO_RAW' if status else 'HOLD','rows':rows,'scope':'Exact bare diameter and port centers/top height/source projection; profile and unthreaded socket size approximations. No Blender or actual raw, clamp/hanger or plumbing. No mounting or native placement.'},indent=2));sys.exit(0 if status else 2)
