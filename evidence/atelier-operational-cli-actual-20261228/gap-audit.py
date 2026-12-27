import json,hashlib,sys
from pathlib import Path
from decimal import Decimal as D
r=Path(sys.argv[1] if len(sys.argv)>1 else '.')
pins={'evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json':'c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17','evidence/fictional-retail-tenant-convenience-20261227/static-design-audit-v2.json':'aa051e50e86c3750472e16d40db713ae49c67f893d27783da00be68147afcbb9','evidence/fictional-retail-tenant-convenience-20261227/create-projects-v2.py':'aceac31502674f18efd589bd28ed7244e8b81d51f5dcbed514d8a6fa7d275e75','src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb':'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2'}
def sha(x):return hashlib.sha256(x).hexdigest()
assert all(sha((r/p).read_bytes())==v for p,v in pins.items())
p=json.loads((r/list(pins)[0]).read_text());s=json.loads((r/list(pins)[1]).read_text())['stores']['atelier'];assert s['fileSha256']==pins[list(pins)[0]]
def mm(x):return D(str(x))*1000
def box(f):
 x,y,w,d=map(mm,[f['x'],f['y'],f['width'],f['depth']]);assert f['rotation'] in (0,180);return(x,y,x+w,y+d)
def rect(v):x,y,w,d=map(mm,v);return(x,y,x+w,y+d)
def ix(a,b):return max(D(0),min(a[2],b[2])-max(a[0],b[0]))*max(D(0),min(a[3],b[3])-max(a[1],b[1]))
def js(v):
 if isinstance(v,D):return int(v) if v%1==0 else float(v)
 raise TypeError
routes={v['name']:rect(v['rectM']) for v in s['routes']}
main=routes['正面→中央主動線'];stock=routes['在庫口から売場'];queue=routes['会計待ち'];staff=routes['会計スタッフ背面'];front=next(w for w in p['walls'] if w['id']=='wall-atelier-front');ent=next(o for o in p['openings'] if o['id']=='opening-atelier-entry');assert front['start']=={'x':0,'y':10.8} and front['end']=={'x':8.4,'y':10.8} and ent['operation']=='none' and ent['kind']=='passage';face=mm(front['start']['y'])-mm(front['thickness'])/2;left=mm(ent['offset'])-mm(ent['width'])/2;right=mm(ent['offset'])+mm(ent['width'])/2
assert (left,right,face,main[1])==(3000,5400,10740,2600) and main[0]==left and main[2]==right and main[3]>=face
stockWall=next(w for w in p['walls'] if w['id']=='wall-atelier-stock-front');stockOpening=next(o for o in p['openings'] if o['id']=='opening-atelier-stock');sface=mm(stockWall['start']['y'])+mm(stockWall['thickness'])/2;assert stock[1]-sface==40
f=next(f for f in p['fixtures'] if f['id']=='fx-atelier-checkout');t=next(t for t in p['fixtureTypes'] if t['id']==f['fixtureTypeId']);assert f['rotation']==180 and f['assetPresetId']=='storeexpress-61-830-18-1-white-smalltop-open-h1100' and t['frontClearance']==.9 and t['sideClearance']==.1
b=box(f);assert b==(6350,8650,7550,9250)
staffBand=(6350,9250,7550,10150);customerBand=(6350,7750,7550,8650)
res={}
for label,q in [('closedCheckout',b),('staffGeneric900',staffBand),('customerIllustrative900',customerBand)]:
 res[label]={'rectMm':q,'routeIntersectionsMm2':{k:ix(q,v) for k,v in routes.items() if ix(q,v)},'otherSourceFixtureAABBIntersectionsMm2':{g['id']:ix(q,box(g)) for g in p['fixtures'] if g['id']!=f['id'] and ix(q,box(g))}}
assert res['staffGeneric900']['routeIntersectionsMm2']=={'会計スタッフ背面':960000}
assert res['customerIllustrative900']['routeIntersectionsMm2']=={'会計待ち':660000}
print(json.dumps({'scope':'separate source gap audit; no native mutation, no operating/legal certification','pins':pins,'nativeEntry':{'projectionMm':[left,main[1],right,face],'depthMm':face-main[1],'mainRouteMm':main,'includedOnlyInside':True,'sourceWallThicknessMm':mm(front['thickness']),'outwardSharedCorridorNotAssessed':True},'stockOpeningReference':{'outwardFaceYmm':sface,'documentedRouteStartYmm':stock[1],'gapMm':40,'projectionRequest':'unselected; no bridge inferred'},'checkout':res,'staffBandBasis':'registered BL005 type generic front900 and native rotation180 => staff +Y; overlap with designated staff work area is not automatically conflict','customerBandBasis':'separate illustrative planning sensitivity 900, not source product requirement','queueMainLateralGapMm':queue[0]-main[2],'staffBandRouteOverlapDepthMm':800,'customerBandQueueOverlapDepthMm':550,'fixtureCount':len(p['fixtures']),'assets':len(p['assets']),'frontPairRequest':'not selected; no two independently evidenced opposed operational faces; no zero or guessed second face','priceAndSourceUnchanged':True},ensure_ascii=False,indent=2,default=js))
