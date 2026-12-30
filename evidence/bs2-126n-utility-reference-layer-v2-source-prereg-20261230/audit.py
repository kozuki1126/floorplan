import pathlib,json,hashlib,struct
P=pathlib.Path;SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
sha=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
near=SRC/'assets/builtin/maruzen-bs2-126n-v0.1.1-near.glb';want='53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a'
reg=SRC/'lib/verifiedImportRegistry.ts';three=SRC/'components/ThreePreview.tsx'
assert sha(reg)=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b' and want in reg.read_text()
assert sha(three)=='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154' and 'frontAlignment.rotation.y=Math.PI' in three.read_text()
raw=near.read_bytes();assert sha(near)==want and len(raw)==173480
magic,version,total,jlen,jtag=struct.unpack_from('<IIIII',raw);assert (magic,version,total,jtag)==(0x46546c67,2,len(raw),0x4e4f534a)
j=json.loads(raw[20:20+jlen]);blen,btag=struct.unpack_from('<II',raw,20+jlen);assert btag==0x004e4942 and 28+jlen+blen==len(raw);bin=raw[28+jlen:]
assert all(not any(k in n for k in ('matrix','translation','rotation','scale')) for n in j['nodes'])
roles={};drainPts=None
for mesh in j['meshes']:
 for p in mesh['primitives']:
  ac=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][ac['bufferView']];assert ac['type']=='VEC3' and ac['componentType']==5126 and not ac.get('sparse')
  pts=[struct.unpack_from('<fff',bin,v.get('byteOffset',0)+ac.get('byteOffset',0)+i*v.get('byteStride',12)) for i in range(ac['count'])]
  name=j['materials'][p['material']]['name'];roles[name]={'triangles':j['accessors'][p['indices']]['count']//3,'vertexCount':len(pts)}
  if name=='Dark polypropylene king drain fitting':drainPts=pts
assert len(roles)==4 and sum(x['triangles'] for x in roles.values())==3376 and drainPts is not None
# Restrict raw geometry to lower disk/cylinder levels, exclude paired overflow detail around FL685+.
low=[p for p in drainPts if p[1]<.6];assert len(low)==576
proxy=[];rawGroups=[]
for sign in (1,-1): # verified +Z-front import pi rotates both X and Z, normalize left-to-right
 points=[p for p in low if p[0]*sign>0];assert len(points)==288
 bounds=[[round(fn(p[k] for p in points)*1000,5) for k in range(3)] for fn in (min,max)]
 center=[round((bounds[0][k]+bounds[1][k])/2,5) for k in (0,2)]
 rawGroups.append({'rawSignX':sign,'count':len(points),'boundsMm':bounds,'planCenterRawXZMm':center})
 proxy.append([round(600-center[0],3),round(300-center[1],3)])
assert proxy==[[310,325],[890,325]]
# Drawing 07276: top row X dimensions 310 / 580 / 310; side view rear edge to drain center245; local front -Y.
# Front view below top drawing; overflow indicates side-view right is rear. Both drain centers same depth.
official=[[310,600-245],[1200-310,600-245]];assert official==[[310,355],[890,355]]
assert [[p[i]-q[i] for i in (0,1)] for p,q in zip(proxy,official)]==[[0,-30],[0,-30]]
samples=[
 ('East34','/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c','/tmp/jwe400-east34-b1-native-worker-actual-v1/output/east34-B-native.json','ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d',34),
 ('YORU','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',24),
 ('MUGI','/tmp/mugi-flow/current30.floorplan.json','fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b','/tmp/hr120bt-mugi-native-worker-actual-v1/output/mugi-B-native.json','5505e1c16bf0edde73fce80f63c37664fa033d644b1f292ca3a15c2d44d60846',30),
 ('HIBIKI','/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c','/tmp/hr120bt-hibiki-b1-native-worker-actual-v1/output/hibiki-B-native.json','f5274f5a457b04b7b70ccdb167a4721e80625dc292ddc6198e426c721e756be7',28),
]
rows=[]
for n,original,osha,current,csha,count in samples:
 assert sha(original)==osha and sha(current)==csha
 A=json.loads(P(original).read_bytes());D=json.loads(P(current).read_bytes());assert len(A['fixtures'])==len(D['fixtures'])==count
 ff,=[x for x in A['fixtures'] if x.get('assetPresetId')=='maruzen-bs2-126n'];f,=[x for x in D['fixtures'] if x.get('assetPresetId')=='maruzen-bs2-126n'];assert ff==f
 assert (f['model'],f['manufacturer'],f['shapeKey'],f['placementMode'],f['rotation'],f['sourceUrl'])==('BS2-126N','マルゼン','sink-double-no-backguard','floor',0,'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf')
 t,=[t for t in D['fixtureTypes'] if t['id']==f['fixtureTypeId']];a,=[a for a in D['assets'] if a['id']==t['assetModelId']]
 token='maruzen-bs2-126n-0.1.1-near-'+want[:12]
 assert (a['id'],a['storageKey'],a['byteLength'],a['mimeType'])==('builtin-'+token,'builtin:'+token,173480,'model/gltf-binary')
 assert [round(f[k]*1000) for k in ('width','depth','height')]==[1200,600,800] and t['utilities']==[]
 x,y=[round(f[k]*1000) for k in ('x','y')]
 world=lambda q:[[x+i,y+k] for i,k in q]
 rows.append({'sample':n,'originalSHA':osha,'currentSHA':csha,'currentIsSeparateCandidate':osha!=csha,'fixtureId':f['id'],'nativeSinkExactOriginal':True,'anchorMm':[x,y,1200,600],'rotation':0,'sourceOfficialWorldMm':world(official),'currentCGRawProxyWorldMm':world(proxy),'deltaProxyMinusOfficialMm':[[0,-30],[0,-30]],'sourceWaterInlet':None,'connectionId':None,'z':None,'utilities':[]})
 assert sha(original)==osha and sha(current)==csha
print(json.dumps({'status':'READ_ONLY_FOUR_NATIVE_SOURCE_AND_CG_PROXY_POINT_AUDIT','manufacturerSource':'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf#page=1','drawing':'07276 / 2018.8','nominalMm':[1200,600,800],'printedCenterDimensions':{'widthFromLeftMm':[310,890],'betweenCentersMm':580,'rearToCenterMm':245,'frontToCenterMm':355},'manufacturerDrainReference':'two 50A drain fittings; phi186 King drain; two supplied 0.8m hoses source reference only','sourceWaterInletUnknown':True,'connectionHeightUnknown':True,'rawNearSHA':want,'rawNearBytes':len(raw),'roles':roles,'rawLowerDrainCenterMethod':'dark fitting actual POSITION split X sign; y<600mm excludes raised overflow. Extent center of closed proxy only.','rawGroups':rawGroups,'officialNormalizedLocalMm':official,'proxyNormalizedLocalMm':proxy,'proxyMinusOfficialMm':[[0,-30],[0,-30]],'rawAlignmentSHA':sha(three),'registrySHA':sha(reg),'rows':rows,'notModelCorrection':True,'actualSupplyDrainConnection':False,'utilitiesMutation':False,'nativeMutation':False},ensure_ascii=False,indent=2))
