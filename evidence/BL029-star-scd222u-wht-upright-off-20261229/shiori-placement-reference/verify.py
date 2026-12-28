"""Read-only source-bound SHIORI SCD222U hypothetical projection. No native mutation."""
import pathlib,json,hashlib,struct,zipfile,sys,math
repo=pathlib.Path(sys.argv[1]);native=pathlib.Path('/tmp/shiori-margin.project.json')
actual=pathlib.Path('/tmp/shiori-1255-A-raw')
device=pathlib.Path('/tmp/bl029-scd222u-wht-off-reference-v2')
localmart=pathlib.Path('/tmp/localmart-xfx12-industry-1255.floorplan.json')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pins={str(native):'19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc',
str(actual/'canonical-source.json'):'5ae0bcdb34c90bf6f8bd5ff3dd0569ef9b6cf0ec1065cb0c4443427a044df80f',
str(actual/'receipt.json'):'6799d2a9af883d165d1d848c9d9c84e967e521fe4b0d94b02df593fbcab706fb',
str(actual/'offline-diagnostic.glb'):'490f2e51d8baba49d4bc35397fa97b86ebbc8a6c143481dff94bb4324d021176',
str(device/'star-scd222u-wht-upright-off-near.glb'):'36643b30c30dcec514b7771beb9dd4fc070bdefc3539b044b9bc22d48af4f2c3',
str(device/'raw-verification.json'):'f6598c33f2ccc4654bf820fbe9a7a005959f7ac7c46d67dc74ec35abb21494b6',
str(device/'compare-planar-cap-v2.json'):'abcfea0967aaeed2603b506a8384fd7a1a6c7d108e13a2a1cbc5e4948797c124',
str(repo/'assets/pilots/BL005-61-830-18-1-v0.1.0-candidate.zip'):'f1989fe8eb5f317e4bb6fd021affed9735d1858c0b5d365f1e66d0c6cd2d312f',
str(repo/'assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json'):'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630',
str(localmart):'29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7'}
assert all(sha(pathlib.Path(p))==h for p,h in pins.items())
D=json.loads(native.read_bytes());R=json.loads((actual/'receipt.json').read_bytes());catalog=json.loads((repo/'assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json').read_bytes())
assert R['nativeSha']==pins[str(native)] and R['canonicalSha']==pins[str(actual/'canonical-source.json')]
assert R['terminal']=='SHIORI_RETAIL_A_RAW_DIAGNOSTIC_ONLY'
hid='fixture-fictional-retail-shiori-margin-20261228-checkout'
F=[f for f in D['fixtures'] if f['id']==hid];assert len(F)==1;F=F[0]
assert F['assetPresetId']=='storeexpress-61-830-18-1-white-smalltop-open-h1100' and F['model']=='61-830-18-1' and F['kind']=='counter' and F['placementMode']=='floor' and F['levelId']=='level_ground'
assert [F[k] for k in ('x','y','width','depth','height','rotation')]==[1.6,7.8,1.2,.6,1.1,0]
assert not any(f.get('supportFixtureId')==hid or f.get('model')=='SCD222U WHT' for f in D['fixtures'])
assert len([f for f in D['fixtures'] if f.get('kind')=='register'])==0
L=[l for l in D['levels'] if l['id']==F['levelId']];assert len(L)==1 and L[0]['elevation']==0 and L[0]['height']==2.8
T=[t for t in D['fixtureTypes'] if t['id']==F['fixtureTypeId']];assert len(T)==1
asset=T[0]['assetModelId'];assert asset=='builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900'
assert len([a for a in D['assets'] if a['id']==asset and a['byteLength']==85952])==1
r=[x for x in R['fixtureRows'] if x['id']==hid];assert len(r)==1;r=r[0]
hostsha='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2'
assert r['sha']==hostsha and r['asset']==asset and r['fittedMm']==r['sourceMm']==r['targetMm']=={'width':1200,'height':1100,'depth':600}
facts=catalog['publishedFacts'];assert facts['smallTopDepthMm']==200 and facts['nominalEnvelopeMm']==[1200,600,1100]
Q=json.loads((device/'raw-verification.json').read_bytes());C=json.loads((device/'compare-planar-cap-v2.json').read_bytes())
assert Q['terminal']=='SCD222U_UPRIGHT_OFF_RAW_REFERENCE_PASS_ONLY' and C['terminal']=='SCD222U_PLANAR_CAP_V2_RAW_SCOPE_PASS_ONLY'
assert Q['rows'][0]['sha256']==C['rows'][0]['Bsha']==pins[str(device/'star-scd222u-wht-upright-off-near.glb')]
def parse(b):
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,tag=struct.unpack_from('<I4s',b,12);assert tag==b'JSON'
 d=json.loads(b[20:20+n]);nb,tag=struct.unpack_from('<I4s',b,20+n);assert tag==b'BIN\0' and 28+n+nb==len(b)
 data=b[28+n:]
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];s=v.get('byteOffset',0)+a.get('byteOffset',0)
  fmt={5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']]
  w=struct.calcsize('<'+fmt*k);stride=v.get('byteStride',w)
  assert s>=v.get('byteOffset',0) and s+stride*max(0,a['count']-1)+w<=v.get('byteOffset',0)+v['byteLength']<=len(data)
  return [struct.unpack_from('<'+fmt*k,data,s+j*stride) for j in range(a['count'])]
 return d,acc
def triangles(d,acc,ids):
 out=[]
 for i in ids:
  node=d['nodes'][i];assert 'matrix' not in node and not any(k in node for k in ('translation','rotation','scale'))
  for p in d['meshes'][node['mesh']]['primitives']:
   P=acc(p['attributes']['POSITION']);I=[a[0] for a in acc(p['indices'])]
   out.extend((tuple(P[i] for i in I[j:j+3]),node['name']) for j in range(0,len(I),3))
 return out
with zipfile.ZipFile(repo/'assets/pilots/BL005-61-830-18-1-v0.1.0-candidate.zip') as z:
 b=z.read('candidate/storeexpress-61-830-18-1-white-smalltop-open-h1100-near.glb')
assert hashlib.sha256(b).hexdigest()==hostsha;d,acc=parse(b);rawT=triangles(d,acc,range(len(d['nodes'])))
d,acc=parse((actual/'offline-diagnostic.glb').read_bytes())
matches=[i for i,n in enumerate(d['nodes']) if n.get('extras',{}).get('selectableId')==hid and n.get('extras',{}).get('importedAssetVerifiedSha256')==hostsha]
assert len(matches)==1;h=d['nodes'][matches[0]]
assert h['extras']['importedAssetFrontCorrectionMilliDegrees']==180000 and h['extras']['importedAssetSupportSurfaceStatus']=='both-tops-excluded-reference-only'
M=h['matrix'];assert M==[1,0,0,0,0,1,0,0,0,0,1,0,-1.4,0,3.3,1]
assert len(h['children'])==1;a=d['nodes'][h['children'][0]]
assert a['name']=='VerifiedNativeFrontAlignment'
m=a['matrix'];assert all(abs(x-y)<1e-12 for x,y in zip(m,[-1,0,0,0,0,1,0,0,0,0,-1,0,0,0,0,1]))
scene=d['nodes'][a['children'][0]];assert scene['name']=='Scene' and len(scene['children'])==5 and 'matrix' not in scene
sceneT=triangles(d,acc,scene['children']);assert len(rawT)==len(sceneT)==1832
def tx(v,m):
 return tuple(sum(m[4*j+i]*v[j] for j in range(3))+m[12+i] for i in range(3))
worldT=[(tuple(tx(tx(v,m),M) for v in t),name) for t,name in sceneT]
def top(T,x,z):
 out=[]
 for (a,b,c),node in T:
  q=(b[0]-a[0],b[2]-a[2]);r=(c[0]-a[0],c[2]-a[2]);s=(x-a[0],z-a[2]);den=q[0]*r[1]-r[0]*q[1]
  if abs(den)<1e-12:continue
  u=(s[0]*r[1]-r[0]*s[1])/den;v=(q[0]*s[1]-s[0]*q[1])/den
  if u>=-1e-7 and v>=-1e-7 and u+v<=1+1e-7:out.append((a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]),node))
 return max(out) if out else None
probes=[]
for x in [-70.5,0,70.5]:
 for z in [170,200,230]:
  raw=top(rawT,-x/1000,-z/1000);world=top(worldT,-1.4+x/1000,3.3+z/1000)
  assert raw and world and raw[1]==world[1]=='White_melamine' and abs(raw[0]-1.1)<.0001 and abs(world[0]-1.1)<.0001
  probes.append(dict(hostAlignedLocalMm=[x,z],rawAssetLocalXZmm=[-x,-z],sourceTopFlMm=round(raw[0]*1000,4),actualSceneTopFlMm=round(world[0]*1000,4),role=raw[1]))
# Candidate projection world native mm; no placement object or native support edge.
assert D['project']['frontage']==7.2 and D['project']['depth']==9.6
x0,x1=-1.4705,-1.3295;z0,z1=3.47,3.53
others=[]
for rr in R['fixtureRows']:
 if rr['id']==hid:continue
 b=rr['worldAabbM'];mi,ma=b['min'],b['max']
 if min(x1,ma[0])-max(x0,mi[0])>0 and min(z1,ma[2])-max(z0,mi[2])>0:others.append(rr['id'])
assert not others
LM=json.loads(localmart.read_bytes());reg=[x for x in LM['fixtures'] if x['id']=='fx-mart-pos'];assert len(reg)==1 and reg[0]['model']=='WebSpeezaSL-S' and reg[0]['kind']=='register'
assert all(sha(pathlib.Path(p))==h for p,h in pins.items())
print(json.dumps({'terminal':'SHIORI_SCD222U_HYPOTHETICAL_READONLY_PROJECTION_REFERENCE_ONLY','pins':pins,
 'hostFixtureId':hid,'hostAssetSHA':hostsha,'hostPoseNativeMm':[1600,7800,1200,600,1100,0],
 'hostFrontCorrectionDeg':180,'candidateRawToHostAlignedYawDeg':180,'proposedCustomerFacingNativePlanVector':[0,1],
 'candidateNominalMm':[141,60,79],'sourcePlaneAlignedLocalBoundsMm':[-600,100,600,300],'candidateAlignedLocalBoundsMm':[-70.5,170,70.5,230],
 'marginsMm':[529.5,70,529.5,70],'candidateNativePlanBoundsMm':[2129.5,8270,2270.5,8330],
 'referenceBaseFlMm':1100,'referenceTopFlMm':1179,'levelHeightMm':2800,'sourceHostUpperLoadReferenceKg':facts['manufacturerLoadReferenceKg']['smallTop'],
 'candidateLoadActual':None,'hostLoadAdmission':False,'manufacturerLoadReferenceOnly':True,'noOtherFixtureProjectedPositiveAabbOverlap':True,'nineActualHostPlaneProbes':probes,
 'localmartReject':{'fixtureId':'fx-mart-pos','model':'WebSpeezaSL-S','reason':'Existing separate lane register, not BL005 host; external screen need/compatibility unverified. No automatic append or duplicate.'},
 'scope':'Exact SHIORI native and prior raw scene untouched; planning projection of optional unregistered OFF body only. No supported fixture, no native registration, physical clearance/attachment, load, electrical, real customer viewing, cable routing, payment, budget or requirement fulfillment. Existing generic checkout support policy intentionally untouched.'},indent=2,ensure_ascii=False))
