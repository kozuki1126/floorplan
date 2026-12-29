"""Read-only actual PNG/GLB/native source inspection and next-rack proposal; no render."""
import json,struct,hashlib,io,sys
from pathlib import Path as P
import numpy as np
from PIL import Image
D=P('/tmp/atelier-xfx6-floor-linear-crop-source-v1');S=P('/tmp/atelier-xfx6-sampling96-new-vm-actual-v1/sampling');N=P('/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json');G=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb');H=P('/tmp/atelier-facility-xfx6-cg-actual-v1/receipt.json')
def pin(p,h):
 b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==h,p;return b
def stat(v):return {'mean':float(v.mean()),'median':float(np.median(v)),'std':float(v.std()),'q05_25_75_95':[float(x)for x in np.quantile(v,[.05,.25,.75,.95])]}
g=pin(G,'0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0');l,t=struct.unpack_from('<II',g,12);j=json.loads(g[20:20+l]);start=20+l+8;native=json.loads(pin(N,'241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465'));h=json.loads(pin(H,'10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'))
n=next(n for n in j['nodes']if n.get('name')=='Shell_Floor');pr=j['meshes'][n['mesh']]['primitives'][0];assert pr['material']==0
m=j['materials'][0];textures=[]
for k in (m['pbrMetallicRoughness']['metallicRoughnessTexture']['index'],m['pbrMetallicRoughness']['baseColorTexture']['index'],m['normalTexture']['index']):
 v=j['bufferViews'][j['images'][j['textures'][k]['source']]['bufferView']];b=g[start+v.get('byteOffset',0):start+v.get('byteOffset',0)+v['byteLength']];a=Image.open(io.BytesIO(b));q=np.asarray(a);textures.append({'texture':k,'sha256':hashlib.sha256(b).hexdigest(),'size':a.size,'mode':a.mode,'channelMean':q.mean(axis=(0,1)).tolist(),'channelStd':q.std(axis=(0,1)).tolist()})
A=np.asarray(Image.open(io.BytesIO(pin(S/'A0/A0.png','6a4175d667cd951a5ec248070f2ff3bf9d00edabad278371ca36ed24e5dbbccd'))));B=np.asarray(Image.open(io.BytesIO(pin(S/'B/B.png','53f7da1612bb9ec4a236d47b30a5e6eeee2ef6f16c2ba32dba9b402c3a965061'))));assert A.shape==B.shape==(360,640,3)
luma=lambda x:x.astype(float)@np.array([.2126,.7152,.0722]);a,b=luma(A),luma(B);r=json.loads(pin(D/'roi-freeze.json','e5c1895b5ee4337a31937f1bd652012547e1fa38558b693c070054781acefd88'));roi=[]
for row in r['roi']:
 x,y,X,Y=row['boxXYXY'];s=stat(a[y:Y,x:X]);t=stat(b[y:Y,x:X]);roi.append({'role':row['role'],'boxXYXY':row['boxXYXY'],'A0':s,'B96':t,'meanDrift':t['mean']-s['mean'],'medianDrift':t['median']-s['median']})
# Match exact shared source rack subtrees; only their root placement differs.
def root(rid):
 return next((i,n)for i,n in enumerate(j['nodes'])if n.get('extras',{}).get('selectableId')==rid and n.get('extras',{}).get('importedAssetVerifiedLod')=='near')
def mesh_rows(i):
 n=j['nodes'][i];res=[]
 if 'mesh'in n:res.append((n['name'],n['mesh'],n.get('matrix'),n.get('translation'),n.get('rotation'),n.get('scale')))
 for k in n.get('children',[]):res+=mesh_rows(k)
 return res
ia,ra=root('fx-atelier-left2');ib,rb=root('fx-atelier-left1');assert mesh_rows(ia)==mesh_rows(ib) and ra['extras']['importedAssetVerifiedSha256']==rb['extras']['importedAssetVerifiedSha256'];ma=np.asarray(ra['matrix']).reshape(4,4).T;mb=np.asarray(rb['matrix']).reshape(4,4).T;delta=mb[:3,3]-ma[:3,3];assert np.array_equal(ma[:3,:3],mb[:3,:3]);db=np.array([delta[0],-delta[2],delta[1]]);assert np.allclose(db,[0,2.15,0],atol=1e-12)
p=json.loads(pin(P('/tmp/atelier-garment-cg1-source/actual.json'),'92d39fb5af4f77e7cc7b0a8969044c04e5dc7b391bc3a43597612e75718e2152'));inv=np.linalg.inv(h['preflight']['signature'][0]);prop=[]
for row in p['candidateProps']:
 lo,hi=np.array(row['garmentEnvelopeM'])+db;corners=np.array([[x,y,z,1]for x in [lo[0],hi[0]]for y in [lo[1],hi[1]]for z in [lo[2],hi[2]]]);v=corners@inv.T;xy=np.array([320+640*(24/36)*v[:,0]/-v[:,2],180-360*(24/20.25)*v[:,1]/-v[:,2]]).T;assert np.min(-v[:,2])>.05 and xy.min(0)[0]>=5 and xy.min(0)[1]>=5 and xy.max(0)[0]<=635 and xy.max(0)[1]<=355
 prop.append({'candidateId':row['presentationId'].replace('GARMENT_','LEFT1_GARMENT_'),'targetHost':'fx-atelier-left1','translatedBodyAabbM':[lo.tolist(),hi.tolist()],'projectedBodyEnvelopeNoOcclusionAssumedPx':[xy.min(0).tolist(),xy.max(0).tolist()],'translationWorldM':db.tolist(),'stockContribution':0,'costContribution':0,'requiredFreshSupportRays':4,'candidateOnly':True})
res={'terminal':'READ_ONLY_ACTUAL_DISPLAY_DISTRIBUTIONS_SOURCE_AND_RACK_PROPOSAL','priorSamplingHOLD':True,'floorNativeFinish':native['project']['floorFinish'],'floorNativeMaterial':next(x for x in native['materials']if x['id']=='mat_floor_oak'),'floorRawMaterial':m,'actualEmbeddedTextures':textures,'roiDisplayStats':roi,'causeEstablished':False,'sourceRackProposal':{'sourceId':'fx-atelier-left2','targetId':'fx-atelier-left1','sharedMeshIndices':[x[1]for x in mesh_rows(ia)],'sourceAssetSha':ra['extras']['importedAssetVerifiedSha256'],'translationBlenderWorldM':db.tolist(),'props':prop,'physicalSupportVerified':False,'cameraOcclusionVerified':False,'sourceMutation':False},'wholeVisualAdmission':False}
print(json.dumps(res,indent=2,ensure_ascii=False,allow_nan=False))
