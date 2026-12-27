import json,zipfile,copy,hashlib,pathlib,math,sys
ROOT=pathlib.Path(sys.argv[1]).resolve()
ZIP=ROOT/'docs/evidence/20261226-1147/tenant-final-receipts-exports.zip'
MEMBER='A0-desktop/apparel-archived-source.json'
def sha(b):return hashlib.sha256(b).hexdigest()
before=zipfile.ZipFile(ZIP).read(MEMBER)
assert sha(before)=='2290fdb865a681f8087359e0b59e6e83943ddd067daa6f8ae573131ab173c01b'
d=json.loads(before);manifest_bytes=(ROOT/'assets/samples/apparel-smalltop-checkout.json').read_bytes();manifest=json.loads(manifest_bytes)
assert d['version']==4 and d['app']=='floorplan' and d['project']['id']=='business-sample-apparel-smalltop-checkout'
assert d['project']['planningReference']['origin']['sampleId']==manifest['id'] and d['project']['planningReference']['origin']['sourceVersion']=='manifest-v1-fnv32-17ffd8cb-5887'
assert len(d['fixtures'])==17 and len(d['zones'])==6 and not d['walls'] and not d['openings'] and not d['ceilings'] and not d['obstacles'] and len(d['levels'])==1
assert manifest['entryMm']==[3700,12000,2600] and d['levels'][0]['elevation']==0 and d['levels'][0]['height']==2.8
assert d['project']['footprint']['base']['regions'][0]['outer']['points']==[{'x':0,'y':0},{'x':10,'y':0},{'x':10,'y':12},{'x':0,'y':12}]
assert 'tenantContext' not in d['project'] and 'tenantFrontageLayouts' not in d['project']
PREFIX='apparel-smalltop-tenant-entry-hyp'
E={'state':'reference','label':'架空テナントの設計仮定（未実測・未承認）'}
U={'state':'unknown'}
def ring(x0,y0,x1,y1):return [{'x':x0,'y':y0},{'x':x1,'y':y0},{'x':x1,'y':y1},{'x':x0,'y':y1}]
v=[{'id':PREFIX+'-v'+str(i),**p}for i,p in enumerate(ring(0,0,10,12))]
edges=[{'id':PREFIX+'-e'+str(i),'startVertexId':v[i]['id'],'endVertexId':v[(i+1)%4]['id'],'role':['unknown','unknown','mall-front','unknown'][i],'owner':'shared' if i==2 else 'unknown','evidence':E if i==2 else U}for i in range(4)]
context={'schemaVersion':1,'coordinateUnit':'m','mode':'commercial-tenant','id':PREFIX,'levelId':'level_ground','facilityName':'架空モール（検証用）','unitName':'アパレル小天板比較テナント仮定','evidence':E,'vertices':v,'edges':edges,'primaryFrontEdgeId':edges[2]['id'],
'commonAreas':[{'id':PREFIX+'-common','name':'共用通路（幅3000mm仮定）','polygon':ring(0,12,10,15),'evidence':E}],
'fixedReferences':[], 'heightLimits':[{'id':PREFIX+'-height-unknown','name':'施設天井・梁下上限未確認','polygon':ring(0,0,10,12),'maxFlM':None,'evidence':U}],
'utilityHandoffs':[{'id':PREFIX+'-utility-'+kind,'name':name,'kind':kind,'location':None,'capacity':None,'evidence':U}for kind,name in [('power','電源引渡し未確認'),('data','通信引渡し未確認'),('exhaust','換気引渡し未確認')]]}
# Explicit conceptual centreline datum: shared reference edge and authored wall share centreline; half thickness crosses datum, no lease approval.
wall={'id':PREFIX+'-wall','name':'入口ホスト壁（共用境界中心線仮定）','levelId':'level_ground','start':{'x':0,'y':12},'end':{'x':10,'y':12},'thickness':0.12,'height':2.8,'baseOffset':0,'phase':'new','locked':False}
opening={'id':PREFIX+'-opening','name':'入口開口（扉・ゲート未選定）','kind':'passage','hostWallId':wall['id'],'offset':5,'width':2.6,'height':2.4,'sillHeight':0,'handing':'left','operation':'none','locked':False}
layout={'schemaVersion':1,'coordinateUnit':'mm','id':PREFIX+'-frontage','tenantId':context['id'],'levelId':'level_ground','edgeId':context['primaryFrontEdgeId'],'heightMm':2800,'evidence':E,'elements':[{'id':PREFIX+'-entrance','kind':'entrance','rect':{'startStationMm':3700,'endStationMm':6300,'bottomFlMm':0,'topFlMm':2400},'evidence':E},{'id':PREFIX+'-finish-unknown','kind':'unknown','rect':None,'evidence':U}]}
b=copy.deepcopy(d);b['project']['tenantContext']=context;b['project']['tenantFrontageLayouts']=[layout];b['walls'].append(wall);b['openings'].append(opening)
rest=copy.deepcopy(b);del rest['project']['tenantContext'];del rest['project']['tenantFrontageLayouts'];rest['walls'].pop();rest['openings'].pop()
assert rest==d
assert b['project']['planningReference']==d['project']['planningReference'] and b['project']['footprint']==d['project']['footprint']
g=next(g for g in d['project']['planningReference']['gaps']if 'BL-041'in g['backlogIds']);assert g['rectMm']==[650,11200,400,600] and g['state']=='unplaced-reference'
entry=next(z for z in d['zones']if z['kind']=='entrance');assert [entry[k]for k in ('x','y','width','depth')]==[3.6,11,2.8,1]
def mm(v):assert abs(v*1000-round(v*1000))<1e-6;return round(v*1000)
def rect(x,y,w,d):return (x,y,x+w,y+d)
def overlap(a,b):return min(a[2],b[2])>max(a[0],b[0]) and min(a[3],b[3])>max(a[1],b[1])
def dist(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
fixtures=[]
for f in d['fixtures']:
 assert f['rotation']==0 and f['placementMode']=='floor'
 fixtures.append((f['id'],rect(*(mm(f[k])for k in ('x','y','width','depth')))))
routes={x['key']:rect(*x['rectMm'])for x in manifest['routes']}
# Positive geometric path candidate, not persisted as route/clear width certification.
bands={'approach-inside':rect(3700,9600,2600,2400),'cross-band':rect(3200,9600,4200,1400),'common-approach':rect(3700,12000,2600,3000)}
assert all(not overlap(r,fr)for r in bands.values()for _,fr in fixtures)
assert routes=={'route1':(3200,3000,4550,9600),'route2':(6050,3000,7400,9600)}
assert all(not overlap(r,fr)for r in routes.values()for _,fr in fixtures)
assert min(bands['cross-band'][2],routes['route1'][2])-max(bands['cross-band'][0],routes['route1'][0])==1350
assert min(bands['cross-band'][2],routes['route2'][2])-max(bands['cross-band'][0],routes['route2'][0])==1350
oldgap=rect(*g['rectMm']);entryrect=rect(*(mm(entry[k])for k in ('x','y','width','depth')))
assert dist(oldgap,entryrect)==2550
assert dist(oldgap,(3700,11940,6300,12060))>0
wallparts=[rect(0,11940,3700,120),rect(6300,11940,3700,120)]
assert all(not overlap(p,fr)for p in wallparts for _,fr in fixtures)
assert all(not overlap(p,bands['approach-inside'])for p in wallparts)
candidate=(json.dumps(b,ensure_ascii=False,indent=2)+'\n').encode()
selection={'projectId':d['project']['id'],'tenantId':context['id'],'levelId':'level_ground','edgeId':context['primaryFrontEdgeId'],'layoutId':layout['id'],'entranceId':layout['elements'][0]['id'],'wallId':wall['id'],'openingId':opening['id'],'datum':'wall-centerline-reference','targetOwner':'tenant','targetEvidence':E}
proof={'status':'PASS_INDEPENDENT_INTEGER_MM_AND_EXACT_ADDITIVE_SOURCE_ONLY','original':{'archive':str(ZIP.relative_to(ROOT)),'member':MEMBER,'archiveSHA256':sha(ZIP.read_bytes()),'nativeSHA256':sha(before),'nativeBytes':len(before),'manifest':'assets/samples/apparel-smalltop-checkout.json','manifestSHA256':sha(manifest_bytes),'sourceVersion':d['project']['planningReference']['origin']['sourceVersion']},'candidate':{'sha256':sha(candidate),'bytes':len(candidate),'onlyAdditions':['project.tenantContext','project.tenantFrontageLayouts','walls[0]','openings[0]'],'reverseExactObject':True,'unchangedFixtures':len(d['fixtures']),'unchangedZones':len(d['zones']),'unchangedGaps':len(d['project']['planningReference']['gaps']),'unchangedOriginAndBaseline':True},'geometry':{'leaseOutlineMm':[0,0,10000,12000],'commonAssumedMm':[0,12000,10000,15000],'hostWallCentrelineMm':[[0,12000],[10000,12000]],'wallThicknessMm':120,'sharedDatumHalfThicknessOutsideMm':60,'openingMm':{'worldX':[3700,6300],'worldY':12000,'station':[3700,6300],'fl':[0,2400],'wallHeight':2800,'leftRightResidual':3700,'aboveResidual':400,'kind':'passage','operation':'none'},'flowDirection':'common +Y to tenant -Y; no door opening direction/leaf specified','oldSecurityGapMm':list(oldgap),'oldSecurityGapDistanceToEntryZoneMm':2550,'newBandsMm':{k:list(v)for k,v in bands.items()},'existingRoutesMm':{k:list(v)for k,v in routes.items()},'newBandsAndOldRoutesFixtureAABBOverlapCount':0,'wallPartsFixtureAABBOverlapCount':0,'minimumFixtureDistanceMmByBand':{k:round(min(dist(r,fr)for _,fr in fixtures),3)for k,r in bands.items()},'note':'Bands are geometric analysis only, not native routes, statutory clear widths or movement certification.'},'comparisonSelection':selection,'review':['Fictitious shared centreline assumption projects 60mm outside lease reference; facility permission/actual datum unknown. If face datum is required, redesign rather than silently offset.', 'Passage only; no physical doors, gates, shutters, rails, detection capacity or product placement.', 'Unknown landlord columns/shafts/ceiling/service capacity; empty fixedReferences is not confirmation none exist.', 'Legacy source route/gaps/cost/fixtures retained; BL-041 remains unplaced, no 1/2 device installation feasibility or legal/egress claim.']}
print(json.dumps({'candidate':candidate.decode(),'proof':proof,'selection':selection},ensure_ascii=False))
