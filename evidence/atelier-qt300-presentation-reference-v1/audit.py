import json,struct,hashlib,math,collections
from pathlib import Path
import numpy as np
ROOT=Path('/tmp')
pins={
'atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json':'241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465',
'atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb':'0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0',
'atelier-garment-cg1-source/mesh-data.json':'229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98',
'atelier-facility-xfx6-cg-actual-v1/receipt.json':'10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'}
def read(p):
 b=(ROOT/p).read_bytes();assert hashlib.sha256(b).hexdigest()==pins[p],p;return b
native=json.loads(read(list(pins)[0])); b=read(list(pins)[1]);props=json.loads(read(list(pins)[2]));hist=json.loads(read(list(pins)[3]))
assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b))
n,typ=struct.unpack_from('<II',b,12);assert typ==0x4e4f534a
g=json.loads(b[20:20+n]); bn,bt=struct.unpack_from('<II',b,20+n);assert bt==0x004e4942 and 28+n+bn==len(b);binary=memoryview(b)[28+n:]
def acc(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
 assert 'sparse' not in a and not a.get('normalized',False) and v['buffer']==0
 dt=np.dtype({5126:'<f4',5123:'<u2'}[a['componentType']]);c={'VEC3':3,'SCALAR':1}[a['type']]
 start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*c)
 assert start+(a['count']-1)*stride+dt.itemsize*c<=v.get('byteOffset',0)+v['byteLength']
 return np.ndarray((a['count'],c),dtype=dt,buffer=binary,offset=start,strides=(stride,dt.itemsize))
tri=[];boxes=[];labels=[];lines=0;seen=set()
def append(role,p,inds):
 t=p[inds];tri.append(t);labels.extend([role]*len(t));q=t.reshape(-1,3);boxes.append((role,q.min(0),q.max(0)))
def visit(i,M,role):
 global lines
 assert i not in seen;seen.add(i);n=g['nodes'][i]
 assert not any(k in n for k in ['rotation','translation','scale','skin'])
 if 'matrix' in n:M=M@np.asarray(n['matrix']).reshape(4,4).T
 name=n.get('name','')
 if 'selectableId' in n.get('extras',{}):role=n['extras']['selectableId']
 elif name=='Shell_Floor':role=name
 if 'mesh' in n:
  assert role!='unassigned',i
  for pr in g['meshes'][n['mesh']]['primitives']:
   p=acc(pr['attributes']['POSITION']).astype(float);p=(np.c_[p,np.ones(len(p))]@M.T)[:,:3];p=p[:,[0,2,1]]*np.array([1,-1,1])
   inds=acc(pr['indices']).ravel() if 'indices'in pr else np.arange(len(p));mode=pr.get('mode',4)
   if mode==4:append(role,p,inds.reshape(-1,3))
   elif mode==1:lines+=len(inds)//2
   else:raise ValueError(mode)
 for c in n.get('children',[]):visit(c,M,role)
for i in g['scenes'][g.get('scene',0)]['nodes']:visit(i,np.eye(4),'unassigned')
nt=sum(map(len,tri));assert (nt,lines,len(seen))==(55976,192,202),(nt,lines,len(seen))
for ob in props['objects']:append(ob['name'],np.asarray(ob['verticesM'],float),np.asarray(ob['triangles'],int))
assert sum(map(len,tri))==59736 and len(props['objects'])==16
T=np.concatenate(tri);a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a
def ray(o,d):
 d=np.asarray(d,float);d/=np.linalg.norm(d);h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h)
 ids=np.flatnonzero(abs(det)>1e-10)
 f=1/det[ids];s=np.asarray(o)-a[ids];u=f*np.einsum('ij,ij->i',s,h[ids]);q=np.cross(s,e1[ids]);v=f*(q@d);dist=f*np.einsum('ij,ij->i',e2[ids],q)
 ok=(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dist>1e-7)
 if not ok.any():return None
 k=np.argmin(np.where(ok,dist,np.inf));return {'role':labels[ids[k]],'distance':float(dist[k])}
def cd(p,lo,hi):return float(np.linalg.norm(np.maximum(np.maximum(lo[:2]-p[:2],p[:2]-hi[:2]),0)))
# Checkout proposal, separate CG-only in-memory candidate.
import csv,re
repo=Path('/workspace/scratch/ccdb7c42ce26/floorplan-restored')
asset='toshibatec-qt300-15-white-max419'
otherpins={
'assets/catalog/asset-ledger.csv':'000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369',
'assets/catalog/business-asset-backlog.csv':'06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0',
'src/data/fixtureAssets.ts':'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2',
'src/lib/builtinAssets.ts':'379bd089d9e70086f924d68a82351277479cddc68f0323b985f28848d2f1c733',
'src/lib/checkoutSupportPlanningRefV1.ts':'9dae373372e97f9aeddb1655d9a09f594a11adddb2e7958d5e7f9be51f6e2ddc',
'assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json':'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630',
'assets/catalog/toshibatec-qt300-15-white-max419.json':'d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802',
'src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb':'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a17f2', # replaced below
'src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb':'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c',
'assets/pilots/star-mpop-pop10cbi-wht-jp-closed-reference-v0.1.0-visual-HOLD.zip':'a738ee66bb1a7620c2e56c25fd9585751f05074bd19e3979e70f494fc819ef44',
'src/assets/builtin/teraoka-web3800p-g3-customer104-v0.1.1-near.glb':'0b71fab462760c3faebbb373432557f3b13aaff05d8527db50c98e62c89ae13e',
'src/assets/builtin/toshibatec-qt30h-12-black-18deg-v0.1.2-near.glb':'08d90b02fab010d5ee1cab172d36a8eee190ed9bdafdf61028101a5ff8805438'}
otherpins['src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb']='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2'
def src(p):
 b=(repo/p).read_bytes();assert hashlib.sha256(b).hexdigest()==otherpins[p],p;return b
for p in otherpins:src(p)
roster=next(f for f in native['fixtures']if f['id']=='fx-atelier-checkout')
assert (roster['x'],roster['y'],roster['width'],roster['depth'],roster['height'],roster['rotation'],roster['placementMode'])==(6.35,8.65,1.2,.6,1.1,180,'floor')
assert len(native['fixtures'])==19 and not any(f.get('kind')=='register' or f.get('supportFixtureId')==roster['id']for f in native['fixtures'])
assetlist={f.get('assetPresetId')for f in native['fixtures']}
registry=src('src/lib/builtinAssets.ts').decode();ledger=list(csv.DictReader(src('assets/catalog/asset-ledger.csv').decode().splitlines()))
candidates=[]
for row in ledger:
 if row['category']!='pos':continue
 k=row['preset_id'];near=bool(re.search(r"record\('"+re.escape(k)+r"'\s*,\s*'near'",registry))
 candidates.append(dict(preset=k,model=row['preset_model'],nominalMm=[float(row['preset_width_mm']),float(row['preset_depth_mm']),float(row['preset_height_mm'])],registeredNear=near,placed=(k in assetlist),revision=row['model_revision'],classify='registered-but-unplaced' if near and k not in assetlist else 'no integrated Near / not placed' if not near else 'placed'))
assert not any(x['placed']for x in candidates)
assert next(x for x in candidates if x['preset']==asset)['registeredNear']
hostcat=json.loads(src('assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json'));devcat=json.loads(src('assets/catalog/toshibatec-qt300-15-white-max419.json'))
assert hostcat['publishedFacts']['staffMainTopHeightMm']==900 and hostcat['publishedFacts']['smallTopDepthMm']==200
assert devcat['coordinateSystem']['nativeAxes']=={'right':'+X','up':'+Y','front':'+Z'}
assert devcat['dimensionsMm']=={'width':359,'depth':280,'height':419}
# Exact staff aligned rectangle; transform signed host yaw180.
plane=[-577.8,-300,577.8,100]
local=[150-179.5,-100-140,150+179.5,-100+140]
margins=[local[0]-plane[0],plane[2]-local[2],local[1]-plane[1],plane[3]-local[3]]
assert min(margins)>=0
# World XY via native x=6950-localX, native y=8950-localY, meters.
pos=np.array([2.6,-3.65,5.1]);nom=np.array([.359,.280,.419]);lo=pos+[-nom[0]/2,-nom[1]/2,0];hi=pos+[nom[0]/2,nom[1]/2,nom[2]]
supports=[]
for x in np.linspace(lo[0],hi[0],3):
 for y in np.linspace(lo[1],hi[1],3):
  down=ray((x,y,5.75),(0,0,-1));up=ray((x,y,5.1001),(0,0,1))
  supports.append(dict(x=float(x),y=float(y),down=down,up=up,baseZ=5.75-down['distance']if down else None))
supportPass=all(x['down']and x['down']['role']=='fx-atelier-checkout'and abs(x['baseZ']-5.1)<=2e-5 and x['up']and x['up']['distance']>.439 for x in supports)
# Conservative triangle AABB overlap above contact: inclusive in XY, strict height excludes supporting coplanar contact.
mn=T.min(axis=1);mx=T.max(axis=1);overlap=(np.all(mx[:,:2]>=lo[:2],axis=1)&np.all(mn[:,:2]<=hi[:2],axis=1)&(mx[:,2]>lo[2]+1e-5)&(mn[:,2]<hi[2]-1e-5))
collisions=[labels[i]for i in np.flatnonzero(overlap)]
# Save source arrays before device decode; no scene/native file writes.
rawT=T.copy();rawLabels=list(labels);rawG,rawBinary=g,binary
db=src('src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb');dn=struct.unpack_from('<I',db,12)[0];g=json.loads(db[20:20+dn]);binary=memoryview(db)[28+dn:]
assert len(g['materials'])==4 and all(x.get('alphaMode','OPAQUE')=='OPAQUE' and not any(x.get('emissiveFactor',[0,0,0])) for x in g['materials'])
dt=[];dl=[];matNames=[]
def dvisit(i):
 node=g['nodes'][i];assert not any(k in node for k in ('matrix','translation','rotation','scale','skin'))
 if 'mesh'in node:
  for p in g['meshes'][node['mesh']]['primitives']:
   assert p.get('mode',4)==4
   pp=acc(p['attributes']['POSITION']).astype(float)[:,[0,2,1]]*np.array([1,-1,1])
   ii=acc(p['indices']).ravel().reshape(-1,3)
   mt=g['materials'][p['material']]['name'];role='CG_ONLY_QT300::'+mt
   tt=pp[ii]+pos;dt.append(tt);dl.extend([role]*len(tt));matNames.append(mt)
 for c in node.get('children',[]):dvisit(c)
for i in g['scenes'][g.get('scene',0)]['nodes']:dvisit(i)
g,binary=rawG,rawBinary
devT=np.concatenate(dt);devBounds=[devT.reshape(-1,3).min(0),devT.reshape(-1,3).max(0)]
devPass=len(devT)==1020 and len(matNames)==4 and np.max(abs(np.concatenate(devBounds)-np.concatenate([lo,hi])))<=1e-5
def activate(tt,ll):
 global T,a,e1,e2,labels
 T=tt;labels=ll;a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a
# Opposite-direction center ray, exact dark screen original surface.
activate(devT,dl);screen='CG_ONLY_QT300::Inactive touch screen surface'
st=devT[np.array([x==screen for x in dl])];z=float((st[:,:,2].min()+st[:,:,2].max())/2)
front=ray((pos[0],lo[1]-.5,z),(0,1,0));back=ray((pos[0],hi[1]+.5,z),(0,-1,0))
directionPass=bool(front and front['role']==screen and back and back['role']!=screen)
# Verify exact V6 baseline and candidate B source rays, original geometry and camera fixed.
rb=(ROOT/'atelier-facility-entry-checkout-v6/actual.json').read_bytes();assert hashlib.sha1(b'blob '+str(len(rb)).encode()+b'\0'+rb).hexdigest()=='f252b26804131b9bd30b03c065dd97280e6a78b1'
v6=json.loads(rb);views=[]
for ident in ['A3','C1']:
 row=next(x for x in v6['rows']if x['id']==ident);p=np.array(row['position']);aim=np.array(row['aim']);f=aim-p;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f);lens=row['lens']
 def current():
  out=[]
  for x in row['rays']:
   d=f+right*x['ndc'][0]*36/(2*lens)+up*x['ndc'][1]*20.25/(2*lens);d/=np.linalg.norm(d)
   out.append(ray(p,d))
  return out
 activate(rawT,rawLabels);A=current();baseline=all(x==q['hit']for x,q in zip(A,row['rays']))
 activate(np.concatenate([rawT,devT]),rawLabels+dl);B=current()
 changes=[];nonTargetExact=True
 for k,(x,y)in enumerate(zip(A,B)):
  if y and y['role'].startswith('CG_ONLY_QT300::'):
   changes.append(dict(index=k,ndc=row['rays'][k]['ndc'],kind=row['rays'][k]['kind'],before=x,after=y));nonTargetExact &= bool(x and y['distance']<x['distance'])
  else:nonTargetExact &= x==y
 grid=[y for x,y in zip(row['rays'],B)if x['kind']=='grid'];c=collections.Counter(x['role']if x else 'UNKNOWN'for x in grid);cdev=sum(n for k,n in c.items()if k.startswith('CG_ONLY_QT300::'))
 viewGate=baseline and nonTargetExact and all(y and y['role'] not in ('opening-atelier-left-glass','opening-atelier-right-glass')for y in B)
 if ident=='A3':viewGate &= len(changes)==0
 else:viewGate &= cdev>=6 and c[screen]>=3 and c['fx-atelier-checkout']/527>=.05
 views.append(dict(id=ident,baselineExact=baseline,nonTargetExact=bool(nonTargetExact),all531=len(B),gridRoles=dict(c),deviceGridHits=cdev,screenGridHits=c[screen],changes=changes,gate=bool(viewGate)))
activate(rawT,rawLabels)
gates={'registeredUnplaced':True,'supportNineGeometryOnly':bool(supportPass),'nominalMargins':min(margins)>=0,'clearanceNoTriangleAABBConflict':not collisions,'deviceExactBoundsAndOpaque':bool(devPass),'frontBackScreen':directionPass,'bothSourceViews':all(x['gate']for x in views)}
out=dict(terminal='PASS_QT300_ATELIER_SOURCE_ONLY_CG_PROJECTION_CANDIDATE'if all(gates.values())else'HOLD_QT300_ATELIER_SOURCE_ONLY_CG_PROJECTION_CANDIDATE',sourcePins=pins,repoPins=otherpins,gates=gates,registeredPOS=candidates,nativeFixtureCount=len(native['fixtures']),nativePOSCount=0,host=roster,deviceIdentity=dict(preset=asset,sourceSha256=otherpins['src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb'],catalogSha256=otherpins['assets/catalog/toshibatec-qt300-15-white-max419.json'],triangles=len(devT),materialNames=matNames,boundsM=[x.tolist()for x in devBounds]),projection=dict(plane=plane,nominalLocalBounds=local,marginsMm=margins,worldCenter=pos.tolist(),worldBounds=[lo.tolist(),hi.tolist()],baseFLmm=900,topFLmm=1319,rotationLocalDeg=0,screenFacingNative=[0,1],screenFacingBlender=[0,-1,0]),supportProbes=supports,triangleAABBConflicts=collisions,frontBack=dict(z=z,front=front,back=back),views=views,physicalSupportAdmission=False,nativePlacementAdmission=False,CGActualAdmission=False,pricingAdmission=False,load='unknown',installation='unknown',operations='unknown',electrical='unknown',cabling='unknown',nativeMutation=False,videoAdmission=False)
print(json.dumps(out,ensure_ascii=False,separators=(',',':')))
