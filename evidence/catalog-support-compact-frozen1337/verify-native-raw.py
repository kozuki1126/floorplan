"""Independent frozen1337 ordinary raw14 and ATELIER private controller stub1 audit."""
from pathlib import Path as P
import hashlib,json,re
H=lambda b:hashlib.sha256(b).hexdigest()
BASE=[1337,'5782fae5a4ad8afd6d6185a7e7a487fc62d9e5db72ab6c0963c4c5825df8a3ea']
CANDIDATE=[1339,'c36a4c457c3db6be3677c47dc8b2a64f7d145d18a1aa7ce5c3af8976f06933c9']
PREFIX='/tmp/catalog-support-compact-frozen1337-raw-'
OLD=P('/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-A0')
ISO=P('/tmp/catalog-support-compact1319-native-raw-v2-A0')
PRIV=P('/tmp/atelier-drawing-ui-1333-raw-B/private-reference.svg')
assert H(PRIV.read_bytes())=='3640ec989e3d82aa79739a3edc831e9009d3186091c91bd30609796cb5cacb15' and PRIV.stat().st_size==84412
EXPECTED={'yoru':{'ordinary-plan.svg','plan.dxf','native.json','fixtures.csv','zones.csv'},'atelier':{'ordinary-plan.svg','plan.dxf','native.json','fixtures.csv','zones.csv'},'hibiki':{'plan.dxf','native.json','fixtures.csv','zones.csv'}}
def arm(k):
 p=P(PREFIX+k);r=json.loads((p/'receipt.json').read_bytes());l=P(str(p)+'.log');assert r['terminal']=='FROZEN_COMPACT_RAW_'+k+'_PASS_ONLY' and r['source']==(CANDIDATE if k=='B'else BASE)
 assert r['privateActionSimulated'] and r['privateReferenceSHA']==H(PRIV.read_bytes())
 assert not any(r[x]for x in ['actualBrowser','realDownload','pdfActual','glbActual','zipActual','adoption'])
 assert re.search(r'Test Files\s+1 passed \(1\)',l.read_text())and re.search(r'Tests\s+1 passed \(1\)',l.read_text())
 assert {x.name for x in p.iterdir()}==set(EXPECTED)|{'receipt.json','private-reference.svg'}
 assert [x['case']for x in r['cases']]==list(EXPECTED)
 result={'private-reference.svg':(p/'private-reference.svg').read_bytes()};assert result['private-reference.svg']==PRIV.read_bytes()
 for x in r['cases']:
  name=x['case'];assert x['directHistoricalRawExact'] and x['negativeNoSvg']==(name=='hibiki')
  assert set(x['filesHash'])==EXPECTED[name] and {f.name for f in (p/name).iterdir()}==EXPECTED[name]
  for n,v in x['filesHash'].items():
   b=(p/name/n).read_bytes();assert len(b)==v['bytes'] and H(b)==v['sha256'];assert b==(OLD/name/n).read_bytes()==(ISO/name/n).read_bytes()
   result[name+'/'+n]=b
 assert len(result)==15 and not(p/'hibiki/ordinary-plan.svg').exists()
 return result,{'receiptSHA':H((p/'receipt.json').read_bytes()),'logSHA':H(l.read_bytes())}
a={k:arm(k)for k in ['A0','B','A1']};assert a['A0'][0]==a['B'][0]==a['A1'][0]
with P(PREFIX+'independent.json').open('x')as f:json.dump({'terminal':'FROZEN_COMPACT_1337_ORDINARY_RAW14_PRIVATE_STUB1_ABA_PASS_ONLY','base':BASE,'source':CANDIDATE,'receipts':{k:v[1]for k,v in a.items()},'ordinaryRawPerArm':14,'positiveSvg':2,'hibikiNoSvg':True,'privateControllerStubPerArm':1,'actualFiles45':True,'directByteExactA0BA1':True,'directByteExact1329AndIsolatedA0':True,'historicalPrivateStubExact':True,'actualBrowser':False,'realDownload':False,'adoption':False},f,indent=2);f.write('\n')
print('FROZEN_COMPACT_1337_ORDINARY_RAW14_PRIVATE_STUB1_ABA_PASS_ONLY')
