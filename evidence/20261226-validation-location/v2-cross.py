"""Independent semantic/geometry/ordinary-output comparison with explicit density gate."""
import argparse,hashlib,json,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--a0',type=Path,required=True);p.add_argument('--b',type=Path,required=True);p.add_argument('--a1',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();assert not a.out.exists()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
dirs=[a.a0,a.b,a.a1];reports=[json.loads((x/'receipt.json').read_text())for x in dirs]
assert all(q['pass']for q in reports),'Local HOLD retained; no success comparison'
out={'scope':'Only inactive locate/level wording and full title differ; all source warning text/ID/action/AX/severity/scope/score/rule/repair/legal basis/active/overlay/level-only semantics exact, 7 raw outputs/Fit/selection exact. Primary 320 MPR first metadata lines 2→1, >=18px first row and >=240px entire issue list gain. Other widths no growth, long level separate readable control. A0=A1 exact; no 3D claim.','receipts':[sha(d/'receipt.json')for d in dirs],'checks':{},'results':{},'pass':False}
def ck(k,v):out['checks'][k]=bool(v)
ck('all3-local-pass',all(q['pass']for q in reports))
ck('same-source-oracle-and-runner',all({k:r[k]for k in ('case','widths','pinSHA256','runnerSHA256','oracleSHA256','inputSHA256','clock')}=={k:reports[0][k]for k in ('case','widths','pinSHA256','runnerSHA256','oracleSHA256','inputSHA256','clock')}for r in reports))
ck('A0-A1-exact-build',reports[0]['build']==reports[2]['build']!=reports[1]['build'])
def sem(q):
 return {k:q[k]for k in ('id','action','active','ariaCurrent','ariaLabel','tagName','severity','message','ruleText','ruleFont','messageFont','chipFonts')}|{'nonRuleMeta':[z for z in q['nonRuleMeta']if z[0]!='issue-locate']}
for tag in reports[0]['runs']:
 r=[x['runs'][tag]for x in reports];w=int(tag.rsplit('-',1)[1]);res=out['results'][tag]={}
 ck(tag+'-same-metric-and-download-roster',all(list(x['metrics'])==list(r[0]['metrics'])and sorted(x['downloads'])==sorted(r[0]['downloads'])for x in r))
 ck(tag+'-Fit-selection-exact',r[0]['fitPose']==r[1]['fitPose']==r[2]['fitPose'])
 ck(tag+'-actual-source-overlay-and-level-only-identity',r[0]['locations']==r[1]['locations']==r[2]['locations'])
 ck(tag+'-escape-existing-and-same-level-reset-exact',r[0]['clearFocusObservations']==r[1]['clearFocusObservations']==r[2]['clearFocusObservations'] and set(r[0]['clearFocusObservations'])=={'editing-level','readonly-level','editing-idle'})
 for k in sorted(r[0]['downloads']):
  fs=[d/tag/k for d in dirs];ck(tag+'-download-'+k,all(f.is_file()and sha(f)==v['downloads'][k]['sha256']for f,v in zip(fs,r))and len({f.read_bytes()for f in fs})==1)
 for name in r[0]['metrics']:
  A,B,A1=[z['metrics'][name]for z in r];kk=tag+name
  ck(kk+'-scope-score-warning-basis-repair-native-toggle-semantics-exact',all(A[k]==B[k]==A1[k]for k in ('scope','scopeButtons','score','basis','repair')) and all({k:z['toggle'][k]for k in ('name','pressed')}=={k:A['toggle'][k]for k in ('name','pressed')}for z in (B,A1)))
  # Absolute y may legitimately move after a user focuses a lower issue.
  # Compare geometry dimensions at every state and full top-anchored box at
  # the specifically predeclared top-anchor states. Preserve raw scroll values.
  ck(kk+'-toggle-size-exact',A['toggle']['box'][2:4]==B['toggle']['box'][2:4]==A1['toggle']['box'][2:4])
  if name in ('initial','repair-restored','rule-full','rule-restored','building','current-restored','readonly'):
   ck(kk+'-top-anchor-toggle-box-exact',A['toggle']['box']==B['toggle']['box']==A1['toggle']['box'])

  ck(kk+'-all-source-issue-semantics-exact',[sem(q)for q in A['rows']]==[sem(q)for q in B['rows']]==[sem(q)for q in A1['rows']])
  ck(kk+'-A0-A1-predeclared-exact-metric-restored',A==A1)
  for q0,qb,q1 in zip(A['rows'],B['rows'],A1['rows']):
   if q0['action']=='none':ck(kk+q0['id']+'-nonaction-no-label-or-geometry-change',q0['title']==qb['title']==q1['title']==None and q0['nonRuleMeta']==qb['nonRuleMeta']==q1['nonRuleMeta'] and q0['box'][2:4]==qb['box'][2:4]==q1['box'][2:4])
   elif q0['active']=='true':ck(kk+q0['id']+'-active-visible-label-full-exact',q0['nonRuleMeta']==qb['nonRuleMeta']==q1['nonRuleMeta']and qb['title']==q0['ariaLabel'].rsplit('、',1)[1])
   else:
    old=next(z[1]for z in q0['nonRuleMeta']if z[0]=='issue-locate');new=next(z[1]for z in qb['nonRuleMeta']if z[0]=='issue-locate')
    ck(kk+q0['id']+'-precise-inactive-label-only',new==('位置へ'if q0['action']=='locate-target'else'階を開く')and qb['title']==old)
  gain=A['list'][3]-B['list'][3];first=A['rows'][0]['box'][3]-B['rows'][0]['box'][3]
  res[name]={'listHeight':[A['list'][3],B['list'][3],A1['list'][3]],'firstHeight':[A['rows'][0]['box'][3],B['rows'][0]['box'][3],A1['rows'][0]['box'][3]],'firstMetadataRows':[A['rows'][0]['metadataRows'],B['rows'][0]['metadataRows'],A1['rows'][0]['metadataRows']],'listGain':gain,'firstGain':first,'completeView':[A['complete'],B['complete'],A1['complete']],'actualScroll':[A['scroll'],B['scroll'],A1['scroll']]}
  if name in ('initial','repair-restored','rule-restored','current-restored','readonly'):
   ck(kk+'-no-list-or-visible-regression',gain>=-0.01 and B['complete']>=A['complete'])
   if w==320 and reports[0]['case']=='mpr' and name=='initial':
    ck(kk+'-strict320-first-fold-and-density',A['rows'][0]['metadataRows']==2 and B['rows'][0]['metadataRows']==1 and first>=18 and gain>=240)
out['pass']=all(out['checks'].values())
a.out.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print('PASS'if out['pass']else'HOLD',sum(out['checks'].values()),'/',len(out['checks']));sys.exit(0 if out['pass']else 1)
