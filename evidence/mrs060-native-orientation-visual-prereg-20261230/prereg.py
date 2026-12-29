"""Pure in-memory candidate characterization. No native project file writes."""
import copy,json,hashlib,pathlib,math
P=pathlib.Path(__file__).parent
sha=lambda x:hashlib.sha256(x).hexdigest()
S=[('/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7','fx-mart-freezer'),('/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c','fixture-fictional-mini-super-hibiki-20261227-freezer-shop')]
canonical=lambda q:json.dumps(q,ensure_ascii=False,separators=(',',':'),sort_keys=True).encode()
rows=[]
for path,h,id in S:
 raw=pathlib.Path(path).read_bytes();assert sha(raw)==h;q=json.loads(raw);hits=[i for i,f in enumerate(q['fixtures']) if f['id']==id];assert len(hits)==1;i=hits[0];f=q['fixtures'][i];assert f['rotation']==90 and f['placementMode']=='floor' and f['assetPresetId']=='galilei-mrs060fwsr2-15-closed-rear7435-reference' and f['model']=='MRS-060FWSR2-15' and [f['width'],f['depth'],f['height']]==[.602,.7435,1.5] and not f['locked']
 b=copy.deepcopy(q);b['fixtures'][i]['rotation']=270;check=copy.deepcopy(b);check['fixtures'][i]['rotation']=90;assert check==q and len(b['fixtures'])==len(q['fixtures']);assert canonical(check)==canonical(q) and sha(pathlib.Path(path).read_bytes())==h
 def bounds(f):
  # Both orientations are exact right angle, no floating cos/sin drift.
  assert f['rotation'] in (90,270);x,y,w,d=[round(f[k]*1000,6) for k in ('x','y','width','depth')];return [x+(w-d)/2,y+(d-w)/2,d,w]
 assert bounds(f)==bounds(b['fixtures'][i]);rows.append({'projectId':q['project']['id'],'sourcePath':path,'sourceBytesSha256':h,'nativeFixtureCount':len(q['fixtures']),'fixtureId':id,'fixtureIndex':i,'oldFixture':f,'patch':[{'op':'test','path':f'/fixtures/{i}/id','value':id},{'op':'test','path':f'/fixtures/{i}/rotation','value':90},{'op':'replace','path':f'/fixtures/{i}/rotation','value':270}],'expectedA0CanonicalPythonSha256':sha(canonical(q)),'expectedBCanonicalPythonSha256':sha(canonical(b)),'expectedA1CanonicalPythonSha256':sha(canonical(check)),'onlyChangedJsonPointer':f'/fixtures/{i}/rotation','closedAabbMm':bounds(f),'frontBefore':[1,0],'frontAfter':[-1,0],'candidatePersisted':False})
print(json.dumps({'status':'PREREG_IN_MEMORY_ONLY','candidatePersisted':False,'nativeSourcesUnchanged':True,'source1504MRSNativeNearSha256':'c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff','sources':rows,'actualBrowser':False,'actualRuntimeRotation':False,'routeVerified':False,'physicalApproved':False},ensure_ascii=False,indent=2))
