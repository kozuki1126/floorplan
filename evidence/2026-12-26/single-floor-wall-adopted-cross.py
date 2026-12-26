"""Narrow independent cross-lane exact comparison; no geometry or warning reclassification."""
import argparse,json,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--a0',type=Path,required=True);p.add_argument('--b',type=Path,required=True);p.add_argument('--a1',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
roots=[a.a0,a.b,a.a1];r=[json.loads((x/'receipt.json').read_text())for x in roots];checks={};metrics={}
def ck(k,v):checks[k]=bool(v)
def same(v):return all(z==v[0]for z in v)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
ck('terminal-pass-all',all(z['pass'] and z['sourceExactAfter'] for z in r));ck('lane-pin-runner-exact',[z['lane']for z in r]==['A0','B','A1'] and same([z['pinSHA256']for z in r]) and same([z['runnerSHA256']for z in r]));ck('same-input-clock-width',same([(z['width'],z['clock'],z['inputs'])for z in r]));ck('baseline-build-exact',r[0]['build']==r[2]['build'] and r[1]['build']!=r[0]['build'])
width=r[0]['width'];names=list(r[0]['runs']);ck('same-case-roster',same([list(z['runs'])for z in r]) and len(names)==(6 if width==1440 else 1))
for name in names:
 v=[z['runs'][name]for z in r];m=[z['metrics']for z in v];keys=set(v[0]['downloads'])
 ck(name+':raw-set-exact',len(keys)==(14 if name.startswith('single-')else 16 if name.startswith('wall-control-')else 2) and all(set(z['downloads'])==keys for z in v))
 for k in sorted(keys):
  ck(name+':raw-cross-exact:'+k,same([sha(root/name/k)for root in roots]) and all(sha(root/name/k)==z['downloads'][k]['sha256']for root,z in zip(roots,v)))
 if name.startswith('wall-control-'):
  ck(name+':independent-wall-control-source-and-status-exact',same([z['wallControl']for z in v]))
  continue
 if not name.startswith('single-'):
  ck(name+':multi-complete-DOM-AX-status-warning-controls-layout-exact',same(m))
  continue
 ck('single-A0-A1-exact-legacy-metrics',m[0]==m[2])
 ck('single-exact-original-paragraphs-and-roles',same([[{k:q[k]for k in ('text','role')}for q in z['paragraphs']]for z in m]))
 ck('single-template-exact-labels-state-size',same([[(q['text'],q['pressed'],q['box'][2:4])for q in z['template']['buttons']]for z in m]))
 ck('single-template-heading-exact',same([z['template']['heading']for z in m]))
 ck('single-card-width-exact',same([z['card'][2]for z in m]))
 ck('single-source-no-horizontal-overflow',all(z['bodyScroll'][0]==z['bodyScroll'][1]for z in m))
 ck('single-all-fit-actual-geometry-exact',same([z['fitPose']for z in v]))
 ck('single-fit-observation-fixed-contract',all(z['fitObservations'][tag]['fixedOffsetsMs']==[2500,4000,5000]for z in v for tag in ('before','restored')))
 metrics['fitRawAttributes']=[z['fitObservations']for z in v]
 heights=[z['card'][3]for z in m];gain=heights[0]-heights[1];metrics['cardHeight']=heights;metrics['cardGain']=gain
 ck('single-card-gain-at-least24',gain>=24)
 # Compare the exact preceding facade card and viewport anchor, not whole-canvas pixels.
 for anchor in ('tab-top','facade-top'):
  n=[z['navigationAnchors'][anchor]for z in v];ck(anchor+':A0-A1-complete-exact',n[0]==n[2]);ck(anchor+':anchor-and-viewport-exact',same([(z['scrollTop'],z['anchorCard'],z['body'],z['top'],z['limit'])for z in n]))
  # Previous card untouched; current card and following controls shift by exact height gain.
  ck(anchor+':next-heading-relative-advance-equals-card-gain',abs((n[0]['heading'][1]-n[1]['heading'][1])-gain)<=1)
  ck(anchor+':actual-template-not-less-visible',n[1]['fullyVisible']>=n[0]['fullyVisible'])
  if anchor=='facade-top' and width==390:ck('facade390-actual-template-visible-gain',n[1]['fullyVisible']>n[0]['fullyVisible'])
  metrics[anchor]={k:[z[k]for z in n]for k in ('requiredScrollFirst','requiredScrollAll','fullyVisible','scrollTop')}
  for k in ('requiredScrollFirst','requiredScrollAll'):
   dist=[z[k]for z in n]
   if anchor=='facade-top' and width==1440:ck(anchor+':'+k+'-already-zero-exact',dist==[0,0,0])
   elif anchor=='facade-top' and width==390 and k=='requiredScrollFirst':ck(anchor+':'+k+'-small-prior-to-zero',dist[0]>0 and dist[0]<24 and dist[1]==0)
   else:ck(anchor+':'+k+'-distance-gain-at-least24',dist[0]-dist[1]>=24)
  ck(anchor+':reached-four-actual',all(z['navigationAnchors'][anchor+'-reached']['fullyVisible']==4 for z in v))
out={'scope':'Single-floor empty informative disclosure only, exact warnings/controls for four multi cases, actual navigation distance not a whole-viewport pixel claim','width':width,'checks':checks,'metrics':metrics,'pass':all(checks.values())}
assert not a.out.exists();a.out.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print('PASS'if out['pass']else'HOLD',sum(checks.values()),len(checks),[k for k,v in checks.items()if not v]);raise SystemExit(0 if out['pass']else 1)
