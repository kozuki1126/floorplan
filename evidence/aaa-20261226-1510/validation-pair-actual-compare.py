"""Pair-ID bug regression only; legacy duplicate IDs remain expected-negative."""
import argparse,json,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('--expected-map',type=Path,required=True);p.add_argument('--partial',action='store_true');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.expected_map)=='df78a4c0a6f3bf2b9b6cd4f4bd7d952b8364e4de42a2ce96733585ce7d4a0d44'
e=json.loads(a.expected_map.read_text());r={'scope':'Legacy A0/A1 expected duplicate bug only; candidate unique 44. No compact UI or geometry/score changes. No physical collision correctness claim. Exact six ordinary exports and source/overlay target comparison.','widths':{},'missing':[]}
def rows_without_id(m):return [{k:v for k,v in x.items()if k!='id'} for x in m['rows']]
def steps_without_id_counts(s):return [{k:v for k,v in x.items()if k not in ('id','activeCount')}for x in s]
for width in (320,1440):
 ds=[a.root/f'{lane}-{width}'for lane in ('A0','B','A1')]
 if not all((d/'receipt.json').exists()for d in ds):r['missing'].append(width);continue
 q=[json.loads((d/'receipt.json').read_text())for d in ds]
 c={'terminal-all-protocol-pass':all(z['pass']and z['sourcePinPreserved']and not z['errors']for z in q),'pin-clock-source':all(z['lane']==lane and z['width']==width and z['cases']==q[0]['cases'] and z['clock']==q[0]['clock'] and z['sourcePinSHA256']==q[0]['sourcePinSHA256'] and z['expectedMapSHA256']==sha(a.expected_map)for z,lane in zip(q,('A0','B','A1')))}
 c['legacy-negative-not-reclassified']=[z.get('legacyDuplicateExpectedNegative')for z in q]==[True,False,True]
 detail={};raw={}
 if c['terminal-all-protocol-pass']:
  for sid in q[0]['cases']:
   aa,bb,cc=(z['metrics'][sid]['initial']for z in q)
   c[sid+'-exact-full-old-roster-order']=list(x['id']for x in aa['rows'])==list(x['id']for x in cc['rows'])==[x['oldId']for x in e['rows']]
   c[sid+'-exact-full-new-roster-order']=list(x['id']for x in bb['rows'])==[x['newId']for x in e['rows']]
   c[sid+'-candidate-44-unique-and-control-38']=len({x['id']for x in bb['rows']})==44 and all(len({x['id']for x in z['rows']})==38 for z in (aa,cc))
   c[sid+'-all-warnings-severity-target-meta-layout-exact']=rows_without_id(aa)==rows_without_id(bb)==rows_without_id(cc)
   c[sid+'-scope-score-basis-repair-unchanged']=all(aa[k]==bb[k]==cc[k]for k in ('scope','scopeButtons','scopeTag','score','basis','repair','validation','content','complete','toggle'))
   ss=[z['metrics'][sid]['focusSteps']for z in q]
   c[sid+'-all-11-primary-focus-target-geometry-exact']=len(ss[0])==len(ss[1])==len(ss[2])==11 and steps_without_id_counts(ss[0])==steps_without_id_counts(ss[1])==steps_without_id_counts(ss[2])
   ro=[z['metrics'][sid]['readonlyStep']for z in q]
   c[sid+'-readonly-primary-focus-geometry-exact']=steps_without_id_counts([ro[0]])==steps_without_id_counts([ro[1]])==steps_without_id_counts([ro[2]])
   c[sid+'-candidate-one-active-row-all']=all(x['activeCount']==1 for x in ss[1]+[ro[1]])
   c[sid+'-legacy-repeated-active-negative-preserved']=ss[0]==ss[2] and ro[0]==ro[2] and all(x['activeCount']>=2 for x in ss[0]+[ro[0]])
   detail[sid]={'issueCounts':[len(z['rows'])for z in (aa,bb,cc)],'uniqueIDs':[len({x['id']for x in z['rows']})for z in (aa,bb,cc)],'scoreText':[z['score']for z in (aa,bb,cc)],'focusActiveCounts':[[x['activeCount']for x in z]for z in ss],'primaryFocusTargets':[x['target']for x in ss[1]],'focusIndices':[x['index']for x in ss[1]],'readonlyCounts':[x['activeCount']for x in ro],'console':[z['console']for z in q]}
   for phase in ('before','after'):
    for ext in ('json','svg','dxf','fixtures.csv','zones.csv','specifications.csv'):
     f=f'{sid}-{phase}.{ext}';raw[f]=[sha(d/f)for d in ds];c[f+'-cross-raw-exact']=len(set(raw[f]))==1 and all(z['downloads'][f]['sha256']==h for z,h in zip(q,raw[f]))
 r['widths'][str(width)]={'pass':all(c.values()),'checks':c,'metrics':detail,'rawSHA256':raw,'actualCounts':[len(z['checks'])for z in q],'receiptSHA256':[sha(d/'receipt.json')for d in ds]}
r['pass']=bool(r['widths']) and all(z['pass']for z in r['widths'].values())and(a.partial or not r['missing'])
print(json.dumps(r,ensure_ascii=False,indent=2));raise SystemExit(0 if r['pass']else 1)
