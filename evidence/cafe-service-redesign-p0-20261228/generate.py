import copy,json,hashlib,sys,zipfile
from pathlib import Path
from decimal import Decimal as D
r=Path(sys.argv[1] if len(sys.argv)>1 else '.')
pins={
'evidence/fictional-store-audit-20261227/cafe.floorplan.json':'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7',
'evidence/fictional-cafe-bl005-source-20261227/B0/cafe-B0-BL005-candidate.floorplan.json':'7834293d25cca8b4076c6e270374f4f8841391f00f1618524fff140fa63402d3',
'evidence/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json':'28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc',
'evidence/fictional-store-audit-20261227/cafe-ramen-native-proof.zip':'60d2006c5521979930c4480667a6f12c07b96b887c36fa61fbb6ea09ebc9825d',
'evidence/cafe-service-alternative-20261227/fit-receipt.json':'c224213684fed84b94fcef67e3db32d4a1f2e9502f392ac0fa7a6e5cd697a11b',
'assets/catalog/asset-ledger.csv':'000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369',
'assets/catalog/business-asset-backlog.csv':'06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0',
'src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb':'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2'
}
def sha(x):return hashlib.sha256(x).hexdigest()
assert all(sha((r/p).read_bytes())==h for p,h in pins.items())
a,b0,front=[json.loads((r/p).read_text()) for p in list(pins)[:3]]
mraw=zipfile.ZipFile(r/list(pins)[3]).read('cafe.manifest.json');assert sha(mraw)=='e9e742de3be762887ea969d0b64f4f66e5a58c1a10632079e84b5a44da6df27f';m=json.loads(mraw)
orig=copy.deepcopy(b0)
for k in ('fixtures','fixtureTypes','assets'):orig[k].pop()
assert orig==a
assert len(a['fixtures'])==30 and len(a['fixtureTypes'])==30 and len(a['assets'])==12 and len(a['project']['planningReference']['gaps'])==4
b=copy.deepcopy(a)
f=copy.deepcopy(b0['fixtures'][-1]);t=copy.deepcopy(b0['fixtureTypes'][-1]);asset=copy.deepcopy(b0['assets'][-1]);assert f['rotation']==0 and f['width']==1.2 and f['depth']==.6 and f['height']==1.1 and t['frontClearance']==.9 and t['sideClearance']==.1 and 'unitCostYen' not in t
f['id']='fixture-fictional-cafe-service-redesign-bl005-reference';t['id']='type-'+f['id'];f['fixtureTypeId']=t['id'];f['x']=2.95
b['fixtures'].append(f);b['fixtureTypes'].append(t);b['assets'].append(asset)
w=copy.deepcopy(front['walls'][-1]);o=copy.deepcopy(front['openings'][-1]);w.update(id='wall-fictional-cafe-service-redesign-kitchen-front',name='厨房登録前面壁（独立仮定）');o.update(id='opening-fictional-cafe-service-redesign-kitchen-passage',name='厨房仮定通路 W3265 H2065',hostWallId=w['id'],offset=4.4325,width=3.265)
b['walls'].append(w);b['openings'].append(o)
def z(s,k):return next(v for v in s['zones'] if v['id'].endswith('-'+k))
z(b,'kitchen')['frontWallAuthorityV1']={'wallId':w['id'],'openingIds':[o['id']]}
z(b,'order')['width']=4.15
z(b,'queue')['y']=6.35
reverse=copy.deepcopy(b)
for k in ['fixtures','fixtureTypes','assets','walls','openings']:reverse[k].pop()
for k in ('kitchen','order','queue'):
 i=next(i for i,v in enumerate(reverse['zones']) if v['id']==z(reverse,k)['id']);reverse['zones'][i]=copy.deepcopy(z(a,k))
assert reverse==a
def mm(v):return D(str(v))*1000
def box(f):
 x,y,W,d=map(mm,[f['x'],f['y'],f['width'],f['depth']]);assert f['rotation'] in (0,90,180,270)
 if f['rotation'] in (90,270):x,y,W,d=x+(W-d)/2,y+(d-W)/2,d,W
 return (x,y,x+W,y+d)
def rect(v):x,y,w,d=map(D,v);return x,y,x+w,y+d
def ix(a,b):return max(D(0),min(a[2],b[2])-max(a[0],b[0]))*max(D(0),min(a[3],b[3])-max(a[1],b[1]))
def js(v):
 if isinstance(v,D):return int(v) if v%1==0 else float(v)
 raise TypeError
oldroutes={v['key']:v for v in m['routes']};newroutes=copy.deepcopy(oldroutes)
newroutes['guest-to-order']['rectMm']=[350,5150,5300,1200];newroutes['guest-to-order']['designMinMm']=1200;newroutes['order-queue']['rectMm']=[350,6350,1450,3200]
routeMap={k:rect(v['rectMm']) for k,v in newroutes.items()}
oldmap={k:rect(v['rectMm']) for k,v in oldroutes.items()}
# Physical registered new wall cut contains only these closed solid rectangles at FL0..2065; head above and trim unspecified.
wallSolid=[(0,3205,2800,3295),(6065,3205,9000,3295)]
refs={'closedCounter':box(f),'staffWork1200':(2950,2250,4150,3450),'staffGeneric900':(2950,2550,4150,3450),'customerStanding900Planning':(2950,4050,4150,4950),'staffEastConnectorPlanning':(4250,2250,5650,4200),'orderCrossRevised':routeMap['guest-to-order'],'queueRevised':routeMap['order-queue']}
gaps={g['key']:rect(g['rectMm']) for g in a['project']['planningReference']['gaps'] if 'rectMm' in g}
checks={}
for k,q in refs.items():
 checks[k]={'rectMm':q,'oldFixtureHitsMm2':{g['id']:ix(q,box(g)) for g in a['fixtures'] if ix(q,box(g))},'newWallSolidHitsMm2':sum(ix(q,v) for v in wallSolid),'candidateCounterHitMm2':ix(q,box(f)) if k!='closedCounter' else 0,'originalGapHitsMm2':{n:ix(q,v) for n,v in gaps.items() if ix(q,v)}}
 assert not checks[k]['oldFixtureHitsMm2'] and checks[k]['newWallSolidHitsMm2']==0 and checks[k]['candidateCounterHitMm2']==0,(k,checks[k])
assert checks['closedCounter']['originalGapHitsMm2']=={'counter':570000}
assert all(ix(refs['closedCounter'],v)==0 for v in routeMap.values())
assert ix(refs['customerStanding900Planning'],routeMap['guest-to-order'])==0
assert ix(refs['customerStanding900Planning'],oldmap['guest-to-order'])==900000
changedroutes={k:{'old':oldroutes[k],'new':newroutes[k]} for k in oldroutes if oldroutes[k]!=newroutes[k]}
assert list(changedroutes)==['guest-to-order','order-queue']
candidate=json.dumps(b,ensure_ascii=False,indent=2)+'\n';receipt={'scope':'source only, authored opening nominal cut, local planar closed rectangle references; no actual operation/certification','pins':pins,'manifestSha256':sha(mraw),'originalCounts':{k:len(a[k]) for k in ('fixtures','fixtureTypes','assets','walls','openings','zones','ceilings')},'candidateCounts':{k:len(b[k]) for k in ('fixtures','fixtureTypes','assets','walls','openings','zones','ceilings')},'candidateSha256':sha(candidate.encode()),'originalDeepExactAfterTargetReverse':True,'originalFourGapsAndPriceUnchanged':True,'changedZones':{'kitchen':'explicit front wall / one opening authority','order':{'widthMm':[4100,4150]},'queue':{'yMm':[5400,6350]}},'changedRoutesSidecar':changedroutes,'routeUntouchedKeys':[k for k in oldroutes if k not in changedroutes],'references':checks,'counterReservationOverlapMm2':570000,'counterOutsideOriginalReservationMm2':150000,'originalReservationResidualMm2':1770000,'portalNominalCutXmm':[2800,6065],'portalLeftOfCounterMm':150,'portalRightOfCounterMm':1915,'sideReferenceToMainRouteMm':100,'customerBandToRevisedOrderCrossMm':200,'revisedCrossToOldChairMm':30,'queueToRevisedCross':'nominal boundary contact across1450 full source width, no actual passing claim','orderCrossToMain':'nominal full 1400 width overlap','staffBandToOriginalRearRoute':'nominal boundary contact across1200','staffEastConnectorToMain':'boundary contacts, shared transition separation unresolved','crossDepthChangeMm':-50,'oldCustomerStandingRouteOverlapMm2':900000,'newCustomerStandingRouteOverlapMm2':0,'candidateBodyToOldOrderRouteMm2':ix(refs['closedCounter'],oldmap['guest-to-order']),'candidateBodyToNewOrderRouteMm2':ix(refs['closedCounter'],routeMap['guest-to-order']),'closedOriginalFootprintAndOriginUnchanged':True,'sourceCurrentGazeUntouched':True}
print(json.dumps({'candidate':candidate,'receipt':json.dumps(receipt,ensure_ascii=False,indent=2,default=js)+'\n','routes':json.dumps({'scope':'separate layout variant planning route sidecar; original manifest/native planningReference retained','changed':changedroutes,'allRoutes':list(newroutes.values()),'additionalReferenceRectsMm':{'staffEastConnectorPlanning':[4250,2250,1400,1950],'staffWork1200':[2950,2250,1200,1200],'customerStanding900Planning':[2950,4050,1200,900]},'unknown':'actual separation, width, movement, door, capacity, support, construction'},ensure_ascii=False,indent=2)+'\n'},ensure_ascii=False))
