import pathlib,json,hashlib,math,itertools,collections
import numpy as np
P=pathlib.Path;D=P(__file__).parent;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
old=D.parent/'cafe-cinematic48-SITE2-source';actual=D.parent/'cafe-cinematic48-SITE2-probe-actual';src=json.loads((old/'static.json').read_text());desc=json.loads((old/'descriptor.json').read_text());probe=json.loads((actual/'context-geometry.json').read_text())
assert h(old/'descriptor.json')=='f183dc3e9bd110ed9e5c8cde422421337640e9c43ea2373e3e1e42083a63ed5c' and h(old/'static.json')=='592f90f727e808f5e22de6bcc6bea725e4d671fa8e2c2af77f130797653654ed' and h(actual/'context-geometry.json')=='438ceff42fcf8a1b5a9914565f5504ae00d6a60b2b15c69b90b6a1373edab26a'
assert src['terminal'].startswith('PASS_')and probe['terminal']=='HOLD_SITE2_ACTUAL_CONTEXT_GEOMETRY'and [k for k,v in probe['gates'].items()if not v]==['noForbiddenOcclusion']
F=probe['forbiddenOcclusion'];assert len(F)==154 and all(x['source']['owner']['object']=='Shell_Floor'and x['context']['owner']['sourceRole']=='sidewalk' for x in F)
# Immutable surrounding role material identity; single coherent grade policy.
rows=json.loads(json.dumps(desc['roles']));by={r['role']:r for r in rows};oldby={r['role']:r for r in desc['roles']}
for k in ('sidewalk','curb'):
 for b in by[k]['boundsMm']:assert b[1][1]==-12;b[1][1]=-160
a=by['entrance-approach'];X=[-980,-250,1350,2080];Z=[5750,8250];T=[[-160,-12,-12,-160],[-160,-160,-160,-160]];v=[[x,T[j][i],z]for j,z in enumerate(Z)for i,x in enumerate(X)];v+= [[x,-205,z]for z in Z for x in X];tri=[]
for i in range(3):tri.extend([(i,i+4,i+5),(i,i+5,i+1)])
top=tri.copy();tri.extend([(c+8,b+8,a+8)for a,b,c in top])
edges=collections.Counter((min(x,y),max(x,y))for t in top for x,y in zip(t,t[1:]+t[:1]));bound=[(x,y)for t in top for x,y in zip(t,t[1:]+t[:1])if edges[min(x,y),max(x,y)]==1];assert len(bound)==8
for x,y in bound:tri.extend([(y,x,x+8),(y,x+8,y+8)])
V=np.array(v,float);Tidx=np.array(tri);A=V[Tidx[:,0]];B=V[Tidx[:,1]];C=V[Tidx[:,2]];area=np.linalg.norm(np.cross(B-A,C-A),axis=1)/2;vol=float(np.einsum('ij,ij->i',A,np.cross(B,C)).sum()/6)
allEdges=collections.Counter((min(x,y),max(x,y))for t in tri for x,y in zip(t,t[1:]+t[:1]));oriented=collections.Counter((x,y)for t in tri for x,y in zip(t,t[1:]+t[:1]));assert len(tri)==28 and all(n==2 for n in allEdges.values()) and all(oriented[x,y]==oriented[y,x]==1 for x,y in allEdges) and np.min(area)>0 and vol>0
oldbox=np.array(a['boundsMm'][0]);assert np.all(V.min(0)>=oldbox[0])and np.all(V.max(0)<=oldbox[1])
a['shape']='closed-graded-approach-mesh';a['meshMm']={'vertices':v,'triangles':[list(t)for t in tri],'triangleCount':28,'positiveSignedVolumeMm3':vol,'centralCorridorXIntervalMm':[-250,1350],'crossSections':{'frontZ5750':[-160,-12,-12,-160],'outerZ8250':[-160,-160,-160,-160]}}
a['classification']='fictional CG-only graded approach not construction/accessibility, shoulders not verified walking surfaces'
for k,r in by.items():
 assert r['materialInheritedFromB1']==oldby[k]['materialInheritedFromB1']
 if k not in ('sidewalk','curb','entrance-approach'):assert r==oldby[k]
# All new solids are strict subsets or exact old solids: no source penetration can be added.
for k in ('sidewalk','curb'):
 for a,b in zip(by[k]['boundsMm'],oldby[k]['boundsMm']):assert np.all(np.array(a[0])>=b[0])and np.all(np.array(a[1])<=b[1])
assert src['forbiddenSiteSourceIntersections']==[]
# Source points from old actual rays: eye is FL1620, target subgrade min−131.244; entire segment above new sidewalk.
eye=np.array([0.,-19000.,1620.]);proof=[]
for r in F:
 q=np.array(r['source']['p'])*1000;lowest=min(eye[2],q[2]);margin=lowest+160;assert margin>28.7
 proof.append({'xy':r['xy'],'sourceFLMm':q[2],'oldSidewalkIntersectionFLMm':r['context']['p'][2]*1000,'newSidewalkClearanceMm':margin})
# Source full raw minimum slab -160, all native source above lower grade; no new sidewalk/curb front occlusion except numerical seam endpoint.
assert src['rawAllBoundsMm'][0][1]>=-160-.01
# Top central/front approach slope is continuous, side edge matches lowered sidewalk top, outer edge matches curb top.
grade=148/2500;shoulder=148/730
new={**desc,'schema':'floorplan-fictional-presentation-context-cinematic48-SITE3-grade-v1','roles':rows,'geometryBudget':{'roles':6,'materials':6,'meshObjects':6,'boxParts':5,'planeParts':1,'gradedApproachParts':1,'triangles':90},'scope':'fictional standalone café presentation only, grade correction independent from SITE2 actual HOLD; no native/source/site/safety approval','originalSITE2HoldSHA256':h(actual/'context-geometry.json'),'gradePolicy':{'surroundingSidewalkTopMm':-160,'curbTopMm':-160,'streetTopMm':-170,'apronTopMm':-160,'centralApproachFrontTopMm':-12,'centralApproachOuterTopMm':-160,'centralGradient':grade,'shoulderMaxTransverseGradient':shoulder,'thresholdResidualMm':12,'shoulders':'nonvalidated lateral flared shoulders, not asserted walkable; no accessibility/construction claim'}}
out={'terminal':'PASS_SITE3_STATIC_GRADE_SOURCE_ONLY','originalSITE2HoldSHA':h(actual/'context-geometry.json'),'oldForbiddenRays':len(F),'oldAllowedSubFloorOcclusion':len(probe['allowedSubFloorOcclusion']),'oldSourceTargets':{k:len(v)for k,v in probe['sourceTargets'].items()},'oldForbiddenProof':proof,'minLoweredSidewalkVerticalClearanceMm':min(r['newSidewalkClearanceMm']for r in proof),'allNewSolidsContainedInOldStaticPassedSolids':True,'oldStaticSourceIntersectionCount':len(src['forbiddenSiteSourceIntersections']),'gradeMesh':{'vertices':len(V),'triangles':len(tri),'closedOrientedEdges':len(allEdges),'signedVolumeMm3':vol,'minTriangleAreaMm2':float(area.min()),'centralGradient':grade,'shoulderGradientMax':shoulder},'source':src['source'],'materialIdentityAll6':True,'nativeMutation':False,'actualNewBVHOrRender':False,'scope':'static exact old source rays/grade change only, actual fresh new BVH mandatory, preserve old HOLD, no threshold change or compliance'}
(D/'descriptor.json').write_text(json.dumps(new,indent=2,ensure_ascii=False)+'\n');(D/'static.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(out['terminal'],vol,out['minLoweredSidewalkVerticalClearanceMm'],len(tri))
