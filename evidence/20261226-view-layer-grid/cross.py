"""Independent strict actual comparison; read only the three raw proof folders."""
import argparse,hashlib,json,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--a0',type=Path,required=True);p.add_argument('--b',type=Path,required=True);p.add_argument('--a1',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();assert not a.out.exists()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
dirs=[a.a0,a.b,a.a1];reports=[json.loads((q/'receipt.json').read_text())for q in dirs]
out={'scope':'8 native layer controls, same labels/order/check state, A0=A1, target geometry only, exact seven normal outputs restored/cross, Fit CTM/extent and unchanged selection. Baseline desktop <44 recorded separately; B >=44 required. No WebGL or renderer claim.','receipts':[sha(d/'receipt.json') for d in dirs],'checks':{},'results':{},'pass':False}
def ck(k,v):out['checks'][k]=bool(v)
ck('all3-local-scope-pass',all(x['pass']for x in reports))
ck('same widths',[x['widths']for x in reports]==[reports[0]['widths']]*3)
ck('exact same pin and runner',len({(x['pinSHA256'],x['runnerSHA256'])for x in reports})==1)
ck('same baseline A0/A1 exact',reports[0]['build']==reports[2]['build'] and reports[0]['build']!=reports[1]['build'])
ck('same cases',[list(x['runs'])for x in reports]==[list(reports[0]['runs'])]*3)
for k in reports[0]['runs']:
 rs=[x['runs'][k]for x in reports];w=int(k.rsplit('-',1)[1]);s=out['results'][k]={}
 for tag in ('initial-layer-card','restored-layer-card','readonly-layer-card'):
  mm=[q['metrics'][tag] for q in rs];A,B,A1=mm
  ck(k+tag+'-A0-A1-full-metrics-exact',A==A1)
  def semantic(m):return { 'AX':m['AX'],'rows':[{name:q[name]for name in ('label','html','checked','disabled','font','tabIndex')}for q in m['rows']],'precedingHTML':m['precedingHTML'],'nextHTML':m['nextHTML'],'nextText':m['nextText']}
  ck(k+tag+'-all8-semantics-and-other-cards-exact',semantic(A)==semantic(B)==semantic(A1))
  gain=A['grid'][3]-B['grid'][3];reach=A['requiredScrollNext']-B['requiredScrollNext']
  ck(k+tag+'-predeclared-size-gain',gain>=(45 if w>=1281 else 100))
  ck(k+tag+'-next-heading-reach',reach>=min(A['requiredScrollNext'],gain)-1 and B['requiredScrollNext']<=A['requiredScrollNext'])
  ck(k+tag+'-complete-visible-controls-no-loss',B['fullRows']>=A['fullRows'])
  ck(k+tag+'-B-eight44-no-clip',all(q['box'][2]>=44 and q['box'][3]>=44 and not q['clipped'] and not q['overflow'] for q in B['rows']))
  s[tag]={'grid':[q['grid'][3]for q in mm],'rowHeight':[[x['box'][3]for x in q['rows']]for q in mm],'fullControls':[q['fullRows']for q in mm],'nextReach':[q['requiredScrollNext']for q in mm],'gain':gain,'reachGain':reach}
 ck(k+'-Fit-and-selection-exact',rs[0]['fitPose']==rs[1]['fitPose']==rs[2]['fitPose'])
 ck(k+'-all-restored-seven-raw-files',all(len(q['downloads'])==14 for q in rs))
 names=sorted(rs[0]['downloads']);ck(k+'-same-download-roster',all(sorted(q['downloads'])==names for q in rs))
 for name in names:
  fs=[d/k/name for d in dirs];ck(k+'-download-'+name,all(f.is_file() for f in fs)and len({sha(f)for f in fs})==1 and all(sha(f)==r['downloads'][name]['sha256']for f,r in zip(fs,rs)))
out['pass']=all(out['checks'].values())
a.out.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print('PASS'if out['pass']else'HOLD',sum(out['checks'].values()),'/',len(out['checks']));sys.exit(0 if out['pass'] else 1)
