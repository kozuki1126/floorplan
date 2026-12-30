#!/usr/bin/env python3
"""East34 true BS2/RT/JWE B3 → BSHD-only B4 shadow, read-only exact arithmetic."""
from pathlib import Path
import json,hashlib,struct
from decimal import Decimal as D
P=Path(__file__).resolve().parent;SRC=Path('/tmp/floorplan-combined1504-initial-actual/candidate')
B=Path('/tmp/bs2-east34-b2-native-worker-actual-archive-v1/east34-rt120-jwe400-bs2-orientation-v3.floorplan.json');OLD=Path('/tmp/cafe-asset-lane/east34.floorplan.json')
H=lambda b:hashlib.sha256(b).hexdigest();b=B.read_bytes();old=OLD.read_bytes();assert len(b)==66228 and H(b)=='4ee6a940b6ac67c9ec916eff6241a6e1f4c877892be8cdd027873327db188add' and H(old)=='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
d=json.loads(b);hist=json.loads(old);inv=json.loads(b)
sink='fixture-fictional-cafe-morning-light-sink';wash='fixture-fictional-cafe-morning-light-wash';prep='fixture-fictional-cafe-morning-light-prep'
jwe='fixture-fictional-cafe-morning-light-dish';rt='fixture-fictional-cafe-morning-light-cold-table-reference'
for k in [sink,jwe,rt]:
 f,=[f for f in inv['fixtures']if f['id']==k];assert f['rotation']==180;f['rotation']=0
assert inv==hist
PINS={'bs2-source-receipt.json':'ebcd7e12ebd94276944ad84357214c2217e194364032e925dc457f4e24d11a35','bshd-source-receipt.json':'5bf949ba6f925edc7ed958d6b15e706c1cd789dac6f59d49ac80663e2553b6b0','bshd-v3-receipt.json':'2b306ba70ba9ec05435eb6756fb2da34c0b8617aabb2e1a8a1880eb731cbbb2d'}
r={}
for n,h in PINS.items():raw=(P/n).read_bytes();assert H(raw)==h;r[n]=json.loads(raw)
src=r['bshd-source-receipt.json'];v3=r['bshd-v3-receipt.json'];oldRow,=[q for q in v3['rows']if q['sample']=='East34'];assert oldRow['officialDrainXYmm']==[3700,495] and oldRow['cgProxyDrainXYmm']==[3700,465] and oldRow['selectedDrainNominal'] is None and oldRow['sourceWaterPlanYmm'] is None
assert src['manufacturerSources']['drainNominalDrawingAndCatalog']=='50A' and src['manufacturerSources']['drainNominalCurrentSiteTable']=='25A'
F=d['fixtures'];T={t['id']:t for t in d['fixtureTypes']};A={a['id']:a for a in d['assets']};mm=lambda x:D(str(x))*1000
assert len(F)==34 and len(d['walls'])==3 and not d['obstacles'] and not d['verticalConnections'];Ffloor=[x for x in F if x.get('placementMode','floor')=='floor'];assert len(Ffloor)==29
f,=[f for f in F if f['id']==wash];assert f==next(f for f in hist['fixtures']if f['id']==wash)
assert (f['assetPresetId'],f['model'],f['shapeKey'],f['rotation'],f['locked'],f['placementMode'])==('maruzen-bshd064h','BSHD-064H','handwash-dispenser-stand',0,False,'floor')
assert [mm(f[k])for k in ['x','y','width','depth','height']]==[3400,250,600,450,1250] and f['sourceUrl']=='https://www.maruzen-kitchen.co.jp/catalog/pdf/44516.pdf#page=2'
t=T[f['fixtureTypeId']];assert t['utilities']==[] and [mm(t[k])for k in ['frontClearance','sideClearance']]==[900,100]
asset=A[t['assetModelId']];assert (asset['id'],asset['storageKey'],asset['byteLength'])==('builtin-maruzen-bshd064h-0.1.2-near-f597377f2138','builtin:maruzen-bshd064h-0.1.2-near-f597377f2138',69696)
assert not any(x.get('supportFixtureId')==wash for x in F)
# Exact raw source GLB and actual lower 148 fitting vertices; no connector or Z inference.
g=(SRC/'src/assets/builtin/maruzen-bshd064h-v0.1.2-near.glb').read_bytes();assert len(g)==69696 and H(g)=='f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06'
L=struct.unpack_from('<I',g,12)[0];j=json.loads(g[20:20+L]);BIN=g[28+L:];roles={};lower=None
for n in j['nodes']:
 if 'mesh' not in n:continue
 for p in j['meshes'][n['mesh']]['primitives']:
  mat=j['materials'][p['material']]['name'];a=j['accessors'][p['attributes']['POSITION']];roles[mat]=j['accessors'][p['indices']]['count']//3
  if mat=='Polished stainless fittings proxy':
   v=j['bufferViews'][a['bufferView']];offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',12)
   pts=[struct.unpack_from('<fff',BIN,offset+i*stride)for i in range(a['count'])];subset=[x for x in pts if x[1]<.8];assert len(subset)==148
   lower=[[round(min(x[k]for x in subset)*1000,4)for k in range(3)],[round(max(x[k]for x in subset)*1000,4)for k in range(3)]]
assert roles=={'Control black polymer and recess proxy':48,'Polished stainless fittings proxy':320,'Satin stainless steel proxy':824,'White dispenser polymer proxy':216}
assert lower==[[-32,567,-22],[32,696,42]];assert [(lower[0][k]+lower[1][k])/2 for k in [0,2]]==[0,10]
def box(f,l=None,r=None):
 x,y,w,h=map(mm,(f['x'],f['y'],f['width'],f['depth']));r=f['rotation']if r is None else r;c=x+w/2,y+h/2;u,v,a,b=l or(-w/2,-h/2,w,h);cos,sin={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}[r];pts=[(c[0]+cos*i-sin*j,c[1]+sin*i+cos*j)for i in[u,u+a]for j in[v,v+b]];xx,yy=zip(*pts);return min(xx),min(yy),max(xx)-min(xx),max(yy)-min(yy)
def bands(f,r=None):
 w,h=mm(f['width']),mm(f['depth']);t=T[f['fixtureTypeId']];front,side=mm(t['frontClearance']),mm(t['sideClearance']);assert front==900 and side==100;sides=sorted([box(f,(-w/2-side,-h/2,side,h),r),box(f,(w/2,-h/2,side,h),r)])
 return {'body':box(f,r=r),'authorFront':box(f,(-w/2,-h/2-front,w,front),r),'authorSideWorldLeft':sides[0],'authorSideWorldRight':sides[1]}
def ov(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))

floor=(0,0,9000,11500);kitchen=(0,0,9000,3250)
walls=[]
for w in d['walls']:
 x,y=mm(w['start']['x']),mm(w['start']['y']);xx,yy=mm(w['end']['x']),mm(w['end']['y']);t=mm(w['thickness']);walls.append((min(x,xx)-(t/2 if x==xx else 0),min(y,yy)-(t/2 if y==yy else 0),abs(xx-x)+(t if x==xx else 0),abs(yy-y)+(t if y==yy else 0)))
ref={jwe:(2650,250,600,991),rt:(4604,250,1492,1007)}
arms=[]
for rot in [0,180]:
 BB={f['id']:bands(f,rot if f['id']==wash else None)for f in Ffloor};cross=[];rows=[]
 for k in [sink,jwe,rt,wash]:
  a=BB[k];out={i:x[2]*x[3]-ov(x,floor)for i,x in a.items()};kit={i:x[2]*x[3]-ov(x,kitchen)for i,x in a.items()}
  assert out==kit and out=={'body':0,'authorFront':390000 if k==wash and rot==0 else 0,'authorSideWorldLeft':0,'authorSideWorldRight':0}
  assert all(ov(x,w)==0 for x in a.values() for w in walls)
  for other,ob in BB.items():
   if other==k:continue
   for i,x in a.items():
    for l,y in ob.items():
     area=ov(x,y)
     if area>0:cross.append({'target':k,'targetRegion':i,'other':other,'otherRegion':l,'areaMm2':area})
  refs=[(other,i,ov(x,y)) for other,y in ref.items() if other!=k for i,x in a.items() if ov(x,y)>0]
  assert not refs
  rows.append({'fixtureId':k,'heading':rot if k==wash else 180,'bands':a,'floorOutside':out,'kitchenOutside':kit})
 for k,env in ref.items():
  assert env[2]*env[3]==ov(env,floor)==ov(env,kitchen) and all(ov(env,w)==0 for w in walls)
  assert all(ov(env,q['body'])==0 for i,q in BB.items() if i!=k)
 assert ov(ref[jwe],ref[rt])==0
 # Entire floor planar author/body pair list: changes cannot hide unrelated overlaps.
 allcross=[]
 ids=list(BB)
 for i,k in enumerate(ids):
  for other in ids[i+1:]:
   for a,x in BB[k].items():
    for region,y in BB[other].items():
     if ov(x,y)>0:allcross.append([k,a,other,region,ov(x,y)])
 source=[3700,475+(20 if rot==0 else -20)];cg=[3700,475+(-10 if rot==0 else 10)]
 arms.append({'headingWash':rot,'rows':rows,'cross':cross,'allFloorPairs':allcross,'officialDrainXYmm':source,'cgProxyDrainXYmm':cg,'sourceMinusModelYmm':source[1]-cg[1],'shelfHoleCGXYmm':[3700,475],'selectedDiameter':None,'waterPlanYmm':None,'waterFLmm':970,'sourceDrainZmm':None,'connectionId':None})
assert arms[0]['cross']==arms[1]['cross'] and arms[0]['allFloorPairs']==arms[1]['allFloorPairs'];assert H(B.read_bytes())==H(b)
print(json.dumps({'terminal':'PASS_READ_ONLY_EAST34_TRUE_B3_BSHD_B4_SHADOW_ONLY','sourceB3':H(b),'historicalSHA':H(old),'actualSource34':True,'floorCount':len(Ffloor),'walls':walls,'manufacturerEnvelope':ref,'arms':arms,'priorThreeHeadingsUnchanged':True,'newWorsening':False,'priorSourceAndModelGeometry':{'nearSHA':H(g),'bytes':len(g),'roles':roles,'lowerVertexCutoffLocalYm':.8,'lowerVertexCount':148,'lowerBoundsMm':lower,'rawCenterXZMm':[0,10],'authoredCGLocalPlanYmm':-10},'manufacturerDiameterConflict':['25A','50A'],'selectedDrainNominal':None,'manufacturerForwardThreshold':None,'actualPipeConnection':False,'physicalHygieneInstallationRoute':False,'nativeActual':False,'nativeMutation':False},ensure_ascii=False,indent=2,default=lambda x:int(x)if x==int(x)else str(x)))
