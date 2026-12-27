import json,copy,pathlib,hashlib,math,sys,csv
ROOT=pathlib.Path(sys.argv[1]).resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
p=ROOT/'evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json'
raw=p.read_bytes();assert sha(raw)=='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'
A=json.loads(raw);assert A['version']==4 and len(A['fixtures'])==21 and len(A['assets'])==10 and len(A['zones'])==8 and len(A['walls'])==6 and len(A['openings'])==5
auditp=ROOT/'evidence/fictional-retail-tenant-convenience-20261227/static-design-audit-v2.json';audit=json.loads(auditp.read_bytes())['stores']['localmart'];assert audit['fileSha256']==sha(raw)
fids=['fx-mart-stock','fx-mart-receiving-rack'];before={f['id']:f for f in A['fixtures']if f['id']in fids}
assert len(before)==2 and [before[fids[0]][k]for k in ('x','y','width','depth','height','rotation')]==[.25,.25,1.2,.45,2.1,0] and [before[fids[1]][k]for k in ('x','y','width','depth','height','rotation')]==[1.65,.25,1.5,.6,1.85,0]
B=copy.deepcopy(A);new={fids[0]:{'x':.175,'y':.55,'rotation':90},fids[1]:{'x':1.85,'y':.625,'rotation':270}}
for f in B['fixtures']:
 if f['id']in new:f.update(new[f['id']])
rev=copy.deepcopy(B)
for f in rev['fixtures']:
 if f['id']in new:f.update({k:before[f['id']][k]for k in ('x','y','rotation')})
assert rev==A
# Exact 0.01mm grid, preserving original quarter-mm raw coordinates and 90deg centre-fixed AABBs.
def g(x):v=round(x*100000); assert abs(x*100000-v)<1e-5;return v
def mm(r):return [x/100 for x in r]
def rect(x,y,w,h):return (x,y,x+w,y+h)
def box(f):
 x,y,w,h=map(g,(f['x'],f['y'],f['width'],f['depth']))
 if f['rotation']%180==0:return (x,y,x+w,y+h)
 assert f['rotation']%180==90 and (w-h)%2==0
 return (x+(w-h)//2,y+(h-w)//2,x+(w+h)//2,y+(h+w)//2)
def overlap(a,b):return min(a[2],b[2])>max(a[0],b[0])and min(a[3],b[3])>max(a[1],b[1])
def area(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))/10000
def distance(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))/100
boxesA={f['id']:box(f)for f in A['fixtures']};boxesB={f['id']:box(f)for f in B['fixtures']};R={r['name']:rect(*map(g,r['rectM']))for r in audit['routes']}
assert {k:boxesA[k]for k in boxesA if k not in fids}=={k:boxesB[k]for k in boxesB if k not in fids}
assert mm(boxesA[fids[0]])==[250,250,1450,700] and mm(boxesA[fids[1]])==[1650,250,3150,850]
assert mm(boxesB[fids[0]])==[550,175,1000,1375] and mm(boxesB[fids[1]])==[2300,175,2900,1675]
doors={o['id']:o for o in A['openings']};walls={w['id']:w for w in A['walls']}
outer=doors['opening-mart-receiving'];inner=doors['opening-mart-stock']
assert outer['hostWallId']=='wall-mart-back' and inner['hostWallId']=='wall-mart-stock-front' 
assert [outer[k]for k in ('offset','width','height','sillHeight','operation','handing','leafCount')]==[1.65,1.1,2.2,0,'sliding','left',1] 
assert [inner[k]for k in ('offset','width','height','sillHeight','operation','handing','leafCount')]==[1.6,1.1,2.1,0,'sliding','left',1]
assert walls[outer['hostWallId']]['start']=={'x':0,'y':0}and walls[outer['hostWallId']]['end']=={'x':10.8,'y':0}
assert walls[inner['hostWallId']]['start']=={'x':0,'y':2.2}and walls[inner['hostWallId']]['end']=={'x':3.3,'y':2.2}
assert walls[outer['hostWallId']]['thickness']==.15 and walls[inner['hostWallId']]['thickness']==.12
# Whole projection between inner back wall face (Y75) and stock front wall inner face(Y2140).
projection=rect(110000,7500,110000,206500)
originalHits={k:area(r,projection)for k,r in boxesA.items()if overlap(r,projection)}
assert originalHits=={fids[0]:157500,fids[1]:330000}
assert not any(overlap(r,projection)for r in boxesB.values())
# Original simultaneous blocking segment Y250..700: direct x1100..2200 minus blocked x1100..1450 and1650..2200 ->200 reference.
assert boxesA[fids[0]][3]==70000 and boxesA[fids[1]][1]==25000
assert (boxesA[fids[1]][0]-boxesA[fids[0]][2])/100==200
# Common nominal cut interval X1100..2150, continuous narrow staff strip x1100..2100 if both doors hypothetically open.
common=rect(110000,-7500,105000,233500) # nominal through two wall slabs, not actual panel-open state
bridge=rect(110000,226000,100000,4000) # inner-wall outer face Y2260 to existing staff start Y2300
staff=R['補充スタッフ区間'];assert mm(staff)==[1100,2300,2100,7100]
fullNominalStaff=rect(110000,-7500,100000,717500)
assert not any(overlap(r,x)for r in boxesB.values()for x in (common,bridge,fullNominalStaff))
# Original structural walls in plan, clipped at nominal openings only. No door panels, rails or swept envelope inferred.
parts=[rect(0,214000,105000,12000),rect(215000,214000,115000,12000),rect(324000,0,12000,220000)]
for boxes in (boxesA,boxesB):
 assert not [(i,j)for i,a in boxes.items()for j,b in boxes.items()if i<j and overlap(a,b)]
 assert not [(i,j)for i,a in boxes.items()for j,b in R.items()if overlap(a,b)]
 assert not [(i,j)for i,a in boxes.items()for j,b in enumerate(parts)if overlap(a,b)]
 assert all(7500<=r[0]<r[2]<=1072500 and 7500<=r[1]<r[3]<=952500 for r in boxes.values())
assert not any(overlap(p,fullNominalStaff)for p in parts)
# Facing reference from authenticated source glTF+Z aligned by runtime minus-Z; rotation90 -> +X; rotation270 -> -X.
l,r=boxesB[fids[0]],boxesB[fids[1]]
assert (projection[0]-l[2])/100==100 and (r[0]-projection[2])/100==100 and (l[1]-7500)/100==100 and (r[1]-7500)/100==100
assert (r[0]-l[2])/100==1300
# Generic source fixture type front/side planning values are NOT installation conditions. Check positive-front strips individually, overlap between strips remains.
types={t['id']:t for t in A['fixtureTypes']}
assert all(types[before[k]['fixtureTypeId']]['frontClearance']==.9 and types[before[k]['fixtureTypeId']]['sideClearance']==.1 for k in fids)
frontL=rect(l[2],l[1],90000,l[3]-l[1]);frontR=rect(r[0]-90000,r[1],90000,r[3]-r[1])
assert not overlap(frontL,r)and not overlap(frontR,l)
assert area(frontL,frontR)==600000 and overlap(frontL,fullNominalStaff)and overlap(frontR,fullNominalStaff)
assetids={x['id']:x for x in A['assets']};ledgerp=ROOT/'assets/catalog/asset-ledger.csv';ledger={r['preset_id']:r for r in csv.DictReader(ledgerp.open())}
assetproof=[]
for k in fids:
 t=types[before[k]['fixtureTypeId']];a=assetids[t['assetModelId']]
 pre=before[k]['assetPresetId'];assert pre in ledger
 modelp=next(ROOT.glob('src/assets/builtin/'+('okamura-63y6am-za75-v0.1.2-near.glb' if k==fids[0] else 'tanico-tre-pr-150-v0.1.0-near.glb')))
 gb=modelp.read_bytes();assert len(gb)==a['byteLength'] and sha(gb).startswith(a['id'].split('-')[-1])
 assetproof.append({'fixtureId':k,'preset':pre,'assetId':a['id'],'glbPath':str(modelp.relative_to(ROOT)),'glbSHA256':sha(gb),'glbBytes':len(gb),'ledgerModelRevision':ledger[pre]['model_revision'],'manufacturerReference':ledger[pre]['preset_source_url'],'nominalMm':[int(ledger[pre]['preset_width_mm']),int(ledger[pre]['preset_depth_mm']),int(ledger[pre]['preset_height_mm'])]})
candidate=(json.dumps(B,ensure_ascii=False,indent=2)+'\n').encode()
proof={'status':'PASS_STATIC_DIRECT_RECEIVING_PROJECTION_ONLY','original':{'source':str(p.relative_to(ROOT)),'sha256':sha(raw),'bytes':len(raw),'routeAudit':str(auditp.relative_to(ROOT)),'routeAuditSHA256':sha(auditp.read_bytes()),'ledgerSHA256':sha(ledgerp.read_bytes())},'candidate':{'sha256':sha(candidate),'bytes':len(candidate),'changedFixtures':[{'id':k,'before':{x:before[k][x]for x in ('x','y','rotation')},'after':new[k]}for k in fids],'reverseExactOriginalObject':True,'allOtherFieldsExact':True,'fixtureCount':21,'assetCount':10,'noNewModelOrStock':True,'independentFromMRSAndFOS':True},'geometry':{'AclosedMm':{k:mm(boxesA[k])for k in fids},'BclosedMm':{k:mm(boxesB[k])for k in fids},'outerDoorNominalCutXmm':[1100,2200],'outerDoorNominalH_mm':2200,'innerDoorNominalCutXmm':[1050,2150],'innerDoorNominalH_mm':2100,'bothSillFL_mm':0,'commonNominalXmm':[1100,2150],'commonNominalWidthMm':1050,'receivingProjectionMm':mm(projection),'AProjectionOverlapsMm2':originalHits,'AProjectionOverlapTotalMm2':sum(originalHits.values()),'AConcurrentBlockedYmm':[250,700],'AConcurrentGeometricGapMm':200,'BProjectionOverlapCount':0,'BContinuousNominalStaffStripMm':mm(fullNominalStaff),'BBridgeMm':mm(bridge),'BCommonNominalStripMm':mm(common),'BExistingStaffWidthMm':1000,'BClosedFacingGapMm':1300,'BFrontDirections':{fids[0]:'+X',fids[1]:'-X'},'BChosenGeometricMarginsMm':{'outerProjectionLeft':100,'outerProjectionRight':100,'backInnerWallToStock':100,'backInnerWallToRack':100},'BInnerSideWallToRackRearMm':(324000-r[2])/100,'BStockRearToExteriorInnerWallMm':(l[0]-7500)/100,'BFrontClearancePlanningMm':900,'BTypeSideClearanceGenericMm':100,'BBackWallSideGapShortfallRelativeToGenericMm':0,'BFrontPlanningOverlapWidthMm':500,'BFrontPlanningOverlapAreaMm2':600000,'BFrontPlanningStripsMm':[mm(frontL),mm(frontR)],'BFrontStripsBothIntersectReceivingStrip':True,'allExistingRoutesMm':{k:mm(r)for k,r in R.items()},'A_BFixturePairOverlap':[0,0],'A_BExistingRouteOverlap':[0,0],'A_BStaticWallOverlap':[0,0],'BClosedBoxContained':True,'scope':'Nominal wall cuts and static boxes only, assume doors open for conceptual path. Not actual clear width, open/closed leaf motion, personnel/stock faces, access/turning, safety or installation. Original route rectangles unchanged.'},'assets':assetproof,'planningDecision':'Minimal two-fixture relocation. Fixed opposite rotations first, then nearest per-axis desired centre with explicit 100mm planning margin to outer projection/back-wall inner face, selected after reviewing source type sideClearance100 (generic, not construction criterion). Initial 50mm alternative retained only as design history. Simultaneous shelf access, receipt and through-traffic unverified; neither generic 900 front strip overlaps opposing closed fixture, but the strips overlap each other and proposed receiving corridor. This is only a direct static projection candidate.','notAssessed':['actual door panel open position/rail/handle/pocket/stop and usable clear width, loaded boxes/roll cages/cart outer envelope, turning/passability and height, level difference/threshold, stock protrusion, load or anchoring, fire/egress/operation, staff schedule, real-site and current browser CAD/GLB.']}
print(json.dumps({'candidate':candidate.decode(),'proof':proof},ensure_ascii=False))
