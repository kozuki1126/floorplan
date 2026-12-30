import pathlib,hashlib,json,struct,zipfile
from decimal import Decimal as D
P=pathlib.Path;SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
PRESET='maruzen-bs2-126n';SHA='53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a'
H=lambda b:hashlib.sha256(b).hexdigest()
PINS={'lib/verifiedImportRegistry.ts':'ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b','data/fixtureAssets.ts':'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2','components/ThreePreview.tsx':'b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154','assets/builtin/'+PRESET+'-v0.1.1-near.glb':SHA}
for n,v in PINS.items():assert H((SRC/n).read_bytes())==v
assert 'frontAlignment.rotation.y=Math.PI' in (SRC/'components/ThreePreview.tsx').read_text()
reg=(SRC/'lib/verifiedImportRegistry.ts').read_text();assert PRESET in reg and SHA in reg
types=(SRC/'types.ts').read_bytes();assert b"export type UtilityKind = 'power' | 'water' | 'drain'" in types and b'utilities: UtilityRequirement[];' in types
b=(SRC/('assets/builtin/'+PRESET+'-v0.1.1-near.glb')).read_bytes();assert len(b)==173480
magic,version,total,n,chunk=struct.unpack_from('<4sIIII',b);assert magic==b'glTF' and version==2 and total==len(b) and chunk==0x4e4f534a
g=json.loads(b[20:20+n]);assert len(g['meshes'])==4 and len(g['materials'])==4
extras=g['nodes'][g['scenes'][g['scene']]['nodes'][0]]['extras'];assert extras['assetId']==PRESET and extras['placementMode']=='floor' and 'empty dry' in extras['state']
meshes=[]
for mesh in g['meshes']:
 for p in mesh['primitives']:
  a=g['accessors'][p['attributes']['POSITION']]; meshes.append({'mesh':mesh['name'],'material':g['materials'][p['material']]['name'],'triangles':g['accessors'][p['indices']]['count']//3,'min':a['min'],'max':a['max']})
assert sum(x['triangles'] for x in meshes)==3376
# Archived exact modeling reference; no model or actual ray execution.
zpath=P('floorplan-restored/assets/pilots/maruzen-bs2-126n-v0.1.1-candidate.zip')
assert H(zpath.read_bytes())=='24367bda51b5bb0f8aaf0f9341b2011311937d5ab0d668a3281d0a80cb8dce75'
with zipfile.ZipFile(zpath)as z:
 generator=z.read('generate_bs2126n.py');assert H(generator)=='cb887aa4c78156273f015f4120c34b39d30bbbab9deec77bf75b116173aaa8f2'
 assert b'cx=sx*.2875;dx=sx*.290;dy=.025' in generator and b'mouth=rounded(cx,0,.545,.460,.005,.800,n)'in generator
 md=z.read('maruzen-bs2-126n.json');assert H(md)=='2ea6f6d079fec0bd02d7053817b5881d95c067473d7aad5f9aaacf405954f7e7'
 m=json.loads(md);assert m['axes']=='glTF +Y up +Z operator front' and m['dimensionsMm']=={'width':1200,'depth':600,'height':800}
 strict=z.read('strict-validation.json');assert H(strict)=='6a76f542e7f583fea248d2b648d03a863de4a92515ed550e2dddf227ace33844'
 assert all(x['pass']for x in json.loads(strict)) and json.loads(strict)[0]['sha256']==SHA
# Manufacturer drawing 07276,2018.8: x centers ±290, local rear-positive y+55 (245 from rear).
# Mouth center local y -30 (rear rim100/front40); model mouth y0. Model drain y+25.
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

inputs=[('East34','/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',34),('YORU','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',24),('MUGI','/tmp/mugi-flow/current30.floorplan.json','fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',30),('HIBIKI','/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',28)]
rows=[]
for sample,path,pin,n in inputs:
 raw=P(path).read_bytes();assert H(raw)==pin;doc=json.loads(raw);assert len(doc['fixtures'])==n and not doc['obstacles'] and not doc['verticalConnections']
 W,T=mm(doc['project']['frontage']),mm(doc['project']['depth']);fp=doc['project']['footprint'];r,=fp['base']['regions'];assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'] and not r['holes'] and {(mm(p['x']),mm(p['y'])) for p in r['outer']['points']}=={(Z,Z),(W,Z),(W,T),(Z,T)}
 f,=[f for f in doc['fixtures']if f.get('assetPresetId')==PRESET]
 w,d,h=map(mm,(f['width'],f['depth'],f['height']));assert (w,d,h)==(1200,600,800) and f['placementMode']=='floor' and f['model']=='BS2-126N' and f['rotation']==0
 typ,=[t for t in doc['fixtureTypes'] if t['id']==f['fixtureTypeId']];asset,=[a for a in doc['assets'] if a['id']==typ['assetModelId']]
 token=PRESET+'-0.1.1-near-'+SHA[:12];assert (asset['id'],asset['storageKey'],asset['byteLength'])==('builtin-'+token,'builtin:'+token,173480)
 assert tuple(mm(typ[q])for q in ('width','depth','height'))==(w,d,h) and mm(typ['frontClearance'])==900 and mm(typ['sideClearance'])==100 and typ['utilities']==[]
 assert not any(q.get('supportFixtureId')==f['id'] for q in doc['fixtures'])
 floor=[(q['id'],closed(q)) for q in doc['fixtures'] if q['id']!=f['id'] and q['levelId']==f['levelId'] and q.get('placementMode')in('floor',None) and q.get('phase')!='demolish']
 walls=[(q['id'],wallbox(q))for q in doc['walls']if q['levelId']==f['levelId'] and q.get('phase')!='demolish']
 level,=[q for q in doc['levels']if q['id']==f['levelId']]
 def screen(ang):
  c=bounds(f,(-w/2,-d/2,w/2,d/2),ang)
  boxes={'closed':c,'authoredFront900':bounds(f,(-w/2,-d/2-900,w/2,-d/2),ang),
  'authoredSideLeft100':bounds(f,(-w/2-100,-d/2,-w/2,d/2),ang),'authoredSideRight100':bounds(f,(w/2,-d/2,w/2+100,d/2),ang)}
  out={}
  for label,q in boxes.items():out[label]={'boundsMm':q,'outsidePlanMm2':(q[2]-q[0])*(q[3]-q[1])-area(q,(Z,Z,W,T)),'wallHits':{i:area(q,b)for i,b in walls if area(q,b)>0},'fixtureHits':{i:area(q,b)for i,b in floor if area(q,b)>0}}
  fw=sorted((z,i)for i,b in walls if (z:=front_dist(c,b,ang))is not None);ff=sorted((z,i)for i,b in floor if(z:=front_dist(c,b,ang))is not None)
  rw=sorted((z,i)for i,b in walls if(z:=front_dist(c,b,(ang+180)%360))is not None)
  def points(offset):
   # Reference projected vertical drain center points, not actual pipe route or facility connection.
   return [bounds(f,(D(x),D(offset),D(x),D(offset)),ang)[:2]for x in (-290,290)]
  return {'heading':ang,'front':{0:'north/-Y',180:'south/+Y'}[ang],'regions':out,'nearestFrontWallAlongWidthMm':fw[0] if fw else None,'nearestFrontFixtureAlongWidthMm':ff[0]if ff else None,'nearestRearWallAlongWidthMm':rw[0]if rw else None,'manufacturerVerticalDrainCenterXYmm':points(55),'modelApproximateDrainXYmm':points(25)}
 a=screen(0);candidate=screen(180)
 rows.append({'sample':sample,'nativeSHA':pin,'id':f['id'],'utilitiesNativeType':typ['utilities'],'physicalPlumbingLinksProven':False,'faucetModelPresent':False,'A':a,'hypotheticalSameCenter180_B':candidate,'otherFloorCount':len(floor),'wallCount':len(walls)})
 assert H(P(path).read_bytes())==pin
assert len(rows)==4
out={'terminal':'PASS_BS2126N_SOURCE_LINK_OPERATION_DIRECTION_STATIC_ONLY','sourcePins':PINS,'typesSHA':H(types),'rawSource':{'nearSHA':SHA,'bytes':173480,'meshRoles':meshes,'rootExtras':extras},'manufacturerDatum':{'model':'BS2-126N','drawing':'07276 / 2018.8','drainLocalXmm':[-290,290],'drainRearOffsetMm':245,'modelRearOffsetMm':275,'modelDrainOffsetTowardsFrontMm':30,'sourceRimFrontRearMm':[40,100],'modelRimFrontRearMm':[70,70],'modelBowlCenterShiftTowardsRearMm':30,'sourceNoNumericFrontWorkClearance':True},'rows':rows,'scope':'read-only exact native/model source; author front/side hints not manufacturer dimensions; source sink top accessible, nominal operator front is a design hypothesis; no new asset, pipe, model, placement, approval, actual camera, route or safety claim.'}
print(json.dumps(out,indent=2,default=str))
