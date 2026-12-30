#!/usr/bin/env python3
"""YORU dual sanitary orientation read-only preflight. No native write, no runtime."""
import json,hashlib,itertools
from pathlib import Path
from decimal import Decimal as D
P=Path(__file__).resolve().parent
SRC=Path('/tmp/floorplan-combined1504-initial-actual/candidate')
NATIVE=Path('/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json')
SHA='e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'
H=lambda b:hashlib.sha256(b).hexdigest()
raw=NATIVE.read_bytes();assert H(raw)==SHA and len(raw)==49032
d=json.loads(raw);assert len(d['fixtures'])==24 and len(d['walls'])==1 and not d['obstacles'] and not d['verticalConnections']
pins={'bs2-source-receipt.json':'ebcd7e12ebd94276944ad84357214c2217e194364032e925dc457f4e24d11a35','bshd-source-receipt.json':'5bf949ba6f925edc7ed958d6b15e706c1cd789dac6f59d49ac80663e2553b6b0','bshd-v3-receipt.json':'2b306ba70ba9ec05435eb6756fb2da34c0b8617aabb2e1a8a1880eb731cbbb2d'}
refs={}
for k,s in pins.items():b=(P/k).read_bytes();assert H(b)==s;refs[k]=json.loads(b)
bs2=refs['bs2-source-receipt.json'];bsh=refs['bshd-source-receipt.json'];v3=refs['bshd-v3-receipt.json']
assert bs2['officialNormalizedLocalMm']==[[310,355],[890,355]] and bs2['proxyNormalizedLocalMm']==[[310,325],[890,325]]
assert bsh['datumComparison']['sourceDrainCenterLocalYmm']==20 and bsh['datumComparison']['modelInertDrainDiskAndStubCenterLocalYmm']==-10
assert bsh['manufacturerSources']['drainNominalDrawingAndCatalog']=='50A' and bsh['manufacturerSources']['drainNominalCurrentSiteTable']=='25A'
bs2row,=[r for r in bs2['rows']if r['sample']=='YORU'];bshrow,=[r for r in v3['rows']if r['sample']=='YORU']
assert bs2row['currentSHA']==bshrow['currentSHA']==SHA and bshrow['selectedDrainNominal'] is None and bshrow['sourceWaterPlanYmm'] is None
assert bs2row['sourceOfficialWorldMm']==[[4910,605],[5490,605]] and bs2row['currentCGRawProxyWorldMm']==[[4910,575],[5490,575]]
assert bshrow['officialDrainXYmm']==[6300,495] and bshrow['cgProxyDrainXYmm']==[6300,465]
assert H((SRC/'src/lib/verifiedImportRegistry.ts').read_bytes())=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
assert H((SRC/'src/components/ThreePreview.tsx').read_bytes())=='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
models=[('BS2-126N','maruzen-bs2-126n','0.1.1','53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a',173480,[1200,600,800]),('BSHD-064H','maruzen-bshd064h','0.1.2','f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06',69696,[600,450,1250])]
F=d['fixtures'];T={t['id']:t for t in d['fixtureTypes']};A={a['id']:a for a in d['assets']};mm=lambda x:D(str(x))*1000
assert len({f['id']for f in F})==24 and all(f.get('placementMode','floor')=='floor' and f['levelId']=='level_ground' for f in F)
assert d['project']['tenantContext'] is None if 'tenantContext' in d['project'] else True
ids=[]
for model,preset,rev,sha,nb,dim in models:
 f,=[f for f in F if f.get('model')==model];ids.append(f['id']);assert (f['assetPresetId'],f['rotation'],f['placementMode'],f['locked'],f['phase'])==(preset,0,'floor',False,'new')
 assert [mm(f[k]) for k in ['width','depth','height']]==dim;assert f.get('supportFixtureId') is None and f.get('hostWallId') is None
 t=T[f['fixtureTypeId']];assert t['utilities']==[] and [mm(t[k])for k in ['width','depth','height']]==dim
 assert [mm(t['frontClearance']),mm(t['sideClearance'])]==[900,100]
 token=preset+'-'+rev+'-near-'+sha[:12];a=A[t['assetModelId']];assert (a['id'],a['storageKey'],a['byteLength'])==('builtin-'+token,'builtin:'+token,nb)
 b=(SRC/'src/assets/builtin'/f'{preset}-v{rev}-near.glb').read_bytes();assert len(b)==nb and H(b)==sha
assert ids==[bs2row['fixtureId'],bshrow['fixtureId']]
assert not any(f.get('supportFixtureId')in ids for f in F)
fp=d['project']['footprint'];assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'];region,=fp['base']['regions'];assert not region['holes'];assert {(mm(p['x']),mm(p['y']))for p in region['outer']['points']}=={(0,0),(8000,0),(8000,11500),(0,11500)}
floor=(0,0,8000,11500);k,=[z for z in d['zones']if z['kind']=='kitchen'];kitchen=tuple(mm(k[c])for c in ['x','y','width','depth']);assert kitchen==(0,0,8000,3800)
wall,=d['walls'];x,y=map(mm,(wall['start']['x'],wall['start']['y']));xx,yy=map(mm,(wall['end']['x'],wall['end']['y']));th=mm(wall['thickness']);wall_box=(min(x,xx)-th/2,min(y,yy)-th/2,abs(xx-x)+th,abs(yy-y)+th)
# HR120 prior source-backed reference, exact native original; not a manufacturer clearance.
hr,=[f for f in F if f.get('model')=='HR-120BT'];assert [mm(hr[k]) for k in ['x','y','width','depth']]==[500,2950,1200,683] and hr['rotation']==0
hrOpen=(442,2442,1316,1191)
def box(f,l=None,r=None):
 x,y,w,h=map(mm,(f['x'],f['y'],f['width'],f['depth']));r=f['rotation'] if r is None else r;c=(x+w/2,y+h/2);u,v,a,b=l or (-w/2,-h/2,w,h);cos,sin={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}[r]
 pts=[(c[0]+cos*i-sin*j,c[1]+sin*i+cos*j)for i in [u,u+a]for j in [v,v+b]];xx,yy=zip(*pts);return (min(xx),min(yy),max(xx)-min(xx),max(yy)-min(yy))
def bands(f,r=None):
 w,h=mm(f['width']),mm(f['depth']);t=T[f['fixtureTypeId']];front,side=mm(t['frontClearance']),mm(t['sideClearance'])
 assert front==900 and side==100
 # world-sorted lateral labels avoid false change from rotation swapping local left and right.
 sides=sorted([box(f,(-w/2-side,-h/2,side,h),r),box(f,(w/2,-h/2,side,h),r)])
 return {'body':box(f,r=r),'authorFront':box(f,(-w/2,-h/2-front,w,front),r),'authorSideWorldLeft':sides[0],'authorSideWorldRight':sides[1]}
def ov(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def pt(f,x,y,rot):
 cx=mm(f['x'])+mm(f['width'])/2;cy=mm(f['y'])+mm(f['depth'])/2;sgn=1 if rot==0 else -1
 return [cx+x*sgn,cy+y*sgn]
def pointrow(f,rot):
 if f['id']==ids[0]:
  source=[pt(f,x,55,rot)for x in [-290,290]];model=[pt(f,x,25,rot)for x in [-290,290]]
  return {'manufacturerDrawing':'07276 /2018.8','officialDrainXYmm':source,'proxyCGDrainXYmm':model,'modelMinusOfficialMM':[[b[0]-a[0],b[1]-a[1]]for a,b in zip(source,model)],'supplyPlanYmm':None,'drainZmm':None,'connectionId':None,'sourceTwoDrain50A':True,'diameterConflict':None}
 source=pt(f,0,20,rot);model=pt(f,0,-10,rot)
 return {'manufacturerDrawing':'09299 /2020.7','officialDrainXYmm':[source],'proxyCGDrainXYmm':[model],'modelMinusOfficialMM':[[model[0]-source[0],model[1]-source[1]]],'shelfHoleCGXYmm':pt(f,0,0,rot),'supplyPlanYmm':None,'sourceWaterFLmm':970,'sourceWaterLocalXmm':300,'drainZmm':None,'connectionId':None,'diameterConflict':['25A','50A'],'selectedDiameter':None}
arms=[]
for label,mask in [('A_original',0),('B_sinkOnly',1),('C_handwashOnly',2),('D_bothShadow',3)]:
 rots={i:180 if mask&(1<<k) else 0 for k,i in enumerate(ids)}
 allBands={f['id']:bands(f,rots.get(f['id'])) for f in F}
 rows=[];cross=[]
 for id in ids:
  f=next(f for f in F if f['id']==id);b=allBands[id]
  row={'fixtureId':id,'model':f['model'],'heading':rots[id],'scopeRegions':b,'outsideFloorMm2':{k:a[2]*a[3]-ov(a,floor)for k,a in b.items()},'outsideKitchenMm2':{k:a[2]*a[3]-ov(a,kitchen)for k,a in b.items()},'wallHitMm2':{k:ov(a,wall_box)for k,a in b.items()},'priorHROpenRefHitMm2':{k:ov(a,hrOpen)for k,a in b.items()},'otherFloorCount':23,'wallCount':1,'utility':pointrow(f,rots[id])}
  assert not any(row['wallHitMm2'].values()) and not any(row['priorHROpenRefHitMm2'].values())
  for other,b2 in allBands.items():
   if other==id:continue
   for k,a in b.items():
    for l,bb in b2.items():
     area=ov(a,bb)
     if area>0:cross.append({'target':id,'targetRegion':k,'other':other,'otherRegion':l,'areaMm2':area})
  rows.append(row)
 assert len(cross)==1 and cross[0]['target']==ids[0] and cross[0]['targetRegion']=='authorSideWorldLeft' and cross[0]['other']=='fixture-fictional-ramen-yoru-prep' and cross[0]['otherRegion']=='authorSideWorldRight' and cross[0]['areaMm2']==30000
 assert all(v==0 for r in rows for k,v in r['outsideFloorMm2'].items()if k!='authorFront')
 arms.append({'label':label,'shadowOnly':mask!=0,'rows':rows,'positiveCross':cross,'newCrossVsA':[]})
 assert arms[0]['positiveCross']==arms[-1]['positiveCross']
assert [sum(x['outsideFloorMm2']['authorFront']for x in a['rows'])for a in arms]==[1170000,390000,780000,0]
old=Path('/tmp/yoru-hierarchy-private-v1-compact1470-actual/private-yoru-hierarchy-reference.zip');svg=Path('/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-ordinary-plan.svg')
assert H(old.read_bytes())=='ed850d152f7e4b017bb089d12098df6d636187b395bf78deb545acf803910d32';assert H(svg.read_bytes())=='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296'
assert H(NATIVE.read_bytes())==SHA
result={'terminal':'PASS_READ_ONLY_YORU_FOUR_SANITARY_ORIENTATION_ARMS_STATIC_ONLY','sourceSHA':SHA,'sourceBytes':len(raw),'placementCount':24,'sourceEvidencePins':pins,'arms':arms,'bodyCollisionPositiveAny':False,'sideHintHoldUnchangedMm2':30000,'manufacturerFrontMinimumUnknown':True,'actualInstallationOrPipeAdmission':False,'actualRouteAdmission':False,'nativeMutation':False,'actualRotationExecuted':False,'combinedExecutionAuthorized':False,'priority':{'id':ids[0],'reason':'largest isolated authored-front recovery (780000 vs390000 mm2), no newly positive/increased body or authored-band intersection, existing side hint exactly unchanged, already proven East34 native/GLB method; BS2 work sink distinct from handwashing; BSHD conflicting drain diameter and separate utility review retain HOLD','unresolved':{'existingSinkPrepSideHintOverlapMm2':30000,'bshdFrontStillOutsideMm2':390000,'bshdDiameterConflict':['25A','50A'],'bshdSelectedDiameter':None,'actualUtilityConnection':False}},'Y1':{'historicalArchiveSHA':'ed850d152f7e4b017bb089d12098df6d636187b395bf78deb545acf803910d32','historicalOrdinaryJisSvgSHA':'35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296','sourceExactOldOnly':True,'candidateRequiresFreshSourceOrNoY1Authority':True,'actualCandidateY1TestRun':False,'oldOrdinaryFitResultNotReconstructed':True}}
# Exact Decimal area and coordinate arithmetic, then losslessly convert integer-valued decimals.
print(json.dumps(result,ensure_ascii=False,indent=2,default=lambda x:int(x)if x==int(x) else str(x)))
