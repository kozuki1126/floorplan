import json,hashlib,struct,math,zipfile,pathlib,csv
P=pathlib.Path(__file__).parent
sha=lambda b:hashlib.sha256(b).hexdigest()
b=(P/'business-asset-backlog.csv').read_bytes();assert sha(b)=='5ef0c66e511b699ffd85f61b3e869387d84f2385beb57f259b0c6a5857e5f469';rows={r['backlog_id']:r for r in csv.DictReader(b.decode().splitlines())};assert len(rows)==68
led=pathlib.Path('/tmp/next-essential-asset-inventory/asset-ledger.csv').read_bytes();assert sha(led)=='000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369'; reg=list(csv.DictReader(led.decode().splitlines()));assert len(reg)==157 and not any('USF-120AT3' in r['preset_model'] for r in reg)
raw=(P/'usf.zip').read_bytes();assert sha(raw)==rows['BL-040']['candidate_sha256']=='edd0c193e9107cfb04b235e49bd9668e83a398f188316eff25840a6fd4c47df7';z=zipfile.ZipFile(P/'usf.zip');assert z.testzip() is None
manifest={name:sha(z.read(name)) for name in z.namelist()};for_check=z.read('ORIGINAL-PASS-SHA256SUMS').decode().splitlines();assert len(for_check)==20
for line in for_check:
 h,n=line.split(maxsplit=1);assert manifest[n]==h
old=json.loads(z.read('raw/raw-verification-receipt.json'));assert old['status']=='RAW_GEOMETRY_PASS_ONLY';aid=old['assetId'];geoms={}
for lod,expected in [('near',5452),('mid',2332),('far',488)]:
 n='raw/'+aid+'-'+lod;glb=z.read(n+'.glb');meta=json.loads(z.read(n+'.json'));assert meta['assetId']==aid and meta['lod']==lod
 magic,v,length=struct.unpack_from('<4sII',glb);assert magic==b'glTF' and v==2 and length==len(glb); l,t=struct.unpack_from('<I4s',glb,12);assert t==b'JSON';j=json.loads(glb[20:20+l]);bl,bt=struct.unpack_from('<I4s',glb,20+l);assert bt==b'BIN\0' and 28+l+bl==length and j['buffers'][0]['byteLength']<=bl; binary=glb[28+l:];assert 'uri' not in j['buffers'][0] and not any(x in j for x in ['images','textures','extensionsUsed','animations','skins'])
 root=j['nodes'][j['scenes'][j['scene']]['nodes'][0]];assert root['extras']['assetId']==aid and root['extras']['model']=='USF-120AT3' and root['extras']['registrationApproved'] is False;assert root['extras']['lod']==lod and len(root['children'])==5
 def access(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert 'byteStride' not in v; n={'SCALAR':1,'VEC3':3}[a['type']];fmt={5126:'f',5123:'H',5125:'I'}[a['componentType']];s=struct.Struct('<'+fmt*n);offset=v.get('byteOffset',0)+a.get('byteOffset',0);assert offset+s.size*a['count']<=v.get('byteOffset',0)+v['byteLength'];return [s.unpack_from(binary,offset+s.size*k) for k in range(a['count'])]
 pts=[];roles={}
 for ni in root['children']:
  node=j['nodes'][ni];assert not any(k in node for k in ['matrix','rotation','translation','scale']);m=j['meshes'][node['mesh']];assert len(m['primitives'])==1;p=m['primitives'][0];assert p.get('mode',4)==4;pos=access(p['attributes']['POSITION']);idx=access(p['indices']);assert len(idx)%3==0 and max(i[0] for i in idx)<len(pos);assert all(math.isfinite(x) for v in pos for x in v);pts.extend(pos);role=j['materials'][p['material']]['name'];assert role==node['extras']['materialRole'];roles[role]=len(idx)//3
 assert len(roles)==5 and sum(roles.values())==expected; mins=[min(p[i] for p in pts)*1000 for i in range(3)];maxs=[max(p[i] for p in pts)*1000 for i in range(3)];assert all(abs(a-b)<.001 for a,b in zip(mins+maxs,[-600,0,-350,600,1945,385]));assert old['result'][lod]['sha256']==sha(glb)
 geoms[lod]={'sha256':sha(glb),'bytes':len(glb),'triangles':expected,'roles':roles,'actualBoundsGLTFmm':[mins,maxs],'actualClosedDimensionsWHDmm':[maxs[i]-mins[i] for i in range(3)],'registrationApproved':False}

def rect(f):
 x,y,w,d=[round(f[k]*1000,6) for k in ('x','y','width','depth')];a=f.get('rotation',0)%360
 if a in (90,270):return [x+(w-d)/2,y+(d-w)/2,d,w]
 assert a in (0,180);return [x,y,w,d]
def ov(a,b):return round(max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])),6)
def source(p,expected):
 data=pathlib.Path(p).read_bytes();assert sha(data)==expected;return json.loads(data)
local=source('/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7');hib=source('/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c')
def evaluate(q,name):
 F=q['fixtures'];f=[a for a in F if 'mrs060fwsr2' in a.get('assetPresetId','')];assert len(f)==1;f=f[0];r=rect(f);assert f['rotation']==90;others=[a for a in F if a!=f and a.get('placementMode')=='floor'];wall=[]
 for w in q['walls']:
  x,y,u,v=[round(w[k][a]*1000,6) for k,a in [('start','x'),('start','y'),('end','x'),('end','y')]]; t=w['thickness']*1000;assert x==u or y==v;wall.append((w['id'],[min(x,u)-(t/2 if x==u else 0),min(y,v)-(t/2 if y==v else 0),abs(u-x)+(t if x==u else 0),abs(v-y)+(t if y==v else 0)]))
 east=next(a[1][0] for a in wall if a[1][0]>q['project']['frontage']*1000-100)
 zn=next(x for x in q['zones'] if x['kind']==('frozen' if name=='local' else 'dairy'));zone=rect(zn)
 def chk(label,cb,ob,rot):
  def measure(b):return {'boxMm':b,'otherFloorFixtureOverlaps':{a['id']:ov(b,rect(a)) for a in others if ov(b,rect(a))>0},'wallOverlaps':{id:ov(b,w) for id,w in wall if ov(b,w)>0},'outsideTargetZoneMm2':round(b[2]*b[3]-ov(b,zone),6)}
  return {'label':label,'rotationDeg':rot,'frontDirection':'+X' if rot==90 else '-X','closed':measure(cb),'sourceOpenBoundingRect':measure(ob),'layoutApproved':False}
 cx=r[0]+r[2]/2;cy=r[1]+r[3]/2;closed=[cx-735/2,cy-600,735,1200]; opened=[closed[0]-511,closed[1]-11,1246,1222]
 # MRS D1262 known, lateral extent intentionally not assumed; scalar depth only.
 oldDepthOnlyOpenEast=r[0]+1262
 # New independent box rear 10mm from east inner wall (drawing space note); not an installation criterion.
 y=zone[1]+20;rear=min(east-10,zone[0]+zone[2]);shift=[rear-735,y,735,1200];op=[rear-1246,y-11,1246,1222]
 return {'name':name,'nativeCount':len(F),'floorOtherCount':len(others),'currentPreset':f['assetPresetId'],'currentMRSClosedBoxMm':r,'currentAuthoritativeRotationDeg':90,'currentFrontDirectionAppPlan':'+X eastern wall','eastInnerWallXmm':east,'currentMRSClosedFrontToEastWallMm':east-(r[0]+r[2]),'currentMRSOpenDepthOnlyEastWallResidualMm':east-oldDepthOnlyOpenEast,'targetZoneMm':zone,'sameExistingMRS180degFlipBoundingDiagnostic':chk('existing registered MRS in-place rotation270, conservative both-side +227 bounding not drawing swept path',r,[r[0]-(1262-r[2]),r[1]-227,1262,r[3]+454],270),'scenarios':[chk('USF same closed center with front west',closed,opened,270),chk('USF independent rearward candidate with front west, rear inside target zone and at least drawing nominal space arithmetic not installation',shift,op,270)],'nativeWrite':False}
sourceRoot=pathlib.Path('/tmp/floorplan-combined1504-initial-actual/candidate/src')
for n,h in [('lib/mrs060DrawingReference.ts','e7da6a59826c33f953072d2bc03d9f93bea490ccf797ee9072c0da063d642936'),('lib/planSvg.test.ts','d494b5a49c7a4ebf7b15d165471e59a9ccbc6b8bf046817b09ed291138468595'),('components/ThreePreview.tsx','b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154')]: assert sha((sourceRoot/n).read_bytes())==h
result={'status':'RAW_EXISTING_REFERENCE_REUSE_STATIC_ONLY','backlogRows':68,'backlogSha256':sha(b),'registryRows':157,'registrySha256':sha(led),'archiveSha256':sha(raw),'archiveMembers':manifest,'historicalPassChecksumMembers':len(for_check),'rawIndependentBufferGeometry':geoms,'appFrontSourcePins':{'mrs060DrawingReference.ts':'e7da6a59826c33f953072d2bc03d9f93bea490ccf797ee9072c0da063d642936','planSvg.test.ts':'d494b5a49c7a4ebf7b15d165471e59a9ccbc6b8bf046817b09ed291138468595','ThreePreview.tsx':'b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'},'currentSource':{'officialURL':'https://www.hoshizaki.co.jp/p/rs/usf-120t3/','drawingURL':'https://www.hoshizaki.co.jp/dimensions/USF-120AT3_D20135.PDF','sourceDrawing':'D20135 2018-02-28','nominalMm':[1200,700,1945],'closedReferenceMm':[1200,735,1945],'openDrawnDepthMm':1246,'openDrawnWidthSideProjectionMmEach':11,'installationNoteBoxSpaceMm':'approx 10mm; mounting/heat/wiring remains HOLD','weightKg':200,'ratedVolumeL':546,'iceCreamStorageApproved':False,'dualPower':True},'scenarios':[evaluate(local,'local'),evaluate(hib,'hibiki')],'registryChanged':False,'newModelGenerated':False,'appearanceApproved':False,'actualPlacementApproved':False,'routeApproved':False,'physicalApproved':False,'priceAdopted':False}
print(json.dumps(result,ensure_ascii=False,indent=2))
