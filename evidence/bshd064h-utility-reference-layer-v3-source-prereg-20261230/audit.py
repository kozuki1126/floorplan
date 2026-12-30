import pathlib,json,hashlib
P=pathlib.Path;sha=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
cases=[
 ('East34','/tmp/cafe-asset-lane/east34.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c','/tmp/jwe400-east34-b1-native-worker-actual-v1/output/east34-B-native.json','ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d','fixture-fictional-cafe-morning-light-wash',[3700,495],[3700,465]),
 ('YORU','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1','fixture-fictional-ramen-yoru-wash',[6300,495],[6300,465]),
]
rows=[]
for n,op,osh,cp,csh,id,draw,proxy in cases:
 assert sha(op)==osh and sha(cp)==csh
 a,b=map(lambda p:json.loads(P(p).read_bytes()),[op,cp]);x,=[q for q in a['fixtures'] if q['id']==id];f,=[q for q in b['fixtures'] if q['id']==id];assert x==f
 assert (f['assetPresetId'],f['model'],f['manufacturer'],f['shapeKey'],f['placementMode'],f['sourceUrl'],f['rotation'])==('maruzen-bshd064h','BSHD-064H','マルゼン','handwash-dispenser-stand','floor','https://www.maruzen-kitchen.co.jp/catalog/pdf/44516.pdf#page=2',0)
 assert [round(f[k]*1000) for k in ('width','depth','height')]==[600,450,1250]
 t,=[q for q in b['fixtureTypes'] if q['id']==f['fixtureTypeId']];asset,=[q for q in b['assets'] if q['id']==t['assetModelId']]
 assert (asset['id'],asset['storageKey'],asset['byteLength'])==('builtin-maruzen-bshd064h-0.1.2-near-f597377f2138','builtin:maruzen-bshd064h-0.1.2-near-f597377f2138',69696) and t['utilities']==[]
 xx,yy=round(f['x']*1000),round(f['y']*1000)
 assert [xx+300,yy+245]==draw and [xx+300,yy+215]==proxy
 assert sha(cp)==csh and sha(op)==osh
 rows.append({'sample':n,'sourceSHA':osh,'currentSHA':csh,'fixtureId':id,'sameFixtureAsOriginal':True,'anchorMm':[xx,yy,600,450],'rotation':0,'officialDrainXYmm':draw,'cgProxyDrainXYmm':proxy,'sourceWaterLateralLocalXmm':300,'sourceWaterFLmm':970,'sourceWaterPlanYmm':None,'actualConnectionId':None,'sourceDrainZmm':None,'drainNominalConflict':['25A','50A'],'selectedDrainNominal':None})
print(json.dumps({'status':'READ_ONLY_SOURCE_PIN_AND_PLAN_POINT_RECHECK','sourceEvidenceGitBlob':'8fc770c7569df85152f10150483c8d9a712f49c8','sourceEvidenceSHA':'5bf949ba6f925edc7ed958d6b15e706c1cd789dac6f59d49ac80663e2553b6b0','sourceDatumOnly':True,'rows':rows,'sourceOrNativeMutation':False},ensure_ascii=False,indent=2))
