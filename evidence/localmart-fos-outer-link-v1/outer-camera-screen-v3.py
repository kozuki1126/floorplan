"""Conservative outside-aisle shot planning. Exact local FOS near source tri transforms for all six
owners, independently verify role triangle counts and world AABB against historical actual B import.
All other actual source node AABBs and prior inner204 prop AABBs as opaque conservative blockers.
No claim of exact full raw BVH, physical clearance, camera route, rendering or native change.
"""
import os;os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
import json,hashlib,sys,struct,collections
from pathlib import Path
import numpy as np
D=Path(__file__).resolve().parent;S=Path('/tmp/localmart-fos-outer-module-v1')
sys.path.insert(0,str(S));from geometry import build
SHA=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
R=D/'restore/tmp/localmart-fos6-merch-inner-v1-B/receipt.json';F=D/'fixed-grid-link.json'
assert SHA(R)=='ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f'
assert SHA(F)=='a7add34feb4abd980aff6153e601e3ddee443684400b4d2a92661eac9f2f3553'
assert SHA(S/'source-near.glb')=='0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc'
assert SHA(S/'static-props-receipt.json')=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb'
r=json.loads(R.read_bytes());f=json.loads(F.read_bytes());pm=json.loads((S/'static-props-receipt.json').read_bytes());module=json.loads((S/'module-static.json').read_bytes())
assert f['terminal']=='HOLD_FOS6_ONE_OUTER_MODULE_FIXED_CAMERA_OCCLUDED_NO_RENDER' and f['newFirstHitSamplesPrecedingPriorActualB']==0
owners=set(pm['sourceRoots']);assert len(owners)==6
glb=(S/'source-near.glb').read_bytes();l=struct.unpack_from('<I',glb,12)[0];j=json.loads(glb[20:20+l]);b=glb[28+l:]
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);k={'SCALAR':1,'VEC3':3}[a['type']]
 return np.ndarray((a['count'],k),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
local={}
for n in j['nodes']:
 if 'mesh' not in n:continue
 p=j['meshes'][n['mesh']]['primitives'][0];v=acc(p['attributes']['POSITION'])[:,[0,2,1]].astype(float);v[:,1]*=-1
 local[n['name']]=v[acc(p['indices']).reshape(-1,3)]
assert sum(len(x)for x in local.values())==492
def world(owner,v):
 rt=pm['sourceRoots'][owner];m=np.asarray(rt['rootMatrixColumnMajor']).reshape(4,4).T;sc=rt['wrapperMatrixColumnMajor'][0];a=np.asarray(v,float);u=np.column_stack((a[...,0]*sc,a[...,2]*sc,-a[...,1]*sc,np.ones(len(a))));b=u@m.T;return b[:,[0,2,1]]*[1,-1,1]
actNodes=[n for n in r['import']['nodes']if n['triangles']>0 and n.get('actualBoundsM')]
acts=[n for n in actNodes if n['owner']in owners];assert len(acts)==30
source=[];sourceLabel=[];proof=[]
for owner in sorted(owners):
 fix=next(q for q in r['import']['fixtures'] if q['id']==owner);assert fix['actualTriangleCount']==492 and fix['sourceAssetSha']==SHA(S/'source-near.glb')
 used=set()
 for role,tt in local.items():
  v=world(owner,tt.reshape(-1,3)).reshape(-1,3,3);lo=v.reshape(-1,3).min(0);hi=v.reshape(-1,3).max(0)
  candidates=[n for n in acts if n['owner']==owner and n['node']not in used and n['triangles']==len(v) and np.max(abs(np.asarray(n['actualBoundsM'])-np.asarray([lo,hi])))<2e-6]
  assert len(candidates)==1,(owner,role,candidates)
  n=candidates[0];used.add(n['node']);proof.append({'owner':owner,'role':role,'actualSourceNode':n['node'],'triangles':len(v),'boundsMaxErrorM':float(np.max(abs(np.asarray(n['actualBoundsM'])-np.asarray([lo,hi]))))})
  source.extend(v);sourceLabel.extend([owner+':'+role]*len(v))
assert len(source)==2952 and len(proof)==30
# Conservative boxes from the ACTUAL imported source, no line-only geometry (same prior renderer).
non=[n for n in actNodes if n['owner']not in owners];nonbox=np.asarray([n['actualBoundsM']for n in non]);nonlabel=[n['owner'] for n in non]
old=[q for q in r['merchScope']['actualInstanceRows']];oldbox=np.asarray([q['actualBoundsM']for q in old]).reshape(-1,2,3);assert len(oldbox)==204
blocks=np.concatenate((nonbox,oldbox));blockLabels=nonlabel+[q['id']for q in old]
# Keep all six gondola full envelopes and actual fixtures for a conservative human body station.
fixtureboxes=np.asarray([q['actualBoundsM']for q in r['import']['fixtures']])
stationBox=np.concatenate((nonbox,fixtureboxes))
stationLabels=nonlabel+[q['id']for q in r['import']['fixtures']]
new=[];newlabels=[];newtier={}
for q in module['matchedPriorStaticTemplateIDs']:
 a=q['template'];v,ff,mm=build(a['archetype'],pm['geometryTypes'][a['archetype']]['sizeMm']);v=world('fx-mart-gondola1-1',np.array(v)+np.array(a['centerLocalMm'])*.001)
 t=np.asarray([v[[f0[0],f0[i],f0[i+1]]]for f0 in ff for i in range(1,len(f0)-1)])
 new.extend(t);newlabels.extend([q['id']]*len(t));newtier[q['id']]=a['tierFLReferenceMm']
assert len(new)==4968
def mesh_data(t,l):
 t=np.asarray(t);return t,np.array(l),t.min(1),t.max(1),t[:,1]-t[:,0],t[:,2]-t[:,0]
source=mesh_data(source,sourceLabel);new=mesh_data(new,newlabels)
def box_inter(o,d,boxes,maxd):
 mn=boxes[:,0];mx=boxes[:,1];safe=np.where(abs(d)>1e-14,d,1e-14);a=(mn-o)/safe;b=(mx-o)/safe
 n=np.maximum(np.minimum(a,b).max(1),0.);f=np.minimum(np.maximum(a,b).min(1),maxd);good=np.flatnonzero(f>=n-1e-8)
 if not len(good):return None
 k=good[n[good].argmin()];return int(k),float(n[k])
def mesh_inter(o,d,data,maxd):
 t,l,mn,mx,e1,e2=data;safe=np.where(abs(d)>1e-14,d,1e-14);a=(mn-o)/safe;b=(mx-o)/safe
 n=np.maximum(np.minimum(a,b).max(1),0.);f=np.minimum(np.maximum(a,b).min(1),maxd);ii=np.flatnonzero(f>=n-1e-8)
 if not len(ii):return None
 h=np.cross(np.broadcast_to(d,e2[ii].shape),e2[ii]);dd=np.einsum('ij,ij->i',e1[ii],h);ok=abs(dd)>1e-12;iv=np.divide(1.,dd,out=np.zeros_like(dd),where=ok)
 s=o-t[ii,0];u=np.einsum('ij,ij->i',s,h)*iv;r0=np.cross(s,e1[ii]);v=r0@d*iv;dist=np.einsum('ij,ij->i',e2[ii],r0)*iv
 ix=np.flatnonzero(ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(dist>=0)&(dist<=maxd))
 if not len(ix):return None
 z=ix[dist[ix].argmin()];return str(l[ii[z]]),float(dist[z])
# Fixed candidates frozen before screening. 1620mm eye and 18–24mm lens, refuse narrower station.
# V1 all six HOLD: E1/E5 only slight lower host AABB crop with body/visibility passing.
# V3 corrects V2 script transform selector (prior internal role-matching variable same name,
# not an algorithm/threshold change); adjusts target FL/lens only, same stations.
candidates=[
 ('E1B',[-2.72,-.5,1.62],[-1.95,1.187,.59],20),
 ('E1C',[-2.72,-.5,1.62],[-1.95,1.187,.67],19),
 ('E5B',[-2.83,-1.0,1.62],[-1.95,1.187,.65],24),
 ('E5C',[-2.83,-1.0,1.62],[-1.95,1.187,.72],23),
]
host=next(x for x in r['import']['fixtures']if x['id']=='fx-mart-gondola1-1');hostBB=np.asarray(host['actualBoundsM'])
newbox=np.asarray(f['worldBoxes'][0]['worldAabbM']);allnew=np.asarray([q['worldAabbM']for q in f['worldBoxes']]);lo=allnew[:,0].min(0);hi=allnew[:,1].max(0)
corners=lambda x:np.array([[a,b,c]for a in [x[0,0],x[1,0]]for b in [x[0,1],x[1,1]]for c in [x[0,2],x[1,2]]])
def basis(o,a):
 F=a-o;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);U=np.cross(R,F);return F,R,U
def station(o):
 # Body at FL20mm to 1720mm, horizontal 450mm square. Vertical floor contact not claimed.
 zmask=(stationBox[:,0,2]<1.72)&(stationBox[:,1,2]>.02)
 boxes=stationBox[zmask];labels=np.asarray(stationLabels)[zmask]
 d0=np.maximum(np.maximum(boxes[:,0,:2]-o[:2],o[:2]-boxes[:,1,:2]),0)
 # L-infinity distance to axis-aligned envelope center; body square half0.225 and 50mm margin.
 dist=d0.max(1);k=dist.argmin();return float(dist[k]-.225),str(labels[k])
results=[]
for id,ee,aa,lens in candidates:
 o=np.asarray(ee);a=np.asarray(aa);F,R0,U=basis(o,a);tan=18/lens;tv=tan*9/16
 def ndc(pt):
  d=pt-o;z=d@F
  if z<=0:return None
  return [float(d@R0/(z*tan)),float(d@U/(z*tv))]
 hp=[ndc(x)for x in corners(hostBB)];np0=[ndc(x)for x in corners(np.array([lo,hi]))]
 full=all(v is not None for v in hp)and np.max(abs(np.array(hp)))<=.98
 fullProp=all(v is not None for v in np0)and np.max(abs(np.array(np0)))<=.98
 # near ray conservative no blockers before 0.35m.
 near=[]
 for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
  d=F+R0*x*tan+U*y*tv;d/=np.linalg.norm(d);nh=box_inter(o,d,blocks,.35);sh=mesh_inter(o,d,source,.35);near.append({'conservativeBox':None if nh is None else blockLabels[nh[0]],'sourceFosTriangle':sh})
 near_clear=all(x['conservativeBox']is None and x['sourceFosTriangle']is None for x in near)
 clearance,blocker=station(o)
 vv=[];visible=collections.Counter();blocked=collections.Counter();hits=0
 if all(v is not None for v in np0):
  pp=np.array(np0);low,high=pp.min(0),pp.max(0)
  for y in range(36):
   for x in range(64):
    u=(x+.5)*2/64-1;v=1-(y+.5)*2/36
    if not(low[0]-1e-6<=u<=high[0]+1e-6 and low[1]-1e-6<=v<=high[1]+1e-6):continue
    d=F+R0*u*tan+U*v*tv;d/=np.linalg.norm(d)
    h=mesh_inter(o,d,new,25)
    if not h:continue
    pid,di=h;hits+=1
    # predeclared positive clearance 20µm from any competing source hit, boxes conservative.
    h0=mesh_inter(o,d,source,max(di+2e-5,0));h1=box_inter(o,d,blocks,max(di+2e-5,0));bl=None
    if h0 is not None and h0[1]<=di+2e-5:bl=h0[0]
    elif h1 is not None and h1[1]<=di+2e-5:bl=blockLabels[h1[0]]
    if bl:blocked[bl]+=1
    else:visible[pid]+=1
    vv.append({'grid':[x,y],'propId':pid,'candidateDistM':di,'exactFosSourceHit':h0,'opaqueConservativeOtherSourceBoxHit':None if h1 is None else [blockLabels[h1[0]],h1[1]],'strictLowerBoundVisible':not bool(bl)})
 tier=collections.Counter(newtier[k]for k in visible)
 good=clearance>=.05 and near_clear and full and fullProp and len(visible)>=8 and sum(visible.values())>=40 and all(tier[k]>=2 for k in (100,650,1200))
 results.append({'id':id,'eyeWorldM':ee,'aimWorldM':aa,'lensMm':lens,'allSourceHostFramed':bool(full),'allPropBoxEnvelopesFramed':bool(fullProp),'hostNdcCorners':hp,'propEnvelopeNdcCorners':np0,'stationBodyHalfWidthM':.225,'stationHeightRangeM':[.02,1.72],'stationBodyHorizontalMarginM':clearance,'nearestConservativeStationBlocker':blocker,'near5Clear':near_clear,'near5Witnesses':near,'newGeometryIntersectionSamples':hits,'conservativeLowerBoundVisibleSampleCount':sum(visible.values()),'conservativeLowerBoundDistinctPropCount':len(visible),'lowerBoundVisibleByTier':dict(tier),'lowerBoundVisibleByProp':dict(visible),'blockedByOwner':dict(blocked),'gatePass':bool(good),'gridWitnesses':vv})
 print(id, bool(full),bool(fullProp),round(clearance,3),near_clear,len(visible),sum(visible.values()),dict(tier),good,flush=True)
passing=[q for q in results if q['gatePass']]
# Frozen rank: number distinct, lower bound samples, then station margin. no threshold changes.
selected=max(passing,key=lambda q:(q['conservativeLowerBoundDistinctPropCount'],q['conservativeLowerBoundVisibleSampleCount'],q['stationBodyHorizontalMarginM']))['id']if passing else None
out={'terminal':'PASS_OUTER_AISLE_ONE_MODULE_CONSERVATIVE_SOURCE_CAMERA_CANDIDATE_ONLY'if selected else'HOLD_OUTER_AISLE_ONE_MODULE_CONSERVATIVE_SOURCE_CAMERA_NO_CANDIDATE',
 'sourceScope':'exact prior FOS Near 492tri model times six source roots, 30 role node triangle and world AABB matches; all other actual B mesh node AABBs and prior inner204 actual bounds treated opaque, conservative occlusion lower bound; no full GLB restoration, exact non-FOS triangle/opacity, body route or physical/operational claims',
 'sourcePriorFullActualReceiptSHA':SHA(R),'originalFixedCameraHoldSHA':SHA(D/'fixed-grid-link.json'),'sourceOriginalNearSHA':SHA(S/'source-near.glb'),'sourceFosOwnerRoleWorldBoundsMatches':proof,'sourceFosTriangles':2952,'nonFosOpaqueSourceAabbCount':len(nonbox),'priorInnerOpaquePropAabbCount':204,
 'same34OuterProps':True,'newPropGeometryTriangles':4968,'gridResolution':[64,36],'predeclaredGates':{'allHostFramedAtNdcMax':.98,'allPropEnvelopeFramedAtNdcMax':.98,'minStationBodyMarginM':.05,'minVisiblePropDistinctLowerBound':8,'minVisibleSampleLowerBound':40,'minVisibleDistinctPerTier':2,'near5NoneMaxDistanceM':.35},'results':results,'selected':selected,
 'actualNewCameraRender':False,'actualRawFullSceneRestored':False,'actualRouteVerified':False,'physicalClearanceAdmission':False,'nativeMutation':False,'wholeQualityAdmission':False}
q=D/'outer-camera-screen-v3.json';assert not q.exists();q.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(out['terminal'],selected,flush=True)
