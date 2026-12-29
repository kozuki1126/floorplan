"""Read-only historical owner-mask audit and two hypothetical pastry case footprints.
No model/native write, no new rendering, route support/installation/price unknown."""
import json,hashlib,math,heapq,pathlib
import numpy as np
P=pathlib.Path('/tmp')
N=P/'cafe-asset-lane/east34.floorplan.json';S=P/'east34-entry-source-v1/actual-static-v3/receipt.json';M=P/'east34-entry-source-v1/actual-static-v3/anchor-masks.npz'
F=pathlib.Path('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot/render-14')
R=P/'east34-entry-source-v1/raw-route-proof.json'
L=P/'next-essential-asset-inventory/asset-ledger.csv'
RAW=P/'tsr-b090xb-resume/run-v001/tsr-b090xb-near.glb'
h=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert h(N)=='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
assert h(S)=='9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43' and h(M)=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb'
assert h(F/'receipt.json')=='ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6' and h(F/'anchor-14.png')=='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6'
assert h(RAW)=='96ff958b81388e2e77bd832c9d9c4416ebcdbb02cb306e4c876355bf498e19ad'
assert h(L)=='000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369'
d=json.loads(N.read_bytes());s=json.loads(S.read_bytes());f=json.loads((F/'receipt.json').read_bytes());r=json.loads(R.read_bytes())
assert len(d['fixtures'])==34 and r['nativeSha256']==h(N) and r['glbSha256']==s['sourceRawSha256']
q=next(x for x in s['representativeMasks'] if x['frame']==14);assert f['frames'][0]['frameIndex']==14 and f['frames'][0]['rawSHA256']==h(F/'anchor-14.png')
a=np.load(M,allow_pickle=False);names=a['ownerNames'];owner=a['owner14'];assert owner.shape==(360,640)
ids={k['id']:k for k in d['fixtureTypes']};assets={k['id']:k for k in d['assets']}
rows=[]
import csv
reg={k['preset_id']:k for k in csv.DictReader(L.open(newline=''))};assert len(reg)==157
for fixture in d['fixtures']:
 i=fixture['id'];t=ids[fixture['fixtureTypeId']];v=assets[t['assetModelId']];n=int(sum(np.count_nonzero(owner==j) for j,name in enumerate(names) if name==i))
 assert n==q['counts'].get(i,0) and fixture['assetPresetId'] in reg and v['storageKey'].startswith('builtin:')
 rows.append({'id':i,'sku':fixture['model'],'preset':fixture['assetPresetId'],'assetId':v['id'],'registered':True,'historicalV3FirstHitPixels':n,'classification':'visible' if n else 'not-first-hit-occluded-or-outside'})
assert sum(x['historicalV3FirstHitPixels']>0 for x in rows)==16
def rect(f):
 x,y,w,d=[f[k]*1000 for k in ('x','y','width','depth')];assert f.get('rotation',0) in [0,180];return[x,y,x+w,y+d]
def area(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
def dist(x,y,a):return math.hypot(max(a[0]-x,0,x-a[2]),max(a[1]-y,0,y-a[3]))
# Conservative source nominal floor rect and actual wall solids. Opening x2800..6065 split.
floor=[(x['id'],rect(x)) for x in d['fixtures'] if x.get('placementMode','floor')=='floor']
assert len(floor)==29
op=next(x for x in d['openings'] if x['id']=='opening-fictional-cafe-service-redesign-kitchen-passage');assert op['offset']==4.4325 and op['width']==3.265
walls=[('front-wall',[0,11420,9000,11580]),('east-wall',[8920,0,9080,11500]),('kitchen-wall-west',[0,3205,2800,3295]),('kitchen-wall-east',[6065,3205,9000,3295])]
# The implicit west/north shell is treated as a conservative 80mm inset, not measured support.
order=next(x for x in d['zones'] if x['kind']=='checkout');queue=next(x for x in d['zones'] if x['kind']=='queue');assert order['width']==4.15 and queue['y']==6.35
ret=next(x for x in d['project']['planningReference']['gaps'] if x['key']=='pastry');assert ret['rectMm']==[300,4500,1000,650]
old=[300,4500,1300,5150];cam=q['actualCamera'];eye=np.array(cam['eye']);fw=np.array(cam['forward']);up=np.array(cam['up']);right=np.cross(fw,up);right/=np.linalg.norm(right)
# Conservative frustum separation using all nominal 3D AABB corners. If no
# separating frustum plane is found, zero first hits are not proof of occlusion.
tanx=math.tan(math.radians(cam['horizontalFovDeg']/2));tany=math.tan(math.radians(cam['verticalFovDeg']/2))
fixturesById={f['id']:f for f in d['fixtures']}
for row in rows:
 f0=fixturesById[row['id']]
 base=fixturesById[f0['supportFixtureId']]['height'] if f0.get('supportFixtureId') else (2.8-f0['height'] if f0.get('placementMode')=='ceiling' else 0)
 pts=[]
 for xx in [f0['x'],f0['x']+f0['width']]:
  for yy in [f0['y'],f0['y']+f0['depth']]:
   for zz in [base,base+f0['height']]:
    z=np.array([xx-4.5,5.75-yy,zz])-eye;pts.append([right@z,up@z,fw@z])
 xx,yy,zz=np.array(pts).T
 planes={'behind':zz,'left':xx+zz*tanx,'right':zz*tanx-xx,'bottom':yy+zz*tany,'top':zz*tany-yy}
 sep=[k for k,v in planes.items() if float(v.max())<0]
 row['nominalAabbSeparatingFrustumPlanes']=sep
 if row['historicalV3FirstHitPixels']==0:row['classification']='nominal-AABB-outside-camera' if sep else 'no-first-hit-frustum-not-excluded-occlusion-or-render-visibility-unresolved'
def project(box):
 x,y,X,Y=box; points=[]
 for xx in [x,X]:
  for yy in [y,Y]:
   for zz in [0,1000]:
    p=np.array([xx/1000-4.5,5.75-yy/1000,zz/1000])-eye;depth=fw@p;assert depth>0
    points.append([320+320*(right@p)/depth/math.tan(math.radians(cam['horizontalFovDeg']/2)),180-180*(up@p)/depth/math.tan(math.radians(cam['verticalFovDeg']/2))])
 pts=np.asarray(points);lo=pts.min(0);hi=pts.max(0);x0,y0=np.floor(lo).astype(int);x1,y1=np.ceil(hi).astype(int);c=np.unique(owner[max(y0,0):min(y1,360),max(x0,0):min(x1,640)],return_counts=True)
 return {'bboxPx':[lo.tolist(),hi.tolist()],'oldOwnerPixelsInBoundingRect':sorted([{'owner':str(names[i]),'pixels':int(n)}for i,n in zip(*c)],key=lambda v:-v['pixels']),'actualCandidateVisibility':False,'note':'nominal AABB projection only, old owner counts are not occlusion result'}
def grid_route(box,rad,start,target):
 # 50mm grid, exact Euclidean distances to axis-aligned closed footprints; 4-neighbor, no diagonal corner cut.
 step=50;xs=np.arange(0,9001,step);ys=np.arange(0,11501,step);X,Y=np.meshgrid(xs,ys)
 minD=np.minimum.reduce([X-80,8920-X,Y-80,11420-Y]).astype(float)
 for _,b in floor+walls+[('candidate',box)]:
  dd=np.hypot(np.maximum.reduce([b[0]-X,np.zeros_like(X),X-b[2]]),np.maximum.reduce([b[1]-Y,np.zeros_like(Y),Y-b[3]]));minD=np.minimum(minD,dd)
 allowed=minD>=rad
 def idx(p):assert p[0]%step==0 and p[1]%step==0;return(int(p[1]/step),int(p[0]/step))
 st,go=idx(start),idx(target)
 if not allowed[st] or not allowed[go]:return {'found':False,'radiusMm':rad,'startClearanceMm':minD[st],'targetClearanceMm':minD[go]}
 frontier=[(0,st)];g={st:0};prev={}
 while frontier:
  _,v=heapq.heappop(frontier)
  if v==go:break
  for dy,dx in [(0,1),(1,0),(0,-1),(-1,0)]:
   c=(v[0]+dy,v[1]+dx)
   if not(0<=c[0]<allowed.shape[0] and 0<=c[1]<allowed.shape[1] and allowed[c]):continue
   # Verify complete segment against all rectangles using endpoint/midpoint margin with extra guard; numerical envelope only.
   z0=(v[1]*step,v[0]*step);z1=(c[1]*step,c[0]*step)
   mid=((z0[0]+z1[0])/2,(z0[1]+z1[1])/2)
   if min([dist(*mid,b) for _,b in floor+walls+[('candidate',box)]]+[mid[0]-80,8920-mid[0],mid[1]-80,11420-mid[1]])<rad:continue
   gg=g[v]+1
   if gg<g.get(c,10**9):g[c]=gg;prev[c]=v;heapq.heappush(frontier,(gg+abs(c[0]-go[0])+abs(c[1]-go[1]),c))
 if go not in g:return {'found':False,'radiusMm':rad,'startClearanceMm':minD[st],'targetClearanceMm':minD[go]}
 trace=[go]
 while trace[-1]!=st:trace.append(prev[trace[-1]])
 trace.reverse();path=[(c[1]*step,c[0]*step) for c in trace]
 return {'found':True,'radiusMm':rad,'lengthMm':(len(path)-1)*step,'minimumSampledCenterClearanceMm':min(float(minD[c])for c in trace),'pointsMm':path,'routeSafety':False,'mixedStaffCustomerZonesUnresolved':True}
def candidate(label,box):
 x,y,X,Y=box
 hit=[{'id':i,'overlapMm2':area(box,b)}for i,b in floor+walls if area(box,b)>0]
 assert not hit
 # Staff originates from exact 3265mm passage at kitchen face, reaches hypothetical rear service position.
 start=[4500,3200]; target=[int(round((x+X)/100)*50),int(round((y-500)/50)*50)]
 customer=[target[0],int(round((Y+500)/50)*50)]
 paths=[grid_route(box,rad,start,target) for rad in (350,450,600)]; alternateStart=[4750,3200]; alternatePaths=[grid_route(box,rad,alternateStart,target) for rad in (350,450,600)]
 # Camera route sample points are in GLTF world coordinate; plan X+4.5, Z+5.75.
 route=next(t for t in r['shots'] if t['id']=='inside-arrival');clearances=[dist((v['eye'][0]+4.5)*1000,(v['eye'][2]+5.75)*1000,box)for v in route['samplesDetail']]
 return {'label':label,'closedRectMm':box,'closedAreaMm2':(X-x)*(Y-y),'areaOverlapOldReservationMm2':area(box,old),'areaOverlapCheckoutZoneMm2':area(box,rect(order)),'directOverlapFloorFixturesAndWallSolids':hit,'rearWallFaceGapMm':y-3295,'leftBoundaryGapMm':x,'provisionalStaffStartMm':start,'provisionalRearPositionMm':target,'provisionalCustomerPositionMm':customer,'staffGridRoutes':paths,'alternateStaffStartMm':alternateStart,'alternateStaffGridRoutes':alternatePaths,'oldQueueRectMm':rect(queue),'cameraPathMinDistanceMm':min(clearances),'cameraPathSamples':len(clearances),'frame14Projection':project(box),'physicalFit':False,'actualNativePlacement':False}
c=[candidate('A current retained reservation centered',[350,4578.5,1250,5071.5]),candidate('B independent alternative toward counter',[1350,4500,2250,4993])]
rec={'terminal':'SOURCE_ONLY_AUDIT_AND_NOMINAL_PLACEMENT_HOLD','sourceNativeSHA':h(N),'historicalV3ActualMaskSHA':h(M),'V5Frame14ActualPNG':h(F/'anchor-14.png'),'V5MasksRepeated':False,'fixtureCount':34,'registeredLinkedCount':len(rows),'visibleFirstHitCount':sum(x['historicalV3FirstHitPixels']>0 for x in rows),'notFirstHitCount':sum(x['historicalV3FirstHitPixels']==0 for x in rows),'nominalAabbOutsideCount':sum(x['classification']=='nominal-AABB-outside-camera' for x in rows),'frustumNotExcludedNoFirstHitCount':sum(x['classification'].startswith('no-first-hit-') for x in rows),'nativeFixtureFirstHitPixelsTotal':sum(x['historicalV3FirstHitPixels']for x in rows),'fixtureRows':rows,'selectedSKU':'TSR-B090XB','rawNearSHA':h(RAW),'sourceNominalMm':[900,493,1000],'oldReservationMm':[300,4500,1000,650],'candidates':c,'sourceMutated':False,'registry':False,'nativePlacement':False,'price':False,'renderedNewScene':False,'realOperation':False,'routeApproval':False}
print(json.dumps(rec,ensure_ascii=False,indent=2))
