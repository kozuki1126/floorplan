import json,sys,pathlib,math,hashlib,numpy as np
from path import *
P=pathlib.Path(__file__).resolve().parent;S=pathlib.Path(sys.argv[1]);G=pathlib.Path(sys.argv[2]);O=pathlib.Path(sys.argv[3]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert H(S)=='6797b597624eada75073e365fcacd65c68613f3198b0dbdb7b49be205ac6cb0d'and H(G)=='506b16f0f378f2d768696cf068c32c9adae980cbfab2e1d8974fc31f81158459';d=json.loads(S.read_text());assert len(d['fixtures'])==17 and len(d['openings'])==6 and not d['ceilings']
sys.path.insert(0,str(P));from verify import read,walk,scene_roots,tris,matrix
j,b=read(G);front=[];frontNames=[]
for i,n,m,parents in walk(j,scene_roots(j)):
 if 'mesh' not in n or 'facadeRole'not in n.get('extras',{}):continue
 t,_,_=tris(j,b,[i],m@np.linalg.inv(matrix(n)));v=t.reshape(-1,3)
 # Actual front face and frontmost corner components only; keep truly positive front part of side wrapping.
 mask=v[:,2]>=6.38
 if mask.any():front.extend(v[mask].tolist());frontNames.append(n.get('name',''))
assert len(front)>1000 and len(frontNames)>30
fplan=np.array(front)[:,[0,2,1]]+np.array([4.8,6.4,0]);ap=np.array([[x,5.3,z]for x in [1.1,4.1]for z in [.95,2.35]])
boxes=[];vols=[]
for f in d['fixtures']:
 assert f['rotation']in (0,180);q=[f['x'],f['y'],f['x']+f['width'],f['y']+f['depth']];boxes.append((f['id'],q));vols.append((f['id'],np.array([q[0],q[1],0]),np.array([q[2],q[3],f['height']])))
for w in d['walls']:
 a,e=w['start'],w['end'];t=w['thickness']/2;boxes.append((w['id'],[min(a['x'],e['x'])-t,min(a['y'],e['y'])-t,max(a['x'],e['x'])+t,max(a['y'],e['y'])+t]))
# B actual retained three anonymous room sides: source plan projection stubs conservatively reserved.
boxes.extend([('legacy-back',[.155,.155,9.445,.245]),('legacy-left',[.155,.155,.245,5.245]),('legacy-right',[9.355,.155,9.445,5.245])])
def axes(s):
 pos=np.array(s['planXYZm']);f=np.array(s['planTargetXYZm'])-pos;f/=np.linalg.norm(f);right=np.cross(f,np.array([0,0,1.]));right/=np.linalg.norm(right);up=np.cross(right,f);return pos,f,right,up
def project(s,pts):
 p,f,r,u=axes(s);q=pts-p;v=q@f;assert min(v)>0;return np.c_[(q@r)/(v*math.tan(math.radians(H_FOV)/2)),(q@u)/(v*math.tan(math.radians(V_FOV)/2))]
def margin(ndc):return float(min((1-np.abs(ndc)).min(axis=0))) / 2
# AABB line-of-sight estimate for DISPLAY fixtures only, not exact mesh/glass visibility; source camera never traverses wall.
def boxhit(origin,target,lo,hi):
 v=target-origin;t0=0.;t1=1.
 for j in range(3):
  if abs(v[j])<1e-12:
   if not lo[j]<=origin[j]<=hi[j]:return False
  else:
   a,b=(lo[j]-origin[j])/v[j],(hi[j]-origin[j])/v[j];t0=max(t0,min(a,b));t1=min(t1,max(a,b));
   if t0>t1:return False
 return t0<1 and t1>=0
result=[];steps=0;maxstep=0.;maxspeed=0.
for k,arr in enumerate(obstruction_samples()):
 near=math.inf;screen=math.inf
 for a,e in zip(arr,arr[1:]):
  step=math.dist(a['planXYZm'],e['planXYZm']);assert step<=.05;maxstep=max(maxstep,step);maxspeed=max(maxspeed,step/(e['seconds']-a['seconds']));steps+=1
 for s in arr:
  x,y=s['planXYZm'][:2];q=min(math.hypot(max(v[0]-x,0,x-v[2]),max(v[1]-y,0,y-v[3]))for _,v in boxes);assert q>=.23;near=min(near,q)
  if k in (0,2):screen=min(screen,margin(project(s,fplan if k==0 else ap)))
 if k in (0,2):assert screen>=.015,('projection margin HOLD',k,screen)
 result.append({'shot':arr[0]['shot'],'staticPlanAabbMinM':near,'projectedFrameMinimumMarginFraction':screen if k in (0,2)else None,'scope':'actual raw front facade vertices'if k==0 else 'registered opening corners'if k==2 else 'sales aisle source plan only'})
# At fixed narrative t13.5, measure potential source display box occlusion across the whole opening in 100 mm cells, distinct from old actual exact raw ray gate.
s=camera(13.5);origin=np.array(s['planXYZm']);hit=0;total=0;rows={}
for z in np.arange(1.,2.35,.1):
 for x in np.arange(1.15,4.1,.1):
  dst=np.array([x,5.3,z]);hs=[key for key,lo,hi in vols if boxhit(origin,dst,lo,hi)];total+=1;hit+=bool(hs)
  for key in hs:rows[key]=rows.get(key,0)+1
r={'terminal':'MUGI_NARRATIVE_SOURCE_PROJECTION_PASS_ONLY','projectSHA':H(S),'actualGLBSHA':H(G),'actualFrontFacadeMeshCount':len(frontNames),'actualFrontVertices':len(front),'actualFrontPlanBBox':[fplan.min(0).tolist(),fplan.max(0).tolist()],'durationSeconds':DURATION,'cutsSeconds':CUTS,'eyeHeightM':EYE,'lensMm':LENS,'sensorMm':SENSOR,'hFovDeg':H_FOV,'vFovDeg':V_FOV,'fixedStills':[camera(t)for t in STILLS],'shots':SHOTS,'pathSegments':steps,'maxStepM':maxstep,'maxSpeedMPerSec':maxspeed,'margins':result,'windowAabbOcclusionAt13_5':{'samples':total,'potentialFixtureBoxObstruction':hit,'byFixture':rows,'scope':'conservative plan boxes, not exact source mesh, glass, transmission or actual visual view; no physical clearance or operational claims'},'next':'actual same-source full imported BVH for each 40Hz shot with no ray crossing either cut, source fingerprint and one actual still per shot before any silent preview/video'};O.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(json.dumps(r,ensure_ascii=False))
