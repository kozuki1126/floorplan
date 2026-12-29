"""Independently read original GLB triangles, verify the prior omitted 34 plans and original new mesh archetypes."""
from pathlib import Path
import json,struct,hashlib,collections
import numpy as np
from geometry import build,stats
D=Path(__file__).resolve().parent
SHA=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
GLB=D/'source-near.glb'; PLAN=D/'static-props-receipt.json'; OUT=D/'module-static.json'
assert SHA(GLB)=='0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc'
assert SHA(PLAN)=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb'
b=GLB.read_bytes();magic,v,length=struct.unpack_from('<4sII',b);assert magic==b'glTF' and v==2 and length==len(b)
jl,jt=struct.unpack_from('<II',b,12);assert jt==0x4e4f534a
g=json.loads(b[20:20+jl]);bl,bt=struct.unpack_from('<II',b,20+jl);assert bt==0x004e4942
bin=b[28+jl:28+jl+bl]
assert len(g['nodes'])==6 and len(g['meshes'])==5 and not g.get('images') and not g.get('textures')
def acc(i):
    a=g['accessors'][i]; bv=g['bufferViews'][a['bufferView']]
    tp={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']]
    k={'SCALAR':1,'VEC3':3}[a['type']]
    dt=np.dtype(tp);off=bv.get('byteOffset',0)+a.get('byteOffset',0);stride=bv.get('byteStride',dt.itemsize*k)
    return np.ndarray((a['count'],k),dtype=dt,buffer=bin,offset=off,strides=(stride,dt.itemsize)).copy()
tris=[]; roles=[]
for role,n in [(n['name'],n) for n in g['nodes'] if 'mesh' in n]:
    assert not any(k in n for k in ['matrix','translation','rotation','scale'])
    me=g['meshes'][n['mesh']];assert len(me['primitives'])==1
    pr=me['primitives'][0];vv=acc(pr['attributes']['POSITION']);ii=acc(pr['indices']).reshape(-1,3)
    # glTF (x,y,z) -> Blender local (x,-z,y), same as exact prior service.
    vv=vv[:,[0,2,1]].astype(float);vv[:,1]*=-1
    tris.extend(vv[ii]);roles.extend([role]*len(ii))
t=np.asarray(tris); roles=np.array(roles); mn=t.min(1);mx=t.max(1)
assert len(t)==492 and collections.Counter(roles)=={'bracket':96,'deck':72,'frame':108,'panel':120,'rail':96}
assert np.allclose(t.reshape(-1,3).min(0),[-.6,-.44,0],atol=1e-7) and np.allclose(t.reshape(-1,3).max(0),[.6,.44,1.5],atol=1e-7)
e1=t[:,1]-t[:,0];e2=t[:,2]-t[:,0]
def ray(o,d,maxd, triangles=t):
    o=np.array(o,float);d=np.array(d,float); d/=np.linalg.norm(d)
    a1=triangles[:,1]-triangles[:,0];a2=triangles[:,2]-triangles[:,0]
    h=np.cross(np.broadcast_to(d,a2.shape),a2); det=np.einsum('ij,ij->i',a1,h);ok=abs(det)>1e-12; inv=np.divide(1.,det,out=np.zeros_like(det),where=ok)
    q=o-triangles[:,0];u=np.einsum('ij,ij->i',q,h)*inv;r=np.cross(q,a1);v=r@d*inv;dist=np.einsum('ij,ij->i',a2,r)*inv
    valid=np.flatnonzero(ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dist>=0)&(dist<=maxd))
    if not len(valid):return None
    val=float(dist[valid].min()); ix=valid[abs(dist[valid]-val)<=2e-6]
    return val,ix.tolist()
def overlap(a,b,eps=1e-7):
    a,b=np.array(a).reshape(2,3),np.array(b).reshape(2,3)
    return bool(np.all(np.minimum(a[1],b[1])-np.maximum(a[0],b[0])>eps))
p=json.loads(PLAN.read_bytes());assert p['sourceFosNearSha']==SHA(GLB)
assert p['propInstanceCountIllustrativeOnly']==408 and p['transformedSupportWitnessCount']==2040 and p['sourceSupportPhysicalAdmission']==False
owner='fx-mart-gondola1-1'; selected=[q for q in p['props'] if q['fixtureOwnerId']==owner and q['faceContext']=='outer']
assert len(selected)==34 and len({q['id'] for q in selected})==34 and {q['template']['face'] for q in selected}=={-1}
geometries={}; proofs=[]; boxes=[]; geom_tri=0
for q in selected:
    a=q['template'];kind=a['archetype'];dim=p['geometryTypes'][kind]['sizeMm'];c=np.array(a['centerLocalMm'])*.001;box=np.array(a['localAabbMm']).reshape(2,3)*.001
    vv,ff,mm=build(kind,dim);st=stats(vv,ff,mm);geometries[kind]=st
    bb=np.array(st['bboxM'])+c
    assert np.allclose(bb,box,atol=1e-8), (q['id'],bb,box)
    # Original strict positive penetration check excludes intended deck contact.
    assert not np.any(np.all((mx>box[0]+1e-7)&(mn<box[1]-1e-7),axis=1)),q['id']
    assert not any(overlap(box,b) for b in boxes),q['id']
    assert np.all(box[0]>=[-.600001,-.440001,-1e-6]) and np.all(box[1]<=[.600001,.440001,1.500001])
    boxes.append(box)
    w,d,h=np.array(dim)*.001
    offsets=[(0,0),(w*.4,0),(-w*.4,0),(0,d*.4),(0,-d*.4)] if kind=='bottle' else [(0,0),(-w*.4,-d*.4),(w*.4,-d*.4),(-w*.4,d*.4),(w*.4,d*.4)]
    rows=[]
    for dx,dy in offsets:
        xy=c+np.array([dx,dy,0.])
        hit=ray(xy+[0,0,.001],[0,0,-1],.003)
        assert hit and set(roles[hit[1]])=={'deck'} and abs(hit[0]-.001)<2e-6
        # Verify the new package bottom itself at each same support ray footprint.
        vs=np.asarray(vv)+c; tt=np.asarray([vs[[f[0],f[i],f[i+1]]] for f in ff for i in range(1,len(f)-1)])
        hh=ray(xy+[0,0,-.001],[0,0,1],.003,tt)
        assert hh and abs(hh[0]-.001)<2e-6,(q['id'],xy,hh)
        rows.append({'contactM':xy.tolist(),'rawSourceRole':'deck','rawDistanceM':hit[0],'sourceTriangles':hit[1],'actualNewMeshBottomDistanceM':hh[0]})
    geom_tri+=st['triangles']
    proofs.append({'id':q['id'],'template':a,'boxM':box.tolist(),'support':rows,'physicalSupportVerified':False,'actualNewMeshMath':st})
# Camera: isolated source product module, not architecture screenshot.
# Camera preset and exact visibility sample mathematical check. Frozen before render.
eye=np.array([1.48,-2.85,1.66]);aim=np.array([0,0,.74]);F=aim-eye;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);U=np.cross(R,F)
res=[768,768];lens=45;tan=18/lens
def ndc(pt):
    d=np.array(pt)-eye;zz=d@F;return np.array([d@R/(zz*tan),d@U/(zz*tan)])
corners=np.array([[x,y,z]for x in (-.6,.6) for y in (-.44,.44) for z in (0,1.5)])
pnd=np.array([ndc(pt) for pt in corners]); assert np.max(abs(pnd))<.92, pnd
# 34 prop boxes only serve a conservative full visibility calculation; precise owner
# actual Blender mesh visibility is separate, not claimed from frustum.
projected=[]
for q in proofs:
    a,b=q['boxM'];ps=np.array([ndc([x,y,z])for x in [a[0],b[0]]for y in [a[1],b[1]]for z in [a[2],b[2]]]);assert np.max(abs(ps))<1
    projected.append({'id':q['id'],'ndcBounds':[ps.min(0).tolist(),ps.max(0).tolist()]})
assert geom_tri<=7800
result={'terminal':'PASS_FOS6_OUTER_ONE_MODULE_NEW_PROCEDURAL_PACKAGE_GEOMETRY_MATH_ONLY',
 'sourceGLBSHA':SHA(GLB),'sourceStaticReceiptSHA':SHA(PLAN),'sourceOriginalTriangles':492,'sourceRoleTriangles':dict(collections.Counter(roles)),
 'selectedPriorOmittedOuterOwnerId':owner,'ownerSemantics':'one isolated product module; not native project placement',
 'selectedPriorOmittedOuterProps':34,'otherOriginalPlanPropsNotGeneratedHere':374,'validSupportRaysOriginalDeckAndNewMeshBottom':34*5,
 'newMeshTriangleCountInstanced':geom_tri,'archetypes':geometries,'propPairAABBIntersectionCount':0,'positiveSourceAABBIntersectionCount':0,
 'allPriorProposalAABBsExact':True,'sourceModuleEnvelopeMm':[1200,880,1500],'matchedPriorStaticTemplateIDs':proofs,
 'camera':{'eyeM':eye.tolist(),'aimM':aim.tolist(),'lensMm':lens,'resolution':res,'sourceFullAabbNdc':pnd.tolist(),'sourceConservativeNdcMargin':1-float(np.max(abs(pnd))),'propProjectedBounds':projected}, 
 'sourceImageTextures':0,'newTextureImages':0,'nativeMutation':False,'stockPriceSkuAdmission':False,'physicalSupportInstallationAdmission':False,
 'actualBlenderExecuted':False,'wholeVisualAdmission':False,'sourceOnly':True}
assert not OUT.exists();OUT.write_text(json.dumps(result,indent=2)+'\n')
print(result['terminal'],34*5,'support,',geom_tri,'triangles')
