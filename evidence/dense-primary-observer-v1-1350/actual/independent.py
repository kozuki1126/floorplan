from pathlib import Path as P
import json,hashlib,re,subprocess
T=P('/tmp');B='dense-primary-observer-v1-1350-';D=T/(B+'archive');A=T/(B+'actual');S=T/(B+'private');BASE=T/'hibiki-continuation-ui-v2-nudge-1349-private';V=T/'hibiki-continuation-table-v2-actual'
H=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_bytes())
source=[1350,'a7c7bfbdb60f4f4f9c27abf3287fda4317782ac8325f5d2672466f67b22f0610']
r=read(A/'receipt.json');q=read(D/'independent-hold-diagnosis.json');o=read(A/'observation.json')
assert r['terminal']=='DENSE_PRIMARY_OBSERVER_RAW_PENDING_INDEPENDENT' and q['terminal']=='DENSE_PRIMARY_OBSERVER_INDEPENDENT_HOLD_MISSING_ZONE6_MARK'
assert not any(r[k]for k in ['primaryPlanRendered','drawingSetComplete','publicExport','jisCertification','physicalAdmission','svgExported'])
assert not any(q[k]for k in ['primaryPlanRendered','drawingSetComplete','jisCertification','physicalAdmission','svgExported','rasterRendered'])
for k,v in r['outputs'].items():b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
assert set(x.name for x in A.iterdir())=={'source.canonical.json','primary-common-prefix.fragment.txt','observation.json','A0-ordinary.dxf','A1-ordinary.dxf','receipt.json'}
assert (A/'source.canonical.json').read_bytes()==(V/'source.canonical.json').read_bytes()
assert (A/'A0-ordinary.dxf').read_bytes()==(A/'A1-ordinary.dxf').read_bytes()==(V/'A0-ordinary.dxf').read_bytes()
p=(A/'primary-common-prefix.fragment.txt').read_bytes();assert H(p)==q['prefixSHA256'] and len(p)==q['prefixBytes'] and not p.endswith(b'</svg>') and b'id="zone-schedule"'not in p
assert q['actualPrimaryNumber']==o['drawingNumber']=='FP-01'
assert q['nativeZones']==len(o['zoneRows'])==9 and q['nativeOpenings']==len(o['openingRows'])==7 and q['nativeFixtures']==len(o['fixtureIds'])==28
assert q['openingMarks']==[x['mark']for x in o['openingRows']]==['D01','D02','W01','W02','D03','P01','P02']
assert q['scale']==o['scale'] and q['plan']==o['plan'] and q['panel']==o['panel'] and q['otherSourceRowsAndGeometryChecksPassed'] and not q['allZoneMarksExact'] and q['missingZoneMarks']==[6] and q['ordinaryPrimaryHold']
assert (S/'vite.config.ts').read_bytes()==(BASE/'vite.config.ts').read_bytes();assert H((S/'vite.config.ts').read_bytes())=='b2a65d987bfef70924b4eac0db4a25bf3d2706a5d68d94d9d4e2bce4c89483c5'
assert H((BASE/'src/lib/planSvg.ts').read_bytes())=='d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04'
assert H((S/'src/lib/planSvg.ts').read_bytes())=='c84d754e84bc3deb82ad8c9a3d6062e9112b8981163fd6cef5b107c29d505ea3'
# Check original and diagnostic source bytes via the same exact patch in memory; no files modified.
patch=(T/(B+'runners')/'planSvg-observer-only.patch').read_bytes()
assert b'function buildPlanSvgInternal' in patch and b'denseObserve' in patch
checks=[]
for k,term in [('target','TARGET_PASS_ONLY'),('app-tsc','APP-TSC_PASS_ONLY'),('node-tsc','NODE-TSC_PASS_ONLY')]:
 x=read(T/(B+k+'.json'));log=(T/(B+k+'.log')).read_bytes();assert x['terminal']==term and x['source']==source and x['actualExit']==0 and x['sourceExact'] and x['logSHA']==H(log)
 if k=='target':assert x['expectedCounts']==[6,21] and x['exactCounts'] and re.search(rb'Test Files\s+6 passed \(6\)',log) and re.search(rb'Tests\s+21 passed \(21\)',log)
 checks.append({'gate':k,'terminal':term,'receiptSHA256':H((T/(B+k+'.json')).read_bytes()),'logSHA256':H(log)})
worker=(T/(B+'runners')/'actual-worker.log').read_bytes();assert re.search(rb'Tests\s+1 passed \(1\)',worker)
repeat=(D/'prior-independent-readonly-repeat.log').read_bytes();assert b'AssertionError' in repeat and b'data-zone-label' in repeat
out={'terminal':'DENSE_PRIMARY_OBSERVER_V1_1350_INDEPENDENT_ACTUAL_HOLD_MISSING_ZONE6_MARK','source':source,'sourceCanonicalSHA256':H((A/'source.canonical.json').read_bytes()),'prefixBytes':len(p),'prefixSHA256':H(p),'drawingNumber':o['drawingNumber'],'scale':o['scale'],'plan':o['plan'],'panel':o['panel'],'nativeZones':9,'nativeOpenings':7,'nativeFixtures':28,'openingMarks':q['openingMarks'],'sourceWallPhaseLengthM':o['wallPhaseLengthM'],'actualObservationIndependentXMLPassed':False,'actualMissingZoneMarks':[6],'otherGeometryChecksPassed':True,'originalIndependentHoldPreserved':True,'originalIndependentReadonlyRepeatLogSHA256':H(repeat),'missingSourceId':q['missingSourceId'],'missingSourceName':q['missingSourceName'],'zoneWidthPx':q['zoneWidthPx'],'zoneDepthPx':q['zoneDepthPx'],'minimumDepthPx':q['existingMinimumDepthPx'],'priorV2CanonicalAndDxfRawExact':True,'ordinaryPlanDenseHoldExact':True,'ordinaryConfigUnchanged':True,'validation':checks,'primaryPlanRendered':False,'drawingSetComplete':False,'svgExported':False,'rasterRendered':False,'publicExport':False,'jisCertification':False,'physicalAdmission':False,'adoption':False}
(D/'independent.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'],out['drawingNumber'],out['scale'])
