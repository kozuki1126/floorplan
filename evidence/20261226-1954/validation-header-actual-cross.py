"""Independent actual header-only cross proof. Adopted icon layout exact all three lanes."""
import argparse,hashlib,json,sys
from pathlib import Path
from PIL import Image,ImageChops
p=argparse.ArgumentParser();p.add_argument('--a0',type=Path,required=True);p.add_argument('--b',type=Path,required=True);p.add_argument('--a1',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();assert not a.out.exists()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
dirs=[a.a0,a.b,a.a1];reports=[json.loads((x/'receipt.json').read_text())for x in dirs]
assert all(q['pass']for q in reports),'Local HOLD retained; no success comparison'
out={'scope':'Only touch-width <=480 scope/score header when rules exist. Prior adopted position glyph/list typography/padding and legend unchanged. Full raw source semantics, 7 exports, actual Fit/selection/locate/readonly preserved; at MPR320 first two complete rows, >=80px earlier header end; MPR390 >=3 complete rows; long-level separate full-label control; desktop full header and list exact. A0=A1 exact; no 3D or performance claim.','receipts':[sha(d/'receipt.json')for d in dirs],'checks':{},'results':{},'pass':False}
def ck(k,v):out['checks'][k]=bool(v)
ck('all3-local-pass',all(q['pass']for q in reports))
ck('same-source-oracle-and-runner',all({k:r[k]for k in ('case','widths','pinSHA256','runnerSHA256','oracleSHA256','inputSHA256','clock')}=={k:reports[0][k]for k in ('case','widths','pinSHA256','runnerSHA256','oracleSHA256','inputSHA256','clock')}for r in reports))
ck('A0-A1-exact-build',reports[0]['build']==reports[2]['build']!=reports[1]['build'])
def sem(q):
 return {k:v for k,v in q.items()if k not in ('box','metaBox','rangeRects','visible')}
def geom(q):
 # Dimensions and relative geometry exact even when fixed header changes absolute row y.
 top=q['box'][1]; x=q['box'][0]
 norm=lambda z:[z[0]-x,z[1]-top,z[2]-x,z[3]-top]
 return {'size':q['box'][2:4],'meta':(norm([q['metaBox'][0],q['metaBox'][1],q['metaBox'][4],q['metaBox'][5]])if q['metaBox']else None),'textRects':[norm(z)for z in q['rangeRects']]}
def Hsem(h):
 return {k:h[k]for k in ('scopeText','scoreText','scoreStatusText','scopeAX','scoreAX','scoreParticipants','scoreRing','scoreNumberFont','scoreDenominatorFont')}|{'heading':{k:h['heading'][k]for k in ('text','font')},'scopeBadge':{k:h['scopeBadge'][k]for k in ('text','font')},'scoreScope':{k:h['scoreScope'][k]for k in ('text','font')},'buttons':[{k:b[k]for k in ('name','pressed','font')}for b in h['buttons']]}
for tag in reports[0]['runs']:
 r=[x['runs'][tag]for x in reports];w=int(tag.rsplit('-',1)[1]);res=out['results'][tag]={}
 ck(tag+'-same-metric-and-download-roster',all(list(x['metrics'])==list(r[0]['metrics'])and sorted(x['downloads'])==sorted(r[0]['downloads'])for x in r))
 ck(tag+'-Fit-selection-exact',r[0]['fitPose']==r[1]['fitPose']==r[2]['fitPose'])
 ck(tag+'-actual-source-overlay-and-level-only-identity',r[0]['locations']==r[1]['locations']==r[2]['locations'])
 ck(tag+'-actual-same-level-reset-exact',r[0]['clearFocusObservations']==r[1]['clearFocusObservations']==r[2]['clearFocusObservations'])
 for k in sorted(r[0]['downloads']):
  fs=[d/tag/k for d in dirs];ck(tag+'-download-'+k,all(f.is_file()and sha(f)==v['downloads'][k]['sha256']for f,v in zip(fs,r))and len({f.read_bytes()for f in fs})==1)
 for name in r[0]['metrics']:
  A,B,A1=[z['metrics'][name]for z in r];kk=tag+'-'+name
  ck(kk+'-basis-repair-scope-controls-semantics-exact',all(A[k]==B[k]==A1[k]for k in ('scopeButtons','basis','repair')) and all({k:z['toggle'][k]for k in ('name','pressed')}=={k:A['toggle'][k]for k in ('name','pressed')}for z in (B,A1)))
  ck(kk+'-header-DOM-AX-source-fonts-live-strings-exact',Hsem(A['header'])==Hsem(B['header'])==Hsem(A1['header']))
  ck(kk+'-A0-A1-raw-exact',A==A1)
  ck(kk+'-all-source-rows-semantics-exact',[sem(q)for q in A['rows']]==[sem(q)for q in B['rows']]==[sem(q)for q in A1['rows']])
  ck(kk+'-rows-relative-geometry-typesetting-exact',[geom(q)for q in A['rows']]==[geom(q)for q in B['rows']]==[geom(q)for q in A1['rows']])
  ck(kk+'-unchanged-list-and-legend-size',A['list'][2:4]==B['list'][2:4]==A1['list'][2:4]and all({k:z['legend'][k]for k in z['legend']if k!='box'}=={k:A['legend'][k]for k in A['legend']if k!='box'}and z['legend']['box'][2:4]==A['legend']['box'][2:4]for z in (B,A1))and A['effectiveSectionHeight']==B['effectiveSectionHeight']==A1['effectiveSectionHeight'])
  ck(kk+'-repair-native-warning-and-summary-size-exact',A['header']['repairSummaryBox'][2:4]==B['header']['repairSummaryBox'][2:4]==A1['header']['repairSummaryBox'][2:4]and A['header']['repairBox'][2:4]==B['header']['repairBox'][2:4]==A1['header']['repairBox'][2:4])
  if w>480:ck(kk+'-desktop-and-inactive-width-unmodified-metrics-exact',A==B==A1)
  gain=A['list'][1]-B['list'][1];res[name]={'listTop':[A['list'][1],B['list'][1],A1['list'][1]],'headerGain':gain,'scopeHeight':[A['header']['scopeBox'][3],B['header']['scopeBox'][3],A1['header']['scopeBox'][3]],'scoreHeight':[A['header']['scoreBox'][3],B['header']['scoreBox'][3],A1['header']['scoreBox'][3]],'completeView':[A['complete'],B['complete'],A1['complete']],'actualScroll':[A['scroll'],B['scroll'],A1['scroll']],'first2':[q['box']for q in B['rows'][:2]],'rawScopeText':[A['scope'],B['scope'],A1['scope']],'rawScoreText':[A['score'],B['score'],A1['score']]}
  if name in ('initial','repair-restored','rule-restored','current-restored','readonly'):
   ck(kk+'-native-top-no-visible-regression',A['scroll'][0]==B['scroll'][0]==A1['scroll'][0]==0 and B['complete']>=A['complete'])
   if name=='initial'and reports[0]['case']=='mpr'and w==320:ck(kk+'-strict320-header-earlier80-and-two-complete',gain>=80 and A['complete']==1 and B['complete']>=2)
   if name=='initial'and reports[0]['case']=='mpr'and w==390:ck(kk+'-strict390-three-complete',B['complete']>=3 and gain>=31)
 if w>480:
  # Predeclared header/list viewport ROI excludes canvas, and only captures
  # the unchanged right panel at its native start; raw original images remain.
  box=r[0]['metrics']['initial']['body'];roi=tuple(round(x)for x in (box[0],box[1],box[4],box[5]));images=[Image.open(d/tag/'validation-default.png').convert('RGB').crop(roi)for d in dirs]
  ck(tag+'-desktop-header-list-panel-pixel-exact',all(ImageChops.difference(images[0],x).getbbox()is None for x in images[1:]))
out['pass']=all(out['checks'].values());a.out.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print('PASS'if out['pass']else'HOLD',sum(out['checks'].values()),'/',len(out['checks']));sys.exit(0 if out['pass']else 1)
