"""Compare all A0/B/A1 exact outputs and established SAR markup; no normalization."""
import argparse,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('--widths',type=int,nargs='+',default=[1440,390,320]);a=p.parse_args()
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
allcases=['convenience','mini-super','mini-super-mpr3-receiving-trial','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial']
r={}
for w in a.widths:
 dirs=[a.root/f'{l}-{w}'for l in ('A0','B','A1')];q=[json.loads((d/'receipt.json').read_text())for d in dirs]
 cases=allcases if w==1440 else [allcases[0],allcases[-1]]
 check={}
 check['terminal']=all(t['pass'] and t['sourcePinPreserved'] and not t['errors'] and all(t['checks'].values())for t in q)
 check['scope']=all(t['lane']==l and t['width']==w and t['cases']==cases and t['clock']==q[0]['clock'] and t['sourcePinSHA256']==q[0]['sourcePinSHA256']for t,l in zip(q,('A0','B','A1')))
 check['A0A1-build']=q[0]['build']==q[2]['build']!=q[1]['build']
 for sid in cases:
  check[sid+'-normal-semantic']=all(t['semantic'][sid]['normal']==q[0]['semantic'][sid]['normal']for t in q)
  for phase in ('before','after'):
   for ext in ('json','svg','dxf','fixtures.csv','zones.csv','specifications.csv','pdf'):
    f=f'{sid}-{phase}.{ext}';dig=[h(d/f)for d in dirs];check[f]=len(set(dig))==1 and all(t['downloads'][f]['sha256']==v for t,v in zip(q,dig))
  for k in ('chilled',)if sid=='convenience'else('deli','chilled'):
   row=[t['semantic'][sid][k] for t in q]
   check[sid+'-'+k+'-exact-old-content']=all({key:v for key,v in x.items()if key!='mrnFacts'}==row[0]for x in row)
   check[sid+'-'+k+'-scope']=('mrnFacts'in row[1])==(k=='deli') and not any('mrnFacts'in x for x in (row[0],row[2]))
   height=[t['layoutMetrics'][sid][k]['selectedClosedHeight']for t in q]
   check[sid+'-'+k+'-no-closed-height-increase']=height[0]==height[2] and height[1]<=height[0]
 r[w]={'pass':all(check.values()),'checks':check,'receipts':[h(d/'receipt.json')for d in dirs],'individualChecks':[len(t['checks'])for t in q]}
print(json.dumps(r,ensure_ascii=False,indent=2));raise SystemExit(0 if r and all(t['pass']for t in r.values())else 1)
