import pathlib,json,hashlib,struct,math
P=pathlib.Path('/tmp/cafe-asset-lane/east34.floorplan.json')
SRC=pathlib.Path('/tmp/floorplan-combined1504-initial-actual/candidate/src')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
want='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
assert sha(P)==want
d=json.loads(P.read_bytes()); assert len(d['fixtures'])==34
f,=[x for x in d['fixtures'] if x.get('assetPresetId')=='hoshizaki-jwe400tuc']
assert (f['model'],f['placementMode'],f['rotation'],f['locked'],f['sourceUrl'])==('JWE-400TUC','floor',0,False,'https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF')
assert [round(f[k]*1000) for k in ('x','y','width','depth','height')]==[2650,250,600,600,800]
assert not [x for x in d['fixtures'] if x.get('supportFixtureId')==f['id']]
t,=[x for x in d['fixtureTypes'] if x['id']==f['fixtureTypeId']]
assert t['frontClearance']==.9 and t['sideClearance']==.1 and t['utilities']==[]
a,=[x for x in d['assets'] if x['id']==t['assetModelId']]
near='0a858b39a2e29f69df2eb4868697a1fd8f1f13d2fd0075dcf180779221399cb6'
assert (a['id'],a['storageKey'],a['byteLength'])==('builtin-hoshizaki-jwe400tuc-0.1.2-near-'+near[:12],'builtin:hoshizaki-jwe400tuc-0.1.2-near-'+near[:12],106360)
glb=SRC/'assets/builtin/hoshizaki-jwe400tuc-v0.1.2-near.glb'; raw=glb.read_bytes(); assert sha(glb)==near and len(raw)==106360
magic,version,total,jlen,jtag=struct.unpack_from('<IIIII',raw);assert (magic,version,total,jtag)==(0x46546c67,2,len(raw),0x4e4f534a)
j=json.loads(raw[20:20+jlen]);blen,btag=struct.unpack_from('<II',raw,20+jlen);assert btag==0x004e4942 and 28+jlen+blen==len(raw);binary=raw[28+jlen:]
assert len(j['materials'])==4 and len(j['meshes'])==4 and j.get('images',[])==[]
roles={}
for mesh in j['meshes']:
 for prim in mesh['primitives']:
  acc=j['accessors'][prim['attributes']['POSITION']]; view=j['bufferViews'][acc['bufferView']]; assert acc['componentType']==5126 and acc['type']=='VEC3' and not acc.get('sparse')
  pos=[struct.unpack_from('<fff',binary,view.get('byteOffset',0)+acc.get('byteOffset',0)+i*view.get('byteStride',12)) for i in range(acc['count'])]
  name=j['materials'][prim['material']]['name'];assert name not in roles
  tri=j['accessors'][prim['indices']]['count']//3
  roles[name]={'triangles':tri,'positionBoundsMm':[[round(min(v[k] for v in pos)*1000,6) for k in range(3)],[round(max(v[k] for v in pos)*1000,6) for k in range(3)]]}
assert sum(v['triangles'] for v in roles.values())==1816
door=roles['Door stainless panel proxy']['positionBoundsMm'];assert 266.99<door[0][2]<267.01 and 299.99<door[1][2]<300.01
three=SRC/'components/ThreePreview.tsx';reg=SRC/'lib/verifiedImportRegistry.ts'
assert sha(three)=='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
assert sha(reg)=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
assert "frontAlignment.rotation.y=Math.PI" in three.read_text() and near in reg.read_text()
fp=d['project']['footprint']; assert fp['schemaVersion']==4 and fp['coordinateUnit']=='m' and not fp['levelOverrides'];r,=fp['base']['regions'];assert not r['holes'] and r['outer']['points']==[{'x':0,'y':0},{'x':9,'y':0},{'x':9,'y':11.5},{'x':0,'y':11.5}]
kitchen,=[x for x in d['zones'] if x['kind']=='kitchen']; assert [round(kitchen[key]*1000) for key in ('x','y','width','depth')]==[0,0,9000,3250]
assert not d['obstacles'] and not d['verticalConnections']
mm=lambda x:round(x*1000)
floors=[x for x in d['fixtures'] if x.get('placementMode') in (None,'floor') and x['levelId']==f['levelId'] and x['id']!=f['id']]
assert len(floors)==28 and all(x['rotation'] in (0,180) for x in floors)
rect=lambda x:[mm(x[key]) for key in ('x','y','width','depth')]
others=[(x['id'],rect(x)) for x in floors]
walls=[]
for w in d['walls']:
 assert w['levelId']==f['levelId'];p,q=w['start'],w['end'];t=mm(w['thickness']);x0,x1=sorted([mm(p['x']),mm(q['x'])]);y0,y1=sorted([mm(p['y']),mm(q['y'])]);assert x0==x1 or y0==y1
 # Full conservative uncut stroke; no opening/height relief, overbound square end caps.
 walls.append((w['id'],[x0-t/2,y0-t/2,x1-x0+t,y1-y0+t]))
assert len(walls)==3
def intersect(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def distance(a,b):return math.hypot(max(0,b[0]-a[0]-a[2],a[0]-b[0]-b[2]),max(0,b[1]-a[1]-a[3],a[1]-b[1]-b[3]))
def check(q):
 def hits(items):return [{'id':name,'areaMm2':intersect(q,b)} for name,b in items if intersect(q,b)>0]
 def nearest(items):return sorted([{'id':n,'aabbSeparationMm':round(distance(q,b),3)} for n,b in items],key=lambda v:v['aabbSeparationMm'])[:3]
 return {'boundsMm':q,'floorOutsideMm2':q[2]*q[3]-intersect(q,[0,0,9000,11500]),'kitchenOutsideMm2':q[2]*q[3]-intersect(q,[0,0,9000,3250]),'otherFloorHits':hits(others),'fullWallStrokeHits':hits(walls),'nearestOtherFloorAabb':nearest(others),'nearestWallStrokeAabb':nearest(walls)}
A={'heading':0,'closed':check([2650,250,600,600]),'manufacturerOpenReference':check([2650,-141,600,991]),'authorFront900':check([2650,-650,600,900])}
B={'heading':180,'closed':check([2650,250,600,600]),'manufacturerOpenReference':check([2650,250,600,991]),'authorFront900':check([2650,850,600,900])}
assert A['manufacturerOpenReference']['floorOutsideMm2']==84600 and A['authorFront900']['floorOutsideMm2']==390000
for q in ('closed','manufacturerOpenReference','authorFront900'):
 assert not B[q]['floorOutsideMm2'] and not B[q]['kitchenOutsideMm2'] and not B[q]['otherFloorHits'] and not B[q]['fullWallStrokeHits']
assert sha(P)==want
print(json.dumps({'status':'READ_ONLY_STATIC_AABB_PASS_CANDIDATE_ONLY','nativeSHA':want,'assetSHA':near,'assetBytes':len(raw),'roles':roles,'alignmentSourceSHA':sha(three),'registrySHA':sha(reg),'fixtureId':f['id'],'manufacturerDrawing':{'url':f['sourceUrl'],'drawing':'D33654','revisionDate':'2025-03-10','creationDate':'2023-01-06','nominalMm':[600,600,800],'adjustableHeightTopMm':820,'frontOpenExtensionReferenceMm':391,'totalOpenDepthReferenceMm':991,'doorOpeningClearHeightMm':370,'bodyMarginApproxMm':10,'separateVentPipeSpaceRequired':True,'staticReferenceOnly':True},'otherFloorCount':len(floors),'wallCount':len(walls),'noSupportsNoObstaclesNoVerticalConnections':True,'authorFrontClearanceMm':900,'authorSideClearanceMm':100,'A':A,'B':B,'gapOutsideNorthMm':141,'nativeMutation':False,'actualNativeHeading':False,'fullGLBOrRender':False,'physicalInstallationOrAirflow':False,'operationalHygieneOrRoute':False},ensure_ascii=False,indent=2))
