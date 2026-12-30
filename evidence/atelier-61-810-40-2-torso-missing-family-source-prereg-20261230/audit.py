import pathlib,hashlib,json,re,zipfile
P=pathlib.Path
H=lambda b:hashlib.sha256(b).hexdigest()
PAT=re.compile(r'61[-_ ]?810[-_ ]?40(?:[-_ ]?2)?|mannequin|torso|トルソ|マネキン',re.I)
src=P('/tmp/floorplan-combined1504-initial-actual/candidate/src')
catalog=src/'data/fixtureAssets.ts';reg=src/'lib/verifiedImportRegistry.ts'
assert H(catalog.read_bytes())=='e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2'
assert H(reg.read_bytes())=='ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b'
assert not PAT.search(catalog.read_text()) and not PAT.search(reg.read_text())
inputs=[
('East34','/tmp/jwe400-east34-b2-native-report-v1/east34-rt120-jwe400-orientation-v2.floorplan.json','ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d',34),
('YORU','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',24),
('MUGI','/tmp/mugi-flow/current30.floorplan.json','fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',30),
('HIBIKI','/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',28),
('ATELIER','/tmp/hibiki-complete-ui-v3-fos1369-ninth-raw-A0/atelier/native.json','e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc',13),
('LOCAL','/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',33),
('SHIORI','/tmp/floorpoint-coverage-shiori-native.json','19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc',15)]
rows=[]
for sample,path,sha,n in inputs:
 b=P(path).read_bytes();assert H(b)==sha;j=json.loads(b);assert len(j['fixtures'])==n
 # Exact alias/family screening, not claiming exhaustive semantic equivalence for every asset.
 hits=[x.get('id')for k in ('fixtures','fixtureTypes','assets')for x in j[k]if PAT.search(json.dumps(x,ensure_ascii=False))]
 assert not hits
 ref=j['project'].get('planningReference')or {};gaps=ref.get('gaps',[])
 rows.append({'sample':sample,'nativeSHA':sha,'fixtureCount':n,'candidateModelFamilyHits':hits,'planningGapLabels':[x.get('label')for x in gaps],
 'familyReservationCount':sum(bool(PAT.search(json.dumps(x,ensure_ascii=False)))for x in gaps),
 'apparelFixtureRows':[{'id':x['id'],'preset':x.get('assetPresetId'),'model':x.get('model'),'widthM':x['width'],'depthM':x['depth'],'heightM':x['height']}for x in j['fixtures']]if sample=='ATELIER'else None})
assert sum(x['fixtureCount']for x in rows)==177
archives=members=metadata=0;hits=[];errors=[]
for p in P('floorplan-restored/assets/pilots').glob('*.zip'):
 try:
  with zipfile.ZipFile(p)as z:
   archives+=1
   for a in z.infolist():
    members+=1
    if PAT.search(a.filename):hits.append([p.name,a.filename,'member'])
    if a.filename.lower().endswith('.json')and a.file_size<=200000 and ('manifest'in a.filename.lower()or 'meta'in a.filename.lower()or('/'not in a.filename and not any(x in a.filename for x in ('validation','receipt','review')))):
     metadata+=1
     try:
      if PAT.search(z.read(a).decode('utf-8')):hits.append([p.name,a.filename,'metadata'])
     except Exception as e:errors.append([p.name,a.filename,type(e).__name__])
 except Exception as e:errors.append([p.name,type(e).__name__])
print(json.dumps({'terminal':'PASS_READONLY_NATIVE_AND_SCOPED_DUPLICATE_SEARCH','candidate':'61-810-40-2 black PP torso','sourceInventory':rows,'nativeFixtureCount':177,'nativeFamilyHits':0,'registryCatalogAliasHits':0,'pilotArchives':archives,'pilotMembers':members,'pilotMetadataScanned':metadata,'pilotAliasHits':hits,'pilotReadErrors':errors,'scope':'Exact named catalog/registry/7 native and scoped pilot archive metadata only. Not all evidence-archive members, unnamed meshes or all private branches. No generated model, no new layout.'},indent=2,ensure_ascii=False))
