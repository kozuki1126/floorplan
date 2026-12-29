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
# Combined layer: exact previously validated left1 translated source plus exact QT candidate.
activate(rawT,rawLabels)
def hashread(path,sha):
 b=Path(path).read_bytes();assert hashlib.sha256(b).hexdigest()==sha;return json.loads(b)
left1=hashread('/tmp/atelier-left1-props-static-v1/receipt.json','ccdce5c7c24c1d0173742abe6dacae7e64571c99b119a1e3ec569584f67989f9')
leftvis=hashread('/tmp/atelier-left1-props-actual-v1/independent.json','b5af7b7d341a33aa7539ba868b4aecd1f0350da47c8683f040135f09753b9881')
assert left1['terminal']=='PASS_LEFT1_PRESENTATION_STATIC_SUPPORT_OWNERSHIP_ONLY'and left1['triangles']==[59736,63496]and all(m['allowedHostContactOnly']for m in left1['meshOverlap'])and len(left1['sourceSupportRays'])==16
assert leftvis['terminal']=='PASS_LEFT1_LOCAL_DENSITY_ONLY_WHOLE_VISUAL_HOLD'and len(leftvis['gates'])==14 and all(leftvis['gates'].values())
lr=[]
for w in left1['sourceSupportRays']:
 h=ray(w['rayOriginM'],w['direction']);expect=float(np.linalg.norm(np.array(w['expectedPointM'])-np.array(w['rayOriginM'])))
 lr.append(dict(h=h,expectedDistance=expect))
leftSupport=all(x['h']and x['h']['role']=='fx-atelier-left1'and abs(x['h']['distance']-x['expectedDistance'])<=2e-5 for x in lr)
leftT=[];leftLabels=[];leftBoxes=[]
for q in props['objects']:
 role=q['name'].replace('ATELIER_GARMENT_','ATELIER_LEFT1_GARMENT_')
 pts=(np.asarray(q['verticesM'],float)+np.asarray([0,np.float32(2.15),0],float)).astype(np.float32).astype(float);tt=pts[np.asarray(q['triangles'],int)]
 leftT.append(tt);leftLabels.extend([role]*len(tt));m=tt.reshape(-1,3);leftBoxes.append((role,m.min(0),m.max(0)))
leftT=np.concatenate(leftT)
leftBounds=[leftT.reshape(-1,3).min(0),leftT.reshape(-1,3).max(0)]
gap=np.maximum(np.maximum(devBounds[0]-leftBounds[1],leftBounds[0]-devBounds[1]),0)
separation=float(np.linalg.norm(gap));assert len(leftT)==3760 and len(leftBoxes)==16
comboT=np.concatenate([rawT,leftT,devT]);comboLabels=rawLabels+leftLabels+dl
assert len(comboT)==64516
# Pair paths, conservative exact combined AABB and independent plan results already source-pinned.
def gitread(p,sha):
 b=(ROOT/p).read_bytes();assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==sha;return json.loads(b)
v6=gitread('atelier-facility-entry-checkout-v6/actual.json','f252b26804131b9bd30b03c065dd97280e6a78b1')
v4=gitread('atelier-facility-interior-route-v4b/actual.json','3afddc82ca5a86aa9c7a973c311c15b3882c9f2d')
qt=gitread('atelier-checkout-qt300-cg-v1/actual.json','7e78a1765e61afe2db4b33e97e90ca854d9d98e3')
assert all(qt['gates'].values()) and v6['chosenPair']['arrival']=='A3'and v6['chosenPair']['checkout']=='C1'
# Support geometry actual raw B rechecked; no physical support admission.
qtp=supportPass and not collisions and devPass and directionPass
devBoxes=[(k,tt.reshape(-1,3).min(0),tt.reshape(-1,3).max(0))for k,tt in zip(matNames,dt)]
body=[(r,l,h)for r,l,h in boxes+leftBoxes+devBoxes if h[2]>4.23 and l[2]<6.02]
path6=next(p for p in v6['paths']if p['arrival']=='A3'and p['checkout']=='C1')
paths=[]
activate(comboT,comboLabels)
for name,rows in [('V6 A3-C1',path6['samples']),('V4b product',v4['samples'])]:
 pp=[np.asarray(q['point'],float)for q in rows];lo2=np.minimum(pp[0],pp[-1])[:2]-.35;hi2=np.maximum(pp[0],pp[-1])[:2]+.35
 sweep=[r for r,l,h in body if np.all(l[:2]<=hi2)and np.all(h[:2]>=lo2)]
 samples=[]
 for p in pp:
  near=min((cd(p,l,h),r)for r,l,h in body);down=ray(p,(0,0,-1));up=ray(p,(0,0,1))
  good=near[0]>=.35 and down and down['role']=='Shell_Floor'and abs(down['distance']-1.62)<=2e-5 and up and up['distance']>=.4
  samples.append(dict(point=p.tolist(),nearest=near,down=down,up=up,gate=bool(good)))
 paths.append(dict(name=name,sweepConflicts=sweep,samples=samples,gate=not sweep and all(x['gate']for x in samples)))
# Camera-only master overview experiment; exact prior Vector precision for left1.
activate(comboT,comboLabels)
plan=[]
for f0 in native['fixtures']:
 if f0['placementMode']!='floor':continue
 assert f0['rotation'] in(0,180)
 l=np.array([f0['x']-4.2,5.4-f0['y']-f0['depth'],4.2]);h=l+np.array([f0['width'],f0['depth'],f0['height']]);plan.append((f0['id'],l,h))
for w in native['walls']:
 u=w['start'];v=w['end'];h0=w['thickness']/2
 l=np.array([min(u['x'],v['x'])-4.2-h0,5.4-max(u['y'],v['y'])-h0,4.2]);h=np.array([max(u['x'],v['x'])-4.2+h0,5.4-min(u['y'],v['y'])+h0,4.2+w['height']]);plan.append((w['id'],l,h))
def points(test):return comboT[np.array([test(k)for k in comboLabels])].reshape(-1,3)
rackGeo={'left1':points(lambda k:k=='fx-atelier-left1'or k.startswith('CG_ONLY_ATELIER_LEFT1_GARMENT_')),'left2':points(lambda k:k=='fx-atelier-left2'or k.startswith('CG_ONLY_ATELIER_GARMENT_')),'right1':points(lambda k:k=='fx-atelier-right1'),'right2':points(lambda k:k=='fx-atelier-right2')}
cand=[('U0',[0,-4.8,5.82],[0,.5,5.5]),('U1',[0,-4.7,5.82],[0,-.6,5.2]),('U2',[0,-3.8,5.82],[0,1,5.35]),('U3',[-.35,-4.65,5.82],[.3,1,5.35]),('U4',[.3,-4.6,5.82],[-.3,.6,5.3])]
start=np.array([-.95,-3.95,5.82]);rows=[]
nd=[(float(x),float(y),'grid')for y in np.linspace(-.95,.95,17)for x in np.linspace(-.95,.95,31)]+[(x,y,'corner')for x in(-1.,1.)for y in(-1.,1.)]
for ident,p0,a0 in cand:
 p=np.array(p0);aim=np.array(a0);f=aim-p;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f)
 projections={}
 for rid,pts in rackGeo.items():
  d=pts-p;z=d@f;xx=(d@right)/(z*36/48);yy=(d@up)/(z*20.25/48);margin=1-max(np.max(abs(xx)),np.max(abs(yy)))
  projections[rid]={'ndc':[float(xx.min()),float(yy.min()),float(xx.max()),float(yy.max())],'margin':float(margin),'minDepth':float(z.min()),'full':bool(z.min()>.05 and margin>=.02)}
 hits=[]
 for x,y,kind in nd:
  dr=f+right*x*36/48+up*y*20.25/48;dr/=np.linalg.norm(dr);hits.append(dict(ndc=[x,y],kind=kind,hit=ray(p,dr)))
 c=collections.Counter(r['hit']['role']if r['hit']else'UNKNOWN'for r in hits if r['kind']=='grid')
 left=sum(v for k,v in c.items()if k in ('fx-atelier-left1','fx-atelier-left2','fx-atelier-left3'));rightn=sum(v for k,v in c.items()if k in ('fx-atelier-right1','fx-atelier-right2'))
 cloth=sum(v for k,v in c.items()if k.startswith(('CG_ONLY_ATELIER_LEFT1_GARMENT_','CG_ONLY_ATELIER_GARMENT_'))and k.endswith('_cloth'))
 fit=c['fx-atelier-fitting1']+c['fx-atelier-fitting2'];wall=sum(v for k,v in c.items()if k.startswith('wall-atelier-'));floor=c['Shell_Floor']
 u=np.minimum(p,start)[:2]-.35;v=np.maximum(p,start)[:2]+.35;conf=[r for r,l,h in body if np.all(l[:2]<=v)and np.all(h[:2]>=u)];pconf=[r for r,l,h in plan if np.all(l[:2]<=v)and np.all(h[:2]>=u)]
 n=max(1,math.ceil(float(np.linalg.norm(p-start))/.05));samples=[]
 for k in range(n+1):
  e=start+(p-start)*k/n;near=min(cd(e,l,h)for r,l,h in body);pn=min(cd(e,l,h)for r,l,h in plan);dn=ray(e,(0,0,-1));up0=ray(e,(0,0,1));samples.append(dict(point=e.tolist(),nearest=near,canonicalNearest=pn,down=dn,up=up0,pass0=bool(near>=.35 and pn>=.35 and dn and dn['role']=='Shell_Floor'and abs(dn['distance']-1.62)<=2e-5 and up0 and up0['distance']>=.4)))
 gates={'physical':not conf and not pconf and all(s['pass0']for s in samples),'knownView':all(x['hit']and x['hit']['role']not in ('opening-atelier-left-glass','opening-atelier-right-glass')for x in hits),'architecture':wall>=10 and floor>=10,'leftRack':left>=3,'rightRack':rightn>=3,'cloth':cloth>=8,'fitting':fit>=5 and max(c['fx-atelier-fitting1'],c['fx-atelier-fitting2'])>=3,'wholeStockedLeft':any(projections[k]['full']for k in ('left1','left2')),'wholeRight':any(projections[k]['full']for k in ('right1','right2'))}
 rankMargin=min(max(projections[k]['margin']for k in ('left1','left2')),max(projections[k]['margin']for k in ('right1','right2')))
 rows.append(dict(id=ident,position=p0,aim=a0,lens=24,leftRack=left,rightRack=rightn,cloth=cloth,fitting=fit,floor=floor,wall=wall,roles=dict(c),projections=projections,rankMargin=rankMargin,bodyConflicts=conf,canonicalConflicts=pconf,pathSamples=samples,gates=gates,passed=all(gates.values()),rays=hits))
ok=sorted((r for r in rows if r['passed']),key=lambda r:(-min(r['leftRack'],r['rightRack']),-r['cloth']-r['fitting'],-r['rankMargin'],r['id']))
print(json.dumps(dict(terminal='PASS_ASSEMBLED_INTERIOR_MASTER_CAMERA_ONLY_SOURCE'if ok else'HOLD_ASSEMBLED_INTERIOR_MASTER_CAMERA_ONLY_SOURCE',combinedSourceBlob='58e3b25f29944b488b6dd578a330ef17d99e30e6',assembledActualArchive='324480143ba3432bf7d3928f08bba38b707c1dad',presentationTriangles=len(comboT),rows=rows,chosen=ok[0]['id']if ok else None,hardCut=True,actualRender=False,videoAdmission=False,qualityAdmission=False,nativeMutation=False),ensure_ascii=False,separators=(',',':')))
