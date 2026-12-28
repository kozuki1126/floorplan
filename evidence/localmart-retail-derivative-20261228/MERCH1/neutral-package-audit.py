import json,struct,pathlib,hashlib,collections
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
GLB=P('/tmp/offline-cg-result-localmart-raw-a0-v1/worker/offline-diagnostic.glb')
NATIVE=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json')
COMPARE=P('/tmp/localmartRawCompare-v2.log')
def need(x,m):
 if not x:raise ValueError(m)
def raw():
 b=GLB.read_bytes();n=NATIVE.read_bytes();c=COMPARE.read_bytes();need(H(b)=='5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b'and H(n)=='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'and H(c)=='9afb121e86441ee0f8bff17e35a37f5cd31f13ac58a3c86001ea245b6090833d','exact raw/source/comparator');cc=json.loads(c);need(cc['terminal']=='LOCALMART_RAW_A0_A1_STATIC_REFERENCE_PASS_ONLY' and cc['wholeGlbByteExact'],'prior raw comparator');l=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+l]);bb=b[28+l:];return json.loads(n),g,bb
def load_target():
 d,g,b=raw();nodes=g['nodes'];T=[];own=[];R=[]
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dtype=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];sz=dtype.itemsize*k;off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',sz);return np.ndarray((a['count'],k),dtype=dtype,buffer=b,offset=off,strides=(stride,dtype.itemsize)).copy()
 def recurse(i,m,props):
  v=nodes[i];need(not any(k in v for k in ('translation','rotation','scale')),'matrix source');m=m@np.asarray(v.get('matrix',np.eye(4).T.ravel())).reshape(4,4).T;props={**props,**v.get('extras',{})}
  if 'mesh'in v and props.get('selectableId') in ('fx-mart-chilled3','fx-mart-gondola1-1'):
   for pr in g['meshes'][v['mesh']]['primitives']:
    if pr.get('mode',4)!=4:continue
    q=acc(pr['attributes']['POSITION']).astype(float);q=q@m[:3,:3].T+m[:3,3];q=q[:,[0,2,1]]*1000+np.array([5400,4800,0]);ii=acc(pr['indices']).ravel().reshape(-1,3)if 'indices'in pr else np.arange(len(q)).reshape(-1,3);T.append(q[ii]);own.extend([len(R)]*len(ii));R.append(dict(node=i,name=v.get('name',''),owner=props['selectableId'],material=pr.get('material'),triangles=len(ii)))
  for k in v.get('children',[]):recurse(k,m,props)
 for i in g['scenes'][g.get('scene',0)]['nodes']:recurse(i,np.eye(4),{})
 return d,g,b,np.concatenate(T),np.array(own),R

def raydown(t,ids,rows,x,y,z):
 d=np.array([0,0,-1.]);e=np.array([x,y,z]);a=t[:,1]-t[:,0];b=t[:,2]-t[:,0];p=np.cross(d,b);det=np.sum(a*p,axis=1);ok=abs(det)>1e-9;inv=np.divide(1,det,out=np.zeros_like(det),where=ok);s=e-t[:,0];u=inv*np.sum(s*p,axis=1);q=np.cross(s,a);w=inv*np.sum(d*q,axis=1);dist=inv*np.sum(b*q,axis=1);ok&=(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(dist>1e-6);ix=np.where(ok)[0]
 if not len(ix):return None
 i=ix[np.argmin(dist[ix])];return dict(owner=rows[ids[i]]['owner'],node=rows[ids[i]]['node'],name=rows[ids[i]]['name'],pointMm=(e+dist[i]*d).tolist(),distanceMm=float(dist[i]))
def main():
 from PIL import Image
 import io
 d,g,b,t,ids,rows=load_target();fi=next(x for x in d['fixtures']if x['id']=='fx-mart-chilled3');root=g['nodes'][865]['extras'];need(root['importedAssetVerifiedSha256']=='69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f' and root['importedAssetReferenceShelfElevationMm']==[710,920,1130] and root['importedAssetSupportSurfaceStatus']=='excluded-reference-only' and root['importedAssetLedState']=='off','source OFF and no support certification')
 own=g['nodes'][910]['extras'];need(own['importedAssetOptionalShelvesState']=='absent'and own['importedAssetSupportSurfaceStatus']=='excluded-reference-only','gondola optional shelves absent')
 # source geometric witness only; no placement or support/cooling claims
 aa=t[np.array([rows[i]['owner']=='fx-mart-chilled3'for i in ids])];lo=aa.min(1);hi=aa.max(1)
 cans=[]
 for i,x in enumerate(range(5485,6046,80)):
  y=600;z=920;checks=[]
  for dx,dy in [(0,0),(-33,0),(33,0),(0,-33),(0,33)]:
   q=raydown(t,ids,rows,x+dx,y+dy,1042.01);need(q and q['owner']=='fx-mart-chilled3'and q['node']==873 and abs(q['pointMm'][2]-z)<.02,'neutral envelope geometric shelf ray');checks.append(q)
  low=np.array([x-33,y-33,z+.02]);high=np.array([x+33,y+33,z+122-.02]);overlap=np.all(np.minimum(hi,high)>np.maximum(lo,low),axis=1);need(not np.any(overlap),'no positive target triangle AABB overlap in declared open envelope')
  cans.append(dict(id='CG-neutral-can-'+str(i+1),centerPlanMm=[x,y],illustrativeBottomFlMm=z,outerReferenceMm=[66,66,122],referenceGeometryOnly=True,sourceShelfRays=checks,openEnvelopeNoTargetTriangleAabbIntersection=True))
 need(len(cans)==8,'exact illustrative one row only')
 fl=g['materials'][0];need(g['nodes'][2]['name']=='Shell_Floor'and d['project']['floorFinish']=='terrazzo'and fl['extras']['architecturalFloorPbrPreserved'],'existing terrazzo raw PBR')
 textures=[]
 for k in [fl['pbrMetallicRoughness']['baseColorTexture']['index'],fl['pbrMetallicRoughness']['metallicRoughnessTexture']['index'],fl['normalTexture']['index']]:
  tx=g['textures'][k];v=g['bufferViews'][g['images'][tx['source']]['bufferView']];data=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];a=np.asarray(Image.open(io.BytesIO(data)).convert('RGB'));textures.append(dict(index=k,sha256=H(data),size=a.shape,median=np.median(a,axis=(0,1)).tolist(),p05p95=np.percentile(a,[5,95],axis=(0,1)).tolist()))
 print(json.dumps(dict(terminal='PASS_LOCALMART_REFERENCE_NEUTRAL_PACKAGE_GEOMETRY_ONLY',scope='NO placement, stock, product brand, fill, cooling, shelf support/load, stability, operation or registration. Geometric candidate for separate CG-only visual overlay future. Old 21 native unchanged.',nativeSha=H(NATIVE.read_bytes()),rawSha=H(GLB.read_bytes()),comparisonSha=H(COMPARE.read_bytes()),sourceFixture=fi,shelfReference={'supportStatus':root['importedAssetSupportSurfaceStatus'],'topFLmm':920,'nextShelfUnderfaceReferenceFLmm':1124.8,'headResidualMm':82.8,'shelfPlanReferenceMm':[5345,394.5,6185,694.5],'frontResidualMm':61.5,'sideResidualMm':[107,107],'packagePitchMm':80,'bodyGapMm':14,'leftRightCenterFirstLastMm':[5485,6045]},neutralDefinition={'referenceSource':'https://www.ecoleaf-jemai.jp/upload/label/file/prodobj-873-pdf.pdf#page=1','historicalManufacturerDeclaration':'Universal Can BC-05-006 350ml aluminum two-piece packaging, 66mm body diameter and 122mm height','notCurrentProductClaim':True,'originalGeometricEnvelopeId':'neutral-can-dia66-h122-art-only-v1','outerMm':[66,66,122],'materialReference':'aluminum envelope','brandLabel':None,'closedTopInternalDetail':'illustrative no functioning pull tab/content','scope':'CG-sidecar only; not actual SKU or native asset/stock.'},proposedCGReferenceRow=cans,gondola={'id':'fx-mart-gondola1-1','optionalShelvesAbsent':True,'noGoodsPlaced':True},floor={'nativeFinish':'terrazzo','rawMaterial':fl,'textures':textures}),indent=2,ensure_ascii=False))
if __name__=='__main__':main()
