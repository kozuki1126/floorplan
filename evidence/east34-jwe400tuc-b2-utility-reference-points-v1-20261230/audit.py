import pathlib,hashlib,json,math,copy
P=pathlib.Path; SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
sha=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
original=P('/tmp/cafe-asset-lane/east34.floorplan.json');OSHA='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
b2=P('/tmp/jwe400-east34-b1-native-worker-actual-v1/output/east34-B-native.json');BSHA='ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d'
saved=P('/tmp/jwe400-east34-b2-native-report-v1/east34-rt120-jwe400-orientation-v2.floorplan.json')
assert sha(original)==OSHA and sha(b2)==sha(saved)==BSHA and b2.read_bytes()==saved.read_bytes()
A=json.loads(original.read_bytes());B=json.loads(b2.read_bytes());assert len(A['fixtures'])==len(B['fixtures'])==34 and len(B['fixtureTypes'])==32
dish='fixture-fictional-cafe-morning-light-dish';rt='fixture-fictional-cafe-morning-light-cold-table-reference'
inv=copy.deepcopy(A)
for q in inv['fixtures']:
 if q['id'] in (dish,rt):assert q['rotation']==0;q['rotation']=180
assert inv==B
fa,=[q for q in A['fixtures'] if q['id']==dish];fb,=[q for q in B['fixtures'] if q['id']==dish]
assert (fa['rotation'],fb['rotation'],fa['model'],fa['sourceUrl'],fa['placementMode'])==(0,180,'JWE-400TUC','https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF','floor')
mm=lambda v:round(v*1000)
assert [mm(fa[k]) for k in ('x','y','width','depth','height')]==[2650,250,600,600,800]
typ,=[t for t in B['fixtureTypes'] if t['id']==fb['fixtureTypeId']];a,=[x for x in B['assets'] if x['id']==typ['assetModelId']]
assert a['storageKey']=='builtin:hoshizaki-jwe400tuc-0.1.2-near-0a858b39a2e2'
assert all(t['utilities']==[] for t in B['fixtureTypes']) and all(t['utilities']==[] for t in A['fixtureTypes'])
assert not any(any(s in k.lower() for s in ('util','connect','pipe','water','drain')) for f in B['fixtures'] for k in f)
assert not any('util' in k.lower() or 'pipe' in k.lower() for k in B)
typSrc=SRC/'types.ts';assert sha(typSrc)=='5cf60daaa63e0397cf852f844057a41d8df94afa6eefa5f13665ffad76022d60'
text=typSrc.read_text();assert "export type UtilityKind = 'power' | 'water' | 'drain' | 'gas' | 'exhaust' | 'refrigerant' | 'data'" in text and 'utilities: UtilityRequirement[]' in text
gap,=[g for g in B['project']['planningReference']['gaps'] if g['key']=='filtration'];assert gap['backlogIds']==['BL-032'] and gap['state']=='unplaced-reference' and 'rectMm' not in gap
# D33654 visually read printed dimensions only, never pixel-scaled. Top drawing faces bottom.
# A,B callout center crosses lie 469 mm from rear at page top. X dims measured from right edge.
source=[{'id':'A','kind':'water','meaning':'hot_water_inlet','drawingRightOffsetMm':135,'drawingRearOffsetMm':469,'manufacturerConnectionReference':'G1/2; 45-degree indexable; designated connection to water heater','localZmm':None},
        {'id':'B','kind':'drain','meaning':'drain_outlet','drawingRightOffsetMm':457,'drawingRearOffsetMm':469,'manufacturerConnectionReference':'drain hose phi38.5 x phi28; external L1500 noted, drain elbow supplied','localZmm':None}]
# Normalize face-to-front convention: fixture 0 faces -Y; page drawing is opposite, rotate both coordinates 180.
# B leader arrow is at printed 457 center cross, not nearby separate 510 body drain/K-K detail.
def points(f,req):
 x,y,w,d=map(mm,(f['x'],f['y'],f['width'],f['depth']));local0=(req['drawingRightOffsetMm'],d-req['drawingRearOffsetMm'])
 assert f['rotation'] in (0,180)
 pos=local0 if f['rotation']==0 else (w-local0[0],d-local0[1])
 return local0,(x+pos[0],y+pos[1])
def rect(f):return tuple(mm(f[k]) for k in ('x','y','width','depth'))
sinks={}
for m in ('BS2-126N','BSHD-064H'):
 q,=[f for f in B['fixtures'] if f.get('model')==m];t,=[t for t in B['fixtureTypes'] if t['id']==q['fixtureTypeId']];assert q['rotation']==0 and t['utilities']==[]
 sinks[m]={'fixtureId':q['id'],'closedBoxMm':rect(q),'utilityRequirementCount':0,'actualConnectorOrConnectionUnknown':True}
assert tuple(sinks['BS2-126N']['closedBoxMm'])==(1300,250,1200,600) and tuple(sinks['BSHD-064H']['closedBoxMm'])==(3400,250,600,450)
def wallbox(w):
 x,y=map(mm,(w['start']['x'],w['start']['y']));xx,yy=map(mm,(w['end']['x'],w['end']['y']));t=mm(w['thickness'])/2
 assert (x==xx)!=(y==yy)
 return min(x,xx)-t,min(y,yy)-t,abs(xx-x)+2*t,abs(yy-y)+2*t
walls={w['id']:wallbox(w) for w in B['walls']};assert len(walls)==3
def nearest(p,b):
 x,y,w,d=b;nx=min(max(p[0],x),x+w);ny=min(max(p[1],y),y+d)
 return {'nearestBoxPointMm':[nx,ny],'planAabbDistanceMm':round(math.hypot(p[0]-nx,p[1]-ny),3)}
rows=[]
for req in source:
 l,pa=points(fa,req);l2,pb=points(fb,req);assert l==l2 and (pa[0]+pb[0],pa[1]+pb[1])==(5900,1100)
 arms=[]
 for name,p in [('historical_A',pa),('actual_B2',pb)]:
  sinkDistances=[{'model':m,**nearest(p,d['closedBoxMm'])} for m,d in sinks.items()]
  wallDistances=sorted([{'wallId':i,**nearest(p,b)} for i,b in walls.items()],key=lambda z:z['planAabbDistanceMm'])
  arms.append({'arm':name,'pointMm':p,'northFloorBoundaryDistanceMm':p[1],'sinkEnvelopeDistances':sinkDistances,'nearestActualFullWallStroke':wallDistances[0],'allActualWallStrokeDistances':wallDistances})
 rows.append({'source':req,'normalizedLocalFrontMinusYReferenceMm':l,'worldShiftMm':[pb[0]-pa[0],pb[1]-pa[1]],'arms':arms})
assert rows[0]['arms'][0]['pointMm']==(2785,381) and rows[0]['arms'][1]['pointMm']==(3115,719)
assert rows[1]['arms'][0]['pointMm']==(3107,381) and rows[1]['arms'][1]['pointMm']==(2793,719)
assert rows[0]['arms'][1]['nearestActualFullWallStroke']['planAabbDistanceMm']==2486 and rows[1]['arms'][1]['nearestActualFullWallStroke']['planAabbDistanceMm']==2486
assert sha(original)==OSHA and sha(b2)==sha(saved)==BSHA
receipt={'status':'READ_ONLY_DRAWING_REFERENCE_POINT_TRANSFORM_ONLY','sourceDrawing':{'url':'https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF#page=1','drawing':'D33654','created':'2023-01-06','revised':'2025-03-10','topDrawingPageDatum':'closed plan, rear edge top, front edge bottom, dimensions from right and rear','Buses457CrossNot510Detail':True,'notScaledFromImage':True,'referenceOnly':True,'drawingConnectionHeightNotEstablished':True},'sourceOriginalSHA':OSHA,'actualB2SHA':BSHA,'savedB2Exact':True,'twoRotationOnlyVsOriginal':True,'fixtureId':dish,'fixtureDimensionsMm':[600,600,800],'referencePlanOrigin':'native authored x/y unrotated top-left; local front -Y; mm, Z unknown','assetModelId':a['id'],'sourceTypeSHA':sha(typSrc),'utilitySchema':'FixtureTypeDefinition.utilities stores kind/label/capacity/unit; no actual connection topology implied','nativeFixtureTypes':len(B['fixtureTypes']),'typesWithUtilityRequirement':0,'actualNetworkFound':False,'nativeBL032':gap,'sinkEnvelopeReferences':sinks,'actualWalls':walls,'rows':rows,'referenceDataContract':{'schemaVersion':1,'units':'mm','source':'manufacturer drawing reference only','localPointZ':None,'networkConnectionId':None,'connectionStatus':'UNVERIFIED','utilityRequirementMutation':False,'doNotAutoConnect':True},'physicalConnectionOrDrainRoute':False,'hotWaterSupplyAndFiltrationUnverified':True,'routingElevationSlopeTrapPipeSystemUnknown':True,'installationSanitationOperationElectrical':False,'noNorthWallInNative':True,'nativeMutation':False,'actualNewAppRun':False}
print(json.dumps(receipt,ensure_ascii=False,indent=2))
