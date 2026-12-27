import json,zipfile,copy,hashlib,pathlib,math,csv,sys,collections
ROOT=pathlib.Path(sys.argv[1]).resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
p=ROOT/'evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json'
raw=p.read_bytes();assert sha(raw)=='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'
d=json.loads(raw); assert d['version']==4 and len(d['fixtures'])==21 and len(d['assets'])==10 and len(d['zones'])==8 and len(d['walls'])==6 and len(d['openings'])==5 and not d.get('obstacles')
audit=json.loads((ROOT/'evidence/fictional-retail-tenant-convenience-20261227/static-design-audit-v2.json').read_bytes())['stores']['localmart']
assert audit['fileSha256']==sha(raw)
ledger_path=ROOT/'assets/catalog/asset-ledger.csv'; backlog_path=ROOT/'assets/catalog/business-asset-backlog.csv'
ledger=list(csv.DictReader(ledger_path.open()));backlog=list(csv.DictReader(backlog_path.open()))
assert len(ledger)==157 and len(backlog)==64
ld={r['preset_id']:r for r in ledger};bd={r['backlog_id']:r for r in backlog}
freq=collections.Counter(f['assetPresetId']for f in d['fixtures']);assert len(freq)==10 and all(k in ld for k in freq)
zpath=ROOT/'evidence/aaa-20261224-1820/fos-raw-isolated-glb.zip';src=zipfile.ZipFile(zpath).read('scene.json');assert sha(src)=='b717615bd2cd48db5547572f297fa2479ae46a536c99c91df0297c26b8be90c0'
fdoc=json.loads(src);f0,t0,a0=fdoc['fixtures'][0],fdoc['fixtureTypes'][0],fdoc['assets'][0]
assert f0['assetPresetId']=='rakudana-fos-900-470-1500-single-2shelf'and t0['assetModelId']==a0['id']and f0['fixtureTypeId']==t0['id']
assert [f0[k]for k in ('width','depth','height','rotation')]==[.9,.47,1.5,0]and f0['placementMode']=='floor' and 'unitCostYen'not in f0 and 'unitCostYen'not in t0
gpath=ROOT/'src/assets/builtin/rakudana-fos-900-470-1500-single-2shelf-v0.1.2-near.glb';gbytes=gpath.read_bytes();assert len(gbytes)==a0['byteLength']and sha(gbytes).startswith('4172d5fa776c')
pilot=ROOT/'assets/pilots/rakudana-fos-900-470-1500-single-2shelf-v0.1.2-candidate.zip'
facts=json.loads(zipfile.ZipFile(pilot).read('source-facts.json'))
assert facts['nominalOuterMm']==[900,470,1500]and facts['dimensionDiagramUpperShelfMm']==[875,360]and facts['dimensionDiagramBaseStageMm']==[880,410]
b=copy.deepcopy(d)
moved=[]
for f in b['fixtures']:
 if f['id']in ['fx-mart-gondola1-1','fx-mart-gondola1-2','fx-mart-gondola1-3']:
  old=f['y'];f['y']=round(old+.15,3);moved.append({'id':f['id'],'beforeYmm':round(old*1000),'afterYmm':round(f['y']*1000)})
assert len(moved)==3
f=copy.deepcopy(f0);t=copy.deepcopy(t0);asset=copy.deepcopy(a0)
f.update(id='fx-mart-fos-end-display-hyp',fixtureTypeId='type-mart-fos-end-display-hyp',x=3.188,y=2.6)
t['id']=f['fixtureTypeId']
# Current native type schema does not retain the archived type placementMode; fixture itself remains floor.
assert t.pop('placementMode')=='floor' and f['placementMode']=='floor'
assert f['id']not in [x['id']for x in b['fixtures']]and t['id']not in [x['id']for x in b['fixtureTypes']]and asset['id']not in [x['id']for x in b['assets']]
b['fixtures'].append(f);b['fixtureTypes'].append(t);b['assets'].append(asset)
rev=copy.deepcopy(b);rev['fixtures'].pop();rev['fixtureTypes'].pop();rev['assets'].pop()
for m in moved:next(x for x in rev['fixtures']if x['id']==m['id'])['y']=m['beforeYmm']/1000
assert rev==d
# Exact 0.01mm grid AABB from authored source quarter-mm coordinates; integer hundredths.
def grid(m):x=round(m*100000);assert abs(m*100000-x)<1e-5;return x
def bbox(f):
 x,y,w,h=map(grid,(f['x'],f['y'],f['width'],f['depth']))
 if f['rotation']%180==0:return (x,y,x+w,y+h)
 assert f['rotation']%180==90 and (w-h)%2==0
 return (x+(w-h)//2,y+(h-w)//2,x+(w+h)//2,y+(h+w)//2)
def rect(x,y,w,h):return (x,y,x+w,y+h)
def intersects(a,b):return min(a[2],b[2])>max(a[0],b[0]) and min(a[3],b[3])>max(a[1],b[1])
def dist(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))/100
def mm(r):return [x/100 for x in r]
routes={r['name']:rect(*map(grid,r['rectM']))for r in audit['routes']}
A={f['id']:bbox(f)for f in d['fixtures']};B={f['id']:bbox(f)for f in b['fixtures']}
for name,boxes in [('A',A),('B',B)]:
 assert not [(i,j)for i,a in boxes.items()for j,c in boxes.items()if i<j and intersects(a,c)]
 assert not [(i,j)for i,a in boxes.items()for j,c in routes.items()if intersects(a,c)]
 assert all(7500<=r[0]<r[2]<=1072500 and 7500<=r[1]<r[3]<=952500 for r in boxes.values())
 # Interior authored walls: stock-front except doorway, stock-side. Closed AABB, not door operation.
 # Opening stock front offset1.6 W1.1 -> x1050..2150; wall base y2200 width120.
 parts=[rect(0,214000,105000,12000),rect(215000,214000,115000,12000),rect(324000,0,12000,220000)]
 assert not [(i,j)for i,a in boxes.items()for j,c in enumerate(parts)if intersects(a,c)]
fo=B[f['id']];row0='fx-mart-gondola1-1';row2='fx-mart-gondola1-3'
cold=routes['冷蔵陳列前'];cross=routes['前方クロス動線']
oldBand=(A[row0][1]-cold[3])/100;newBand=(B[row0][1]-cold[3])/100
assert oldBand==500 and newBand==650 and newBand-470==180
assert (fo[1]-cold[3])/100==100 and (B[row0][1]-fo[3])/100==80 and (cross[1]-B[row2][3])/100==74
assert (cross[1]-A[row2][3])/100==224
assert (fo[2]-fo[0])/100==900 and (B[row0][2]-B[row0][0])/100==876
# Source-installed envelope comparison for cold units: closed actual, operation/installation not inferred.
mrs=A['fx-mart-freezer'];innerWall=1072500;openExtra=(1262-743.5)*100
assert mm(mrs)==[9450,5800,10193.5,6402]
frontGap=(innerWall-mrs[2])/100;assert frontGap==531.5
conditionalResidual=frontGap-openExtra/100;assert conditionalResidual==13
candidate=(json.dumps(b,ensure_ascii=False,indent=2)+'\n').encode()
roles={k:{'count':n,'model':ld[k]['preset_model'],'dimsMm':[ld[k]['preset_width_mm'],ld[k]['preset_depth_mm'],ld[k]['preset_height_mm']],'revision':ld[k]['model_revision'],'modelEvidence':ld[k]['app_and_export_evidence'],'visualStatus':ld[k]['viewport_quality']}for k,n in sorted(freq.items())}
ids=['BL-003','BL-004','BL-008','BL-009','BL-027','BL-040','BL-047','BL-048','BL-049','BL-054','BL-055','BL-062']
proof={'status':'PASS_INDEPENDENT_CLOSED_AABB_SOURCE_ONLY','source':{'path':str(p.relative_to(ROOT)),'sha256':sha(raw),'bytes':len(raw),'ledgerRows':len(ledger),'backlogRows':len(backlog),'ledgerSHA256':sha(ledger_path.read_bytes()),'backlogSHA256':sha(backlog_path.read_bytes()),'note':'64 current ledger rows include child SKUs; 57 historical issues not directly comparable.'},'assetFOS':{'archivedNative':str(zpath.relative_to(ROOT))+'!/scene.json','nativeSHA256':sha(src),'GLBPath':str(gpath.relative_to(ROOT)),'GLBSHA256':sha(gbytes),'bytes':len(gbytes),'revision':'0.1.2','officialListing':'https://rakudana.com/products/h1500-w900-d330mm','observedListingPriceTaxInclYen':15500,'priceScope':'manufacturer display only; freight/variant availability/estimate not assessed; no unitCostYen written','physicalLevels':'base 880×410 plus upper 875×360×2 per archived source facts, gross horizontal reference total 990800mm²; actual permissible product footprint/load not assessed.','sourceAdvertisedLoadKgPerStage':60,'loadScope':'merchant statement only; no actual app/structure/load capability or installation verified','front':'authenticated glTF +Z -> source ThreePreview local -Z -> plan -Y at rotation0'},'candidate':{'sha256':sha(candidate),'bytes':len(candidate),'movedOnly':moved,'addedFixture':f['id'],'addedType':t['id'],'addedExistingAsset':asset['id'],'reverseExactOriginalObject':True,'originalRows21Candidate22':True,'originalAssets10Candidate11':True,'newModelCount':0,'productObjectsAdded':0,'priceNotWritten':True,'nonTargetSourceFieldsExact':True},'currentNativeRoster':roles,'coldAndMerchBacklog':{i:{k:bd[i][k]for k in ['family','candidate_model','model_status','integration_status','source_scope_status']}for i in ids},'geometry':{'originalBandDepthMm':oldBand,'candidateBandDepthMm':newBand,'stockDepthMm':470,'originalBandResidualMm':30,'candidateBandResidualMm':180,'candidateFOSBoxMm':mm(fo),'frontColdRouteMarginMm':100,'rearBoardMarginMm':80,'frontCrossRouteMarginBeforeMm':224,'frontCrossRouteMarginAfterMm':74,'stockWidthDiffBoardEndMm':24,'allOldRouteRectsMm':{k:mm(v)for k,v in routes.items()},'originalAndCandidateFixturePairOverlapCount':0,'originalAndCandidateFixtureRouteOverlapCount':0,'interiorWallOverlapCount':0,'closedFixtureAabbInnerWallContainment':True,'candidateFOSNearestOtherFixtureDistanceMm':round(min(dist(fo,r)for k,r in B.items()if k!=f['id']),3),'scope':'Closed occupied boxes and old route rectangles only; cannot certify moving trolley, cooling flow, cleaning, hinge/assembly, stock, actual customer or delivery.'},'coldPriority':{'coldFixtureCount':8,'SAR350Count':6,'SAR350ClosedNominalRowSpanMm':5440,'SAR350InterUnitGapMm':20,'SAR350ShelvesVisible3Each':18,'mRSClosedBoxMm':mm(mrs),'mRSFrontDirection':'plan +X (right wall) at rot90','innerWallXmm':10725,'closedFrontGapMm':frontGap,'conditionalOpenD1262MinusClosedD743_5Mm':518.5,'conditionalResidualSameRearDatumMm':conditionalResidual,'lateral227Mm':'official open state reference only, not a sweep; same rear datum and hinge details unknown','sourceUncertainties':['electrical circuit capacity, exact ventilation/heat clearances, delivery opening and route, operating temperatures, product capacities, hygiene, support and actual door sweep']},'notFulfilled':['BL-027/047/048/049 component compatibility, existing board quantities, product inventory, shelf support/attachment/installation','BL-008 and BL-009 chilled merchandising and distinct product demand','BL-040/054/055 frozen operational or nominal demand','BL-062 deli display existing separate HOLD','checkout/other original requirements']}
print(json.dumps({'candidate':candidate.decode(),'proof':proof},ensure_ascii=False))
