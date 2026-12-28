"""Exact native raw façade-pane source and actual prior source-camera ray identity proof; no renderer."""
import numpy as np,hashlib,json,struct,pathlib,collections
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
g=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb');assert H(g)=='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
with g.open('rb')as f:f.read(12);n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));b=f.read(n)
maskP=P('/tmp/cafe-whole-room-HDR-Q1-v2-probe-actual');assert H(maskP/'source-base-masks.npz')=='7e6b375d9f3fa642cc44a47b21822a847eb19f98f42084cc64d1125b82f51e05' and H(maskP/'source-base-receipt.json')=='e4170a24e2a31603b1c4f0a6566ac1ff8f6f32f012d3fa1e52ede83732bdc134'
q=json.loads((maskP/'source-base-receipt.json').read_text());z=np.load(maskP/'source-base-masks.npz',allow_pickle=False);assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in q['sourceFieldsSHA'].items())
lookup={i:(o,m)for i,o,m in q['ownerMaterialRows']};ids,ct=np.unique(z['ownerMaterial'][z['glass']>0],return_counts=True);visible=sorted([{'ownerMaterialId':int(i),'pixels':int(n),'owner':lookup[int(i)][0],'material':lookup[int(i)][1]}for i,n in zip(ids,ct)],key=lambda x:-x['pixels'])
assert [x['pixels']for x in visible]==[5358,2182,1523];target=visible[0];assert target['owner']=='Facade_Assembly_glazing_facade-element_facade-elevation-1pj.005' and target['material']=='FacadeMaterial_facade-pbr-v1_timber_glass_clear-low-e'
m=(z['ownerMaterial']==target['ownerMaterialId'])&(z['glass']>0);sy,sx=np.where(m);assert len(sy)==5358
receipt=P('/tmp/cafe-p0-dining-128spp-actual/receipt.json');assert H(receipt)=='44531477e6bc8140cf78c909ad56d52bec1e192effcc2d52c7019d048f0d59cb';s=json.loads(receipt.read_text())['settings'];a=s['cameraEyePlanMmFL'];pos=np.array([a[0]/1000-4.5,5.75-a[1]/1000,a[2]/1000]);w,x,y,zz=s['cameraQuaternionWXYZ'];R=np.array([[1-2*(y*y+zz*zz),2*(x*y-zz*w),2*(x*zz+y*w)],[2*(x*y+zz*w),1-2*(x*x+zz*zz),2*(y*zz-x*w)],[2*(x*zz-y*w),2*(y*zz+x*w),1-2*(x*x+y*y)]]);f=R@np.array([0,0,-1]);u=R@np.array([0,1,0]);rt=np.cross(f,u);dr=f+((2*(sx+.5)/1280-1)*.75)[:,None]*rt+((1-2*(sy+.5)/720)*.421875)[:,None]*u
def arr(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);dt={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];cols={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.frombuffer(b,dtype=dt,count=a['count']*cols,offset=o).reshape(-1,cols)
def transform(i):
 chain=[];ii=i
 while True:
  n=j['nodes'][ii];assert not any(k in n for k in ('translation','rotation','scale'));chain.append(np.array(n.get('matrix',np.eye(4).T.ravel()),float).reshape(4,4).T);par=[k for k,v in enumerate(j['nodes'])if ii in v.get('children',[])];assert len(par)<=1
  if not par:break
  ii=par[0]
 world=np.eye(4)
 for a in reversed(chain):world=world@a
 return world
convert=np.array([[1,0,0],[0,0,-1],[0,1,0]])
def data(i):
 n=j['nodes'][i];p=j['meshes'][n['mesh']]['primitives'][0];assert p['mode']==4 and p['material']==177;local=arr(p['attributes']['POSITION']).astype(float);W=transform(i);world=(np.column_stack([local,np.ones(len(local))])@W.T)[:,:3]@convert.T;return n,p,local,world
all177=[i for i,n in enumerate(j['nodes'])if 'mesh'in n and any(p.get('material')==177 for p in j['meshes'][n['mesh']]['primitives'])];assert len(all177)==30
left=[i for i in all177 if j['nodes'][i]['extras'].get('facadeElevationId')=='facade-elevation-1pjavfs114ibp9'];assert len(left)==8
matches=[]
for i in left:
 n,p,local,world=data(i);lo,hi=world.min(0),world.max(0);t=(hi[0]-pos[0])/dr[:,0];hit=pos+dr*t[:,None];inside=np.all((hit>=lo-1e-5)&(hit<=hi+1e-5),axis=1)&(t>0);matches.append({'rawNode':i,'rawMesh':n['mesh'],'surfaceRayMatch':int(inside.sum()),'worldMin':lo.tolist(),'worldMax':hi.tolist(),'elementId':n['extras']['facadeElementId']})
targetRow=next(x for x in matches if x['surfaceRayMatch']==5358);assert targetRow['rawNode']==808 and all(x['surfaceRayMatch']==0 for x in matches if x['rawNode']!=808)
n,p,local,world=data(808);lo,hi=world.min(0),world.max(0);t0=(hi[0]-pos[0])/dr[:,0];t1=(lo[0]-pos[0])/dr[:,0];a=pos+dr*t0[:,None];c=pos+dr*t1[:,None];inside=np.all((c>=lo-1e-5)&(c<=hi+1e-5),axis=1)&(t1>t0);assert inside.all()
idx=arr(p['indices']).reshape(-1,3);assert len(idx)==12;verts,inv=np.unique(np.round(local,9),axis=0,return_inverse=True);tri=inv[idx];assert len(verts)==8;edges=collections.Counter(tuple(sorted((int(a),int(b))))for i in tri for a,b in zip(i,np.roll(i,-1)));assert set(edges.values())=={2};vv=local[idx];volume=float(np.sum(np.einsum('ij,ij->i',vv[:,0],np.cross(vv[:,1],vv[:,2])))/6);assert volume>0
mat=j['materials'][177];ext=mat['extensions'];assert mat['alphaMode']=='BLEND'and mat['pbrMetallicRoughness']['baseColorFactor'][3]==.28 and ext['KHR_materials_transmission']['transmissionFactor']==.84 and ext['KHR_materials_volume']['thicknessFactor']==.012
print(json.dumps({'terminal':'PASS_CAFE_GLZ_COVER1_RAW_AND_PRIOR_SOURCE_RAY_IDENTITY_ONLY','rawSourceSHA':H(g),'priorCameraReceiptSHA':H(receipt),'priorSourceMaskSHA':H(maskP/'source-base-masks.npz'),'visiblePureGlazing':visible,'selectedOwner':target,'selectedPureMaskSHA':hashlib.sha256(m.astype('u1').tobytes()).hexdigest(),'selectedPixelBoundingXYXYInclusive':[int(sx.min()),int(sy.min()),int(sx.max()),int(sy.max())],'rawLeftPaneMatches':matches,'selectedRaw':{'node':808,'mesh':n['mesh'],'material':177,'sourceElementId':n['extras']['facadeElementId'],'sourceAssemblyElementId':n['extras']['facadeAssemblyElementId'],'worldMin':lo.tolist(),'worldMax':hi.tolist(),'worldExtentMM':((hi-lo)*1000).tolist(),'triangles':12,'weldedVertices':8,'edgeIncidence2':True,'positiveVolumeM3':volume,'sharedMaterialRawNodeCount':len(all177),'materialRecord':mat},'analyticalSourceRayVerification':{'firstSurfaceAll':5358,'secondSurfaceWithinSameRawPaneAll':int(inside.sum()),'entryPointMin':a.min(0).tolist(),'entryPointMax':a.max(0).tolist(),'exitPointMin':c.min(0).tolist(),'exitPointMax':c.max(0).tolist(),'throughPathLengthMMinMax':[float(np.linalg.norm(c-a,axis=1).min()),float(np.linalg.norm(c-a,axis=1).max())],'scope':'actual prior first-hit owner mask + exact raw box analytical intersection only; actual native second surface BVH and sockets still required, no inferred Blender mesh identity by suffix'},'scope':'one fictional architectural vision-glass source envelope; volume thicknessFactor12mm distinct raw physical envelope24mm; no changing it or claiming IGU/optical certification, no actual candidate/render'},indent=2))
