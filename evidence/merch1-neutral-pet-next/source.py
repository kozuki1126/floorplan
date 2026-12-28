import json,struct,pathlib,hashlib,collections
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
GLB=P('/tmp/offline-cg-result-localmart-ceil1-b-v3/worker/offline-diagnostic.glb')
A0=P('/tmp/offline-cg-result-localmart-raw-a0-v1/worker/offline-diagnostic.glb')
CAN=P('/tmp/merch1-can-actual-20261228/near.glb')
CAN_REC=P('/tmp/merch1-can-actual-20261228-verify.log')
NATIVE=P('/tmp/localmart-derivative-source/localmart-CEIL1.floorplan.json')
COMPARE=P('/tmp/localmart-derivative-source/V4-readonly-actual-comparator.json')
def need(x,m):
 if not x:raise ValueError(m)
def decode(b):
 need(b[:4]==b'glTF' and struct.unpack_from('<I',b,8)[0]==len(b),'GLB header')
 l=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+l]);bb=b[28+l:];return g,bb
def raw(path):
 b=path.read_bytes();n=NATIVE.read_bytes();c=COMPARE.read_bytes()
 want='474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283' if path==GLB else '5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b'
 need(H(b)==want and H(n)=='ae5564a9bbc851220c07d8283f5c2d4a3c373b31be3bf3296df51cfe1d61228b'and H(c)=='da0051adb6d9df5b5a0b2a2b31075380e037c53858cc6de0208b8653208adc9f','exact B/A0/source/comparator')
 cc=json.loads(c);need(cc['terminal']=='LOCALMART_CEIL1_RAW_A0_B_A1_SOURCE_REFERENCE_PASS_ONLY' and cc['fixtureSubtreesExact21'] and cc['originalV3GraphHOLDRetained'] and cc['arms']['B']['rawSha']==H(GLB.read_bytes()) and not cc['rendererAdmission'],'V4 bounded comparison, original HOLD preserved')
 g,bb=decode(b);return json.loads(n),g,bb
def load_target(path,all_geometry=False):
 d,g,b=raw(path);nodes=g['nodes'];T=[];own=[];R=[]
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dtype=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];sz=dtype.itemsize*k;off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',sz);return np.ndarray((a['count'],k),dtype=dtype,buffer=b,offset=off,strides=(stride,dtype.itemsize)).copy()
 def recurse(i,m,props):
  v=nodes[i];need(not any(k in v for k in ('translation','rotation','scale')),'matrix source');m=m@np.asarray(v.get('matrix',np.eye(4).T.ravel())).reshape(4,4).T;props={**props,**v.get('extras',{})}
  if 'mesh'in v and (all_geometry or props.get('selectableId') in ('fx-mart-chilled3','fx-mart-gondola1-1')):
   for pr in g['meshes'][v['mesh']]['primitives']:
    if pr.get('mode',4)!=4:continue
    q=acc(pr['attributes']['POSITION']).astype(float);q=q@m[:3,:3].T+m[:3,3];q=q[:,[0,2,1]]*1000+np.array([5400,4800,0]);ii=acc(pr['indices']).ravel().reshape(-1,3)if 'indices'in pr else np.arange(len(q)).reshape(-1,3);T.append(q[ii]);own.extend([len(R)]*len(ii));R.append(dict(node=i,name=v.get('name',''),owner=props.get('selectableId'),material=pr.get('material'),triangles=len(ii)))
  for k in v.get('children',[]):recurse(k,m,props)
 for i in g['scenes'][g.get('scene',0)]['nodes']:recurse(i,np.eye(4),{})
 return d,g,b,np.concatenate(T),np.array(own),R

def raydown(t,ids,rows,x,y,z):
 d=np.array([0,0,-1.]);e=np.array([x,y,z]);a=t[:,1]-t[:,0];b=t[:,2]-t[:,0];p=np.cross(d,b);det=np.sum(a*p,axis=1);ok=abs(det)>1e-9;inv=np.divide(1,det,out=np.zeros_like(det),where=ok);s=e-t[:,0];u=inv*np.sum(s*p,axis=1);q=np.cross(s,a);w=inv*np.sum(d*q,axis=1);dist=inv*np.sum(b*q,axis=1);ok&=(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(dist>1e-6);ix=np.where(ok)[0]
 if not len(ix):return None
 i=ix[np.argmin(dist[ix])];return dict(owner=rows[ids[i]]['owner'],node=rows[ids[i]]['node'],name=rows[ids[i]]['name'],pointMm=(e+dist[i]*d).tolist(),distanceMm=float(dist[i]))
# Source-only preflight for authored neutral bottle envelope inspired by maker catalog item (12), not beverage or product stock.
d,g,b,T,ids,rows=load_target(GLB,True);lo=T.min(1);hi=T.max(1)
flip=T.copy();flip[:,:,2]*=-1
centers=range(5485,5986,100);result=[]
for i,x in enumerate(centers,1):
 y,z=600,1130;checks=[]
 for dx,dy in [(0,0),(-30,0),(30,0),(0,-30),(0,30)]:
  top=z+184
  a=raydown(T,ids,rows,x+dx,y+dy,top+.01);u=raydown(flip,ids,rows,x+dx,y+dy,-top-.01)
  if u:u['pointMm'][2]*=-1
  need(a and a['owner']=='fx-mart-chilled3' and a['node']==874 and abs(a['pointMm'][2]-z)<.02,'upper source shelf ray')
  need(u and u['owner']=='fx-mart-chilled3' and u['node']==870 and u['pointMm'][2]>top,'actual source upper clearance ray')
  checks.append(dict(down=a,up=u,upperGeometricResidualMm=u['pointMm'][2]-top))
 low=np.array([x-30,y-30,z+.02]);high=np.array([x+30,y+30,z+184-.02]);need(not np.any(np.all(np.minimum(hi,high)>np.maximum(lo,low),axis=1)),'all B source no positive candidate open AABB overlap')
 result.append(dict(actorCandidate='CG-neutral-tall-bottle-'+str(i),centerPlanMm=[x,y],bottomFlMm=z,outerReferenceMm=[60,60,184],sourceRays=checks,bodyGapMm=40,referenceOnly=True))
need(len(result)==6,'six candidates'); print(json.dumps(dict(terminal='PASS_SOURCE_ONLY_NEUTRAL_BOTTLE_ENVELOPE_UPPER_SHELF_QA_NO_PLACEMENT',scope='Real historical packaging maker envelope only, no model/stock/product content/brand/price or physical support/cooling/clearance/operation, no actual CG render or placement. Existing 8 middle-shelf cans unchanged.',catalogUrl='https://www.s-regin.com/pdf/catalog_pet2.pdf#page=4',catalogMaker='三伸樹脂工業株式会社',catalogItem12='360ml C PET',catalogCategory='焼酎容器（実内容物/販売商品ではない）',uncappedHeightMm=179,cappedHeightMm=184,bodyDiameterMm=60,manufacturerCapType='専用盃Cキャップ',sourceBodyShape='clear shoulder-neck round PET; cap profile not quantitatively measured',sourceRawSHA=H(GLB.read_bytes()),sourceNativeSHA=H(NATIVE.read_bytes()),sourceV4ReceiptSHA=H(COMPARE.read_bytes()),sourceSupportStatus='excluded-reference-only',sameHost='fx-mart-chilled3',candidateCenters=result,downRays=30,upRays=30,minUpperResidualMm=min(q['upperGeometricResidualMm']for r in result for q in r['sourceRays']),noPositiveSourceEnvelopeIntersection=True,artOnly=True,geometryGenerated=False),indent=2,ensure_ascii=False))
