"""Source-only HIBIKI actual native rectangular geometry witness.
Existing project untouched. All dimensions/route rectangles exact mm using Decimal;
only cardinal 0/90/180/270 rotations are accepted. Not safety, flow, contact or CC."""
from decimal import Decimal as D
import pathlib,json,hashlib,sys
base=pathlib.Path(sys.argv[1]); work=pathlib.Path(sys.argv[2]);source=base/'assets/samples/fictional-projects/hibiki-original.floorplan.json'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def get(p):return json.loads(p.read_text(),parse_float=D)
doc=get(source); plan=get(work/'plans.json')['plans']['retail']
def mm(v):return D(str(v))*1000
def rect(x,y,w,h):return [D(x),D(y),D(w),D(h)]
def bounds(f):
 x,y,w,h=[mm(f[k]) for k in ['x','y','width','depth']]; c=(x+w/2,y+h/2);r=f['rotation']
 assert r in [0,90,180,270]
 if r%180:return [c[0]-h/2,c[1]-w/2,h,w]
 return [x,y,w,h]
def positive(a,b):
 return max(D(0),min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(D(0),min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def gap(a,b):return max(D(0),max(a[1],b[1])-min(a[1]+a[3],b[1]+b[3]))
def wallrect(w):
 x,y=mm(w['start']['x']),mm(w['start']['y']);xx,yy=mm(w['end']['x']),mm(w['end']['y']);t=mm(w['thickness'])
 assert x==xx or y==yy
 return [min(x,xx)-t/2,min(y,yy)-t/2,abs(x-xx)+t,abs(y-yy)+t]
f=doc['fixtures']; originals=[v for v in f if 'island-' in v['id']]
assert len(f)==28 and len(originals)==2 and all(v['model']=='SAR-ES120FU' and v['rotation']==0 for v in originals)
assert 'planningReference' not in doc['project']
assert [r[0] for r in plan['fixtures'] if 'island-' in r[0]]==['island-1','island-2']
assert [int(mm(originals[0][k])) for k in ['x','y']]==[9000,8100] and [int(mm(originals[1][k])) for k in ['x','y']]==[9000,10000]
other={v['id']:bounds(v) for v in f if v not in originals};routes={k:{'label':l,'rect':rect(*r),'designMinimumWidthMm':m} for k,l,r,m in plan['routes']};walls={w['id']:wallrect(w) for w in doc['walls']}
east=routes['east-shop']['rect']; cold=routes['cold-front']['rect'];strip=[east[0]+east[2],cold[0]]
assert strip==[8900,10200]
sku={'SAR-ES120FU':{'width':1170,'depth':870,'height':830,'litre':195,'price':1015000,'power50':320,'power60':345,'massKg':94,'energyKwhYear':1973,'source':'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-ES120FU'},'SAR-ES180FU':{'width':1770,'depth':870,'height':830,'litre':303,'price':1378000,'power50':360,'power60':365,'massKg':120,'energyKwhYear':2464,'source':'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-ES180FU'}}
def candidate(model,cx,cy,r):
 s=sku[model];w,h=D(s['width']),D(s['depth']);cx,cy=D(cx),D(cy)
 # Stored x/y are top-left unrotated bounding rectangle. Actual rotated AABB follows exact source semantics.
 unrot=[cx-w/2,cy-h/2,w,h];re=[cx-h/2,cy-w/2,h,w] if r%180 else unrot
 return {'model':model,'centerMm':[cx,cy],'rotationDeg':r,'nativeUnrotatedRectMm':unrot,'rotatedRectMm':re}
def scenario(id,items):
 rects=[x['rotatedRectMm'] for x in items];checks=[]
 for a in rects:
  act={k:v for k,b in other.items() if (v:=positive(a,b))>0};rt={k:v for k,r in routes.items() if(v:=positive(a,r['rect']))>0};wa={k:v for k,b in walls.items() if(v:=positive(a,b))>0}
  checks.append({'otherFixturePositiveOverlapMm2':act,'routePositiveOverlapMm2':rt,'wallPositiveOverlapMm2':wa,'withinFootprint':a[0]>=0 and a[1]>=0 and a[0]+a[2]<=12800 and a[1]+a[3]<=16400})
 totals={k:sum(sku[x['model']][k] for x in items) for k in ['litre','price','power50','power60','massKg','energyKwhYear']}
 return {'id':id,'referenceOnlyNoNativeMutation':True,'candidates':items,'nominalGeometryChecks':checks,'selfOverlapMm2':positive(*rects) if len(rects)==2 else 0,'interUnitDepthGapMm':gap(*rects) if len(rects)==2 else None,'totalManufacturerSourceArithmeticNoEstimate':totals}
old=[candidate('SAR-ES120FU',9585,8535,0),candidate('SAR-ES120FU',9585,10435,0)]
assert [x['rotatedRectMm'] for x in old]==[bounds(v) for v in originals]
s=[scenario('baseline-2x120-original',old),
 scenario('2x180-same-centers-unrotated-rejected',[candidate('SAR-ES180FU',9585,8535,0),candidate('SAR-ES180FU',9585,10435,0)]),
 scenario('2x180-same-centers-rotated-nominal-only',[candidate('SAR-ES180FU',9585,8535,90),candidate('SAR-ES180FU',9585,10435,90)]),
 scenario('mixed-180-120-same-centers-rotated-nominal-only',[candidate('SAR-ES180FU',9585,8535,90),old[1]]),
 scenario('1x180-center-of-original-pair-no-capacity-assumption',[candidate('SAR-ES180FU',9585,9485,90)]),
 scenario('2x180-redesigned-1200-between-cases-nominal-only',[candidate('SAR-ES180FU',9585,7135,90),candidate('SAR-ES180FU',9585,10105,90)])]
for row in s:
 row['sourceArithmeticDeltaVsCurrent']={k:v-s[0]['totalManufacturerSourceArithmeticNoEstimate'][k] for k,v in row['totalManufacturerSourceArithmeticNoEstimate'].items()}
m={'terminal':'EXISTING_GENERATED_UNREGISTERED_ES180_REUSE_NOMINAL_NATIVE_COMPARISON_ONLY','inputNativeSha256':sha(source),'planSha256':sha(work/'plans.json'),'actualNativeFixtureCount':len(f),'actualNativePlanningReference':False,'sourceSampleHistoricalGap':'BL008 chilled native requirement is capacity/temperature undecided, not explicit separate deli rect; do not count old 4 deli gaps as HIBIKI native demand','exactExistingPresets':'2 ES120 already linked, no ES180 in native source','sourceRouteStripMm':strip,'stripWidthMm':strip[1]-strip[0],'unrotatedEs180WidthDeficitMm':1770-(strip[1]-strip[0]),'sourceFixturePositions':originals,'sourceRoutes':routes,'sku':sku,'scenarios':s,'sourceDrawing':'https://www.epoch88.com/wp-content/item_spec/SAR-ES180FU.pdf (Panasonic authored 2022-02-22, SAR-ES180FU-00; exact model, retailer mirror; no redistribution)','installationHold':['all cabinet/glass envelope only, cord/adjusters/service & cooling aperture clearance actual unknown','rotation changes air intake/discharge orientation; no air flow, cooling/electrical circuit or 120kg support proof','crossing between cases not source-authored route; 130/580/1200 are geometry estimates only','load and rated litres arithmetic not stock/food/product temp, workflow, capacity or requirements fulfilment','source reference price only, no budget, installation or tax/freight quote','existing candidate raw geometry PASS only, whole visual HOLD; no registry / placement / normal export']}
print(json.dumps(m,ensure_ascii=False,indent=2,default=lambda d:float(d) if isinstance(d,D) else str(d)))
