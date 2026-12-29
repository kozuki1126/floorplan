"""Read-only source envelope audit: MUGI current archived30 native and exact original routes.
MBRC-MT18 static projection reference from drawing, no adoption. MBCO-4ME and SC45 notes
are documentary source comparisons, not model regeneration."""
import json,hashlib,pathlib,sys
from decimal import Decimal as D
p=pathlib.Path(sys.argv[1]);plans=pathlib.Path(sys.argv[2]);ovenraw=pathlib.Path(sys.argv[3])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text(),parse_float=D)
j=load(p/'mugi-current30.floorplan.json');q=load(plans)['plans']['bakery'];f=j['fixtures']
assert len(f)==30
def mm(v):return D(str(v))*1000
def rect(f):
 x,y,w,d=[mm(f[k]) for k in ['x','y','width','depth']];r=f['rotation'];assert r in [0,90,180,270]
 if r%180:return [x+w/2-d/2,y+d/2-w/2,d,w]
 return [x,y,w,d]
def overlap(a,b):
 return max(D(0),min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(D(0),min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
old=[v for v in f if v.get('model')=='MBRC-620'];assert len(old)==2 and all(v['rotation']==0 for v in old)
others={v['id']:rect(v) for v in f if v not in old and v['placementMode']=='floor'}
routes={row[0]:row[2] for row in q['routes']}
walls={}
for w in j['walls']:
 x,y=mm(w['start']['x']),mm(w['start']['y']);xx,yy=mm(w['end']['x']),mm(w['end']['y']);t=mm(w['thickness'])
 assert x==xx or y==yy; walls[w['id']]=[min(x,xx)-t/2,min(y,yy)-t/2,abs(x-xx)+t,abs(y-yy)+t]
rows=[]
for o in old:
 x,y,w,d=rect(o);cx=x+w/2;cy=y+d/2
 # Preserve nominal body center (NOT raw reference extent center);
 # nominal y ±210, fixed reference y −228/+260, source front/posterior assignment interpreted.
 candidate=[cx-200,cy-228,400,488]
 rows.append({'existingFixtureId':o['id'],'oldClosedRectMm':[x,y,w,d],'oldNominalSourceCenterMm':[cx,cy],'candidateNominalBodyRectMm':[cx-200,cy-210,400,420],'candidateStaticProjectionRectMm':candidate,'nominalResidualWDMm':[w-400,d-420],'staticReferenceResidualWDMm':[w-400,d-488],'insideOldSlot':candidate[0]>=x and candidate[1]>=y and candidate[0]+candidate[2]<=x+w and candidate[1]+candidate[3]<=y+d,'sourceOther15FloorFixtureOverlapMm2':{k:v for k,b in others.items() if(v:=overlap(candidate,b))>0},'sourceSixRouteOverlapMm2':{k:v for k,b in routes.items() if(v:=overlap(candidate,b))>0},'sourceFiveWallOverlapMm2':{k:v for k,b in walls.items() if(v:=overlap(candidate,b))>0}})
a,b=[r['candidateStaticProjectionRectMm'] for r in rows]
assert all(r['insideOldSlot'] and not any(r[k] for k in ['sourceOther15FloorFixtureOverlapMm2','sourceSixRouteOverlapMm2','sourceFiveWallOverlapMm2']) for r in rows) and overlap(a,b)==0
m={'terminal':'MBRC_MT18_STATIC_REFERENCE_ONLY_MUGI_EXISTING_CART_SLOT_COMPARISON','sourceCurrentNativeSha256':sha(p/'mugi-current30.floorplan.json'),'sourceOriginalPlanSha256':sha(plans),'fixtureCount':30,'floor17Ceiling12Surface1':'Floor rectangle analysis uses other15 floor records; ceiling/surface support, vertical and actual service still unverified','sourceModel':'MBRC-MT18','manufacturerSource':'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=32','manufacturerDrawingMirror':'https://www.epoch88.com/wp-content/item_spec/MBRC-MT18.pdf (04187 2014.11 maker title block)','sourceNominalMm':[400,420,1625],'interpretedFixedReferenceMm':[400,488,1625],'protrusionsSeparateMm':{'front':18,'rear':50,'datumInterpretation':'drawing plan visible dimensions, part assignment and actual fixed/operating maximum not guaranteed'},'sourceShelfTray':{'levels':18,'pitchMm':75,'trayMm':[400,300],'rackMassKg':50,'manufacturerPriceExTaxYen':72000,'railMaterial':'SUS430 t1.2','postMaterial':'SUS430 t1.5','handleMaterial':'SUS304 phi12','casters':'4 urethane phi100, 2 stopper source; pitch290x275'},'oldTrayIncompatibility':'MUGI existing MBRC-620 supports source 600x400/ six-tori, not same as 400x300; current MBKH-4E 450x350 also distinct; MBCO-4ME 400x300 and MBKH-5ME 400x300 source comparison only, current bake capacity still unknown','rows':rows,'betweenCurrentSlotDepthGapMm':max(D(0),rect(old[1])[1]-sum([rect(old[0])[1],rect(old[0])[3]])),'betweenCandidateStaticProjectionDepthGapMm':b[1]-(a[1]+a[3]),'selfOverlapMm2':overlap(a,b),'fitScope':'Nominal static reference inside old two slots; no replacement demanded, no support/tray/caster/turning/aisle or workflow approval; fixed projection assignment approximate. 212mm between carts is not walking/access route. No quantity/price/registry/project mutation.','sourceConflict':'Retailer MBRC-MT18 description 400x600 contradicts exact source drawing and official catalog; reject retailer tray claim. Main retailer image is explicitly MBRC-620, not exact MT18 likeness.'}
# Oven old archive and new maker original exact drawing: documentation only.
import zipfile
with zipfile.ZipFile(ovenraw) as z:ov=json.loads(z.read('actual/raw-receipt.json'))
m['mbco4meNewDrawingEvidence']={'status':'EXISTING_GENERATED_UNREGISTERED_NOMINAL_REFERENCE_DIMENSION_HOLD_DO_NOT_REGENERATE','official':'https://maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_090/','drawingMirror':'https://www.epoch88.com/wp-content/item_spec/MBCO-4ME(L).pdf','drawingId':'06928 2017.2 standard (page1), L separate page2','sourceNominalMm':[700,700,580],'frontHandleProjectionMm':75,'aboveBodyExhaustProjectionMm':120,'closedFixedReferenceEstimateMm':[700,775,700],'doorOpenReferenceFrontProjectionMm':540,'actualFullInstalledEnvelopeUnknown':True,'shelfLevels':4,'pitchMm':80,'feetCentersMm':[536,444],'ovenInsideMm':[450,330,350],'sourceTrayMm':[400,300],'oldArchiveSha256':sha(ovenraw),'oldRawRecords':[{k:x[k] for k in ['lod','triangles','projectedPreviewBoundsMm','rawRailRays']} for x in ov['records']],'priorVsDrawing':'old nominal model proxy D738 H635; drawing-based reference D775 H700, deficits37/65mm; old rail ray pitch86 vs source80. No source exact visual/fit claim, historical raw stays HOLD for real geometry; not altered.','mugiOvenReservationNominalMm':[4950,300,1200,1200],'fitArithmetic':'centred nominal 700D in 1200D, +75 front closed reference leaves 175mm front and 250 rear (orientation explicit front toward production aisle if later trial). Source 540 open front measure makes 700+540=1240 > 1200 reserved by40mm; not equal to actual sweep clearance or installed extent. In assumed +Y orientation body front y1250+540=1790 vs source kitchen route y1800 only10mm nominal margin; operational HOLD.','otherHold':'Rear flexible cords, connectors, regulator/softener, heat clearance, actual swing and support/stacking unverified. No adoption.'}
m['sc45FutureFitGuard']={'sourceOfficial':'https://heaterkiki.co.jp/foodshowcase/sc/','sourceDrawing':'https://heaterkiki.co.jp/wp/wp-content/uploads/2021/09/sc45l_3.pdf','drawingId':'R26022 / 2019.10.23','sourceManual':'https://heaterkiki.co.jp/wp/wp-content/uploads/2021/09/sc_manual.pdf (printed pp1,4; indexed PDF p1,p4)','manualActualConditions':'indoor; sturdy level support; avoid high temperature/humidity, strong HVAC air, nearby heat-producing or freezing equipment; cords protected; no stacking','nominalDepthMm':456,'nominalTopDepthExampleMm':450,'depthDeficitMm':6,'doorOpeningMm':496,'doorOpeningDimension':'vertical opening height, not horizontal plan sweep','drawingRear32Mm':'dimension in plan drawing, not an access or clearance requirement','qualification':'closed chassis distinct from usable top support and allowable protrusion/feet, rear double swinging doors plus handle/cord; heat/airflow restrictions and sturdy level supporting surface need separate manufacturer/manual verification and site conditions; no operation or automatic fit/registry inference. Existing SC45 V3 geometry retained.'}
print(json.dumps(m,ensure_ascii=False,indent=2,default=lambda x:float(x) if isinstance(x,D) else str(x)))
