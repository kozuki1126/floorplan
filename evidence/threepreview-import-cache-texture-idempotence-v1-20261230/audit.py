import pathlib,hashlib,json,struct,collections,re
P=pathlib.Path;SRC=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
sha=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
inputs=[
('East34','/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',34),
('YORU','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',24),
('MUGI','/tmp/mugi-flow/current30.floorplan.json','fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',30),
('HIBIKI','/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',28),
('ATELIER','/tmp/hibiki-complete-ui-v3-fos1369-ninth-raw-A0/atelier/native.json','e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc',13),
('LOCAL','/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',33),
('SHIORI','/tmp/floorpoint-coverage-shiori-native.json','19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc',15)]
reg=SRC/'lib/verifiedImportRegistry.ts';regtext=reg.read_text();assert sha(reg)=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
def modelmeta(a):
 sig=(a['id'],a['storageKey'],a['byteLength'],a['updatedAt'])
 m=re.fullmatch(r'builtin:(.+)-(\d+\.\d+\.\d+)-(near|mid|far)-([0-9a-f]{12})',a['storageKey'])
 if not m:return {'identity':sig,'exactRawStatus':'not-builtin-format'}
 preset,rev,lod,short=m.groups();p=SRC/'assets/builtin'/f'{preset}-v{rev}-{lod}.glb'
 if not p.exists() and (preset,rev,lod)==('storeexpress-lateral-showcase-90-180','0.1.2','near'):
  # Explicit runtime source mapping; filename uses catalog SKU not asset preset id.
  assert "import lateralNearUrl from '../assets/builtin/storeexpress-61-830-39-2-v0.1.2-near.glb?inline'" in (SRC/'lib/builtinAssets.ts').read_text()
  p=SRC/'assets/builtin/storeexpress-61-830-39-2-v0.1.2-near.glb'
 if not p.exists():return {'identity':sig,'preset':preset,'exactRawStatus':'raw-file-not-found'}
 b=p.read_bytes();full=hashlib.sha256(b).hexdigest()
 if len(b)!=a['byteLength'] or not full.startswith(short) or full not in regtext:return {'identity':sig,'preset':preset,'exactRawStatus':'raw-identity-hold'}
 magic,version,total,jlen,jtag=struct.unpack_from('<IIIII',b);assert (magic,version,total,jtag)==(0x46546c67,2,len(b),0x4e4f534a)
 j=json.loads(b[20:20+jlen]);blen,btag=struct.unpack_from('<II',b,20+jlen);assert btag==0x004e4942 and 28+jlen+blen==len(b)
 primitive=[p for mesh in j['meshes'] for p in mesh['primitives']]
 return {'identity':sig,'preset':preset,'revision':rev,'lod':lod,'sha':full,'bytes':len(b),'binBytes':blen,'imageCount':len(j.get('images',[])),'textureCount':len(j.get('textures',[])),'materials':len(j.get('materials',[])),'primitiveCount':len(primitive),'indexedTriangleCount':sum(j['accessors'][p['indices']]['count']//3 for p in primitive if 'indices' in p),'exactRawStatus':'raw-builtin-sha-prefix-and-registry-digest'}
models={};rows=[];groups=collections.defaultdict(list)
for name,p,want,n in inputs:
 assert sha(p)==want;d=json.loads(P(p).read_bytes());assert len(d['fixtures'])==n
 bytype={t['id']:t for t in d['fixtureTypes']};byasset={a['id']:a for a in d['assets']};assert len(bytype)==len(d['fixtureTypes']) and len(byasset)==len(d['assets'])
 seen=collections.Counter();tupleById={};missing=[];presetAssigned=collections.Counter()
 for f in d['fixtures']:
  t=bytype.get(f.get('fixtureTypeId'));a=byasset.get(t.get('assetModelId')) if t else None
  if not a or a['mimeType']!='model/gltf-binary':missing.append(f['id']);continue
  assert a['byteLength']>0
  identity=(a['id'],a['storageKey'],a['byteLength'],a['updatedAt']);tupleById[a['id']]=identity;seen[identity]+=1
  if identity not in models:models[identity]=modelmeta(a)
  presetAssigned[f.get('assetPresetId')]+=1;groups[f.get('assetPresetId')].append((name,identity))
 total=sum(k[2]*q for k,q in seen.items());unique=sum(k[2] for k in seen)
 rows.append({'sample':name,'sourceSHA':want,'fixtures':n,'linkedGlbCount':sum(seen.values()),'missingGlbAssetIds':missing,'uniqueCacheSignatureCount':len(seen),'logicalAssignedFileBytes':total,'uniqueAssignedFileBytes':unique,'duplicateLogicalFileByteCharge':total-unique,'sameAssetIdRepeatedGroups':[{**models[k],'count':q,'logicalFileBytes':k[2]*q} for k,q in seen.items() if q>1],'allAssetGroups':[{**models[k],'count':q} for k,q in seen.items()]})
 assert sha(p)==want
assert sum(x['fixtures'] for x in rows)==177
top=[]
for k,v in sorted(groups.items(),key=lambda p:(-len(p[1]),p[0])):
 if len(v)<4:continue
 sigs=set(a for _,a in v);g=collections.Counter(n for n,a in v)
 top.append({'preset':k,'totalPlacementsDuringSeparateSourceSnapshots':len(v),'sampleCounts':dict(g),'uniqueAssignedSignaturesAcrossSamples':len(sigs),'rawAssets':[models[a] for a in sorted(sigs)]})
receipt={'status':'ACTUAL_READ_ONLY_NATIVE_FILE_BYTE_ROSTER_NOT_RUNTIME_MEMORY','sourceThreeSHA':sha(SRC/'components/ThreePreview.tsx'),'registrySHA':sha(reg),'sourcePolicySHA':sha(SRC/'lib/renderingPolicy.ts'),'sampleCount':7,'rows':rows,'topRepeatedPresets':top,'summary':{'fixtures':sum(x['fixtures'] for x in rows),'linked':sum(x['linkedGlbCount'] for x in rows),'perSceneUniqueSignatureSum':sum(x['uniqueCacheSignatureCount'] for x in rows),'logicalAssignedFileBytesSumSeparateScenes':sum(x['logicalAssignedFileBytes'] for x in rows),'uniqueAssignedFileBytesSumSeparateScenes':sum(x['uniqueAssignedFileBytes'] for x in rows),'duplicateLogicalChargeSumSeparateScenes':sum(x['duplicateLogicalFileByteCharge'] for x in rows)},'notActualAdmission':'editing import requests=0, detailed/viewing candidates may not all be admitted; raw encoded file bytes and BIN bytes not runtime resident heap/GPU memory/read counts. No renderer, driver, JS object count, GC or measured cache hits.'}
# Compact receipt: one global raw asset identity record, per-scene roster of counts, no giant duplication.
identity_table={k[0]:v for k,v in models.items()}
assert len(identity_table)==len(models)==53 and all(v['exactRawStatus']=='raw-builtin-sha-prefix-and-registry-digest' for v in models.values())
receipt['globalExactAssets']=identity_table
receipt['texturedExactAssets']=[v for v in models.values() if v.get('imageCount',0)>0]
for row in rows:
 row['allAssetGroups']=[{'assetId':x['identity'][0],'count':x['count']} for x in row['allAssetGroups']]
 row['sameAssetIdRepeatedGroups']=[{'assetId':x['identity'][0],'count':x['count'],'logicalFileBytes':x['logicalFileBytes']} for x in row['sameAssetIdRepeatedGroups']]
for row in top:row['rawAssets']=[v['identity'][0] for v in row['rawAssets']]
print(json.dumps(receipt,ensure_ascii=False,indent=2))
