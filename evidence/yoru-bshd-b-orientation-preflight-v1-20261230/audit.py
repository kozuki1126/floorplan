#!/usr/bin/env python3
"""YORU true BS2 B → BSHD-only B2 shadow, read-only exact arithmetic."""
from pathlib import Path
import json,hashlib,struct
from decimal import Decimal as D
P=Path(__file__).resolve().parent;SRC=Path('/tmp/floorplan-combined1504-initial-actual/candidate')
B=Path('/tmp/bs2-yoru-native-worker-actual-archive-v1/yoru-bs2-orientation-v1.floorplan.json');OLD=Path('/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json')
H=lambda b:hashlib.sha256(b).hexdigest();b=B.read_bytes();old=OLD.read_bytes();assert len(b)==49034 and H(b)=='d01e6b9a3580c3f9cca97c5c1cfc0f3e6f07bbd4f2373682a61121a7269b95dc' and H(old)=='e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'
d=json.loads(b);hist=json.loads(old);inv=json.loads(b)
sink='fixture-fictional-ramen-yoru-sink';wash='fixture-fictional-ramen-yoru-wash';prep='fixture-fictional-ramen-yoru-prep'
f,=[f for f in inv['fixtures']if f['id']==sink];assert f['rotation']==180;f['rotation']=0;assert inv==hist
PINS={'bs2-source-receipt.json':'ebcd7e12ebd94276944ad84357214c2217e194364032e925dc457f4e24d11a35','bshd-source-receipt.json':'5bf949ba6f925edc7ed958d6b15e706c1cd789dac6f59d49ac80663e2553b6b0','bshd-v3-receipt.json':'2b306ba70ba9ec05435eb6756fb2da34c0b8617aabb2e1a8a1880eb731cbbb2d','four-arm-receipt.json':'74345dc7827084491f025fc6d730d93910d936242e35ac0136b13773842b7837'}
r={}
for n,h in PINS.items():raw=(P/n).read_bytes();assert H(raw)==h;r[n]=json.loads(raw)
src=r['bshd-source-receipt.json'];v3=r['bshd-v3-receipt.json'];oldRow,=[q for q in v3['rows']if q['sample']=='YORU'];assert oldRow['officialDrainXYmm']==[6300,495] and oldRow['cgProxyDrainXYmm']==[6300,465] and oldRow['selectedDrainNominal'] is None and oldRow['sourceWaterPlanYmm'] is None
assert src['manufacturerSources']['drainNominalDrawingAndCatalog']=='50A' and src['manufacturerSources']['drainNominalCurrentSiteTable']=='25A'
F=d['fixtures'];T={t['id']:t for t in d['fixtureTypes']};A={a['id']:a for a in d['assets']};mm=lambda x:D(str(x))*1000
assert len(F)==24 and len(d['walls'])==1 and not d['obstacles'] and not d['verticalConnections'];assert all(f.get('placementMode','floor')=='floor' for f in F)
f,=[f for f in F if f['id']==wash];assert f==next(f for f in hist['fixtures']if f['id']==wash)
assert (f['assetPresetId'],f['model'],f['shapeKey'],f['rotation'],f['locked'],f['placementMode'])==('maruzen-bshd064h','BSHD-064H','handwash-dispenser-stand',0,False,'floor')
assert [mm(f[k])for k in ['x','y','width','depth','height']]==[6000,250,600,450,1250] and f['sourceUrl']=='https://www.maruzen-kitchen.co.jp/catalog/pdf/44516.pdf#page=2'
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
floor=(0,0,8000,11500);kitchen=(0,0,8000,3800);wall=(0,11420,8000,160);hr=(442,2442,1316,1191)
arms=[]
for rot in [0,180]:
 BB={f['id']:bands(f,rot if f['id']==wash else None)for f in F};cross=[]
 rows=[]
 for k in [sink,wash]:
  a=BB[k];bodies=[f for f in F if f['id']!=k];assert len(bodies)==23
  out={i:x[2]*x[3]-ov(x,floor)for i,x in a.items()};kit={i:x[2]*x[3]-ov(x,kitchen)for i,x in a.items()};assert out==kit and out=={'body':0,'authorFront':390000 if k==wash and rot==0 else 0,'authorSideWorldLeft':0,'authorSideWorldRight':0}
  assert all(ov(x,wall)==ov(x,hr)==0 for x in a.values())
  for other,ob in BB.items():
   if other==k:continue
   for i,x in a.items():
    for l,y in ob.items():
     area=ov(x,y)
     if area>0:cross.append({'target':k,'targetRegion':i,'other':other,'otherRegion':l,'areaMm2':area})
  rows.append({'fixtureId':k,'heading':180 if k==sink else rot,'bands':a,'floorOutside':out,'kitchenOutside':kit})
 assert cross==[{'target':sink,'targetRegion':'authorSideWorldLeft','other':prep,'otherRegion':'authorSideWorldRight','areaMm2':30000}]
 source=[6300,475+(20 if rot==0 else -20)];cg=[6300,475+(-10 if rot==0 else 10)]
 arms.append({'headingWash':rot,'rows':rows,'cross':cross,'officialDrainXYmm':source,'cgProxyDrainXYmm':cg,'sourceMinusModelYmm':source[1]-cg[1],'shelfHoleCGXYmm':[6300,475],'selectedDiameter':None,'waterPlanYmm':None,'waterFLmm':970,'sourceDrainZmm':None,'connectionId':None})
 # Cross-check prior B-only shadow and D both shadow, not borrow prior result as actual.
 prev=r['four-arm-receipt.json']['arms'][1 if rot==0 else 3];assert prev['positiveCross']==cross
 assert all(x['floorOutside']==z['outsideFloorMm2']for x,z in zip(rows,prev['rows']))
assert arms[0]['cross']==arms[1]['cross'];assert H(B.read_bytes())==H(b)
print(json.dumps({'terminal':'PASS_READ_ONLY_YORU_TRUE_B_BSHD_B2_SHADOW_ONLY','sourceB':H(b),'historicalSHA':H(old),'actualSource24':True,'arms':arms,'priorBS2Unchanged':True,'retainedBS2PrepAuthorSideHoldMm2':30000,'newWorsening':False,'priorSourceAndModelGeometry':{'nearSHA':H(g),'bytes':len(g),'roles':roles,'lowerVertexCutoffLocalYm':.8,'lowerVertexCount':148,'lowerBoundsMm':lower,'rawCenterXZMm':[0,10],'authoredCGLocalPlanYmm':-10},'manufacturerDiameterConflict':['25A','50A'],'selectedDrainNominal':None,'manufacturerForwardThreshold':None,'actualPipeConnection':False,'physicalHygieneInstallationRoute':False,'nativeActual':False,'nativeMutation':False},ensure_ascii=False,indent=2,default=lambda x:int(x)if x==int(x)else str(x)))
