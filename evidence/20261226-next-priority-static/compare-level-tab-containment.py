import json,sys
from pathlib import Path
assert len(sys.argv)==4
a,b,out=map(Path,sys.argv[1:]);assert not out.exists()
old=json.loads((a/'receipt.json').read_text());new=json.loads((b/'receipt.json').read_text())
o={'outcome':'HOLD','scope':'isolated level-tab containment repair, not disclosure or original baseline acceptance','errors':[],'widths':{}}
try:
 assert old['outcome']=='BASELINE_DIAGNOSTIC_COMPLETE_NOT_PASS_OF_OLD_POINTER_GATE' and new['outcome']=='REPAIR_SCOPE_PASS'
 assert old['widths']==new['widths'] and old['inputSha']==new['inputSha'] and old['clock']==new['clock']
 for w in map(str,old['widths']):
  x,y=old['runs'][w],new['runs'][w]
  assert not x['errors'] and not y['errors'] and all(y['checks'].values())
  for name in ('loaded.json','name-edited.json','undo.json','before.json','before.svg','before.dxf','before.csv','before.zones.csv','after.json','after.svg','after.dxf','after.csv','after.zones.csv'):
   assert (a/w/name).read_bytes()==(b/w/name).read_bytes(),(w,name)
  m=x['metrics']['long-after-undo']['list'][1];n=y['metrics']['long-after-undo']['list'][1]
  # Source-specific overflow evidence; not claiming exact hit interception unless trace shows.
  base_overflow=m['contentsRect']['x']<m['rect']['x']-.5 or m['contentsRect']['right']>m['rect']['right']+.5 or m['scrollWidth']>m['clientWidth']+1
  baseline_trace=next(z for z in x['pointer']if z['tag']=='ground-after-undo')
  candidate_trace=next(z for z in y['pointer']if z['tag']=='ground-after-undo')
  assert base_overflow,'baseline long tab overflow not located'
  assert candidate_trace['actualIndex']==0 and all(v['id']=='level-tab-0'and v['trusted']for v in candidate_trace['trace'])
  o['widths'][w]={'rawExportsExact':True,'baselineOverflowObserved':base_overflow,'baselineGroundPointer':baseline_trace,'candidateGroundPointer':candidate_trace,'baselineBody':x['metrics']['long-after-undo']['body'],'candidateBody':y['metrics']['long-after-undo']['body'],'containedTab':n}
 o['outcome']='ISOLATED_TAB_CONTAINMENT_PASS_NOT_DISCLOSURE_ADOPTION'
except (AssertionError,KeyError,TypeError,ValueError,StopIteration) as e:o['errors'].append(str(e))
out.write_text(json.dumps(o,ensure_ascii=False,indent=2));print(o['outcome'],o['errors']);raise SystemExit(0 if o['outcome']!='HOLD'else 1)
