import json,hashlib,csv,pathlib
p=pathlib.Path('/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'
q=json.loads(p.read_bytes()); assert len(q['fixtures'])==28
ledger=pathlib.Path('/tmp/next-essential-asset-inventory/asset-ledger.csv'); assert hashlib.sha256(ledger.read_bytes()).hexdigest()=='000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369'
reg={x['preset_id']:x for x in csv.DictReader(ledger.open())}; assert len(reg)==157

def rect(f):
 x,y,w,d=[round(f[k]*1000,6) for k in ('x','y','width','depth')];a=f.get('rotation',0)%360
 if a in (90,270):return [x+(w-d)/2,y+(d-w)/2,d,w]
 assert a in (0,180);return [x,y,w,d]
def ov(a,b):return round(max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])),6)
z={a['kind']:rect(a) for a in q['zones']}; c=z['checkout'];b=z['service'];assert c==[6900,14050,3900,1450] and b==[900,14200,2800,1600]
F=q['fixtures']; cash=[f for f in F if f['assetPresetId']=='storeexpress-61-838-6-1-black-flat-open-h910-reference']; mob=[f for f in F if f['assetPresetId']=='storeexpress-61-809-53-2-white']; assert len(cash)==len(mob)==2
assert [rect(x) for x in cash]==[[7200,14200,1200,600],[9400,14200,1200,600]] and [rect(x) for x in mob]==[[1400,14500,900,450],[2500,14500,900,450]]
rcs=reg['sanyoss-rcs612n-white-open-cart-in-reference'];assert [int(rcs['preset_'+k+'_mm']) for k in ['width','depth','height']]==[1825,600,1200]
walls=[]
for w in q['walls']:
 x,y,u,v=[round(w[k][a]*1000,6) for k,a in [('start','x'),('start','y'),('end','x'),('end','y')]];t=w['thickness']*1000;assert x==u or y==v;walls.append([min(x,u)-(t/2 if x==u else 0),min(y,v)-(t/2 if y==v else 0),abs(u-x)+(t if x==u else 0),abs(v-y)+(t if y==v else 0)])
def assess(label,boxes,zone,excluded):
 return dict(label=label,boxes=[dict(boxMm=r,zoneOutsideMm2=r[2]*r[3]-ov(r,zone),fixtureOverlaps=[dict(id=f['id'],mm2=ov(r,rect(f))) for f in F if f not in excluded and ov(r,rect(f))>0],wallOverlaps=[i for i,w in enumerate(walls) if ov(r,w)>0],otherZoneOverlaps={k:ov(r,v) for k,v in z.items() if v!=zone and ov(r,v)>0}) for r in boxes],pairOverlapMm2=ov(*boxes) if len(boxes)==2 else None,actualPlacement=False)
# Static alternatives only, preserve current native; zones' notes are not route geometry.
result={'nativeSha256':hashlib.sha256(p.read_bytes()).hexdigest(),'registeredLedgerSha256':hashlib.sha256(ledger.read_bytes()).hexdigest(),'nativeFixtureCount':28,'currentCash':list(map(rect,cash)),'currentBagging':list(map(rect,mob)),'serviceZone':b,'checkoutZone':c,'circulationTargetMm':1200,'existingGeneratedNSVD':{'nominalMm':[2680,1150,870],'zoneResidualForTwoSameOrientationMm':3900-2*2680,'zoneResidualForOnePlusCurrent1200Mm':3900-2680-1200,'zoneResidualDepthForOneMm':1450-1150,'rotatedDepthResidualMm':1450-2680},'entranceAwareArithmetic':{'existingCashRightEntranceOverlapMm2':ov(rect(cash[1]),z['entrance']),'maxWidthWithoutEntranceMm':10550-6900,'NSVDPlus1200ResidualMm':10550-6900-2680-1200,'RDO2MaxUnassignedLateralGapMm':10550-6900-2*1350,'note':'For parallel width boxes spanning entrance Y threshold. Not route width.'},'newRDOTwo':{'nominalMm':[1350,1000,870],'zoneRemainingDepthMm':450,'maxLateralResidualSplitUnassignedMm':3900-2*1350},'existingRCS612N':{'nominalMm':[1825,600,1200],'zoneTwoWidthResidualMm':2800-2*1825,'zoneOneDepthResidualMm':1600-600,'zoneWidthResidualMm':2800-1825,'retainingMobileCountersNorthGapMm':15200-14950,'provisionalFrontSideDepthInZoneMm':15200-14200,'sourceRawNearSha256':'8abbdce6dfc6aaee9305d93e6c56acd0c58845e8b35e1e573ca3ed2158e45f35'},'scenarios':[assess('NSVD solo hypothetical after excluding both cash fixtures',[[7100,14100,2680,1150]],c,cash),assess('NSVD plus existing one generic geometry, no workflow certification',[[6900,14050,2680,1150],[9600,14050,1200,600]],c,cash),assess('RDO pair +50Y hypothetical',[[7125,14050,1350,1000],[9325,14050,1350,1000]],c,cash),assess('RDO pair entrance-safe static AABB hypothetical',[[6900,14050,1350,1000],[9200,14050,1350,1000]],c,cash),assess('RCS solo in existing bagging zone excluding both mobile counters (hypothetical comparison only)',[[1400,15200,1825,600]],b,mob),assess('RCS add while preserving mobile counters static footprint only',[[1400,15200,1825,600]],b,[])], 'proposedNoNativeEdits':True,'actualRouteVerified':False,'cartInsertionVerified':False,'operationVerified':False,'supportVerified':False,'priceVerified':False}
print(json.dumps(result,ensure_ascii=False,indent=2))
