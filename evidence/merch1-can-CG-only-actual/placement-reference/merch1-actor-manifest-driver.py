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
def main():
 d,g,b,t,ids,rows=load_target(GLB);_,a,_,ta,ida,rowsa=load_target(A0)
 need(np.array_equal(t,ta) and np.array_equal(ids,ida) and [{k:v for k,v in q.items()if k not in ('node','material')}for q in rows]==[{k:v for k,v in q.items()if k not in ('node','material')}for q in rowsa],'target chilled/gondola world triangles exact')
 root=g['nodes'][866]['extras'];need(root['importedAssetVerifiedSha256']=='69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f' and root['importedAssetReferenceShelfElevationMm']==[710,920,1130] and root['importedAssetSupportSurfaceStatus']=='excluded-reference-only' and root['importedAssetLedState']=='off','source OFF/no support')
 need(g['nodes'][874]['name']=='Batch_trim' and g['nodes'][911]['extras']['importedAssetOptionalShelvesState']=='absent' and g['nodes'][911]['extras']['importedAssetSupportSurfaceStatus']=='excluded-reference-only','exact updated source trim and optional gondola shelves absent')
 _,_,_,full,fids,fr=load_target(GLB,True)
 glbsha=H(CAN.read_bytes());rcsha=H(CAN_REC.read_bytes());need(glbsha=='cc1ea9141213673228d0636e0e58c61ab5529e474e48eee49d149b40b98d7009' and rcsha=='06f76a8699a919f665a9e4dc232d4e103b0a6f517ad3ec07f4ad9dc109a20bf5','exact can and verifier')
 rr=json.loads(CAN_REC.read_bytes());need(rr['terminal']=='PASS_RAW_NEUTRAL_CAN_CG_ONLY_NOT_PRODUCT_OR_PLACED','can technical verification');nr=rr['results'][0];need(nr['sha256']==glbsha and nr['triangles']==860 and nr['draws']==1,'can raw shape count')
 cg,_=decode(CAN.read_bytes());m=cg['materials'][0];need(len(cg['nodes'])==len(cg['materials'])==len(cg['meshes'])==1 and cg['nodes'][0]['extras']['referenceId']=='neutral-can-dia66-h122-art-only-v1' and m['name']=='neutral_aluminum_satin_reference' and not m.get('emissiveTexture') and not any(m.get('emissiveFactor',[0,0,0])),'one original unbranded OFF source')
 need(not cg.get('images') and not cg.get('textures') and not cg.get('animations'),'no texture, product content, or motion')
 p=m['pbrMetallicRoughness'];need(np.allclose(p['baseColorFactor'],[.48,.49,.50,1],atol=1e-7,rtol=0) and abs(p['metallicFactor']-.85)<1e-7 and abs(p['roughnessFactor']-.38)<1e-7,'exact PBR')
 lo=full.min(1);hi=full.max(1);actors=[]
 for i,x in enumerate(range(5485,6046,80),1):
  y,z=600,920;checks=[]
  for dx,dy in [(0,0),(-33,0),(33,0),(0,-33),(0,33)]:
   q=raydown(full,fids,fr,x+dx,y+dy,1042.01);need(q and q['owner']=='fx-mart-chilled3'and q['node']==874 and q['name']=='Batch_trim' and abs(q['pointMm'][2]-z)<.02,'actual all-source shelf ray')
   # Original shelf witness uses unchanged local triangle positions; node remapped solely because ceiling node inserted.
   old=raydown(ta,ida,rowsa,x+dx,y+dy,1042.01);need(old and old['node']==873 and q['pointMm']==old['pointMm'] and q['distanceMm']==old['distanceMm'],'original point and distance exact')
   checks.append(q)
  low=np.array([x-33,y-33,z+.02]);high=np.array([x+33,y+33,z+122-.02]);need(not np.any(np.all(np.minimum(hi,high)>np.maximum(lo,low),axis=1)),'all source triangle bounds: no positive open-envelope intersection')
  actors.append(dict(actorId='CG-neutral-can-'+str(i),planCenterMm=[x,y],bottomFlMm=z,outerMm=[66,66,122],sourceNearSHA256=glbsha,meshRole=m['name'],rawGltfTranslationMeters=[(x-5400)/1000,z/1000,(y-4800)/1000],blenderTranslationMeters=[(x-5400)/1000,(4800-y)/1000,z/1000],rotationDegrees=0,scale=[1,1,1],cgOnly=True,notActualProduct=True,nativeFixtureId=None,inventory=None,quantity=None,price=None,supportVerified=False,coolingVerified=False,sourceShelfRays=checks))
 need(len(actors)==8 and len({a['actorId']for a in actors})==8,'eight separate actor transforms')
 need(all(b['planCenterMm'][0]-a['planCenterMm'][0]==80 for a,b in zip(actors,actors[1:])),'pitch80, gap14')
 print(json.dumps(dict(terminal='PASS_LOCALMART_MERCH1_CG_ONLY_ACTOR_MANIFEST_NO_RENDER',scope='Nonrender CG-sidecar transforms only; source raw and native unchanged. No actual product/stock/content/price/installation/operation/support/cooling, no native placement/registry, no combined exterior derivative.',sourceRawSHA256=H(GLB.read_bytes()),sourceNativeSHA256=H(NATIVE.read_bytes()),sourceV4ReceiptSHA256=H(COMPARE.read_bytes()),oldA0SHA256=H(A0.read_bytes()),oldV3GraphHOLDRetained=True,sourceFixtureId='fx-mart-chilled3',sourceAssumedShelfFLmm=920,sourceSupportStatus='excluded-reference-only',fixtureTriangleScopeExact=True,allSceneTriangles=len(full),canNearSHA256=glbsha,canRawReceiptSHA256=rcsha,canPBR=p,actors=actors,actualSourceShelfRayCount=40,actorCount=8,triangleCountIfInstancedGeometry=8*860,meshReuseCount=1,geometryOnlyGapMM=14,sourceBytesUnchanged=True,rendered=False),indent=2,ensure_ascii=False))
if __name__=='__main__':main()
