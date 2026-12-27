import json,copy,sys,hashlib
from pathlib import Path
from decimal import Decimal as D
r=Path(sys.argv[1] if len(sys.argv)>1 else '.')
pins={'evidence/fictional-bakery-foodretail-20261227/food-retail.project.json':'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd','evidence/fictional-bakery-foodretail-20261227/plans.json':'49aa1d696dccf34d2e49cc11db0f589f3eac3e823ba2412a4d1c246ef4a2b77b','src/assets/builtin/galilei-mrs060fwsr2-15-closed-rear7435-reference-v0.1.0-near.glb':'c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff','assets/catalog/asset-ledger.csv':'000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369'}
def sha(x):return hashlib.sha256(x).hexdigest()
assert all(sha((r/p).read_bytes())==h for p,h in pins.items())
a=json.loads((r/list(pins)[0]).read_text());pa=json.loads((r/list(pins)[1]).read_text())['plans']['retail']
target='fixture-fictional-mini-super-hibiki-20261227-freezer-shop'
def get(s):return next(f for f in s['fixtures'] if f['id']==target)
f=get(a);typ=next(t for t in a['fixtureTypes'] if t['id']==f['fixtureTypeId']);assert [f[k] for k in ('x','y','width','depth','height','rotation')]==[11.72075,6.22925,.602,.7435,1.5,90];assert typ['frontClearance']==.9 and typ['sideClearance']==.1
def mm(x):return D(str(x))*1000
def box(f):
 x,y,w,d=map(mm,[f['x'],f['y'],f['width'],f['depth']]);assert f['rotation'] in (0,90,180,270)
 if f['rotation'] in (90,270):x,y,w,d=x+(w-d)/2,y+(d-w)/2,d,w
 return (x,y,x+w,y+d)
def rect(a):x,y,w,d=map(D,a);return(x,y,x+w,y+d)
def ix(a,b):return max(D(0),min(a[2],b[2])-max(a[0],b[0]))*max(D(0),min(a[3],b[3])-max(a[1],b[1]))
def js(o):
 if isinstance(o,D):return float(o) if o%1 else int(o)
 raise TypeError
def mk(rot,dx=0,dy=0):
 b=copy.deepcopy(a);g=get(b);g['rotation']=rot;g['x']=float(D(str(f['x']))+D(str(dx))/1000);g['y']=float(D(str(f['y']))+D(str(dy))/1000);z=copy.deepcopy(b);get(z).update(rotation=f['rotation'],x=f['x'],y=f['y']);assert z==a;return b
routes={v[0]:rect(v[2]) for v in pa['routes']}; walls={v['id']:(min(mm(v['start']['x']),mm(v['end']['x']))-mm(v['thickness'])/2,min(mm(v['start']['y']),mm(v['end']['y']))-mm(v['thickness'])/2,max(mm(v['start']['x']),mm(v['end']['x']))+mm(v['thickness'])/2,max(mm(v['start']['y']),mm(v['end']['y']))+mm(v['thickness'])/2) for v in a['walls']}
def extension(b,rot,depth,side=0,symmetric=False):
 x,y,X,Y=b;d=D(str(depth));t=D(str(side));symmetric=symmetric and t!=0
 # Local front -Y. Source top-view drawing front downward, lateral page-right = local -X after 180° orientation. Rotated source local -X is unilateral reference.
 return {0:(x-t,y-d,X+(t if symmetric else 0),y),90:(X,y-t,X+d,Y+(t if symmetric else 0)),180:(x-(t if symmetric else 0),Y,X+t,Y+d),270:(x-d,y-(t if symmetric else 0),x,Y+t)}[rot]
def audit(s,rs):
 g=get(s);b=box(g);rot=g['rotation'];band=extension(b,rot,900);proj=extension(b,rot,518.5);side=extension(b,rot,518.5,227);sym=extension(b,rot,518.5,227,True);row={'fixtureXyMm':[mm(g['x']),mm(g['y'])],'rotation':rot,'closed':b,'genericFront900':band,'longitudinalReferenceOnly':proj,'conditionalUnilateral227Rect':side,'symmetricUnknownHandSensitivityRect':sym}
 for key,q in [('closed',b),('generic',band),('longitudinal',proj),('unilateral',side),('symmetric',sym)]:
  row[key+'Hits']={'fixturesMm2':{h['id']:ix(q,box(h)) for h in s['fixtures'] if h['id']!=target and ix(q,box(h))},'routesMm2':{k:ix(q,v) for k,v in rs.items() if ix(q,v)},'wallsMm2':{k:ix(q,v) for k,v in walls.items() if ix(q,v)}}
 return row
B0=mk(270);Bmax=mk(270,326.5);B90=mk(0);B180=mk(180);Bmin=mk(180,100,-376);B=mk(270,100,-300)
newroutes={k:v for k,v in routes.items() if k!='cold-front'};newroutes.update({'cold-front-north':(9500,5850,10800,6900),'cold-front-transition':(9500,6900,11500,8100),'cold-front-south':(10200,8100,11500,11500)})
rows={k:audit(v,routes) for k,v in [('A',a),('B0RotationOnly',B0),('BmaxBackGapZeroBound',Bmax),('B0FrontNorthAtSameCenter',B90),('B180FrontSouthAtSameCenter',B180),('B180NarrowYTrialNotSelected',Bmin),('BFinalPoseOldRoutes',B)]};rows['BFinalPoseNewRoutes']=audit(B,newroutes)
assert rows['A']['closed']==(11650,6300,12393.5,6902)
assert rows['B0RotationOnly']['longitudinalHits']['routesMm2']['cold-front']==221837
assert rows['BmaxBackGapZeroBound']['longitudinalHits']['routesMm2']['cold-front']==25284
assert rows['BFinalPoseNewRoutes']['closed']==(11750,6000,12493.5,6602)
for k in ('closed','generic','longitudinal','unilateral'):
 assert not any(rows['BFinalPoseNewRoutes'][k+'Hits'].values()),(k,rows['BFinalPoseNewRoutes'][k+'Hits'])
routecheck={k:{'fixtureHitsMm2':{h['id']:ix(q,box(h)) for h in B['fixtures'] if ix(q,box(h))},'wallHitsMm2':{n:ix(q,v) for n,v in walls.items() if ix(q,v)}} for k,q in newroutes.items() if k.startswith('cold-front-')}
assert all(not any(v.values()) for v in routecheck.values())
assert len(a['fixtures'])==28 and len(a['assets'])==len(B['assets'])
candidate=json.dumps(B,ensure_ascii=False,indent=2)+'\n'
receipt={'scope':'closed AABB and longitudinal manufacturer datum arithmetic; unilateral open projection mapping conditional, no physical operation/swept collision/legal cert','pins':pins,'originalCounts':{k:len(a[k]) for k in ('fixtures','fixtureTypes','assets','walls','openings','zones','ceilings')},'candidateSha256':sha(candidate.encode()),'changedPaths':['fixtures[id='+target+'].rotation','fixtures[id='+target+'].x','fixtures[id='+target+'].y'],'allNonTargetDeepExact':True,'selectedCandidate':'source-only conditional B, not accepted operation; original route and lateral ambiguity HOLD retained','rows':rows,'rightInnerWallXmm':12720,'originalFrontGapMm':326.5,'conditionalProjectionBeyondInnerWallMm':192,'minimumBackGapAssumptionUnknown':True,'rotation270OnlyOldRouteLongitudinalIntrusionMm':[368.5,42],'maxShiftBoundBackGapZeroMm':326.5,'rotation270OldRouteGenericIntrusionMm':[750,423.5],'frontSouthUnchangedCenterGenericConflictChilledMm':372.75,'frontSouthSameRowSearchAvailableYmm':[5850,5856.5],'frontSouthSameRowSlackMm':6.5,'finalRearWallGapMm':226.5,'finalGenericFrontToNorthRouteMm':50,'finalUnilateralTipToTransitionMm':71,'finalSymmetricSensitivityNorthRearCrossOverlapMm':77,'newRouteClosedHits':routecheck,'routeOld':routes['cold-front'],'routeNew':{k:v for k,v in newroutes.items() if k.startswith('cold-front-')},'newRouteTransitionsFullNominalWidthsMm':[1300,1300,1300],'newRouteTransitionDepthMm':1200}
sidecar={'scope':'independent source proposal only, original source prior route retained; separate planning route sidecar','removedFromVariantOnly':'cold-front','oldRectMm':[10200,6100,1300,5400],'newReferenceSegments':[{'id':'cold-front-north','rectMm':[9500,5850,1300,1050],'designWidthMm':1300},{'id':'cold-front-transition','rectMm':[9500,6900,2000,1200],'designWidthMm':1200},{'id':'cold-front-south','rectMm':[10200,8100,1300,3400],'designWidthMm':1300}],'allOtherRoutesOriginalExact':True,'unverified':'turning, actual user/device/door motion, width, site installation and heat, no certification'}
print(json.dumps({'candidate':candidate,'receipt':json.dumps(receipt,ensure_ascii=False,indent=2,default=js)+'\n','routes':json.dumps(sidecar,ensure_ascii=False,indent=2)+'\n'},ensure_ascii=False))
