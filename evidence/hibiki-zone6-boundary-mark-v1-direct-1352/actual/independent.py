from pathlib import Path as P
from PIL import Image
import numpy as np,json,hashlib,re
T=P('/tmp');B='hibiki-zone6-boundary-mark-v1-direct-1352-';D=T/(B+'archive');A=T/(B+'actual');R=T/(B+'report');O=T/'dense-primary-observer-v1-1350-actual'
H=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_bytes());r=read(A/'receipt.json');q=read(A/'independent-crop.json')
assert r['terminal']=='HIBIKI_ZONE6_DIAGNOSTIC_FRAGMENT_RAW_PENDING_INDEPENDENT' and q['terminal']=='HIBIKI_ZONE6_BOUNDARY_MARK_DIAGNOSTIC_CROP_SCOPE_ONLY'
for k,v in r['outputs'].items():b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
a0=(A/'a0.fragment.txt').read_bytes();a1=(A/'a1.fragment.txt').read_bytes();b=(A/'b.fragment.txt').read_bytes()
assert a0==a1==(O/'primary-common-prefix.fragment.txt').read_bytes() and b.startswith(a0+b'\n') and not b.endswith(b'</svg>') and H(a0)==q['originalPrefixSHA256'] and H(b)==q['candidatePrefixSHA256']
assert (A/'source.canonical.json').read_bytes()==(O/'source.canonical.json').read_bytes() and (A/'observation.json').read_bytes()==(O/'observation.json').read_bytes()
ims={}
for k in ('a0','b','a1','b-query'):
 with Image.open(A/(k+'.crop.png'))as im:assert im.size==(940,600);ims[k]=np.array(im.convert('RGB'))
assert np.array_equal(ims['a0'],ims['a1']) and np.array_equal(ims['b'],ims['b-query'])
diff=np.any(ims['a0']!=ims['b'],axis=2);mask=np.zeros(diff.shape,bool);mask[(526-500)*4:(566-500)*4,(544-425)*4:(646-425)*4]=True
assert int(np.sum(diff&mask))==q['insideChangedPixels']==38870 and int(np.sum(diff&~mask))==q['outsideChangedPixels']==0
assert q['originalEightMarksRawExact'] and q['queryDiagnosticDecodedExact'] and q['addedMark']==6 and q['ordinaryPrimaryHold']
assert q['minCardSourceGeometryMarginSvgUnits'][0]>=2 and q['minLeaderSourceGeometryMarginSvgUnits'][0]>=2 and q['actualGlyphMarginSvgUnits']>=3 and q['minOtherTextMarginSvgUnits'][0]>=2
assert not any(q[k]for k in ['primaryPlanRendered','drawingSetComplete','jisCertification','physicalAdmission','publicExport'])
source=[1352,'5aa139dc9edda3316c92072fccbdd44b09f2bde45e537fd73488c38fdbfff0ec']
checks=[]
for k,term in [('target','TARGET_PASS_ONLY'),('app-tsc','APP-TSC_PASS_ONLY'),('node-tsc','NODE-TSC_PASS_ONLY')]:
 x=read(T/(B+k+'.json'));log=(T/(B+k+'.log')).read_bytes();assert x['terminal']==term and x['source']==source and x['actualExit']==0 and x['sourceExact'] and x['logSHA']==H(log)
 if k=='target':assert x['expectedCounts']==[3,13] and x['exactCounts'] and re.search(rb'Test Files\s+3 passed \(3\)',log) and re.search(rb'Tests\s+13 passed \(13\)',log)
 checks.append({'gate':k,'terminal':term,'receiptSHA256':H((T/(B+k+'.json')).read_bytes()),'logSHA256':H(log)})
worker=(T/(B+'runners')/'actual-worker.log').read_bytes();assert re.search(rb'Tests\s+1 passed \(1\)',worker)
report=read(R/'receipt.json');assert report['terminal']=='ACTUAL_ZONE6_CROP_COMPARISON_REPORT_ONLY' and report['sourceReceiptSHA256']==H((A/'independent-crop.json').read_bytes()) and report['reportPNG']['sha256']==H((R/'zone6-comparison-report.png').read_bytes())
out={'terminal':'HIBIKI_ZONE6_BOUNDARY_MARK_V1_DIRECT_1352_INDEPENDENT_ACTUAL_CROP_SCOPE_ONLY','source':source,'priorObserverHoldPreserved':True,'rawSourceAndOriginalEightExact':True,'sourcePrefixSHA256':H(a0),'candidatePrefixSHA256':H(b),'actualInsideChangedPixels':38870,'actualOutsideChangedPixels':0,'a0a1AndQueryDecodedExact':True,'minCardGeometrySvg':q['minCardSourceGeometryMarginSvgUnits'][0],'minLeaderGeometrySvg':q['minLeaderSourceGeometryMarginSvgUnits'][0],'actualGlyphMarginSvg':q['actualGlyphMarginSvgUnits'],'minOtherTextMarginSvg':q['minOtherTextMarginSvgUnits'][0],'validation':checks,'reportPngSHA256':report['reportPNG']['sha256'],'ordinaryPrimaryHold':True,'primaryPlanRendered':False,'drawingSetComplete':False,'publicExport':False,'physicalAdmission':False,'jisCertification':False,'adoption':False}
(D/'independent.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'])
