"""Root-only SSR A0/B/A1 independent raw evidence audit. No browser or execution of React."""
from pathlib import Path as P
import json,hashlib,re
PREFIX=P('/tmp/generic-opening-private-ui-1324-v2-ssr-matrix')
H=lambda b:hashlib.sha256(b).hexdigest()
N=[1324,'fcf815181141e38456977f6447189da11d4faa4d17518cd6e6890566d5c68b13']
B=[1324,'258d7a62506b4ad8b3291104b8ac10efa782547b2954d790db876973ddd8ed60']
ACTION='0528e9bbc262c01d32c7f33a0fddc6841add4d40ab0f413dfc50185b5412637b'
TRANSFORM='dfa6722e45e79ff1bb373afac6127a888cce5066584192a67d96542ce0a55b5d'
IDS=['atelier-edit','atelier-view-cg','atelier-wrong-level','mugi-edit','mugi-view-cg','mugi-unknown-project']
ELIGIBLE={'atelier-edit','atelier-view-cg','mugi-edit','mugi-view-cg'}
MARK=b'data-role="generic-opening-detail-private-download"'
BLOCK=re.compile(rb'<div data-role="generic-opening-detail-private-download"[^>]*>[\s\S]*?</div>')
def root(mode):return P(str(PREFIX)+'-'+mode)
def read(mode):
 p=root(mode)/'receipt.json';raw=p.read_bytes();r=json.loads(raw)
 assert r['terminal']=='GENERIC_1324_V2_SSR_'+mode+'_PASS_ONLY'
 assert r['mode']==mode and r['source']==(B if mode=='B' else N)
 assert r['actionReceiptSHA']==ACTION and r['transformReceiptSHA']==TRANSFORM
 assert r['expectedRecords']==len(r['records'])==(128 if mode=='B' else 6)
 assert [s['id'] for s in r['scenarioInputs']]==IDS
 assert r['ordinaryCalls']==r['consentCalls']==r['captureCalls']==0
 assert r['actualRenderToStaticMarkup'] and not any(r[k] for k in ['actualBrowser','uiEventActual','ownerGateActual','consentGateActual','realDownload','physicalAdmission','publicActivation','adoption'])
 # Root test command raw log counts must be actual; no copied unit receipt.
 lp=P(str(PREFIX)+'-'+mode+'.log');log=lp.read_text()
 assert re.search(r'Test Files\s+1 passed \(1\)',log) and re.search(r'Tests\s+1 passed \(1\)',log)
 return r,{'receiptSHA256':H(raw),'testLogSHA256':H(lp.read_bytes())}
def exact_raw(mode,r):
 p=root(mode)/r['file'];b=p.read_bytes()
 assert p.name==r['file'] and p.parent==root(mode) and len(b)==r['bytes'] and H(b)==r['sha256']
 assert b.count(MARK)==r['markerCount']
 return b
def variants(s):
 if s not in ELIGIBLE:return {'mask-00':False,'full-ineligible':False}
 return {**{'mask-'+str(m).zfill(2):m==15 for m in range(16)},**{'invalid-'+str(i)+'-'+k:False for i in range(4) for k in ['null','string','number']},**{'full-scope-'+str(s)+'-launch-'+str(l):True for s,l in [(0,0),(0,1),(1,0)]}}
def baseline(mode,r):
 out={}
 for x in r['records']:
  assert x['pass'] and all(x['gates'].values()) and x['scenario'] in IDS and x['variant']=='legacy' and x['scenario'] not in out and x['markerCount']==0
  out[x['scenario']]=exact_raw(mode,x)
 assert list(out)==IDS
 return out
a0,ar=read('A0');b,br=read('B');a1,zr=read('A1')
assert a0['scenarioInputs']==b['scenarioInputs']==a1['scenarioInputs']
legacy=baseline('A0',a0);repeat=baseline('A1',a1)
assert all(legacy[k]==repeat[k] for k in IDS)
for mode,r in [('A0',a0),('B',b),('A1',a1)]:
 assert not any(p.is_symlink() for p in root(mode).iterdir())
 names={x['file'] for x in r['records'] if 'file'in x}
 assert {p.name for p in root(mode).iterdir()}==names|{'receipt.json'}
seen=set();raw=0;aliases=0
for r in b['records']:
 s,v=r['scenario'],r['variant'];assert s in IDS and v in variants(s) and (s,v)not in seen;seen.add((s,v))
 wants=variants(s)[v];assert r['pass'] and all(r['gates'].values()) and r['ordinaryCompared'] and r['ordinaryExact'] and r['ordinarySHA']==H(legacy[s])
 assert r['markerCount']==int(wants)
 if wants:
  actual=exact_raw('B',r);parts=list(BLOCK.finditer(actual));assert len(parts)==1
  p=parts[0];html=p.group();assert r['privateSHA']==H(html);assert actual[:p.start()]+actual[p.end():]==legacy[s]
  hit=re.findall(rb'<button\b[^>]*>[\s\S]*?</button>',html);assert len(hit)==1
  want_disabled=v!='mask-15';assert r['disabled']==want_disabled and bool(re.search(rb'\bdisabled=""',hit[0]))==want_disabled
  assert b'aria-haspopup="dialog"'in hit[0] and b'min-height:44px'in hit[0] and b'aria-busy="false"'in hit[0]
  raw+=1
 else:
  assert r['baselineAlias']==s+'-legacy.html' and 'file'not in r
  assert r['bytes']==len(legacy[s]) and r['sha256']==H(legacy[s])
  # This arm's actual byte comparison happened in React worker before alias; no redundant copy.
  aliases+=1
assert seen=={(s,v)for s in IDS for v in variants(s)}
assert raw==16 and aliases==112
p=P(str(PREFIX)+'-independent.json')
with p.open('x')as f:json.dump({'terminal':'GENERIC_1324_V2_SSR_ABA_RAW_PASS_ONLY','normalSource':N,'injectedSource':B,'actionReceiptSHA':ACTION,'transformReceiptSHA':TRANSFORM,'baselineRawPairs':6,'baselineDirectExact':True,'actualPrivateRows':128,'privateControlRawFiles':raw,'privateOrdinaryDirectExact':True,'unboundAliasesExactAtWorker':aliases,'receipts':{'A0':ar,'B':br,'A1':zr},'actualBrowser':False,'uiEventActual':False,'ownerGateActual':False,'consentGateActual':False,'realDownload':False,'physicalAdmission':False,'publicActivation':False,'adoption':False},f,indent=2);f.write('\n')
print('GENERIC_1324_V2_SSR_ABA_RAW_PASS_ONLY')
