#!/usr/bin/env python3
"""MUGI exact B1 read-only BS2-only shadow orientation static preflight."""
import json,hashlib
from pathlib import Path
from decimal import Decimal as D
P=Path(__file__).resolve().parent;SRC=Path('/tmp/floorplan-combined1504-initial-actual/candidate')
NATIVE=Path('/tmp/hr120bt-mugi-actual-svg-report-v1/mugi-hr120bt-orientation-v1.floorplan.json');HIST=Path('/tmp/mugi-flow/current30.floorplan.json')
H=lambda b:hashlib.sha256(b).hexdigest();raw=NATIVE.read_bytes();original=HIST.read_bytes();assert H(raw)=='5505e1c16bf0edde73fce80f63c37664fa033d644b1f292ca3a15c2d44d60846' and len(raw)==52253;assert H(original)=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
d=json.loads(raw);old=json.loads(original);assert len(d['fixtures'])==30 and len(d['walls'])==5 and not d['obstacles'] and not d['verticalConnections']
HR='fixture-fictional-bakery-mugi-20261227-fridge';ID='fixture-fictional-bakery-mugi-20261227-sink'
inverse=json.loads(raw);hr,=[f for f in inverse['fixtures']if f['id']==HR];assert hr['rotation']==180;hr['rotation']=0;assert inverse==old
receipt=(P/'bs2-source-receipt.json').read_bytes();assert H(receipt)=='ebcd7e12ebd94276944ad84357214c2217e194364032e925dc457f4e24d11a35';source=json.loads(receipt);row,=[r for r in source['rows']if r['sample']=='MUGI'];assert row['currentSHA']==H(raw) and row['originalSHA']==H(original) and row['fixtureId']==ID and row['sourceOfficialWorldMm']==[[6760,705],[7340,705]] and row['currentCGRawProxyWorldMm']==[[6760,675],[7340,675]]
assert H((SRC/'src/lib/verifiedImportRegistry.ts').read_bytes())=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
assert H((SRC/'src/components/ThreePreview.tsx').read_bytes())=='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
assert H((SRC/'src/assets/builtin/maruzen-bs2-126n-v0.1.1-near.glb').read_bytes())=='53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a'
F=[f for f in d['fixtures']if f.get('placementMode','floor')=='floor'];assert len(F)==17 and len([f for f in d['fixtures']if f.get('placementMode')=='ceiling'])==12 and len([f for f in d['fixtures']if f.get('placementMode')=='surface'])==1
T={t['id']:t for t in d['fixtureTypes']};A={a['id']:a for a in d['assets']};mm=lambda x:D(str(x))*1000
f,=[f for f in F if f['id']==ID];assert f['model']=='BS2-126N' and f['assetPresetId']=='maruzen-bs2-126n' and f['rotation']==0 and f['locked'] is False and f['phase']=='new';assert [mm(f[k])for k in ['x','y','width','depth','height']]==[6450,350,1200,600,800];assert not any(x.get('supportFixtureId')==ID for x in d['fixtures'])
t=T[f['fixtureTypeId']];assert t['utilities']==[] and [mm(t[k])for k in ['width','depth','height']]==[1200,600,800];assert [mm(t[k])for k in ['frontClearance','sideClearance']]==[900,100]
a=A[t['assetModelId']];assert (a['id'],a['storageKey'],a['byteLength'])==('builtin-maruzen-bs2-126n-0.1.1-near-53d8110509d3','builtin:maruzen-bs2-126n-0.1.1-near-53d8110509d3',173480)
fp=d['project']['footprint'];assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'];region,=fp['base']['regions'];assert not region['holes'];assert {(mm(p['x']),mm(p['y']))for p in region['outer']['points']}=={(0,0),(9600,0),(9600,12800),(0,12800)}
floor=(0,0,9600,12800);k,=[z for z in d['zones']if z['kind']=='kitchen'];kitchen=tuple(mm(k[c])for c in ['x','y','width','depth']);assert kitchen==(200,200,9200,5000)
walls=[]
for w in d['walls']:
 x,y=map(mm,(w['start']['x'],w['start']['y']));xx,yy=map(mm,(w['end']['x'],w['end']['y']));t=mm(w['thickness']);assert (x==xx)!=(y==yy);walls.append((w['id'],(min(x,xx)-t/2,min(y,yy)-t/2,abs(xx-x)+t,abs(yy-y)+t)))
h,=[x for x in F if x['id']==HR];assert [mm(h[k])for k in ['x','y','width','depth']]==[1500,350,1200,683] and h['rotation']==180
HRregion={'body':(1500,350,1200,683),'manufacturerOpen':(1442,350,1316,1191),'authorFront':(1500,1033,1200,900),'authorSideWorldLeft':(1400,350,100,683),'authorSideWorldRight':(2700,350,100,683)}
def box(f,l=None,r=None):
 x,y,w,h=map(mm,(f['x'],f['y'],f['width'],f['depth']));r=f['rotation'] if r is None else r;c=(x+w/2,y+h/2);u,v,a,b=l or (-w/2,-h/2,w,h);cos,sin={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}[r];pts=[(c[0]+cos*i-sin*j,c[1]+sin*i+cos*j)for i in [u,u+a]for j in [v,v+b]];xx,yy=zip(*pts);return (min(xx),min(yy),max(xx)-min(xx),max(yy)-min(yy))
def bands(f,r=None):
 w,h=mm(f['width']),mm(f['depth']);t=T[f['fixtureTypeId']];front,side=mm(t['frontClearance']),mm(t['sideClearance']);assert front==900 and side==100;sides=sorted([box(f,(-w/2-side,-h/2,side,h),r),box(f,(w/2,-h/2,side,h),r)])
 return {'body':box(f,r=r),'authorFront':box(f,(-w/2,-h/2-front,w,front),r),'authorSideWorldLeft':sides[0],'authorSideWorldRight':sides[1]}
def ov(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def point(f,x,y,rot):
 cx=mm(f['x'])+mm(f['width'])/2;cy=mm(f['y'])+mm(f['depth'])/2;sign=1 if rot==0 else -1;return [cx+x*sign,cy+y*sign]
arms=[]
for rot in [0,180]:
 allBands={f['id']:bands(f,rot if f['id']==ID else None)for f in F};a=allBands[ID]
 outside={k:v[2]*v[3]-ov(v,floor)for k,v in a.items()};outsideKitchen={k:v[2]*v[3]-ov(v,kitchen)for k,v in a.items()};wallHits=[(k,wid,ov(v,w))for k,v in a.items()for wid,w in walls if ov(v,w)>0]
 assert outside=={'body':0,'authorFront':660000 if rot==0 else 0,'authorSideWorldLeft':0,'authorSideWorldRight':0}
 assert outsideKitchen=={'body':0,'authorFront':900000 if rot==0 else 0,'authorSideWorldLeft':0,'authorSideWorldRight':0}
 assert wallHits==([('authorFront','wall-fictional-bakery-mugi-20261227-rear',192000)]if rot==0 else [])
 targetCross=[(k,other,l,ov(v,w))for k,v in a.items()for other,b in allBands.items()if other!=ID for l,w in b.items()if ov(v,w)>0];assert targetCross==[]
 hrCross=[(k,l,ov(v,w))for k,v in a.items()for l,w in HRregion.items()if ov(v,w)>0];assert hrCross==[]
 # HR B1 reference scopes must remain clear against all other16 floor bodies and walls, checked again.
 assert all(ov(h,b['body'])==0 for h in HRregion.values()for other,b in allBands.items()if other!=HR)
 assert all(ov(h,w)==0 for h in HRregion.values()for _,w in walls)
 allCross=[(i,k,j,l,ov(v,w))for i,b in allBands.items()for j,bb in allBands.items()if i<j for k,v in b.items()for l,w in bb.items()if ov(v,w)>0]
 assert allCross==[('fixture-fictional-bakery-mugi-20261227-cart-a','body','fixture-fictional-bakery-mugi-20261227-cart-b','authorFront',306900),('fixture-fictional-bakery-mugi-20261227-cart-a','authorFront','fixture-fictional-bakery-mugi-20261227-cart-b','authorFront',99000)]
 off=[point(f,x,55,rot)for x in[-290,290]];cg=[point(f,x,25,rot)for x in[-290,290]]
 assert off==([[6760,705],[7340,705]] if rot==0 else [[7340,595],[6760,595]])
 assert cg==([[6760,675],[7340,675]] if rot==0 else [[7340,625],[6760,625]])
 arms.append({'heading':rot,'shadowOnly':rot!=0,'bands':a,'floorOutsideMm2':outside,'kitchenOutsideMm2':outsideKitchen,'wallHits':wallHits,'targetOtherBodyAndAuthorCross':targetCross,'targetHRCorrectedBandsCross':hrCross,'allFloorBandPositivePairs':allCross,'officialDrainXYmm':off,'CGProxyDrainXYmm':cg,'modelMinusOfficialMM':[[b[0]-a[0],b[1]-a[1]]for a,b in zip(off,cg)]})
assert arms[0]['allFloorBandPositivePairs']==arms[1]['allFloorBandPositivePairs'];assert H(NATIVE.read_bytes())==H(raw)
result={'terminal':'PASS_READ_ONLY_MUGI_B1_BS2_SHADOW_STATIC_ONLY','B1CurrentSHA':H(raw),'historicOriginalSHA':H(original),'fixtureCounts':{'total':30,'floor':17,'ceilingExcludedFromPlanBodyAudit':12,'surfaceExcludedFromPlanBodyAudit':1},'arms':arms,'targetSideHoldPositive':False,'otherExistingAuthorHintHoldsMm2':[306900,99000],'newWorsening':False,'utilityConnectionVerified':False,'sourceDrainZ':None,'sourceWaterSupply':None,'officialManufacturerFrontMinimum':None,'formerW5OriginalSeparate':True,'W5RenderAuthority':False,'actualRotationExecuted':False,'nativeMutation':False,'recommended':'BS2-only B2 separate native candidate after parent authorization, retain all preexisting unrelated hints and no new W5 evidence'}
print(json.dumps(result,ensure_ascii=False,indent=2,default=lambda x:int(x)if x==int(x)else str(x)))
