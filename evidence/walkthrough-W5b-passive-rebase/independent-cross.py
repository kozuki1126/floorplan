#!/usr/bin/env python3
"""Independent current A-only baseline vs B-only stay-Three actual raw. Not A0/B/A1."""
import pathlib,hashlib,json,re,sys
A=pathlib.Path('/tmp/W5b-PASSIVE-v3-1440-A-ordinary-stay-three-v7');B=pathlib.Path('/tmp/W5b-PASSIVE-v3-1440-B-stay-three-positive-v7')
def h(b):return hashlib.sha256(b).hexdigest()
def canonical_pdf(b):
 matches=list(re.finditer(rb'/ID\s*\[\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\]',b))
 assert len(matches)==1 and len(matches[0][1])==len(matches[0][2])==32
 m=matches[0];return b[:m.start()]+re.sub(rb'<[0-9a-fA-F]{32}>',b'<00000000000000000000000000000000>',m[0])+b[m.end():]
ar=json.loads((A/'report.json').read_bytes());br=json.loads((B/'report.json').read_bytes())
assert ar['terminal']=='W5B_CURRENT_PASSIVE_BASELINE_ORDINARY_RAW_SCOPED_PASS_NO_SIDECAR' and br['terminal']=='W5B_MERGED_STAY_THREE_POSITIVE_B_ONLY_SCOPED_PASS'
assert ar['rawTerminal']==br['rawTerminal']=='PASS' and br['captureTerminal']=='PASS'
assert ar['noMergedTriadClaim'] and br['noMergedTriadClaim']
assert all(ar[k]==br[k] for k in ['base','baseSource','candidateSource','sourceProjectSHA','sourceCanonicalSHA','aDist','aIndex','bDist','bIndex','width'])
aa,bb=ar['arms']['A'],br['arms']['B'];assert aa['terminal']==bb['terminal']=='PASS' and not aa['errors'] and not bb['errors']
assert ar['cross']==br['cross']==[{'name':'source/data/dist inventory unchanged','pass':True}]
keys=['pre-acceptance.json']+[f'{phase}.{k}'for phase in ('before','after')for k in ('json','svg','dxf','fixtures.csv','zones.csv','specifications.csv','png','pdf')]+['ordinary-before.glb','ordinary-after.glb','direct-include-registered.glb','direct-omit-cutaway.glb']
rows=[]
for key in keys:
 a=(A/'A'/key).read_bytes();b=(B/'B'/key).read_bytes()
 assert h(a)==aa['downloads'][key]['sha256'] and h(b)==bb['downloads'][key]['sha256']
 if key.endswith('.pdf'):
  ca,cb=canonical_pdf(a),canonical_pdf(b)
  assert h(ca)==aa['downloads'][key]['canonicalSHA'] and h(cb)==bb['downloads'][key]['canonicalSHA']
 else:ca,cb=a,b
 rows.append({'path':key,'aSHA':h(a),'bSHA':h(b),'aBytes':len(a),'bBytes':len(b),'comparison':'PDF canonical only documented trailer ID'if key.endswith('.pdf')else'raw exact','comparisonSHA_A':h(ca),'comparisonSHA_B':h(cb),'pass':ca==cb})
result={'scope':'Independent current A-only no-sidecar ordinary/direct export vs B-only same-Three package workflow; not original merged A0/B/A1, prior A0 HOLD preserved','terminal':'SCOPED_CROSS_EXACT_PASS'if all(x['pass']for x in rows)else'HOLD','rows':rows,'reportSHA_A':h((A/'report.json').read_bytes()),'reportSHA_B':h((B/'report.json').read_bytes()),'sourceCanonicalSHA':ar['sourceCanonicalSHA'],'noMergedTriadClaim':True}
print(json.dumps(result,indent=2,ensure_ascii=False))
sys.exit(0 if result['terminal']=='SCOPED_CROSS_EXACT_PASS'else 1)
