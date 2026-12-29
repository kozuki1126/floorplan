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
FL=4.2
CANDIDATES=[
('A0','arrival',[0,-4.55,5.82],[.25,.4,5.5],24),
('A1','arrival',[.35,-4.65,5.82],[1.65,-1.25,5.2],28),
('C0','checkout',[.25,-4.75,5.82],[2.75,-3.2,5.10],35),
('C1','checkout',[.80,-4.55,5.82],[2.75,-3.15,5.10],35),
('C2','checkout',[.60,-2.60,5.82],[2.75,-3.55,5.00],35),
('R0','reverse-diagnostic',[.35,-2.8,5.82],[0,-5.4,5.50],35)]
# Exact metadata and actual opening no meshes, separate from wall and glazing.
entry=next(x for x in native['openings']if x['id']=='opening-atelier-entry')
zone=next(x for x in native['zones']if x['id']=='zone-fiction-atelier-7')
front=next(x for x in native['walls']if x['id']=='wall-atelier-front')
entryNodes=[x for x in g['nodes']if x.get('extras',{}).get('selectableId')=='opening-atelier-entry']
assert len(entryNodes)==1 and 'mesh' not in entryNodes[0] and not entryNodes[0].get('children') and 'opening-atelier-entry' not in labels
assert entry['kind']=='passage' and entry['offset']==4.2 and entry['width']==2.4 and entry['height']==2.25 and entry['sillHeight']==0 and front['start']=={'x':0,'y':10.8} and front['end']=={'x':8.4,'y':10.8} and zone['x']==3 and zone['y']==9 and zone['width']==2.4 and zone['depth']==1.8
body=[(r,lo,hi)for r,lo,hi in boxes if hi[2]>FL+.03 and lo[2]<FL+1.82]
plan=[]
for f in native['fixtures']:
 if f['placementMode']!='floor':continue
 assert f['rotation'] in (0,180)
 lo=np.array([f['x']-4.2,5.4-f['y']-f['depth'],FL]);hi=lo+np.array([f['width'],f['depth'],f['height']])
 plan.append((f['id'],lo,hi))
for w in native['walls']:
 u=w['start'];v=w['end'];h=w['thickness']/2
 lo=np.array([min(u['x'],v['x'])-4.2-h,5.4-max(u['y'],v['y'])-h,FL]);hi=np.array([max(u['x'],v['x'])-4.2+h,5.4-min(u['y'],v['y'])+h,FL+w['height']]);plan.append((w['id'],lo,hi))
def physical(p):
 near=min((cd(p,l,h),r)for r,l,h in body)
 pnear=min((cd(p,l,h),r)for r,l,h in plan)
 down=ray(p,(0,0,-1));up=ray(p,(0,0,1))
 gates={'body':near[0]>=.35,'canonicalBody':pnear[0]>=.35,'floor':bool(down and down['role']=='Shell_Floor' and abs(down['distance']-1.62)<=2e-5),'head':bool(up and up['distance']>=.4)}
 return dict(point=p.tolist(),nearest=near,planNearest=pnear,down=down,up=up,gates=gates)
def view(p,aim,lens):
 f=aim-p;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f)
 out=[]
 ndcs=[(float(x),float(y),'grid')for y in np.linspace(-.95,.95,17)for x in np.linspace(-.95,.95,31)]
 ndcs += [(x,y,'corner')for x in (-1.,1.)for y in(-1.,1.)]
 for x,y,kind in ndcs:
  d=f+right*x*36/(2*lens)+up*y*20.25/(2*lens);d/=np.linalg.norm(d)
  h=ray(p,d);cross=None;unknown=False
  if d[1]<-1e-9:
   k=(-5.4-p[1])/d[1]
   if k>0:
    at=p+k*d
    if -1.2<=at[0]<=1.2 and FL<=at[2]<=FL+2.25:
     unknown=(h is None or h['distance']>k+2e-5);cross={'distance':k,'point':at.tolist(),'unknownBeforeGeometry':bool(unknown)}
  out.append({'ndc':[x,y],'kind':kind,'hit':h,'frontEntryPlane':cross})
 return out
rackIds={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3','fx-atelier-right1','fx-atelier-right2'}
rows=[]
for ident,kind,e,aimp,lens in CANDIDATES:
 p=np.array(e);aim=np.array(aimp);ph=physical(p);vv=view(p,aim,lens)
 roles=collections.Counter(x['hit']['role'] if x['hit'] else 'UNKNOWN' for x in vv if x['kind']=='grid')
 center=next(x['hit'] for x in vv if x['kind']=='grid' and abs(x['ndc'][0])<1e-10 and abs(x['ndc'][1])<1e-10)
 misses=sum(x['hit'] is None for x in vv)
 apertures=sum(bool(x['frontEntryPlane'] and x['frontEntryPlane']['unknownBeforeGeometry'])for x in vv)
 glass=sum(bool(x['hit'] and x['hit']['role'] in ('opening-atelier-left-glass','opening-atelier-right-glass'))for x in vv)
 nearClip=sum(bool(x['hit'] and x['hit']['distance']<.05)for x in vv)
 racks=sorted(k for k in rackIds if roles[k]>=3)
 stockCount=sum(v for k,v in roles.items()if k in rackIds or (k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')))
 nativeX=p[0]+4.2;nativeY=5.4-p[1]
 inside=zone['x']<=nativeX<=zone['x']+zone['width'] and zone['y']<=nativeY<=zone['y']+zone['depth']
 gates={'physical':all(ph['gates'].values()),'knownView':misses==0 and apertures==0 and glass==0 and nearClip==0}
 if kind=='arrival':gates.update({'entryInside':bool(inside),'racks':len(racks)>=2,'rackCoverage':stockCount/527>=.01})
 if kind=='checkout':gates.update({'checkoutCoverage':roles['fx-atelier-checkout']/527>=.05,'checkoutCenter':bool(center and center['role']=='fx-atelier-checkout')})
 if kind=='reverse-diagnostic':gates['excludedByDesign']=False
 rows.append(dict(id=ident,kind=kind,position=e,aim=aimp,lens=lens,physical=ph,rays=vv,roles=dict(roles),center=center,misses=misses,frontEntryUnknownCrossings=apertures,outerGlassFirstHits=glass,nearClipHits=nearClip,rackIdsAtLeast3=racks,rackClothRays=stockCount,checkoutRays=roles['fx-atelier-checkout'],insideEntry=bool(inside),gates=gates,passed=all(gates.values())))
def segment(A,C):
 a=np.array(A['position']);b=np.array(C['position']);lo=np.minimum(a,b)[:2]-.35;hi=np.maximum(a,b)[:2]+.35
 conflicts=[r for r,l,h in body if np.all(l[:2]<=hi)and np.all(h[:2]>=lo)]
 planConflicts=[r for r,l,h in plan if np.all(l[:2]<=hi)and np.all(h[:2]>=lo)]
 length=float(np.linalg.norm(b-a));n=max(1,math.ceil(length/.05))
 samples=[physical(a+(b-a)*k/n)for k in range(n+1)]
 return {'arrival':A['id'],'checkout':C['id'],'lengthM':length,'samples':samples,'bodySweepConflicts':conflicts,'planSweepConflicts':planConflicts,'passed':not conflicts and not planConflicts and all(all(x['gates'].values())for x in samples)}
paths=[segment(A,C)for A in rows if A['kind']=='arrival' for C in rows if C['kind']=='checkout']
arr=sorted((a for a in rows if a['kind']=='arrival'and a['passed']),key=lambda a:(-len(a['rackIdsAtLeast3']),-a['rackClothRays'],a['id']))
ch=sorted((a for a in rows if a['kind']=='checkout'and a['passed']),key=lambda a:(-a['checkoutRays'],a['id']))
chosen=next((p for a in arr for c in ch for p in paths if p['arrival']==a['id'] and p['checkout']==c['id']and p['passed']),None)
out=dict(terminal='PASS_SEPARATE_INTERIOR_ARRIVAL_CHECKOUT_CUT_SOURCE_ONLY'if chosen else 'HOLD_SEPARATE_INTERIOR_ARRIVAL_CHECKOUT_CUT_SOURCE_ONLY',sourcePins=pins,nativeTri=nt,presentationTri=sum(map(len,tri)),nativeNodes=len(seen),lines=lines,entryMetadata=entry,entryZone=zone,entryMeshCount=0,rows=rows,paths=paths,chosenPair=None if chosen is None else {'arrival':chosen['arrival'],'checkout':chosen['checkout'],'pathLengthM':chosen['lengthM'],'hardCut':True,'continuousViewAdmission':False},outsideUnknown=True,actualRender=False,videoAdmission=False,qualityAdmission=False)
print(json.dumps(out,separators=(',',':'),ensure_ascii=False))
