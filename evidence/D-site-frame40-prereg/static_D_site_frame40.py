"""Read-only raw D/context path preflight: no Blender render, no actual triangle BVH."""
import argparse,hashlib,json,struct,itertools,math
from pathlib import Path
import numpy as np
from path_d_site_frame40 import bind_original,camera,obstruction_samples
PINS={'project':'530069e45e531c78c892612228c96b62b2c8bdaeee57dfeccb0e3ae9bbfb59d1','glb':'75c0f3c94d95ba598ba1bd8dbcb22a36f28d47eadf22d4cbe2e45674c293ced1','raw':'a6c789a67b15e36b34966742048ddb62d37afec6ebc171d743011cfb5d0796b0','b2':'264381f975e230247aa6ae4de12f9b24366309e912b9bcd90141ca810f268e65','frame1_receipt':'f9f997a81b5b6916705c61265d19714df4d8f2b59364dda2a302fd5fbb26c431','frame1_image':'ce0ab63c6c5484fe070c220167c29a69c38ad18b152e3a742798b71270f58638','old_checkpoint':'d3ceeb10fc6245e949a75f5d6a72f99bfb7722b3b58bb5e66dcdb055180052e1','old_first':'0be899c3e997db5f660d585ab24a438159949bcd5629b43c594a2a202fda0106','old_benchmark':'fc7923372aa2d9b7449e14fb586d73eabb10c7c1f84bb708281beeab18937b3d'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def bounds_from_glb(blob):
 magic,version,total,n,typ=struct.unpack_from('<4sIIII',blob);assert(magic,version,total,typ)==(b'glTF',2,len(blob),0x4e4f534a)
 g=json.loads(blob[20:20+n]);cursor=20+n;size,typ=struct.unpack_from('<II',blob,cursor);assert typ==0x004e4942 and cursor+8+size==len(blob);bin=blob[cursor+8:]
 assert (len(g['nodes']),len(g['meshes']))==(1276,1020)
 rows=[];seen=set()
 def walk(i,parent):
  assert i not in seen;seen.add(i);n=g['nodes'][i];assert not any(k in n for k in ('translation','rotation','scale','skin'))
  m=np.asarray(n.get('matrix',np.eye(4).flatten(order='F'))).reshape(4,4).T;w=parent@m;assert np.array_equal(w[3],[0,0,0,1])
  if 'mesh'in n:
   lo=np.full(3,np.inf);hi=np.full(3,-np.inf)
   for q in g['meshes'][n['mesh']]['primitives']:
    a=g['accessors'][q['attributes']['POSITION']];assert a['type']=='VEC3' and a['componentType']==5126 and 'sparse'not in a
    v=g['bufferViews'][a['bufferView']];start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',12);assert stride>=12 and start+max(0,a['count']-1)*stride+12<=v.get('byteOffset',0)+v['byteLength']<=len(bin)
    raw=np.ndarray((a['count'],3),dtype='<f4',buffer=bin,offset=start,strides=(stride,4));assert np.isfinite(raw).all()
    pt=raw@w[:3,:3].T+w[:3,3];lo=np.minimum(lo,pt.min(0));hi=np.maximum(hi,pt.max(0))
   rows.append((i,n.get('name'),lo,hi))
  for c in n.get('children',[]):walk(c,w)
 for i in g['scenes'][g['scene']]['nodes']:walk(i,np.eye(4))
 assert len(seen)==len(g['nodes']) and len(rows)==1098
 return rows
def overlap(a,b):return np.minimum(a[1],b[1])-np.maximum(a[0],b[0])
def proj(corners,sample):
 # plan xyz->GLTF xyz; camera forward/cross computed as Blender camera analogue.
 x,y,z=sample['planXYZm'];a,b,c=sample['planTargetXYZm'];eye=np.array([x-4.5,z,y-5.75]);target=np.array([a-4.5,c,b-5.75]);f=target-eye;f=f/np.linalg.norm(f);r=np.cross(f,[0,1,0]);r=r/np.linalg.norm(r);up=np.cross(r,f)
 q=corners-eye;depth=q@f;assert np.all(depth>.05),'source corner behind near plane'
 h=math.tan(math.radians(sample['horizontalFovDeg'])/2);v=math.tan(math.radians(sample['verticalFovDeg'])/2)
 uv=np.stack([.5+(q@r)/(2*depth*h),.5+(q@up)/(2*depth*v)],axis=1)
 return [uv.min(0).tolist(),uv.max(0).tolist()],float(depth.min())
def main():
 p=argparse.ArgumentParser()
 for k in list(PINS)+['w1','out']:p.add_argument('--'+k.replace('_','-'),type=Path,required=True)
 a=p.parse_args();assert not a.out.exists()
 for k,pin in PINS.items():assert sha(getattr(a,k))==pin,k
 original=bind_original(a.w1);raw=json.loads(a.project.read_bytes());assert raw['project']['frontage']==9 and raw['project']['depth']==11.5 and not raw['project'].get('tenantContext') and not raw.get('tenantContext')
 e01=next(o for o in raw['openings']if o['id']=='opening-fictional-cafe-morning-light-entry');assert (e01['offset'],e01['width'],e01['height'],e01['sillHeight'],e01['operation'],e01['leafCount'])==(5.05,1.6,2.1,0,'sliding',2)
 rows=bounds_from_glb(a.glb.read_bytes());floor=[r for r in rows if r[0]==2 and r[1]=='Shell_Floor'];assert len(floor)==1
 assert np.allclose(np.r_[floor[0][2],floor[0][3]],[-4.5,-.16,-5.75,4.5,0,5.75],atol=1e-5,rtol=0)
 low=[r for r in rows if r[2][1]<-.001];assert [r[0]for r in low]==[2],'unexpected D subfloor geometry'
 prior=json.loads(a.b2.read_text());roles=prior['roles'];assert len(roles)==6 and prior['geometryBudget']=={'roles':6,'materials':6,'meshObjects':6,'boxParts':6,'planeParts':1,'triangles':74}
 boxes=[(r['role'],np.asarray(box)/1000)for r in roles if r['shape']=='closed-box-parts'for box in r['boundsMm']];assert len(boxes)==6
 assert all(not np.all(overlap(x[1],y[1])>0)for x,y in itertools.combinations(boxes,2))
 penetrations=[(i,n,role,d.tolist())for i,n,lo,hi in rows for role,box in boxes if np.all((d:=overlap([lo,hi],box))>0)]
 assert not penetrations,penetrations[:20]
 gap=float(floor[0][2][1]-.16*-1);assert 0<=gap<.00001
 descriptor={'schema':'floorplan-fictional-presentation-context-D-B2-reference-v1','classification':'explicit fictional CG-only context; not actual site/boundaries/road or tenant','source':{'projectSha256':PINS['project'],'cgGlbSha256':PINS['glb'],'cgRawReceiptSha256':PINS['raw'],'sourceCGPolicy':'include-registered','coordinateUnit':'mm','axes':prior['source']['axes']},'referenceRoleSource':{'SITE1B2DescriptorSHA':PINS['b2'],'FRAME1ReceiptSHA':PINS['frame1_receipt'],'originalSourceProjectSHA':prior['source']['projectSha256'],'originalOrdinaryGLBSHA':prior['source']['ordinaryGlbSha256']},'scope':'fictional-cafe-D-standalone-only','sourceGeometryPolicy':'unchanged D JSON/CG GLB; separate authored site context collection, explicit opt-in','roles':roles,'geometryBudget':prior['geometryBudget'],'sourceSlabReference':prior['sourceSlabReference'],'entryReference':prior['entryReference'],'notIncluded':prior['notIncluded']}
 corners=np.concatenate([np.array(list(itertools.product(*zip(lo,hi))))for _,_,lo,hi in rows])
 ex,inside=obstruction_samples(original);assert len(ex)==201 and len(inside)==321
 # Old actual D frame0 uses original lens26 and pose. Conservative projected mesh AABBs expose its crop.
 old={**original.camera(0),'horizontalFovDeg':original.H_FOV,'verticalFovDeg':original.V_FOV}
 old_bounds,old_depth=proj(corners,old)
 # New all exterior exact 201 samples, all actual D world mesh corner projections. 10% from FRAME1 original approx.
 obs=[proj(corners,s)for s in ex];new_bounds=[np.min([x[0][0]for x in obs],axis=0).tolist(),np.max([x[0][1]for x in obs],axis=0).tolist()]
 margin=min(*new_bounds[0],*(1-np.array(new_bounds[1])))
 assert margin>=.08,('framing HOLD',margin,new_bounds)
 for sample in inside:
  expected=original.camera(sample['seconds']);assert all(sample[k]==v for k,v in expected.items()) and sample['lensMm']==26
 old_path=original.obstruction_samples();assert len(old_path[1])==len(inside) and all(all(v==sample[k]for k,v in expected.items())for sample,expected in zip(inside,old_path[1]))
 checks={'scope':'STATIC raw source AABB volume and camera source-corner projection only; actual BVH/near-frustum and render pending','DSourceMeshBounds':len(rows),'lowSourceBounds':[{'node':i,'name':n,'minM':lo.tolist(),'maxM':hi.tolist()}for i,n,lo,hi in low],'siteBoxPairChecks':15,'siteSourcePairChecks':len(rows)*len(boxes),'sitePositiveOverlapCount':0,'sourceSiteAabbPenetrationCount':0,'slabSupportGapM':gap,'oldDFrame0ProjectedBoundsBottomOrigin':old_bounds,'oldDNearDepthM':old_depth,'proposedAllExteriorProjectedBoundsBottomOrigin':new_bounds,'proposedMinMarginFraction':float(margin),'proposedMinNearDepthM':min(x[1]for x in obs),'projectedMeshCornerCountPerSample':len(corners),'exteriorProjectionSamples':len(ex),'interiorExactSampleCount':len(inside),'continuousSegments':520,'futureNearFrustumProbeCount':2610,'frameCountDraft2':26,'frameCountFinal24fps':312,'actualRendering':'NOT_RUN','actualBVH':'NOT_RUN'}
 a.out.mkdir();(a.out/'D-site-B2-context-reference.json').write_text(json.dumps(descriptor,ensure_ascii=False,indent=2)+'\n');(a.out/'D-site-frame40-static-receipt.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2)+'\n')
 print(json.dumps(checks,indent=2))
if __name__=='__main__':main()
