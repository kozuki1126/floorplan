#!/usr/bin/env python3
"""HIBIKI exact B3→BS2 B4 shadow-only static preflight."""
import json,hashlib
from pathlib import Path
from decimal import Decimal as D
P=Path(__file__).resolve().parent;SRC=Path('/tmp/floorplan-combined1504-initial-actual/candidate')
B3=Path('/tmp/sar350tvc-hibiki-b2-native-worker-actual-archive-v1/hibiki-mrs060-hr120bt-sar350tvc-orientation-v3.floorplan.json')
B2=Path('/tmp/hr120bt-hibiki-b1-native-actual-archive-v1/hibiki-mrs060-hr120bt-orientation-v2.floorplan.json')
OLD=Path('/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json')
H=lambda b:hashlib.sha256(b).hexdigest();raw=B3.read_bytes();b2=B2.read_bytes();old=OLD.read_bytes()
assert H(raw)=='505e0d131affad65c38056d081c84d64799442edd479c6aed32bd8d9348544ca' and len(raw)==55799
assert H(b2)=='f5274f5a457b04b7b70ccdb167a4721e80625dc292ddc6198e426c721e756be7' and H(old)=='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'
d=json.loads(raw);prev=json.loads(b2);historic=json.loads(old)
assert len(d['fixtures'])==28 and len(d['walls'])==5 and not d['obstacles'] and not d['verticalConnections']
MRS='fixture-fictional-mini-super-hibiki-20261227-freezer-shop';HR='fixture-fictional-mini-super-hibiki-20261227-fridge-back'
SAR=['fixture-fictional-mini-super-hibiki-20261227-chilled-1','fixture-fictional-mini-super-hibiki-20261227-chilled-2'];ID='fixture-fictional-mini-super-hibiki-20261227-sink'
def mutate(doc,changes):
 x=json.loads(json.dumps(doc))
 for id,a,b in changes:
  f,=[f for f in x['fixtures']if f['id']==id];assert f['rotation']==a;f['rotation']=b
 return x
assert mutate(d,[(i,270,90)for i in SAR])==prev
assert mutate(d,[(i,270,90)for i in SAR]+[(MRS,270,90),(HR,180,0)])==historic
receipt=(P/'bs2-source-receipt.json').read_bytes();assert H(receipt)=='ebcd7e12ebd94276944ad84357214c2217e194364032e925dc457f4e24d11a35';source=json.loads(receipt);row,=[r for r in source['rows']if r['sample']=='HIBIKI'];assert row['currentSHA']==H(b2) and row['originalSHA']==H(old) and row['fixtureId']==ID
assert row['sourceOfficialWorldMm']==[[10360,705],[10940,705]] and row['currentCGRawProxyWorldMm']==[[10360,675],[10940,675]]
assert H((SRC/'src/lib/verifiedImportRegistry.ts').read_bytes())=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
assert H((SRC/'src/components/ThreePreview.tsx').read_bytes())=='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
assert H((SRC/'src/assets/builtin/maruzen-bs2-126n-v0.1.1-near.glb').read_bytes())=='53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a'
F=d['fixtures'];assert len(F)==28 and all(f.get('placementMode','floor')=='floor' for f in F)
T={t['id']:t for t in d['fixtureTypes']};A={a['id']:a for a in d['assets']};mm=lambda x:D(str(x))*1000
f,=[f for f in F if f['id']==ID];assert f['model']=='BS2-126N' and f['assetPresetId']=='maruzen-bs2-126n' and f['rotation']==0 and f['locked'] is False and f['phase']=='new'
assert f==next(x for x in historic['fixtures']if x['id']==ID) and [mm(f[k])for k in ['x','y','width','depth','height']]==[10050,350,1200,600,800]
assert not any(x.get('supportFixtureId')==ID for x in F)
t=T[f['fixtureTypeId']];assert t['utilities']==[] and [mm(t[k])for k in ['width','depth','height']]==[1200,600,800];assert [mm(t[k])for k in ['frontClearance','sideClearance']]==[900,100]
a=A[t['assetModelId']];assert (a['id'],a['storageKey'],a['byteLength'])==('builtin-maruzen-bs2-126n-0.1.1-near-53d8110509d3','builtin:maruzen-bs2-126n-0.1.1-near-53d8110509d3',173480)
fp=d['project']['footprint'];assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'];region,=fp['base']['regions'];assert not region['holes'];assert {(mm(p['x']),mm(p['y']))for p in region['outer']['points']}=={(0,0),(12800,0),(12800,16400),(0,16400)}
floor=(0,0,12800,16400);z,=[z for z in d['zones']if z['kind']=='storage'];stock=tuple(mm(z[k])for k in ['x','y','width','depth']);assert stock==(4650,200,7950,4200)
walls=[]
for w in d['walls']:
 x,y=map(mm,(w['start']['x'],w['start']['y']));xx,yy=map(mm,(w['end']['x'],w['end']['y']));t=mm(w['thickness']);assert (x==xx)!=(y==yy);walls.append((w['id'],(min(x,xx)-t/2,min(y,yy)-t/2,abs(xx-x)+t,abs(yy-y)+t)))
HRref=[(6650,350,1200,683),(6592,350,1316,1191),(6650,1033,1200,900),(6550,350,100,683),(7850,350,100,683)]
MRSref=[(11650,6300,D('743.5'),602),(D('11131.5'),6073,1262,1056),(10750,6300,900,602),(11650,6200,D('743.5'),100),(11650,6902,D('743.5'),100)]
SARref=[[(11750,y,600,890),(10850,y,900,890),(11750,y-100,600,100),(11750,y+890,600,100)]for y in (7500,9000)]
refs={HR:HRref,MRS:MRSref,SAR[0]:SARref[0],SAR[1]:SARref[1]}
def box(f,l=None,r=None):
 x,y,w,h=map(mm,(f['x'],f['y'],f['width'],f['depth']));r=f['rotation'] if r is None else r;c=(x+w/2,y+h/2);u,v,a,b=l or (-w/2,-h/2,w,h);cos,sin={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}[r]
 pts=[(c[0]+cos*i-sin*j,c[1]+sin*i+cos*j)for i in [u,u+a]for j in [v,v+b]];xx,yy=zip(*pts);return (min(xx),min(yy),max(xx)-min(xx),max(yy)-min(yy))
def bands(f,r=None):
 w,h=mm(f['width']),mm(f['depth']);t=T[f['fixtureTypeId']];front,side=mm(t['frontClearance']),mm(t['sideClearance']);assert front==900 and side==100;sides=sorted([box(f,(-w/2-side,-h/2,side,h),r),box(f,(w/2,-h/2,side,h),r)])
 return {'body':box(f,r=r),'authorFront':box(f,(-w/2,-h/2-front,w,front),r),'authorSideWorldSorted1':sides[0],'authorSideWorldSorted2':sides[1]}
def ov(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def point(f,x,y,rot):
 cx=mm(f['x'])+mm(f['width'])/2;cy=mm(f['y'])+mm(f['depth'])/2;sign=1 if rot==0 else -1;return [cx+x*sign,cy+y*sign]
arms=[]
for rot in [0,180]:
 B={f['id']:bands(f,rot if f['id']==ID else None)for f in F};a=B[ID]
 outside={k:v[2]*v[3]-ov(v,floor)for k,v in a.items()};outsideStock={k:v[2]*v[3]-ov(v,stock)for k,v in a.items()};wallHits=[(k,wid,ov(v,w))for k,v in a.items()for wid,w in walls if ov(v,w)>0]
 assert outside=={'body':0,'authorFront':660000 if rot==0 else 0,'authorSideWorldSorted1':0,'authorSideWorldSorted2':0};assert outsideStock=={'body':0,'authorFront':900000 if rot==0 else 0,'authorSideWorldSorted1':0,'authorSideWorldSorted2':0}
 assert wallHits==([('authorFront','wall-fictional-mini-super-hibiki-20261227-rear',192000)]if rot==0 else [])
 targetCross=[(k,other,l,ov(v,w))for k,v in a.items()for other,b in B.items()if other!=ID for l,w in b.items()if ov(v,w)>0];assert targetCross==[]
 # Whole body/author pair comparison across 28 floors, exact new and old.
 allCross=[(i,k,j,l,ov(v,w))for i,b in B.items()for j,bb in B.items()if i<j for k,v in b.items()for l,w in bb.items()if ov(v,w)>0];assert allCross==[]
 # Existing corrected manufacturer rectangles HR/MRS and author strips SAR remain clear vs BS2, all other27 physical bodies and walls.
 for id,refs1 in refs.items():
  assert B[id]['body']==refs1[0];assert all(ov(a,b)==0 for a in a.values()for b in refs1)
  assert all(ov(x,b['body'])==0 for x in refs1 for other,b in B.items()if other!=id)
  assert all(ov(x,b)==0 for x in refs1 for _,b in walls)
 for i,a2 in refs.items():
  for j,peer in refs.items():
   if i<j:assert all(ov(x,y)==0 for x in a2 for y in peer)
 otherHolds=[]
 for oid,b in B.items():
  if oid==ID:continue
  for k,v in b.items():
   outside2=v[2]*v[3]-ov(v,floor);wh=[(i,ov(v,q))for i,q in walls if ov(v,q)>0]
   if outside2 or wh:otherHolds.append((oid,k,outside2,wh))
 assert len(otherHolds)==5 and [x[2]for x in otherHolds]==[471350,825000,825000,607200,825000] and [x[3][0][1]for x in otherHolds]==[137120,240000,240000,176640,240000]
 assert all(x[1]=='authorFront' for x in otherHolds)
 off=[point(f,x,55,rot)for x in[-290,290]];cg=[point(f,x,25,rot)for x in[-290,290]]
 assert off==([[10360,705],[10940,705]] if rot==0 else [[10940,595],[10360,595]])
 assert cg==([[10360,675],[10940,675]] if rot==0 else [[10940,625],[10360,625]])
 arms.append({'heading':rot,'shadowOnly':rot!=0,'bands':a,'floorOutsideMm2':outside,'storageOutsideMm2':outsideStock,'wallHits':wallHits,'targetCross':targetCross,'allBodyAuthorPairsPositive':allCross,'priorCorrectedReferenceCrossTarget':0,'otherExistingBoundaryHolds':otherHolds,'officialDrainXYmm':off,'CGProxyDrainXYmm':cg,'modelMinusOfficialMM':[[b[0]-a[0],b[1]-a[1]]for a,b in zip(off,cg)]})
assert arms[0]['otherExistingBoundaryHolds']==arms[1]['otherExistingBoundaryHolds'];assert H(B3.read_bytes())==H(raw)
h1=Path('/tmp/hibiki-h1-private-export-v1-1490-actual/private-h1-reference.zip');assert H(h1.read_bytes())=='a51addebcabdf2d35fc3029cf4c19efaea8938954bba655a6efcf737887b67c5'
result={'terminal':'PASS_READ_ONLY_HIBIKI_B3_BS2_SHADOW_STATIC_ONLY','B3SHA':H(raw),'B2SHA':H(b2),'historicSHA':H(old),'floorPlacements':28,'arms':arms,'priorCorrectedMRS_HR_SARRefs':refs,'targetSideHoldPositive':False,'allBodyAuthorPairPositiveAny':False,'otherFiveBoundaryHoldsStrictAB':True,'newWorsening':False,'sourceMinimumFrontUnknown':True,'utilityConnectionVerified':False,'sourceWaterSupply':None,'sourceDrainZ':None,'nativeMutation':False,'actualOrientationExecuted':False,'ordinaryJISFitHistoricalHOLD':'製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）','H1HistoricalArchiveSHA':H(h1.read_bytes()),'candidateH1Authority':False,'candidateH1ActualTestRun':False}
print(json.dumps(result,ensure_ascii=False,indent=2,default=lambda x:int(x)if x==int(x)else str(x)))
