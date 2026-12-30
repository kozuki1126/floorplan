import pathlib,hashlib,json,struct,collections
from decimal import Decimal as D
P=pathlib.Path
SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
PRESET='panasonic-sar350tvc-open-three-shelf-glass-sides'; ALT='panasonic-sar-es120fu-open-glass'
SHA='69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f'
PINS={'lib/verifiedImportRegistry.ts':'ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b','data/fixtureAssets.ts':'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2','components/ThreePreview.tsx':'b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154','assets/builtin/'+PRESET+'-v0.1.0-near.glb':SHA}
H=lambda b:hashlib.sha256(b).hexdigest()
for n,v in PINS.items():assert H((SRC/n).read_bytes())==v
assert 'frontAlignment.rotation.y=Math.PI' in (SRC/'components/ThreePreview.tsx').read_text()
reg=(SRC/'lib/verifiedImportRegistry.ts').read_text();assert PRESET in reg and SHA in reg
b=(SRC/('assets/builtin/'+PRESET+'-v0.1.0-near.glb')).read_bytes();assert len(b)==66852
magic,version,total,n,chunk=struct.unpack_from('<4sIIII',b)
assert magic==b'glTF' and version==2 and total==len(b) and chunk==0x4e4f534a
g=json.loads(b[20:20+n]);assert len(g['meshes'])==5 and len(g['materials'])==4
extras=g['nodes'][g['scenes'][g['scene']]['nodes'][0]]['extras']
assert extras['assetId']==PRESET and extras['frontOpen'] is True and extras['shelfCount']==3 and extras['supportSurface'] is False and extras['completeInstallationEnvelope'] is False
meshes=[]
for mesh in g['meshes']:
 for p in mesh['primitives']:
  a=g['accessors'][p['attributes']['POSITION']]; meshes.append({'mesh':mesh['name'],'material':g['materials'][p['material']]['name'],'triangles':g['accessors'][p['indices']]['count']//3,'min':a['min'],'max':a['max']})
assert sum(x['triangles'] for x in meshes)==1242
# Exact local scalar plan geometry, same 0/90/180/270 convention as source audit.
mm=lambda x:D(str(x))*1000
Z=D(0)
rot={0:(1,0),90:(0,1),180:(-1,0),270:(0,-1)}
def area(a,b):return max(Z,min(a[2],b[2])-max(a[0],b[0]))*max(Z,min(a[3],b[3])-max(a[1],b[1]))
def bounds(f,local,ang=None):
 x,y,w,d=map(mm,(f['x'],f['y'],f['width'],f['depth']));cx=x+w/2;cy=y+d/2
 a,b=rot[f['rotation'] if ang is None else ang];x0,y0,x1,y1=local
 pts=[(cx+a*u-b*v,cy+b*u+a*v) for u in (x0,x1) for v in (y0,y1)]
 return min(q[0]for q in pts),min(q[1]for q in pts),max(q[0]for q in pts),max(q[1]for q in pts)
def closed(f):
 w,d=map(mm,(f['width'],f['depth']));return bounds(f,(-w/2,-d/2,w/2,d/2))
def wallbox(w):
 x,y=map(mm,(w['start']['x'],w['start']['y']));a,b=map(mm,(w['end']['x'],w['end']['y']));t=mm(w['thickness'])/2
 assert (x==a)!=(y==b)
 return min(x,a)-t,min(y,b)-t,max(x,a)+t,max(y,b)+t
def front_dist(box,b,ang):
 # nearest axis-directed longitudinal distance over positive width projection only
 x,y,X,Y=box;a,c,A,C=b
 if ang in (90,270):
  if min(Y,C)<=max(y,c):return None
  if ang==90 and A>X:return max(Z,a-X)
  if ang==270 and a<x:return max(Z,x-A)
 else:
  if min(X,A)<=max(x,a):return None
  if ang==180 and C>Y:return max(Z,c-Y)
  if ang==0 and c<y:return max(Z,y-C)
 return None
inputs=[('HIBIKI','/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',28,2,2),('LOCAL','/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',33,6,1)]
rows=[];alts=[]
for sample,path,pin,n,k,v in inputs:
 raw=P(path).read_bytes();assert H(raw)==pin;doc=json.loads(raw);assert len(doc['fixtures'])==n and not doc['obstacles'] and not doc['verticalConnections']
 W,T=mm(doc['project']['frontage']),mm(doc['project']['depth']);fp=doc['project']['footprint'];r,=fp['base']['regions'];assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'] and not r['holes'] and {(mm(p['x']),mm(p['y'])) for p in r['outer']['points']}=={(Z,Z),(W,Z),(W,T),(Z,T)}
 targets=[f for f in doc['fixtures'] if f.get('assetPresetId')==PRESET];otheralts=[f for f in doc['fixtures'] if f.get('assetPresetId')==ALT];assert len(targets)==k and len(otheralts)==v
 alts.extend({'sample':sample,'id':f['id'],'heading':f['rotation'],'dimsMm':[mm(f[x]) for x in ('width','depth','height')]}for f in otheralts)
 for f in targets:
  w,d,h=map(mm,(f['width'],f['depth'],f['height']));assert (w,d,h)==(890,600,1500) and f['placementMode']=='floor' and f['model']=='SAR-350TVC'
  typ,=[t for t in doc['fixtureTypes'] if t['id']==f['fixtureTypeId']];asset,=[a for a in doc['assets'] if a['id']==typ['assetModelId']]
  token=PRESET+'-0.1.0-near-'+SHA[:12];assert (asset['id'],asset['storageKey'],asset['byteLength'])==('builtin-'+token,'builtin:'+token,66852)
  assert tuple(mm(typ[q]) for q in ('width','depth','height'))==(w,d,h) and mm(typ['frontClearance'])==900 and mm(typ['sideClearance'])==100
  assert not any(q.get('supportFixtureId')==f['id'] for q in doc['fixtures'])
  floor=[(q['id'],closed(q)) for q in doc['fixtures'] if q['id']!=f['id'] and q['levelId']==f['levelId'] and q.get('placementMode') in ('floor',None) and q.get('phase')!='demolish']
  walls=[(q['id'],wallbox(q)) for q in doc['walls'] if q['levelId']==f['levelId'] and q.get('phase')!='demolish']
  level,=[q for q in doc['levels'] if q['id']==f['levelId']]
  def screen(ang):
   c=bounds(f,(-w/2,-d/2,w/2,d/2),ang)
   boxes={'closed':c,'authoredFront900':bounds(f,(-w/2,-d/2-900,w/2,-d/2),ang),
   'authoredSideLeft100':bounds(f,(-w/2-100,-d/2,-w/2,d/2),ang),'authoredSideRight100':bounds(f,(w/2,-d/2,w/2+100,d/2),ang)}
   out={}
   for label,q in boxes.items():
    out[label]={'boundsMm':q,'outsidePlanMm2':(q[2]-q[0])*(q[3]-q[1])-area(q,(Z,Z,W,T)),'wallHits':{i:area(q,b)for i,b in walls if area(q,b)>0},'fixtureHits':{i:area(q,b)for i,b in floor if area(q,b)>0}}
   fw=sorted((z,i) for i,b in walls if (z:=front_dist(c,b,ang)) is not None)
   ff=sorted((z,i) for i,b in floor if (z:=front_dist(c,b,ang)) is not None)
   rw=sorted((z,i) for i,b in walls if (z:=front_dist(c,b,(ang+180)%360)) is not None)
   return {'heading':ang,'front':{0:'north/-Y',90:'east/+X',180:'south/+Y',270:'west/-X'}[ang],'regions':out,'nearestFrontWallAlongWidthMm':fw[0]if fw else None,'nearestFrontFixtureAlongWidthMm':ff[0]if ff else None,'nearestRearWallAlongWidthMm':rw[0]if rw else None}
  a=screen(f['rotation']);b=screen((f['rotation']+180)%360) if sample=='HIBIKI' else None
  c=a['regions']['closed']['boundsMm']
  ceilings=[]
  for q in doc['ceilings']:
   if q['levelId']!=f['levelId']:continue
   x,y,ww,dd=map(mm,(q['x'],q['y'],q['width'],q['depth']))
   if area(c,(x,y,x+ww,y+dd))>0:ceilings.append({'id':q['id'],'nominalElevationMinusEquipmentH_mm':mm(q['elevation'])-h,'projectedOverlapMm2':area(c,(x,y,x+ww,y+dd))})
  rows.append({'sample':sample,'nativeSHA':pin,'id':f['id'],'levelNominalHMinusEquipmentH_mm':mm(level['height'])-h,'registeredCeilingReferences':ceilings,'A':a,'hypotheticalSameCenter180Turn_B':b,'otherFloorCount':len(floor),'wallCount':len(walls)})
 assert H(P(path).read_bytes())==pin
assert len(rows)==8 and len(alts)==3
out={'terminal':'PASS_SAR350_EXISTING_LINK_AND_STATIC_DIRECTION_SCREEN_ONLY','sourcePins':PINS,'rawSource':{'nearSHA':SHA,'bytes':66852,'meshRoles':meshes,'rootExtras':extras},'rows':rows,'otherSarSKUUnassessed':alts,'scope':'source read-only. Front 900 and side 100 are authored generic hints, not manufacturer minima; top nominal differences not verified ventilation clearance. Wall AABB does not subtract openings; no route or operation claim. No model, native edit, render, actual camera or stock claim.'}
print(json.dumps(out,indent=2,default=str))
