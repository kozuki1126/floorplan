"""Clean fit local geometry comparator, prior strict pixel gate retained as HOLD."""
import argparse,json,hashlib
from pathlib import Path
p=argparse.ArgumentParser()
for n in ('A0','A1','B0','B1'):p.add_argument('--'+n,type=Path,required=True)
p.add_argument('--out',type=Path,required=True);a=p.parse_args()
dirs={k:getattr(a,k)for k in ('A0','A1','B0','B1')};r={k:json.loads((d/'receipt.json').read_text())for k,d in dirs.items()};checks={}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def ck(k,v):checks[k]=bool(v)
tags=('natural','explicit-fit','selected-fit','restored-selected-fit')
for lane,d in dirs.items():
 q=r[lane];ck(lane+'-complete',q['complete'] and q['phase']==lane and (q['candidateLocalPass'] if lane.startswith('B')else not q['candidateLocalPass']))
 ck(lane+'-four-raw-png-provenance',all(sha(d/(t+'.html'))==q['capture'][t]['rawSha']and sha(d/(t+'.png'))==q['capture'][t]['pngSha']for t in tags))
 ck(lane+'-exports-provenance',all(sha(d/(stage+'.'+ext))==h for stage,fs in q['exports'].items()for ext,h in fs.items())and len(q['exports']['before'])==len(q['exports']['after'])==6)
keys=('case','width','sourceSha','browserSha','browserVersion','clock','fixture')
ck('same-input-and-original-fixture',all(all(v[k]==r['A0'][k]for k in keys)for v in r.values()))
ck('six-raw-exports-cross-exact',all(q['exports']==r['A0']['exports']for q in r.values()))
ck('clean-B0-B1-all-four-terminal-poses-exact',all(r['B0']['capture'][t]['terminal']['pose']==r['B1']['capture'][t]['terminal']['pose'] for t in tags))
ck('clean-B0-B1-all-four-raw-SVG-exact',all(r['B0']['capture'][t]['rawSha']==r['B1']['capture'][t]['rawSha']for t in tags))
ck('clean-B0-B1-all-four-state-exact',all(r['B0']['capture'][t]['terminal']['state']==r['B1']['capture'][t]['terminal']['state']for t in tags))
ck('clean-B-manual-expected-actual-late-each-exact',all(all(v['expected']==v['actual']==v['late']for v in r[l]['manual'].values())for l in ('B0','B1')))
result={'scope':'new clean deterministic fit geometry; prior strict whole viewport/precision HOLD remains','localGeometryPass':all(checks.values()),'checks':checks,'oldGate':'HOLD unchanged','observedOriginalBaselineDeficits':{l:r[l]['baselineGeometryDeficits']for l in ('A0','A1')},'observedPoseA0A1Exact':{t:r['A0']['capture'][t]['terminal']['pose']==r['A1']['capture'][t]['terminal']['pose']for t in tags},'observedRawA0A1Exact':{t:r['A0']['capture'][t]['rawSha']==r['A1']['capture'][t]['rawSha']for t in tags},'wholeViewportPNGObservedExactB0B1':{t:r['B0']['capture'][t]['pngSha']==r['B1']['capture'][t]['pngSha']for t in tags},'wholeViewportPNGObservedExactA0A1':{t:r['A0']['capture'][t]['pngSha']==r['A1']['capture'][t]['pngSha']for t in tags},'transforms':{l:{t:q['capture'][t]['terminal']['pose']['transform']for t in tags}for l,q in r.items()},'maxObserverMs':{l:max(v['observationMs']for t in tags for v in q['capture'][t]['rows'])for l,q in r.items()}}
a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps(result,ensure_ascii=False));raise SystemExit(0 if result['localGeometryPass']else 1)
