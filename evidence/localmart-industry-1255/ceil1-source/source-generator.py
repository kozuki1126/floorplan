import json,hashlib
from pathlib import Path as P
H=lambda b:hashlib.sha256(b).hexdigest()
a=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json').read_bytes();c=P('/tmp/offline-cg-result-localmart-phase0-industry-1255/worker/canonical-source.json').read_bytes()
assert H(a)=='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0' and H(c)=='71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068'
doc=json.loads(a);d0=json.loads(c);assert doc['ceilings']==d0['ceilings']==[]
assert doc['project']['frontage']==10.8 and doc['project']['depth']==9.6 and doc['levels']==[{'elevation':0,'height':2.7,'id':'level_ground','locked':False,'name':'1F'}]
assert doc['project']['footprint']['base']['regions'][0]['outer']['points']==[{'x':0,'y':0},{'x':10.8,'y':0},{'x':10.8,'y':9.6},{'x':0,'y':9.6}]
ceil={'depth':9.6,'elevation':2.64,'id':'ceiling-mart-fitout-reference-ceil1','levelId':'level_ground','locked':False,'materialId':'mat_ceiling_white','name':'架空店舗内装天井 FL2640（設計仮定）','thickness':.06,'width':10.8,'x':0,'y':0}
prior=P('/tmp/localmart-derivative-source/localmart-CEIL1.floorplan.json').read_bytes();assert H(prior)=='ae5564a9bbc851220c07d8283f5c2d4a3c373b31be3bf3296df51cfe1d61228b' and json.loads(prior)['ceilings']==[ceil]
block=('"ceilings": '+json.dumps([ceil],ensure_ascii=False,indent=2).replace('\n','\n  ')).encode()
old=b'"ceilings": []';assert a.count(old)==c.count(old)==1
b=a.replace(old,block);bc=c.replace(old,block);assert b.replace(block,old)==a and bc.replace(block,old)==c
new=json.loads(b);nc=json.loads(bc);assert new['ceilings']==nc['ceilings']==[ceil];new['ceilings']=[];nc['ceilings']=[];assert new==doc and nc==d0
assert len(doc['fixtures'])==21 and len(doc['assets'])==10 and len(doc['walls'])==6 and len(doc['openings'])==5 and len(doc['zones'])==8 and doc['viewSettings']['layers']['ceilings'] is False
mat=next(x for x in doc['materials'] if x['id']=='mat_ceiling_white')
mh=max(x['height'] for x in doc['fixtures'])
receipt={'terminal':'LOCALMART_1255_CEIL1_ONE_SOURCE_DELTA_STATIC_ONLY','sourceInventory':{'files':1255,'sha256':'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'},'originalSha':H(a),'originalCanonicalSha':H(c),'fixtureCount':21,'assetCount':10,'wallCount':6,'openingCount':5,'zoneCount':8,'registeredCeiling':{'id':ceil['id'],'sourceMaterial':mat,'FLmm':[2640,2700],'xyEnvelopeMm':[0,0,10800,9600],'areaM2':103.68,'nominalMaxFixtureHeightMm':round(mh*1000),'nominalVerticalResidualMm':round((2.64-mh)*1000),'ordinaryLayerOff':True,'referenceOnly':True},'sourceBudgetYen':doc['project']['budgetYen'],'candidateSourceMaterialRateYenPerM2':mat['unitCostYen'],'candidateArithmeticSurfaceReferenceYen':round(103.68*mat['unitCostYen'],2),'costScope':'Unchanged native budget/rate/fixture data. Added ceiling can affect finish quantities; arithmetic only not quote, no claim total cost unchanged. No actual CAD/export or meter pricing test yet.','candidates':{'CEIL1':{'rawSha':H(b),'rawBytes':len(b),'prospectiveOfflineCanonicalSha':H(bc),'rawInverseExact':True,'parsedInverseExact':True,'canonicalInverseExact':True}},'priorNativeSameCeilingDifferentProjectSha':H(prior),'originalEmissionHoldRetained':True,'noDesignRegistrationOrConstructionAdmission':True}
print(json.dumps({'candidate':b.decode(),'canonical':bc.decode(),'receipt':receipt,'ceilingBlock':block.decode()},ensure_ascii=False))
