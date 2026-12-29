"""Read-only comparative nominal envelope audit. No design writer, no placement approval."""
import hashlib,csv,json,pathlib
P=pathlib.Path(__file__).parent
native=pathlib.Path('/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def rows(n):return list(csv.DictReader((P/n).open(newline='')))
assert sha(native)=='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'
assert sha(P/'business-asset-backlog.csv')=='050c29335fcffb2006e4011b91a12771d7fd74f7f70c2612dc3e18ec7adc11b3'
assert sha(P/'asset-ledger.csv')=='000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369'
assert sha(P/'business-gap-matrix.csv')=='2c1d1ac8b4f02e540da2fb93e0606a1d6b48861a29d8da0355179b529440a8cf'
bl=rows('business-asset-backlog.csv'); reg=rows('asset-ledger.csv'); gaps=rows('business-gap-matrix.csv')
assert len(bl)==67 and len(reg)==157
q=json.loads(native.read_bytes()); assert len(q['fixtures'])==28 and 'planningReference' not in q['project']
def rect(f):
 x,y,w,d=[round(f[k]*1000,6) for k in ('x','y','width','depth')]
 a=f.get('rotation',0)%360
 if a in (90,270): return [x+(w-d)/2,y+(d-w)/2,d,w]
 if a in (0,180):return [x,y,w,d]
 raise ValueError('unsupported rotation')
def ov(a,b):return round(max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])),6)
z={x['kind']:rect(x) for x in q['zones'] if x['kind'] in ['checkout','queue']}
assert z=={'checkout':[6900,14050,3900,1450],'queue':[6900,13000,3900,1050]}
checks=[x for x in q['fixtures'] if x.get('assetPresetId')=='storeexpress-61-838-6-1-black-flat-open-h910-reference']
assert len(checks)==2 and [rect(x) for x in checks]==[[7200,14200,1200,600],[9400,14200,1200,600]]
assert all(x['height']==.91 and x['rotation']==180 for x in checks)
old=[x for x in gaps if x['gap_key']=='checkout' and 'BL-029' in x['backlog_ids']]
assert len(old)>=1
oldrects=[json.loads(x['reserved_rect_mm']) for x in old]
assert all(x==[500,14000,2800,800] for x in oldrects)
sid=[x for x in q['fixtures'] if x not in checks]
def scenario(name,w,d,dy):
 a=[]
 for f in checks:
  x,y,fw,fd=rect(f); b=[x+fw/2-w/2,y+fd/2-d/2+dy,w,d]
  a.append({'existingId':f['id'],'arithmeticBoxMm':b,'outsideZoneMm2':w*d-ov(b,z['checkout']),
   'queueOverlapMm2':ov(b,z['queue']),
   'otherFixtureOverlap':[{'id':e['id'],'mm2':ov(rect(e),b)} for e in sid if ov(rect(e),b)>0]})
 return {'name':name,'boxes':a,'twoBoxOverlapMm2':ov(a[0]['arithmeticBoxMm'],a[1]['arithmeticBoxMm']),
 'twoBoxGapAlongXMm':a[1]['arithmeticBoxMm'][0]-sum([a[0]['arithmeticBoxMm'][0],w]),'actualFit':False}
out={'status':'PLANNING_ONLY_HOLD_NO_MODEL_GENERATION','nativeSha256':sha(native),'ledgerSha256':sha(P/'asset-ledger.csv'),'backlogSha256':sha(P/'business-asset-backlog.csv'),'gapMatrixSha256':sha(P/'business-gap-matrix.csv'),'registeredRows':len(reg),'backlogRows':len(bl),'nativeFixtureCount':len(q['fixtures']),'projectPlanningReferencePresent':False,'oldReservationRows':old,'currentZonesMm':z,'existingStaticCheckouts':[{k:f[k] for k in ('id','assetPresetId','model','height','rotation','x','y','width','depth')} for f in checks], 'sourceCandidate':{'maker':'INTRAC','family':'RONDO','variant':'RDO-M L1350; R/L unresolved','nominalMm':[1350,1000,870],'sectionsVSCNMm':[400,550,400],'lowerBaseDepthMm':500,'publishedSource':'https://www.intrac.it/hubfs/assets/documents_low/brochure/LIN_RONDO_34905006EN.pdf#page=6','oldReservationResidualMm':[1450,-200],'otherPublishedVariantsLmm':[1480,1610,2030],'existingGeneratedNSVD2680NominalMm':[2680,1150,870],'oldNSVDResidualMm':[120,-350]}, 'scenarios':[scenario('same existing centers unrotated',1350,1000,0),scenario('centers shifted +50 Y solely arithmetic',1350,1000,50),scenario('90 degrees same centers',1000,1350,0),scenario('90 degrees shifted +225 Y solely arithmetic',1000,1350,225)],'nativeWrite':False,'registryWrite':False,'estimate':False,'modelGenerated':False,'actualFit':False,'workflowVerified':False,'installationVerified':False,'priceVerified':False,'routeSafety':False,'sourceSpecificVisualVerified':False}
print(json.dumps(out,ensure_ascii=False,indent=2))
