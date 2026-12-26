"""A1 combined cold benchmark independent oracle; no runtime, no gate changes."""
import argparse,hashlib,json,statistics
from pathlib import Path
from PIL import Image
import numpy as np
p=argparse.ArgumentParser();p.add_argument('root',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
A='76af39149fdc525222384fd7bae262eb04e539e8ddf75a26fd40a17e6921fec6';B='616bce25f3cca68e2d2bac39a30c98beaa46dab9d6a77a7165e581ef936bdfc8'
report={'scope':'Repeated cold software-fast only, original strict section clipping HOLD; native certification false. Exact A/B source/build and unchanged engine gate.','cases':[],'checks':{},'outcome':'HOLD'}
def ck(k,v):report['checks'][k]=bool(v)
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def px(path):return np.asarray(Image.open(path).convert('RGB'))
rows=[]
expected_build={'A0':A,'B':B,'A1':A}
metrics=['drawCalls','renderedTriangles','renderedLines','visibleRenderables','visibleRenderableProfile','visibleTriangleProfile','shaderProgramCount','candidatePreparedProgramCount','candidateRenderedProgramCount','cameraFrameSafe','cameraFrameReason','cameraFrameHorizontalMarginNdc','cameraFrameVerticalMarginNdc','cameraUserAdjusted','pixelRatio','fastBuiltinRequestedCount']
files=['before.json','before.svg','before.dxf','before.csv','before.zones.csv','before.spec.csv','after.json','after.svg','after.dxf','after.csv','after.zones.csv','after.spec.csv']
try:
 for n in range(1,4):
  for arm in ('A0','B','A1'):
   d=a.root/f'{n}-{arm}';r=json.loads((d/'receipt.json').read_text());tag=f'{n}-{arm}'
   t=r.get('terminalDataset') or r.get('lastDataset') or {};s=r.get('sceneBuildIndependent') or {}
   tasks=r.get('externalLongTasks') or {}
   profile=json.loads(s.get('sceneBuildJobProfile') or '[]')
   prefix='level:level_ground:facade:batch:'
   facade=[item['durationMs']for item in profile if item['id'].startswith(prefix)]
   omitted_bound=min((item['durationMs']for item in profile),default=None)
   # Top12 sorted list means unrecorded job <= tail. Max among recorded facade batch entries is
   # exact only when one exists there; otherwise use conservative upper bound, never infer zero.
   ceil_primary=max(facade)if facade else omitted_bound
   row={'pair':n,'arm':arm,'case':tag,'build':r['build'],'receiptSha256':sha(d/'receipt.json'),'browserVersion':r.get('browserVersion'),'browserLauncherSha256':r.get('browserLauncherSha256'),'status':r['outcome'],'proofFrameCount':t.get('candidateProgramStabilizationFrameCount'),'stableFrames':t.get('candidateProgramStableFrameCount'),'proofMs':t.get('candidateProgramStabilizationMs'),'programDelta':t.get('candidateProgramCountDelta'),'maximumJobMs':float(s['sceneBuildMaximumJobMs']) if 'sceneBuildMaximumJobMs'in s else None,'maximumJobId':s.get('sceneBuildMaximumJobId'),'sceneCpuMs':float(s['sceneBuildCpuMs']) if 'sceneBuildCpuMs'in s else None,'sceneWallMs':float(s['sceneBuildWallMs']) if 'sceneBuildWallMs'in s else None,'sceneJobCount':s.get('sceneBuildJobCount'),'sceneBudgetStatus':s.get('sceneBuildBudgetStatus'),'maxFacadeBatchMsOrUpperBound':ceil_primary,'facadeBatchObserved':bool(facade),'externalLongTaskMaxMs':tasks.get('maxMs'),'externalLongTaskSupported':tasks.get('supported') is True and tasks.get('overflow') is False,'sceneJobProfile':profile,'metrics':{k:t.get(k)for k in metrics},'exports':{f:sha(d/f)for f in files},'canvasSha256':sha(d/'diagnostic-canvas.png'),'fullSha256':sha(d/'diagnostic-terminal.png')}
   rows.append(row);report['cases'].append(row)
   ck(tag+'-software-real-proof',r['outcome']=='DIAGNOSTIC_SOFTWARE_FAST_PROGRAM_PASS_ONLY' and r.get('softwareFastProof') is True and r.get('strictWouldPassOriginal') is False and r.get('clippingExecuted') is False and r.get('sameCanvasNoContextLoss') is True and not r.get('errors') and not r.get('consoleErrors') and all(r.get('checks',{}).values()))
   ck(tag+'-build-browser',r['build']==expected_build[arm] and r.get('browserLauncherSha256')=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
   ck(tag+'-timing-recorded',t.get('candidateProgramValidation')=='pass' and t.get('qualityBuildStage')=='rendered' and t.get('requestedQualityKey')==t.get('renderedQualityKey')=='viewing:fast:work' and t.get('qualityFallback')=='software-webgl-fast' and t.get('webglRendererClass')=='software' and t.get('candidateProgramCountDelta')=='0' and 0<float(row['proofMs'] or 0)<=3000 and 0<int(row['proofFrameCount'] or 0)<=6 and int(row['stableFrames']or 0)>=2)
 ck('same-browser-version',len(set(x['browserVersion']for x in rows))==1 and bool(rows[0]['browserVersion']))
 base=[x for x in rows if x['arm']!='B'];cand=[x for x in rows if x['arm']=='B']
 ck('all-candidate-job-gates-original',all(x['sceneBudgetStatus']=='pass' and x['maximumJobMs']<100 for x in cand))
 # Paired baseline max estimates use A0/A1 mean; report each pair and independent whole median.
 pair=[]
 for n in range(1,4):
  bs=[x for x in rows if x['pair']==n and x['arm']!='B'];c=next(x for x in cand if x['pair']==n)
  pair.append({'pair':n,'baselineMaxJobMs':statistics.mean(x['maximumJobMs']for x in bs),'candidateMaxJobMs':c['maximumJobMs'],'baselineFacadeMaxMs':statistics.mean(x['maxFacadeBatchMsOrUpperBound']for x in bs),'baselineFacadeObserved':all(x['facadeBatchObserved']for x in bs),'candidateFacadeMaxMsOrUpperBound':c['maxFacadeBatchMsOrUpperBound'],'candidateFacadeObserved':c['facadeBatchObserved'],'baselineCpuMs':statistics.mean(x['sceneCpuMs']for x in bs),'candidateCpuMs':c['sceneCpuMs'],'baselineWallMs':statistics.mean(x['sceneWallMs']for x in bs),'candidateWallMs':c['sceneWallMs'],'baselineExternalMaxMs':max((x['externalLongTaskMaxMs']or 0)for x in bs),'candidateExternalMaxMs':c['externalLongTaskMaxMs']})
 report['paired']=pair
 med=lambda k:statistics.median(x[k]for x in pair)
 ck('median-facade-batch-reduction-20%-conservative',all(x['baselineFacadeObserved']for x in pair) and med('candidateFacadeMaxMsOrUpperBound')<=.8*med('baselineFacadeMaxMs'))
 ck('median-overall-max-job-reduction-20%',med('candidateMaxJobMs')<=.8*med('baselineMaxJobMs'))
 ck('median-scene-cpu-plus10pct-max',med('candidateCpuMs')<=1.10*med('baselineCpuMs'))
 ck('median-scene-wall-plus10pct-max',med('candidateWallMs')<=1.10*med('baselineWallMs'))
 ck('external-long-task-supported-no-overflow',all(x['externalLongTaskSupported']for x in rows))
 ck('external-long-task-not-worse',all(x['candidateExternalMaxMs']is not None and x['candidateExternalMaxMs']<=x['baselineExternalMaxMs']for x in pair))
 first=rows[0];ref=a.root/first['case'];pc=px(ref/'diagnostic-canvas.png');pf=px(ref/'diagnostic-terminal.png')
 for row in rows:
  d=a.root/row['case'];tag=row['case']
  ck(tag+'-renderer-count-camera-metrics-exact',row['metrics']==first['metrics'] and row['sceneJobCount']==first['sceneJobCount'])
  ck(tag+'-ordinary-six-exports-cross-arm-raw-exact',row['exports']==first['exports'])
  c,f=px(d/'diagnostic-canvas.png'),px(d/'diagnostic-terminal.png')
  if c.shape==pc.shape:row['canvasChangedPixels']=int(np.count_nonzero(np.any(c!=pc,axis=2)))
  if f.shape==pf.shape:row['fullChangedPixels']=int(np.count_nonzero(np.any(f!=pf,axis=2)))
  ck(tag+'-canvas-pixel-exact',np.array_equal(c,pc))
  ck(tag+'-full-screen-pixel-exact',np.array_equal(f,pf))
 report['facadeLocalGainOnly']=report['checks'].get('median-facade-batch-reduction-20%-conservative',False)
 report['outcome']='SOFTWARE_COLD_CPU_ABA_PASS_ONLY_PENDING_GLB_FULL_REGRESSION' if all(report['checks'].values())else'HOLD'
except Exception as e:report['error']=repr(e)
finally:a.out.write_text(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
print(report['outcome'],[k for k,v in report['checks'].items()if not v]);raise SystemExit(0 if report['outcome'].startswith('SOFTWARE_COLD')else 2)
