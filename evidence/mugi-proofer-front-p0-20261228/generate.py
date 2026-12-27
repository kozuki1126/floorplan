import json,hashlib,sys,copy
from pathlib import Path
from decimal import Decimal as D
r=Path(sys.argv[1] if len(sys.argv)>1 else '.')
p=r/'evidence/fictional-bakery-foodretail-20261227/bakery.project.json'; q=r/'evidence/fictional-bakery-foodretail-20261227/plans.json'
cat=r/'assets/catalog/maruzen-mbkh4e-handle680-closed.json'; glb=r/'src/assets/builtin/maruzen-mbkh4e-handle680-closed-v0.1.2-near.glb'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={str(p.relative_to(r)):'4817aac8ebdeb3add9cfdbe627c9c5989e481426449cdad2589774adf5c223b6',str(q.relative_to(r)):'49aa1d696dccf34d2e49cc11db0f589f3eac3e823ba2412a4d1c246ef4a2b77b',str(cat.relative_to(r)):'7bbed2b44e84bfc36a6a5d32f91e6ee155b7b7752d50a6147af47deb3772af5f',str(glb.relative_to(r)):'887f7805105d3e8a70a784af1545a9404da938b2991d9e6e481c30b8ef0184a4'}
assert all(sha(r/k)==v for k,v in pins.items())
a=json.loads(p.read_text()); plan=json.loads(q.read_text())['plans']['bakery']; c=json.loads(cat.read_text()); tid='fixture-fictional-bakery-mugi-20261227-proofer'
def get(s): return next(f for f in s['fixtures'] if f['id']==tid)
f=get(a);t=next(t for t in a['fixtureTypes'] if t['id']==f['fixtureTypeId']); assert [f[k] for k in ('x','y','width','depth','height','rotation')]==[3.8,.35,.77,.68,1,0] and c['closedHandleEnvelopeMm']==[770,680,1000] and t['frontClearance']==.9 and t['sideClearance']==.1
def mm(x):return D(str(x))*1000
def box(f):
 x,y,w,d=map(mm,[f['x'],f['y'],f['width'],f['depth']]);rot=f['rotation'];assert rot in (0,90,180,270)
 if rot in (90,270):x,y,w,d=x+(w-d)/2,y+(d-w)/2,d,w
 return (x,y,x+w,y+d)
def rect(a):x,y,w,d=map(D,a);return(x,y,x+w,y+d)
def ix(a,b):return max(D(0),min(a[2],b[2])-max(a[0],b[0]))*max(D(0),min(a[3],b[3])-max(a[1],b[1]))
def txt(o):
 if isinstance(o,D):return float(o) if o%1 else int(o)
 raise TypeError
def mk(rot,y):
 b=copy.deepcopy(a);g=get(b);g['rotation']=rot;g['y']=y;z=copy.deepcopy(b);get(z).update(rotation=f['rotation'],y=f['y']);assert z==a;return b
B0=mk(180,.35);B1=mk(180,.22)
routes={v[0]:rect(v[2]) for v in plan['routes']}; gaps={v[0]:rect(v[4]) for v in plan['gaps'] if v[4] is not None}
walls={v['id']:(min(mm(v['start']['x']),mm(v['end']['x']))-mm(v['thickness'])/2,min(mm(v['start']['y']),mm(v['end']['y']))-mm(v['thickness'])/2,max(mm(v['start']['x']),mm(v['end']['x']))+mm(v['thickness'])/2,max(mm(v['start']['y']),mm(v['end']['y']))+mm(v['thickness'])/2) for v in a['walls']}
def audit(s):
 f=get(s);b=box(f);x,y,X,Y=b;positive=f['rotation']==180;nominal=(Y-35 if positive else y+35);tip=nominal+(520 if positive else -520);band=(x,Y,X,Y+900) if positive else (x,y-900,X,y);openRect=(x,Y,X,tip) if positive else(x,tip,X,y)
 row={'closedBoxMm':b,'frontDirection':'+Y' if positive else '-Y','nominalFrontDatumYmm':nominal,'doorProjectionTipYmm':tip,'conditionalBeyondInnerRearWallMm':max(D(0),80-tip) if not positive else D(0),'backOrFrontClosedGapToRearWallMm':y-80,'genericFrontBandMm':band,'doorProjectionFullWidthIllustrativeRectMm':openRect,'doorTipToKitchenCrossMm':1800-tip if positive else None,'closedFixtureIntersectionMm2':{g['id']:ix(b,box(g)) for g in s['fixtures'] if g['id']!=tid},'closedWallIntersectionMm2':{k:ix(b,v) for k,v in walls.items()},'closedRouteIntersectionMm2':{k:ix(b,v) for k,v in routes.items()},'genericBandRouteIntersectionMm2':{k:ix(band,v) for k,v in routes.items()},'genericBandOtherFixtureIntersectionMm2':{g['id']:ix(band,box(g)) for g in s['fixtures'] if g['id']!=tid},'openProjectionRouteIntersectionMm2':{k:ix(openRect,v) for k,v in routes.items()},'openProjectionOtherFixtureIntersectionMm2':{g['id']:ix(openRect,box(g)) for g in s['fixtures'] if g['id']!=tid},'closedReservedIntersectionMm2':{k:ix(b,v) for k,v in gaps.items()},'genericBandReservedIntersectionMm2':{k:ix(band,v) for k,v in gaps.items()},'openProjectionReservedIntersectionMm2':{k:ix(openRect,v) for k,v in gaps.items()}}
 for k in ('closedFixtureIntersectionMm2','closedWallIntersectionMm2','closedRouteIntersectionMm2','closedReservedIntersectionMm2'):assert not any(row[k].values())
 return row
ra,rb0,rb1=map(audit,[a,B0,B1]);assert ra['conditionalBeyondInnerRearWallMm']==215 and rb0['genericBandRouteIntersectionMm2']['kitchen-cross']==100100 and rb1['genericBandRouteIntersectionMm2']['kitchen-cross']==0 and rb1['doorTipToKitchenCrossMm']==415 and rb1['backOrFrontClosedGapToRearWallMm']==140
assert len(a['fixtures'])==17 and len(a['assets'])==len(B1['assets'])
receipt={'scope':'source closed rectangles, drawing longitudinal door projection, generic front-band; no physical collision or operation certification','inputSha256':pins,'sourceCounts':{k:len(a[k]) for k in ('fixtures','fixtureTypes','assets','walls','openings','zones','ceilings')},'changedPaths':['fixtures[id='+tid+'].rotation','fixtures[id='+tid+'].y'],'selected':'B1','A':ra,'B0RotationOnly':rb0,'B1RotationAndMinShift':rb1,'minimalShiftMm':130,'frontRefMm':900,'sideRefMm':100,'drawing':'06926 2017.2 standard non-L; 520 from nominal face, 35 closed handle; longitudinal difference 485; full-width projection is illustrative not actual sweep or lateral extent','allNonTargetDeepExact':True}
candidate=json.dumps(B1,ensure_ascii=False,indent=2)+'\n'
receipt['candidateSha256']=hashlib.sha256(candidate.encode()).hexdigest()
print(json.dumps({'candidate':candidate,'receipt':json.dumps(receipt,ensure_ascii=False,indent=2,default=txt)+'\n'},ensure_ascii=False))
