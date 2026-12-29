"""Source-only geometric candidate, no Blender/raw render/admission. Exact source footprints and feet."""
import sys,json,math,collections
from pathlib import Path
p=Path('/tmp/rt63pte1-ref');sys.path.insert(0,str(p));from geometry import geometry,SPECS
src=json.load(open(p/'source.json'));rows=[]
def bounds(v):return [[min(x[i]for x in v),max(x[i]for x in v)]for i in range(3)]
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
for lod in SPECS:
 parts=geometry(lod);v=[q for z in parts for q in z['v']];allbb=bounds(v);by={r['role']:bounds(r['v'])for r in parts};topo=[]
 for z in parts:
  edges=collections.Counter();n=bad=0
  for f in z['f']:
   for a,b in zip(f,f[1:]+f[:1]):edges[tuple(sorted([a,b]))]+=1
   for i in range(1,len(f)-1):
    n+=1;a,b,c=[z['v'][f[k]]for k in [0,i,i+1]];q=cross(sub(b,a),sub(c,a));bad+=math.sqrt(sum(x*x for x in q))<1e-8
  topo.append({'role':z['role'],'triangles':n,'degenerate':bad,'badEdges':sum(x!=2 for x in edges.values())})
 feet=[q for k,q in by.items()if k.startswith('foot_pad_')];centers=sorted([[(a[0]+a[1])/2 for a in q[:2]]for q in feet]);sourceFeet=[[-185,-116],[-185,173],[220,-116],[220,173]]
 checks={'sourceClosedAabb':allbb==[[-315,315],[-240,225],[0,800]],'sourceHandleProjection':by['closed_upper_left_handle_reference'][1][0]==-240,'sourceDoorHeight623':by['closed_right_hinged_door_leaf_reference'][2]==[128,751],'sourceTop40':by['source_top_40mm_R20_roll'][2]==[760,800],'fourLegCentersAndPitch':centers==sourceFeet and all(q[2]==[0,8]for q in feet),'footTaperTo100':all(v[2]==[8.05,100]for k,v in by.items()if k.startswith('foot_taper_')),'fiveMaterialRoles':len({r['mat']for r in parts})==5,'sourcePartTopology':all(q['degenerate']==0 and q['badEdges']==0 for q in topo),'staticOFFNoFoodPlumbing':all(not any(s in r['role'].lower()for s in ['food','logo','powercord','drainhose','cooling_motor','operating'])for r in parts),'notAdmitted':not any(src[k]for k in ['rawGenerated','rendered','registry','placement'])}
 rows.append({'lod':lod,'trianglesPlanned':sum(x['triangles']for x in topo),'parts':len(parts),'sourceAabbMm':allbb,'footCentersLocalXYmm':centers,'checks':checks})
ok=all(all(x['checks'].values())for x in rows);print(json.dumps({'terminal':'PASS_RT63PTE1_DIMENSIONAL_ALTERNATE_SOURCE_ONLY_HOLD_FIT' if ok else 'HOLD_SOURCE_GEOMETRY','rows':rows,'scope':'Source candidate exact closed envelope; no Blender/raw generation, full visual/functional/door sweep/heat/utility/placement HOLD.'},indent=2));sys.exit(0 if ok else 2)
