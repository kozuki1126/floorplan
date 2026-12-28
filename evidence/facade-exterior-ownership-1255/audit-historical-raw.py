#!/usr/bin/env python3
"""Read-only exact historical East Court GLB overlap audit. No geometry write, source change, renderer, or admission."""
import pathlib,struct,json,hashlib,collections,itertools
P=pathlib.Path('/tmp/offline-cg-result-east-court-b-v1/worker/offline-diagnostic.glb')
raw=P.read_bytes()
assert len(raw)==9784252 and hashlib.sha256(raw).hexdigest()=='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30'
magic,version,total=struct.unpack_from('<4sII',raw); assert magic==b'glTF' and version==2 and total==len(raw)
n,t=struct.unpack_from('<I4s',raw,12);assert t==b'JSON'
j=json.loads(raw[20:20+n]);nodes=j['nodes']
elev=nodes[324]['extras']['facadeElevationId']
rows=[]
for i,node in enumerate(nodes):
 x=node.get('extras',{})
 if x.get('facadeElevationId')!=elev or 'facadeLayerBackFaceOffsetMm' not in x or x.get('facadeAssemblyLayer')=='canopy': continue
 r=x['facadeAssemblyRectMm'];a=(r['xMm'],r['yMm'],x['facadeLayerBackFaceOffsetMm']);z=(a[0]+r['widthMm'],a[1]+r['heightMm'],a[2]+x['facadePhysicalDepthMm'])
 assert all(isinstance(k,int) for k in (*a,*z)) and all(u<v for u,v in zip(a,z))
 rows.append((i,x['facadeAssemblyElementRole'],x['facadeMaterialLayer'],a,z))
by={r[0]:r for r in rows};assert len(rows)==164
assert by[324][3:]==((460,430,106),(500,2340,186))
assert by[332][3:]==((460,320,86),(500,2800,176))
assert by[336][3:]==((442,430,106),(460,2340,186))
assert by[248][3:]==((500,320,86),(585,650,176))
assert by[257][3:]==((500,2300,86),(1600,2800,176))
mat=nodes[324]['matrix'];assert mat[12:15]==[4.02,1.385,5.896000000000001]
pairs=collections.Counter();targetPairs=[];cross=0
for u,v in itertools.combinations(rows,2):
 d=[min(u[4][k],v[4][k])-max(u[3][k],v[3][k]) for k in range(3)]
 if min(d)>0:
  pairs[tuple(sorted([u[2],v[2]]))]+=1
  cross+=u[2]!=v[2]
  if 324 in (u[0],v[0]) or 332 in (u[0],v[0]):targetPairs.append([u[0],u[1],v[0],v[1],d])
assert sum(pairs.values())==328 and cross==256
assert len(targetPairs)==5
# Rectangular patch of duplicated side; classify coverage by exact interval arithmetic.
# station500 is world X4.0 (station mapping X=4.5-s/1000); station460 is X4.04, opposite face.
dup=70*(2340-430);internal=70*((650-430)+(2340-2300));ext=dup-internal
assert (dup,internal,ext)==(133700,18200,115500)
print(json.dumps({'terminal':'SOURCE_AUTHORITY_HOLD_EXACT_OVERLAP_AUDIT_ONLY','rawSha256':hashlib.sha256(raw).hexdigest(),'elevation':elev,'nonCanopyBoxes':len(rows),'positiveVolumePairs':sum(pairs.values()),'crossLayerPairs':cross,'pairsByLayers':{' | '.join(k):v for k,v in sorted(pairs.items())},'relevantRows':[by[i] for i in [248,257,320,321,322,324,325,328,330,332,336]],'targetPositivePairs':targetPairs,'targetOverlapVolumeMm3':40*1910*70,'station500DuplicatedFaceMm2':dup,'station500AdjacentInteriorSubsetMm2':internal,'station500ExteriorDuplicateSubsetMm2':ext,'station460AdjacentRevealFullFaceMm2':80*1910,'authorityUnknown':'same-plane envelope-partition and frame-trim different material ownership not specified by source; transparent glazing overlaps also require separate policy','geometryEdited':False,'rendererAdmission':False},indent=2))
