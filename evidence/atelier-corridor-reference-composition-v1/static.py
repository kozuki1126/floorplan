"""Read-only raw projection / contact / ray source check, no Blender."""
import pathlib as pl,hashlib,json,importlib.util,numpy as np,struct,collections
P=pl.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();HERE=P(__file__).parent
SOURCE=P('/tmp/atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json');RAW=P('/tmp/atelier-facility-raw-ref/offline-diagnostic.glb')
assert H(SOURCE)=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'
assert H(RAW)=='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba'
d=json.loads(SOURCE.read_text());p=d['project'];ct=p['tenantContext'];common=ct['commonAreas'][0]
assert common['id']=='atelier-common' and common['evidence']['state']=='reference' and common['evidence']['documentRef']=='FIC-A-02'
assert common['polygon']==[{'x':0,'y':10.8},{'x':8.4,'y':10.8},{'x':8.4,'y':14.0},{'x':0,'y':14.0}]
assert d['levels'][0]['elevation']==4.2 and p['frontage']==8.4 and p['depth']==10.8 and len(d['ceilings'])==1
assert ct['heightLimits'][0]['maxFlM'] is None and ct['utilityHandoffs'][0]['capacity'] is None
cmp=P('/tmp/atelier-facility-raw-source/compare-facility-raw.py');spec=importlib.util.spec_from_file_location('raw',cmp);raw=importlib.util.module_from_spec(spec);spec.loader.exec_module(raw);r=raw.Raw(RAW);walls=raw.walls(r)
assert [3000,2250,10740,5400,2800,10860]in walls['wall-atelier-front']
# Reuse independent raw parser transformation; build all true source triangles in Blender coordinates.
def acc(i):
 a=r.j['accessors'][i];v=r.j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];sz=dt.itemsize*k
 return np.ndarray((a['count'],k),dtype=dt,buffer=r.bin,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',sz),dt.itemsize)).copy()
Ts=[];ids=[];names=[]
for i,n in enumerate(r.nodes):
 if 'mesh'not in n:continue
 props={};o=i
 while True:
  for k,v in r.nodes[o].get('extras',{}).items():props.setdefault(k,v)
  if o not in r.parent:break
  o=r.parent[o]
 owner=props.get('selectableId')or props.get('facadeElementId')or props.get('facadeRole')or n.get('name','')
 for q in r.j['meshes'][n['mesh']]['primitives']:
  if q.get('mode',4)!=4:continue
  v=acc(q['attributes']['POSITION']).astype(float);m=np.array(r.world(i)).reshape(4,4);v=v@m[:3,:3].T+m[:3,3];v=v[:,[0,2,1]];v[:,1]*=-1
  ii=acc(q['indices']).ravel().reshape(-1,3)if 'indices'in q else np.arange(len(v)).reshape(-1,3)
  Ts.append(v[ii]);ids.extend([len(names)]*len(ii));names.append(owner)
T=np.concatenate(Ts);ids=np.asarray(ids);assert len(T)==47624
def V(x,y,z):return np.array([x-4.2,5.4-y,4.2+z])
def unit(v):return v/np.linalg.norm(v)
E=V(1.6,13.6,1.62);A=V(3.65,10.8,1.35);f=unit(A-E);rt=unit(np.cross(f,[0,0,1]));u=unit(np.cross(rt,f));hf=18/19;vf=hf*9/16
# Exact one corridor context solid (only fictitious commonArea polygon, no walls/roof); same source slab face and visual depth.
low=np.array([-4.2,-8.6,4.04]);high=np.array([4.2,-5.4,4.2]);C=np.array([[x,y,z]for z in [low[2],high[2]]for y in [low[1],high[1]]for x in [low[0],high[0]]])
faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];idx=[[a,b,c] for q in faces for a,b,c in [(q[0],q[1],q[2]),(q[0],q[2],q[3])]];CT=C[idx]
def ray(e,d,tr=T,oi=ids,nm=names):
 d=unit(d);a=tr[:,1]-tr[:,0];b=tr[:,2]-tr[:,0];p=np.cross(d,b);det=np.sum(a*p,axis=1);ok=np.abs(det)>1e-10;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=e-tr[:,0];uu=inv*np.sum(s*p,axis=1);q=np.cross(s,a);vv=inv*np.sum(d*q,axis=1);dist=inv*np.sum(b*q,axis=1);ok&=(uu>=-1e-9)&(vv>=-1e-9)&(uu+vv<=1+1e-9)&(dist>=1e-5)
 i=np.where(ok)[0]
 if not len(i):return None
 k=i[np.argmin(dist[i])];return {'owner':nm[oi[k]],'distanceM':float(dist[k]),'pointM':(e+dist[k]*d).tolist()}
def cr(e,d):return ray(e,d,CT,np.zeros(12,int),['CG_ONLY_COMMON_FLOOR'])
# Source floor seam exact within float witness; context below source (touch only).
floor=np.concatenate([T[q]for q in range(len(T))if names[ids[q]]=='Shell_Floor'])
fl=floor.min(0);fh=floor.max(0);assert np.max(abs(fl-[low[0],-5.4,low[2]]))<2e-5 and np.max(abs(fh-[high[0],5.4,high[2]]))<2e-5
# No positive AABB overlap between corridor and any native triangle (world shell foot might touch at FL4.2, tolerate original float32 precision only).
lo=T.min(1);hi=T.max(1);delta=np.minimum(hi,high)-np.maximum(lo,low)
positive=(delta>2e-5).all(1);assert not np.any(positive)
def project(rect):
 xy=[]
 for x in [rect[0],rect[2]]:
  for z in [rect[1],rect[3]]:
   q=V(x,10.86,z)-E;dep=q@f;assert dep>.35;xy.append([.5+q@rt/(2*dep*hf),.5+q@u/(2*dep*vf)])
 return [np.min(xy,0).tolist(),np.max(xy,0).tolist()]
boxes={k:project(v)for k,v in {'entry':[3,0,5.4,2.25],'completeRightWindow':[5.7,.2,8.1,2.25],'signConcept':[3,2.38,5.4,2.7]}.items()};assert all(.05<=x<=.95 for b in boxes.values()for a in b for x in a)
n5=[]
for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
 q=ray(E,f+x*hf*rt+y*vf*u);c=cr(E,f+x*hf*rt+y*vf*u);assert (q is None or q['distanceM']>.35)and(c is None or c['distanceM']>.35);n5.append([q,c])
# 40x24 fixed predeclared rays; require common floor visible (not hidden) and no native first-hit replaced.
count=collections.Counter();blocked=[]
for iy in range(24):
 for ix in range(40):
  D=f+(2*(ix+.5)/40-1)*hf*rt+(1-2*(iy+.5)/24)*vf*u;q=ray(E,D);c=cr(E,D)
  if c and(q is None or c['distanceM']<q['distanceM']-2e-5):
   count['contextFirst']+=1
   if q:blocked.append({'pixel':[ix,iy],'source':q,'candidate':c})
   else:count['contextWasWorld']+=1
  elif q:count['nativeFirst']+=1
  else:count['world']+=1
# Any blocked source is recorded, not hidden or excluded.
gates={'near5':True,'sourceNoPositiveVolumeOverlap':not bool(np.any(positive)),'entryRightWindowSignMargin5Pct':True,'visibleContextAtLeast5Pct':count['contextFirst']>=48,'noNativeOcclusion':not blocked}
out={'terminal':'PASS_ATELIER_COMMON_FLOOR_SOURCE_CONTEXT_ONLY'if all(gates.values())else'HOLD_ATELIER_COMMON_FLOOR_SOURCE_CONTEXT','scope':'Earlier explicit fictional facility alternative source; new camera; one illustrative corridor floor volume only, not real mall or facility construction/lease/height/MEP','nativeSHA':H(SOURCE),'rawSHA':H(RAW),'rawParserSHA':H(cmp),'nativeTriangles':len(T),'sourceCeilingCount':len(d['ceilings']),'context':{'role':'CG_ONLY_COMMON_FLOOR','evidence':common['evidence'],'boundsBlenderM':[low.tolist(),high.tolist()],'verticesM':C.tolist(),'triangles':idx,'material':'unverified fictional matte neutral floor, no real material identification','areaM2':26.88,'sourceFloorBounds':[fl.tolist(),fh.tolist()]},'camera':{'eyePlanMmFL':[1600,13600,1620],'aimPlanMmFL':[3650,10800,1350],'eyeM':E.tolist(),'aimM':A.tolist(),'lensMm':19,'sensorWidthMm':36,'nearM':.05,'projection':boxes,'partialLeftWindowIntentional':True},'rays':{'five':n5,'gridSize':[40,24],'counts':dict(count),'forbiddenOcclusion':blocked},'gates':gates,'unknownHeightAndPowerRetained':True,'sourceMutation':False,'rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False}
(HERE/'static-receipt.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(out['terminal'],gates,count,len(blocked))
