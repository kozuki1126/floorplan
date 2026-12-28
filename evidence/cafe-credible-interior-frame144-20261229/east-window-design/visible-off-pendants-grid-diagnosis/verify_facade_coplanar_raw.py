#!/usr/bin/env python3
"""Read-only exact source raw façade coplanar witnesses. No clipping or renderer."""
import hashlib,json,struct
from pathlib import Path
import numpy as np
P=Path;H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):
 b=P(p).read_bytes();assert H(b)==h,p;return b
p='/tmp/offline-cg-result-east-court-b-v1/worker/offline-diagnostic.glb';b=exact(p,'dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30')
magic,ver,size=struct.unpack_from('<III',b,0);assert magic==0x46546c67 and ver==2 and size==len(b)
n,typ=struct.unpack_from('<II',b,12);assert typ==0x4e4f534a
j=json.loads(b[20:20+n]);bn,bt=struct.unpack_from('<II',b,20+n);assert bt==0x004e4942 and 28+n+bn==len(b)
raw=b[28+n:]
d=json.loads(exact('/tmp/east-court-off-pendant-grid-diagnostic-v1.json','4d384a921aedc96f6c5338cb431b6abac195f6975fc397bb05b1e55fa7064605'))
q=d['firstUnexpectedGridRay'];assert q['frame']==26 and q['independentOffReferenceOnly']is None and d['terminal']=='HOLD_EAST_OFF_PENDANT_STATIC'
rows=[]
for i,k in [(324,'A0ObjectTriangle'),(332,'BObjectTriangle')]:
 node=j['nodes'][i];m=j['meshes'][node['mesh']];assert len(m['primitives'])==1
 p=m['primitives'][0];a=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']]
 assert a['componentType']==5126 and a['type']=='VEC3'and v.get('byteStride',12)==12
 start=v.get('byteOffset',0)+a.get('byteOffset',0);co=np.frombuffer(raw,dtype='<f4',offset=start,count=a['count']*3).reshape(-1,3);M=np.asarray(node['matrix']).reshape(4,4,order='F')
 pts=co@M[:3,:3].T+M[:3,3];pts=pts[:,[0,2,1]]*np.array([1,-1,1])
 plane=np.unique(pts[np.abs(pts[:,0]-4)<1e-6],axis=0);w=q[k];assert len(plane)==4 and all(np.min(np.linalg.norm(plane-np.asarray(v),axis=1))<=2e-5 for v in w['triangleWorldM'])
 mat=j['materials'][p['material']]['name'];assert mat==w['material'];e=node['extras'];r=e['facadeAssemblyRectMm'];d0=e['facadeLayerBackFaceOffsetMm'];d1=d0+e['facadePhysicalDepthMm']
 rows.append({'node':i,'mesh':node['mesh'],'material':p['material'],'materialName':mat,'elementId':e['facadeElementId'],'bayId':e['facadeBayId'],'segmentId':e['facadeSegmentId'],'elevationId':e['facadeElevationId'],'layer':e['facadeAssemblyLayer'],'role':e['facadeRole'],'integerStationFlDepthMinMaxMm':[[r['xMm'],r['yMm'],d0],[r['xMm']+r['widthMm'],r['yMm']+r['heightMm'],d1]],'boundsBlenderM':[pts.min(0).tolist(),pts.max(0).tolist()],'x4PlaneVerticesM':plane.tolist(),'actualIndependentTriangleMatched':True})
assert rows[0]['bayId']==rows[1]['bayId']and rows[0]['segmentId']==rows[1]['segmentId']
a,c=[np.array(v['integerStationFlDepthMinMaxMm'])for v in rows];lo=np.maximum(a[0],c[0]);hi=np.minimum(a[1],c[1]);extent=hi-lo
assert extent.tolist()==[40,1910,70]
out={'terminal':'EAST_EXISTING_FACADE_COPLANAR_RAW_SOURCE_WITNESS_ONLY','sourceGLBSHA256':H(b),'diagnosticActualSHA256':'4d384a921aedc96f6c5338cb431b6abac195f6975fc397bb05b1e55fa7064605','nodes':rows,'integerOverlapMinMaxMm':[lo.tolist(),hi.tolist()],'positiveOverlapVolumeMm3':int(np.prod(extent)),'sharedEndFaceOverlapMm2':int(extent[1]*extent[2]),'actualA0BDistanceDeltaM':q['A0BDistanceDeltaM'],'actualA0BPointDeltaM':q['A0BPointDeltaM'],'independentPendantOnlyNoHit':True,'noSourceMutation':True,'noRender':True,'priorCombinedRouteHOLDUnchanged':True}
print(json.dumps(out,indent=2,allow_nan=False))
