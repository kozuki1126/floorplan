"""Read-only compare of three completed named arms, exact raw hashes, no pixel mask or tests beyond declared scope."""
import argparse,hashlib,json
from pathlib import Path
P=argparse.ArgumentParser();P.add_argument('--a0',type=Path,required=True);P.add_argument('--b',type=Path,required=True);P.add_argument('--a1',type=Path,required=True);P.add_argument('--out',type=Path,required=True);a=P.parse_args();H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();D={'A0':a.a0,'B':a.b,'A1':a.a1};R={k:json.loads((p/'receipt.json').read_text())for k,p in D.items()};base=R['A0'];checks={}
def c(k,v):checks[k]=bool(v);assert v,k
for k,r in R.items():
 c(k+'-named-pass',r['outcome']=='PASS_FEEDBACK_SLOT_NAMED_CURRENT_MESSAGES_ONLY' and r['arm']==k and r['width']==base['width'] and r['pinsSHA256']==base['pinsSHA256'] and r['runnerSHA256']==base['runnerSHA256'] and r['browserClosed'] and r['sourceUnchanged'] and all(r['checks'].values()))
 c(k+'-all-artifact-hashes-exact',all(H(D[k]/f)==h for f,h in r['artifacts'].items()))
raw=[f'normal-{pre}.{ext}'for pre in ['before','after']for ext in ['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv']]+['before.json','after.json','lifecycle.json']
for k in ['B','A1']:
 for f in raw:c(k+'-raw-exact-'+f,(D[k]/f).read_bytes()==(D['A0']/f).read_bytes())
for role in ['neutral','error','long-success']:
 key=role+'-equipment-summary';m=base['observations'][key]['geometry']
 for k in ['B','A1']:
  n=R[k]['observations'][key]['geometry'];c(k+'-status-semantics-'+role,all(n[f]==m[f]for f in ['statusRole','statusText','ariaAtomic','statusCount']))
for k in ['equipment-summary','json-action']:
 name='no-message-'+k;m=base['observations'][name]['geometry']
 for arm in ['B','A1']:
  n=R[arm]['observations'][name]['geometry'];c(arm+'-no-message-geometry-exact-'+k,n['body']==m['body'] and n['target']==m['target'])
assert not a.out.exists();a.out.write_text(json.dumps({'scope':base['scope'],'width':base['width'],'outcome':'PASS_NAMED_FEEDBACK_SLOT_TRIPLET_ONLY','armsChecks':{k:len(r['checks'])for k,r in R.items()},'crossChecks':checks,'receiptSHA256':{k:H(p/'receipt.json')for k,p in D.items()},'ordinaryA3OrRecoveryClaim':False},indent=2)+'\n');print('PASS',len(checks),H(a.out))
