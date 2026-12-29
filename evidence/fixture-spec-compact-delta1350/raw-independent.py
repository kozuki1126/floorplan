"""Independent audit of ordinary raw14, specification CSV3 and historic HIBIKI ZIP1 in each A/B/A arm."""
from pathlib import Path as P
import hashlib,json,re
H=lambda b:hashlib.sha256(b).hexdigest()
BASE=[1349,'bd1642a479598b93e63b049448d8f24bc1074ed19765672bb86a40c6d37b32cd']
CANDIDATE=[1350,'984185870579f946522b7089caaf0991e348b54f679b8b778529a1fccd61e025']
PREFIX='/tmp/fixture-spec-compact-delta1350-raw-'
OLD=P('/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-B')
ISO=P('/tmp/catalog-support-compact1319-native-raw-v2-A0')
ZIP=OLD/'private-continuation-reference.zip'
assert H(ZIP.read_bytes())=='555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef'
assert ZIP.read_bytes()==P('/tmp/hibiki-zip-v2-compact-1341-actual/continuation-full-width-v2.zip').read_bytes()
FOUR={'plan.dxf','native.json','fixtures.csv','zones.csv','specification.csv'}
EXPECTED={'yoru':FOUR|{'ordinary-plan.svg'},'atelier':FOUR|{'ordinary-plan.svg'},'hibiki':FOUR}
def arm(k):
 p=P(PREFIX+k);r=json.loads((p/'receipt.json').read_bytes());l=P(str(p)+'.log')
 assert r['terminal']=='FIXTURE_SPEC_COMPACT_DELTA_1350_RAW_'+k+'_PASS_ONLY' and r['source']==(CANDIDATE if k=='B'else BASE)
 assert r['privateActionSimulated'] and r['privateRawArchiveProduced'] and r['privateArchiveSHA']==H(ZIP.read_bytes())
 assert not any(r[x]for x in ['actualBrowser','realDownload','pdfActual','glbActual','zipActual','adoption'])
 assert re.search(r'Test Files\s+1 passed \(1\)',l.read_text()) and re.search(r'Tests\s+1 passed \(1\)',l.read_text())
 assert {x.name for x in p.iterdir()}==set(EXPECTED)|{'receipt.json','private-continuation-reference.zip'}
 assert [x['case']for x in r['cases']]==list(EXPECTED)
 result={'private-continuation-reference.zip':(p/'private-continuation-reference.zip').read_bytes()};assert result['private-continuation-reference.zip']==ZIP.read_bytes()
 for x in r['cases']:
  name=x['case'];assert x['directHistoricalRawExact'] and x['negativeNoSvg']==(name=='hibiki')
  assert set(x['filesHash'])==EXPECTED[name]and {f.name for f in (p/name).iterdir()}==EXPECTED[name]
  for n,v in x['filesHash'].items():
   b=(p/name/n).read_bytes();assert len(b)==v['bytes']and H(b)==v['sha256']
   if n!='specification.csv':assert b==(OLD/name/n).read_bytes()==(ISO/name/n).read_bytes()
   result[name+'/'+n]=b
 assert len(result)==18 and not (p/'hibiki/ordinary-plan.svg').exists()
 return result,{'receiptSHA':H((p/'receipt.json').read_bytes()),'logSHA':H(l.read_bytes())}
a={k:arm(k)for k in ['A0','B','A1']};assert a['A0'][0]==a['B'][0]==a['A1'][0]
with P(PREFIX+'independent.json').open('x')as f:json.dump({'terminal':'FIXTURE_SPEC_COMPACT_DELTA_1350_RAW14_SPEC3_PRIVATE_ZIP1_ABA_PASS_ONLY','base':BASE,'source':CANDIDATE,'receipts':{k:v[1]for k,v in a.items()},'ordinaryRawPerArm':14,'specificationCsvPerArm':3,'privateControllerZipPerArm':1,'actualFiles54':True,'positiveSvg':2,'hibikiNoSvg':True,'directByteExactA0BA1':True,'historicalRaw14AndPrivateZipExact':True,'specificationCsvExactABA':True,'actualBrowser':False,'realDownload':False,'adoption':False},f,indent=2);f.write('\n')
print('FIXTURE_SPEC_COMPACT_DELTA_1350_RAW14_SPEC3_PRIVATE_ZIP1_ABA_PASS_ONLY')
