"""Exact source-only geometry/pose audit for independent scene-level camera candidate; no rendering."""
import json,hashlib,io,contextlib,runpy,itertools,math
from pathlib import Path
import numpy as np
P=Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
source=P('/tmp/mugi-current1255-packaged-stock-source/static-current-support.py')
assert H(source)=='b3ee4156e337b1758149111c2f76fe9cf356e73683e7bb68a721b1880c53a816'
rpath=P('/tmp/mugi-current1255-packaged-stock-actual/receipt.json')
assert H(rpath)=='a992bd1a796b36075a2a6570a4c44a359fa5536896172f1b659ed0fce6e297fa'
r=json.loads(rpath.read_text());assert r['terminal']=='MUGI_CURRENT1255_CG_ONLY_PACKAGES_LOCAL_PASS_WHOLE_VISUAL_REVIEW'and r['A0A1DecodedExact']
with contextlib.redirect_stdout(io.StringIO()):g=runpy.run_path(str(source))
first=g['first'];props=g['props'];assert len(props)==48 and len(g['t'])==100902
raw=json.loads(P('/tmp/offline-cg-result-mugi-current1255-v1/worker/receipt.json').read_text());native=json.loads(P('/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json').read_text())
wanted={q['id'].split('20261227-')[-1]:np.array(list(itertools.product(*zip(q['worldAabbM']['min'],q['worldAabbM']['max']))))for q in raw['fixtureRows'] if q['id'].endswith(('bread-b','bread-c','cash'))};assert len(wanted)==3
oldpose=json.loads(P('/tmp/mugi-current1255-sales-render-actual/receipt.json').read_text())['frames'][0]['pose']
theta=math.radians(-23);X,Y,FL=.95,10.15,1.62;horizonDistance=2.5;pitch=-.24
target=[X+horizonDistance*math.cos(theta),Y+horizonDistance*math.sin(theta),FL+horizonDistance*pitch]
new={'eyePlanM':[X,Y,FL],'aimPlanM':target,'lensMm':24.,'blenderEyeM':[X-4.8,6.4-Y,FL],'blenderTargetM':[target[0]-4.8,6.4-target[1],target[2]],'hFovDeg':oldpose['hFovDeg'],'vFovDeg':oldpose['vFovDeg'],'targets':['bread-b','bread-c','cash'],'role':'customer eye nearer source shelves, whole B/C/checkout preserved; fixed lens and source'}
def eyes(p):
 e=np.array([p['eyePlanM'][0]-4.8,p['eyePlanM'][2],p['eyePlanM'][1]-6.4]);t=np.array([p['aimPlanM'][0]-4.8,p['aimPlanM'][2],p['aimPlanM'][1]-6.4]);f=(t-e)/np.linalg.norm(t-e);rt=np.cross(f,(0,1,0));rt/=np.linalg.norm(rt);up=np.cross(rt,f);return e,f,rt,up
def projection(p,vs):
 e,f,rt,u=eyes(p);q=vs-e;d=q@f;assert d.min()>.35
 uv=np.c_[.5+q@rt/(d*1.5),.5+q@u/(d*.84375)];a,b=uv.min(0),uv.max(0);return {'box':[a.tolist(),b.tolist()],'minDepthM':float(d.min()),'areaFraction':float(np.prod(np.maximum(np.minimum(b,1)-np.maximum(a,0),0))),'widthPx':float((b[0]-a[0])*640),'heightPx':float((b[1]-a[1])*360)}
oldBoxes={k:projection(oldpose,v)for k,v in wanted.items()};newBoxes={k:projection(new,v)for k,v in wanted.items()}
# Actual source footprint: static horizontal distance to closed native fixture AABBs, excluding ceiling-only fixtures.
floorIds={f['id']for f in native['fixtures']if f['placementMode']=='floor'};e,f,rt,u=eyes(new);dist=[]
for q in raw['fixtureRows']:
 if q['id']not in floorIds:continue
 lo=np.array(q['worldAabbM']['min'])[[0,2]];hi=np.array(q['worldAabbM']['max'])[[0,2]];p=e[[0,2]];d=np.linalg.norm(np.maximum(np.maximum(lo-p,p-hi),0));dist.append((float(d),q['id']))
dist.sort();wallMargin=min(X-.08,9.52-X,Y-.08,12.72-Y);assert len(dist)==17
near=[first(e,(f+rt*h*.75+u*v*.421875),.35)for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]]
# Source-only hypothetical package centroid first-hit to visible surface; actual combined prop BVH gate later.
def props_pose(p):
 e,f,rt,u=eyes(p);rows=[];projected=0
 for q in props:
  if not q['host'].endswith(('bread-b','bread-c')):continue
  a,b=np.array(q['boxGlTF']);c=(a+b)/2;c[2]=b[2];delta=c-e;depth=delta@f
  if depth<=.35:continue
  x=.5+delta@rt/(depth*1.5);y=.5+delta@u/(depth*.84375)
  h=first(e,delta,np.linalg.norm(delta)-.003)
  box=projection(p,np.array(list(itertools.product(*zip(a,b)))));projected+=box['areaFraction']
  rows.append({'id':q['id'],'sourceClear':h is None,'screen':bool(0<=x<=1 and 0<=y<=1),'uv':[float(x),float(y)]})
 return {'projectedBoxAreaSum':projected,'sourceCentroidsOnScreenClear':sum(q['sourceClear']and q['screen']for q in rows),'rows':rows}
A=props_pose(oldpose);B=props_pose(new)
ratio=newBoxes['bread-b']['areaFraction']/oldBoxes['bread-b']['areaFraction'];gate={'fixedEyeLens':new['lensMm']==oldpose['lensMm'] and FL==oldpose['eyePlanM'][2],'nativeFootprintClearance':dist[0][0]>=.23 and wallMargin>=.23,'fiveNearRaysClear':not any(near),'allThreeFullWith2.5PctMargin':all(all(.025<=x<=.975 for row in q['box']for x in row)for q in newBoxes.values()),'primaryShelfProjectedAreaAtLeast1p45':ratio>=1.45,'checkoutProjectedAreaNotSmaller':newBoxes['cash']['areaFraction']>=oldBoxes['cash']['areaFraction'],'packageProjectedAreaIncrease':B['projectedBoxAreaSum']>=1.25*A['projectedBoxAreaSum']}
out={'terminal':'PASS_MUGI_MERCH_VIEW_SOURCE_CAMERA_STATIC_ONLY'if all(gate.values())else'HOLD_MUGI_MERCH_VIEW_SOURCE_CAMERA_STATIC','sourceRawSha':r['sourceGLBSHA'],'actualStockReceiptSha':H(rpath),'oldPose':oldpose,'newPose':new,'oldSourceBoxes':oldBoxes,'newSourceBoxes':newBoxes,'primaryShelfProjectedAreaRatio':ratio,'oldPackageStatic':A,'newPackageStatic':B,'floorNearestSourceNominal':dist[:4],'wallNominalMarginM':wallMargin,'nearRays':near,'gates':gate,'scope':'fixed source camera only, static footprint/rays/projected source intervals; no real human accessibility, operations, optics, actual prop visibility or finished image claim'}
p=P('/tmp/mugi-current1255-sales-composition-source/static-camera.json');assert not p.exists();p.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'],gate,ratio,A['projectedBoxAreaSum'],B['projectedBoxAreaSum'],dist[:2])
