"""MUGI actual current30 raw/Native inventory and independent 400x300 line alternatives.
No native mutation. Source nominal footprint/closed projection and separate
door endpoint bounding strip (not swept path or actual operations envelope)."""
import pathlib,json,hashlib,sys,zipfile
from decimal import Decimal as D
p=pathlib.Path(sys.argv[1]);native=p/'current30.floorplan.json';plan=p/'plans.json';raw=p/'current-raw-geometry-v2.json'
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def read(f):return json.loads(f.read_text(),parse_float=D)
j=read(native);q=read(plan)['plans']['bakery'];r=read(raw)
assert sha(native)=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
assert len(j['fixtures'])==30 and len(j['assets'])==16 and r['oldFixtureExactCount']==29 and not r['renderAdmission'] and not r['installationAdmission']
types={v['id']:v for v in j['fixtureTypes']};assets={v['id']:v for v in j['assets']};oldraw={v['id']:v for v in r['oldFixtureRows']}
def mm(v):return D(str(v))*1000
def bb(f):
 x,y,w,d=[mm(f[k]) for k in ['x','y','width','depth']];assert f['rotation'] in [0,90,180,270]
 if f['rotation']%180:return [x+w/2-d/2,y+d/2-w/2,d,w]
 return [x,y,w,d]
def area(a,b):
 a,b=[[D(str(v)) for v in row] for row in [a,b]]
 return max(D(0),min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(D(0),min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def wallrect(w):
 x,y=mm(w['start']['x']),mm(w['start']['y']);xx,yy=mm(w['end']['x']),mm(w['end']['y']);t=mm(w['thickness']);assert x==xx or y==yy
 return [min(x,xx)-t/2,min(y,yy)-t/2,abs(x-xx)+t,abs(y-yy)+t]
inventory=[]
for f in j['fixtures']:
 typ=types[f['fixtureTypeId']];aid=typ.get('assetModelId');assert aid in assets
 record=oldraw.get(f['id'])
 inventory.append({'id':f['id'],'model':f['model'],'placementMode':f['placementMode'],'assetPresetId':f['assetPresetId'],'assetModelId':aid,'nativeMetadataResolved':True,'rectMm':bb(f),'historicRawGeometryProof':'prior A/B subtree exact' if record and record['exact'] else 'new scale separate raw source triangle proof; host identity raw explicit absent','actualRenderPresence':None,'physicalFit':None})
assert len([a for a in inventory if a['historicRawGeometryProof']=='prior A/B subtree exact'])==29
floors={f['id']:bb(f) for f in j['fixtures'] if f['placementMode']=='floor'}
assert len(floors)==17
prefix='fixture-fictional-bakery-mugi-20261227-';remove=[prefix+'proofer',prefix+'cart-a',prefix+'cart-b']
other={k:v for k,v in floors.items() if k not in remove}
routes={k:{'label':l,'rectMm':r0,'designMinMm':m} for k,l,r0,m in q['routes']}
walls={w['id']:wallrect(w) for w in j['walls']}
oven_gap=q['gaps'][0];assert oven_gap[0]=='oven' and oven_gap[4]==[4950,300,1200,1200]
assert floors[prefix+'proofer']==[3800,350,770,680]
# source positive-Y front, placements are independent reference geometry. Source
# dimensions catalogue with interpreted projected handle/door endpoints from drawings.
def station(name,nom,closed,opening,sourceH,above,source):
 return {'name':name,'nominalRectMm':nom,'closedStaticReferenceRectMm':closed,'doorEndpointBoundingStripMm':opening,'sourceNominalHeightMm':sourceH,'sourceUpperProjectionMm':above,'sourceHeightWithUpperProjectionArithmeticMm':sourceH+above,'source':source,'physicalSupportVerified':False,'actualDoorSweepVerified':False,'actualInstalledEnvelopeVerified':False}
proofer=station('MBKH-5ME standalone reference',[3835,300,700,800],[3835,300,700,835],[3835,1100,700,525],880,0,'06938 2017.2 source nominal +35 handle, 525 door endpoint')
oven=station('MBCO-4ME + MBK-4M stand source combination',[5200,300,700,700],[5200,300,700,775],[5200,1000,700,540],1380,120,'06928 standard +75 front, 540 door endpoint; manufacturer system p29 combination W700 D700 H1380, body530, stand850; not actual stack')
stack=station('MBCO-4ME + MBKH-5ME source combination',[5200,300,700,800],[5200,300,700,875],[5200,1100,700,540],1410,120,'catalog p29 source combination W700 D800 H1410; front aligned assumption, oven nominal D700 rear inset100; upper 540 endpoint vs lower 525, independent support not certified')
stack['lowerProoferDoorEndpointBoundingStripMm']=[5200,1100,700,525]
stack['lowerProoferClosedReferenceRectMm']=[5200,300,700,835]
stack['upperOvenNominalFootprintReferenceOnlyMm']=[5200,400,700,700]
stack['combinationAssemblyNote']='source H1410=880+530, standalone 880+580=1460; remove feet implied by drawing dimensional arithmetic only; no automatic model mounting or approval'
carts=[{'name':'MBRC-MT18 static reference','nominalRectMm':[447.5,3750,400,420],'closedStaticReferenceRectMm':[447.5,3732,400,488],'doorEndpointBoundingStripMm':None,'sourceNominalHeightMm':1625,'source':'04187 2014.11 nominal400x420x1625, +18/+50 interpreted projection; actual caster swivel/load unknown'},{'name':'MBRC-MT18 static reference','nominalRectMm':[447.5,4450,400,420],'closedStaticReferenceRectMm':[447.5,4432,400,488],'doorEndpointBoundingStripMm':None,'sourceNominalHeightMm':1625,'source':'same independent model; no actual assignment/quantity'}]
def check(rect,current):
 return {'otherRetainedFloorPositiveOverlapMm2':{k:v for k,b in current.items() if(v:=area(rect,b))>0},'sourceRoutePositiveOverlapMm2':{k:v for k,o in routes.items() if(v:=area(rect,o['rectMm']))>0},'sourceWallPositiveOverlapMm2':{k:v for k,b in walls.items() if(v:=area(rect,b))>0},'withinSourceFootprint':rect[0]>=0 and rect[1]>=0 and rect[0]+rect[2]<=9600 and rect[1]+rect[3]<=12800}
def build(id,stations):
 rows=[]
 for k,s in enumerate(stations):
  item=dict(s);closed=s['closedStaticReferenceRectMm'];rest={str(m):o['closedStaticReferenceRectMm'] for m,o in enumerate(stations) if m!=k}
  item['closedCheck']=check(closed,other);item['closedVsOtherReferenceStationsOverlapMm2']={k:v for k,b in rest.items() if(v:=area(closed,b))>0}
  if s['doorEndpointBoundingStripMm']:
   dr=s['doorEndpointBoundingStripMm'];item['doorEndpointCheck']=check(dr,other);item['doorEndpointVsOtherReferenceStationsOverlapMm2']={k:v for k,b in rest.items() if(v:=area(dr,b))>0};item['marginFromEndpointToKitchenCrossMm']=D(1800)-dr[1]-dr[3];item['doorEndpointBeyondOriginalOvenGapMm']=max(D(0),D(dr[1]+dr[3]-1500)) if 'MBCO' in s['name'] else None
  rows.append(item)
 return {'id':id,'sourceReferenceOnly':True,'unchangedOtherFloorFixtureCount':len(other),'hypotheticalRemovedSourceIds':remove,'stations':rows,'retainedSourceRouteCount':len(routes),'sourceWallsCount':len(walls),'noNativeMutation':True,'supportHeatConnectionOperation':None}
scenarios=[build('A-separated-M-series-400x300',[proofer,oven,*carts]),build('B-compact-source-combination-400x300',[stack,*carts])]
for s in scenarios:
 for v in s['stations']:
  assert all(not v['closedCheck'][k] for k in ['otherRetainedFloorPositiveOverlapMm2','sourceRoutePositiveOverlapMm2','sourceWallPositiveOverlapMm2']) and not v['closedVsOtherReferenceStationsOverlapMm2']
  if 'doorEndpointCheck' in v:assert all(not v['doorEndpointCheck'][k] for k in ['otherRetainedFloorPositiveOverlapMm2','sourceRoutePositiveOverlapMm2','sourceWallPositiveOverlapMm2']) and not v['doorEndpointVsOtherReferenceStationsOverlapMm2']
with zipfile.ZipFile(p/'mbkh5me-raw.zip') as z:mbkh=json.loads(z.read('raw/raw-receipt.json'))
m={'terminal':'MUGI_PRODUCTION_WORKFLOW_NATIVE30_EXACT_LINKS_SOURCE_ALTERNATIVE_ONLY','sourceNativeSha256':sha(native),'sourcePlanSha256':sha(plan),'sourceRawGeometryProofSha256':sha(raw),'sourceRawGLBSha256':r['sourceGLBB'],'nativeFixtureCount':30,'linkedNativeMetadataCount':30,'historicExactOldRawFixtureCount':29,'scaleRawHostCaution':'new scale source triangle proof, host rays 9 at FL850; explicit raw host ID absent, no installation','nativeRenderAdmission':False,'inventory':inventory,'sourceFiveHistoricalGaps':q['gaps'],'noNativePlanningReference':j['project'].get('planningReference') is None,'classification':{
 'presentLinked':['existing mixer AS25C, proofer MBKH-4E, 2 MBRC-620, fridge, blast chiller, racks/worktables/sink, scale; no missing native linkage evidence'],
 'unplacedGeneratedUnregistered':['MBCO-4ME revision and previous MBCO-4E/5E source candidates; MBKH-5ME raw; MBRC-MT18 new; SPF-120 hood generated reference but exact mount/FL/flow undecided'],
 'sourceOnlyMissingOrUnresolved':['MBK-4M dedicated stand source dimensions; exact archive/preset absent from bounded tree scan, but cannot assert global no model','water softening/connection/bake temperature/heat/exhaust site constraints, tray geometry food stock/handling destination; asset count not enough'],
 'notCurrentNativeMissingModel':['FS315 packaging generated but unregistered and actual workflow/host bag width undecided; support not solved by a renderer link; current retail shelves, checkout etc have native links'],
 'nativeOvenFixtureCount':0,'nativeHoodFixtureCount':0,'nativeStandFixtureCount':0},
 'sourceTrayFamilies':{'currentProofer':'MBKH-4E 450x350 / 八取り10', 'currentCarts':'MBRC-620 600x400 / 六取り20 each, no inferred compatibility with current proofer','AandB':'MBCO-4ME 400x300 4; MBKH-5ME 400x300×16 at 8 levels (also 400x600×8 / six-tori), MT18 400x300 18×2 (not necessary quantity)', 'alternativeKeepCurrentProofer':'MBCO-4E 450x350 or 八取り4, MBRC-820 450x350/八取り20 source candidate; existing 4E reservation prior comparison already HOLD; no new tray solution certified','blastChiller':'FRBC121EB tray compatibility not verified; do not claim end-to-end workflow'},
 'sourceReferences':{
 'catalogMSeries':'https://maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_090/',
 'catalogSystemCombination':'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=30 (printed p29, source image explicitly reviewed)',
 'ovenDrawing':'https://www.epoch88.com/wp-content/item_spec/MBCO-4ME(L).pdf 06928 2017.2 standard',
 'prooferDrawing':'https://www.epoch88.com/wp-content/item_spec/MBKH-5ME(L).pdf 06938 2017.2 standard, 35 handle / 525 door / FL150 / pitch65 / foot590x651',
 'cartDrawing':'https://www.epoch88.com/wp-content/item_spec/MBRC-MT18.pdf 04187 2014.11',
 'cartCatalog':'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=32',
 'oldProofer':'https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_070/',
 'old4E':'https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_050/'},
 'sourceQtyElectricityCautions':{'oven':'70kg, 200V single-phase3.1kW/20A; 15A supply/20A drain; softener required', 'proofer':'95kg, 200V single-phase0.45kW; maker web 5A vs 06938 drawing15A unresolved; 15A supply/25A drain+ hose; no circuit or combined breaker claim','cart':'50kg each source listed, actual loading and product capacity unknown','sourceCombinedBodyMassArithmetic':'70+95=165kg before tray/water; no structural/load capacity verified','sourceHood':'no real mount/fire/utility data; no ordinary fixture generated by this plan'},
 'archiveReferences':{'MBCO4MERevisedRawGit':'290f7a935767789aee39e8132ecaf83681dc2a15','MBCO4MEActualVisualGit':'0631b74eb0c5b3810676a3d3808b004e6594d433','MT18RawStudioGit':'4fddc04dcc111e16b0f482e0d024339ecebab571','MBKH5MERawArchiveSha256':sha(p/'mbkh5me-raw.zip'),'MBKH5MERawTerminal':mbkh['terminal'],'MBKH5MERawLod':[{'lod':x['lod'],'triangles':x['triangles'],'bbox':x['bbox']} for x in mbkh['records']],'priorOvenReference4E':'original prior source plan alternate preserved, not copied or replaced'},
 'originalOvenReservationMm':oven_gap[4],'sourceRoutes':routes,'scenarios':scenarios,'interpretation':'A independent stations preferred for study because separate front work positions; source tray family coherence only. B space-efficient alternative, no concurrent workload/heat/stacking approval; both source geometry illustrative, closed projections and door endpoint strips are separate. Neither establishes actual door sweep, aisle, installation or user-selected quantities. No native/registry/estimate/fulfilment changes.'}
print(json.dumps(m,ensure_ascii=False,indent=2,default=lambda v:float(v) if isinstance(v,D) else str(v)))
