"""Strict issue metadata/exports/real benefit; no canvas pixel/timing claim."""
import argparse,json,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('--partial',action='store_true');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
r={'scope':'machine ID-only; source identities/ordinary exports exact; previous visual review historical only; net panel height or complete visible issue gain required','widths':{},'missing':[]}
def stable(m):return [{k:z[k]for k in ('id','action','tagName','severity','message','ariaLabel','nonRuleMeta','ruleFont','messageFont')}for z in m['rows']]
def labels(m):return [z['ruleText']for z in m['rows']]
def invariant(m):return [m['scopeButtons'],m['scopeTag'],m['score'],m['basis'],m['repair']]
for width in (320,390,1440):
 ds=[a.root/f'{lane}-{width}'for lane in ('A0','B','A1')]
 if not all((d/'receipt.json').exists()for d in ds):r['missing'].append(width);continue
 q=[json.loads((d/'receipt.json').read_text())for d in ds]
 c={'terminal-all-pass':all(z['pass']and z['sourcePinPreserved']and not z['errors']for z in q),'pin-clock-source':all(z['lane']==lane and z['width']==width and z['cases']==q[0]['cases'] and z['clock']==q[0]['clock'] and z['sourcePinSHA256']==q[0]['sourcePinSHA256']for z,lane in zip(q,('A0','B','A1')))}
 detail={};raw={}
 if c['terminal-all-pass']:
  for sid in q[0]['cases']:
   aa,bb,cc=(z['metrics'][sid]['initial']for z in q);expanded=q[1]['metrics'][sid]['expanded'];restored=q[1]['metrics'][sid]['restored']
   c[sid+'-all-message-severity-order-target-font-exact']=all(stable(aa)==stable(z)for z in (bb,cc,expanded,restored))
   c[sid+'-full-rule-strings-exact-on']=labels(aa)==labels(expanded)==labels(cc)
   c[sid+'-category-only-off']=labels(bb)==labels(restored)==[z.split(' / ',1)[0] if z else None for z in labels(aa)]
   c[sid+'-scope-score-warnings-repair-exact']=all(invariant(aa)==invariant(z)for z in (bb,cc,expanded,restored))
   c[sid+'-location-identity-exact']=len({z['metrics'][sid]['locationId']for z in q})==1
   # Compare entire baseline and rollback panel heights/scroller state, not arbitrary crop.
   c[sid+'-baseline-repeat-exact']=all(aa[k]==cc[k]for k in ('validation','content','rows','complete'))
   # When detail is opened, old complete rule strings and typography/messages
   # remain; the dedicated header's additional 44px control is independent.
   c[sid+'-expanded-row-height-exact']=all(abs(x['box'][3]-y['box'][3])<=.25 for x,y in zip(aa['rows'],expanded['rows']))
   gain=aa['validation'][3]-bb['validation'][3];scroll=aa['content'][1]-bb['content'][1];rows=bb['complete']-aa['complete']
   c[sid+'-net-benefit-predeclared']=(gain>=24 or (rows>=1 and gain>=0)) and rows>=0 and scroll>=0
   detail[sid]={'wholePanelHeight':[aa['validation'][3],bb['validation'][3],cc['validation'][3]],'wholePanelReductionPx':gain,'scrollHeight':[aa['content'][1],bb['content'][1],cc['content'][1]],'scrollReductionPx':scroll,'completeVisibleIssues':[aa['complete'],bb['complete'],cc['complete']],'completeVisibleGain':rows,'ruleIDs':sum(bool(x and ' / ' in x)for x in labels(aa)),'totalIssues':len(aa['rows']),'positionId':[z['metrics'][sid]['locationId']for z in q]}
   for phase in ('before','after'):
    for ext in ('json','svg','dxf','fixtures.csv','zones.csv','specifications.csv'):
     f=f'{sid}-{phase}.{ext}';raw[f]=[sha(d/f)for d in ds];c[f+'-cross-raw-exact']=len(set(raw[f]))==1 and all(z['downloads'][f]['sha256']==h for z,h in zip(q,raw[f]))
 r['widths'][str(width)]={'pass':all(c.values()),'checks':c,'metrics':detail,'rawSHA256':raw,'actualCounts':[len(z['checks'])for z in q],'receiptSHA256':[sha(d/'receipt.json')for d in ds]}
r['pass']=bool(r['widths']) and all(z['pass']for z in r['widths'].values())and(a.partial or not r['missing'])
print(json.dumps(r,ensure_ascii=False,indent=2));raise SystemExit(0 if r['pass']else 1)
