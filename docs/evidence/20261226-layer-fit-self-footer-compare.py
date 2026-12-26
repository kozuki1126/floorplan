import json,sys
from pathlib import Path
p=Path(sys.argv[1]);out=Path(sys.argv[2]);assert not out.exists()
r=json.loads((p/'receipt.json').read_text());o={'scope':'same-source reproducibility only; old layer candidate HOLD unchanged','outcome':'HOLD','errors':[],'widths':{}}
try:
 assert r['outcome']=='OBSERVATION_COMPLETE'
 for w,rs in r['runs'].items():
  assert len(rs)==(1 if int(w)<=480 else 3) and all(x['documentCanonicalExact'] and not x['errors']for x in rs)
  q={}
  for tag in ('natural','explicit-fit'):
   ts=[x[tag]['terminal']for x in rs]
   stable=[x[tag]['stable']for x in rs];slow=[x[tag]['observerSlow']for x in rs]
   # Compare actual terminal pose separately from entire UI exact PNG, no crop or tolerance.
   ranges=[{'first':x[tag]['rows'][0].get('pose'),'last':x[tag]['terminal'].get('pose'),'autosave':[z.get('autosave')for z in x[tag]['rows']],'available':[z.get('available')for z in x[tag]['rows']]} for x in rs]
   comparable=all(t.get('available')for t in ts)
   same_pose=comparable and all(t['pose']==ts[0]['pose'] and t['windowInfo']==ts[0]['windowInfo']for t in ts)
   same_png=all((p/w/str(i)/(tag+'.png')).read_bytes()==(p/w/'0'/(tag+'.png')).read_bytes()for i in range(len(rs)))
   q[tag]={'stableEach':stable,'observerSlowEach':slow,'terminalPoseExact':same_pose,'fullViewportPNGExact':same_png,'ranges':ranges,'qualifiedSelfControl':(len(rs)>=3 and same_pose and same_png and all(stable) and not any(slow))}
  q['scope']='mobile observation only, not self-repeat'if len(rs)==1 else 'desktop triple repeat'
  if len(rs)>=3:
   q['verdict']='NATURAL_SELF_REPRODUCIBLE'if q['natural']['qualifiedSelfControl']else'EXPLICIT_FIT_ONLY_SELF_REPRODUCIBLE'if q['explicit-fit']['qualifiedSelfControl']else'SELF_REPRODUCIBILITY_HOLD'
  o['widths'][w]=q
 desktop=[v['verdict']for w,v in o['widths'].items()if int(w)>480]
 assert desktop
 o['outcome']='OBSERVED_SELF_REPRODUCIBILITY_NOT_ADOPTION'
 o['allDesktopNaturalExact']=all(v=='NATURAL_SELF_REPRODUCIBLE'for v in desktop)
 o['allDesktopExplicitFitExact']=all(v['explicit-fit']['qualifiedSelfControl']for w,v in o['widths'].items()if int(w)>480)
 o['futureExplicitFitDesktopABEligible']=set(r['widths'])>={1440,1281} and o['allDesktopExplicitFitExact']
 o['futureExplicitFitMobileABEligible']=False # single observation cannot prove self-repeat
except (KeyError,TypeError,AssertionError,ValueError) as e:o['errors'].append(str(e))
out.write_text(json.dumps(o,ensure_ascii=False,indent=2));print(o['outcome'],{w:q.get('verdict',q['scope'])for w,q in o['widths'].items()},o['errors']);raise SystemExit(0 if o['outcome']!='HOLD'else 1)
