"""Read-only current East34 and historical café sample gap classification. No source mutation."""
import pathlib,json,csv,hashlib,re
P=pathlib.Path;p=P('/tmp/rt63pte1-ref');repo=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored')
def H(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
native=P('/tmp/cafe-asset-lane/east34.floorplan.json');original=repo/'assets/samples/fictional-projects/cafe-original.floorplan.json';ledger=repo/'assets/catalog/asset-ledger.csv';back=repo/'assets/catalog/business-asset-backlog.csv';gap=repo/'assets/catalog/business-gap-matrix.csv'
pins={native:'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',original:'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7',ledger:'000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369',back:'06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0',gap:'2c1d1ac8b4f02e540da2fb93e0606a1d6b48861a29d8da0355179b529440a8cf'}
assert all(H(x)==h for x,h in pins.items())
j=json.loads(native.read_text());o=json.loads(original.read_text());a=list(csv.DictReader(ledger.open()));b=list(csv.DictReader(back.open()));g=list(csv.DictReader(gap.open()))
assert len(j['fixtures'])==34 and len(j['assets'])==14 and len(o['fixtures'])==30 and len(a)==157 and len(b)==64
assert not any(re.search(r'RT[-_ ]?63PTE1',str(x),re.I)for x in a+b)
types={t['id']:t for t in j['fixtureTypes']};assets={t['id'] for t in j['assets']}
items=[]
for f in j['fixtures']:
 t=types[f['fixtureTypeId']];aid=t.get('assetModelId');assert aid in assets
 r=[round(f[k]*1000,3)for k in ['x','y','width','depth']];rot=f.get('rotation',0)
 items.append(dict(id=f['id'],model=t.get('model'),preset=f.get('assetPresetId'),assetModelId=aid,placement=f.get('placementMode','floor'),rectMm=r,rotation=rot))
def book(k):return next(x for x in b if x['backlog_id']==k)
historical=[x for x in g if x['scene_id']=='cafe-compact'];assert {x['gap_key']for x in historical}=={'counter','pastry','milk','filtration','m26','mod2'}
rows=[x for x in items if x['placement']=='floor'];wash=next(x for x in rows if x['model']=='BSHD-064H');cold=next(x for x in rows if x['model']=='RT-120MNCG-ML')
assert wash['rectMm']==[3400.0,250.0,600.0,450.0] and cold['rectMm']==[4750.0,250.0,1200.0,626.0]
def overlap(a,b):
 x,y,w,d=a;X,Y,W,D=b;return max(0,min(x+w,X+W)-max(x,X))*max(0,min(y+d,Y+D)-max(y,Y))
nom=[4060,250,630,450];closed=[4060,250,630,465];doorRightProjected=[4690,700,188,401]
closedOverlaps={x['id']:overlap(closed,x['rectMm'])for x in rows if overlap(closed,x['rectMm'])>0}
assert not closedOverlaps
rightRefOverlap=overlap(doorRightProjected,cold['rectMm']);assert rightRefOverlap==22528
out={'terminal':'EAST34_NATIVE_LINKED_CAFE_COMPACT_REQUIREMENT_AND_RT63_SOURCE_REFERENCE_ONLY','sourceHashes':{str(x.name):H(x)for x in pins},'nativeCounts':{'East34Fixtures':34,'nativeLinked':len(items),'nativeAssetObjects':14,'originalFixtureCount':30,'ledgerRows':157,'backlogRows':64},'nativeDoesNotHavePlanningReference':not 'planningReference'in j,'nativeNotesExplicitlyUnfulfilled':j['project']['notes'],'historicalGapMatrixCafeCompact':historical,'currentNativeRows':items,'classification':[{'source':'BL005/006 counter','class':'registered globally, BL005 exact1 current East34 placed; original four demands not fulfilled','candidateModels':[book('BL-005')['candidate_model'],book('BL-006')['candidate_model']]},{'source':'BL010/014 milk','class':'globally integrated source candidates RTS90STD/RT150MNCJ; East34 existing RT120MNCG-ML linked not proof milk function/volume','modelCandidates':[book('BL-010')['candidate_model'],book('BL-014')['candidate_model']]},{'source':'BL031 pastry & BL032 filtration','class':'generated unregistered; visual/physical HOLD; do not duplicate source SKU','models':[book('BL-031')['candidate_model'],book('BL-032')['candidate_model']]},{'source':'BL033/034 espresso machine/grinder','class':'current surface fixtures linked M26 and MOD2; prior reservation/support distinct; no live function/load'},{'source':'RT-63PTE1 compact refrigeration alternative','class':'new exact source-needed SKU, not a new asserted requirement or automatic replacement','reason':'compact 630x450 nominal; significantly smaller than existing RT120 and 150; actual required dairy volume/temperature not given, source 72L general refrigerated cabinet'}],
'isolatedStaticRearGapComparison':{'existingLeftWash':wash,'existingRightCold':cold,'clearGapWidthMm':750,'hypotheticalNominalRectMm':nom,'hypotheticalClosedWithHandleMm':closed,'residualEachSideMm':[60,60],'sourceGeneric10mmAllowanceSeparate':True,'positiveClosedAabbOverlapWithExistingFloor':closedOverlaps,'sourceDoorRightProjectedRectMm':doorRightProjected,'conservativeDoorRightProjectedVsColdAreaMm2':rightRefOverlap,'projectedOverlapExtentsMm':[128,176],'notActualSweepOrCollisionProof':True,'interpretation':'630 nominal fits static 750 gap arithmetically but source door-open right/forward projection overlaps adjacent cold table in conservative reference, no operational fit. No heat, vent, connection, service or support check; no placement approval.'},'nativePlacementAdmission':False,'registered':False,'priceEstimate':False,'sourceModelGenerated':False}
print(json.dumps(out,ensure_ascii=False,indent=2))
