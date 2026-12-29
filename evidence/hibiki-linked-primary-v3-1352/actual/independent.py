from pathlib import Path as P
from PIL import Image
import numpy as np,json,hashlib,re,zipfile,zlib
T=P('/tmp');B='hibiki-linked-primary-v3-1352-';D=T/(B+'archive');A=T/(B+'actual');R=T/(B+'report');O=T/'dense-primary-observer-v1-1350-actual';M=T/'hibiki-zone6-boundary-mark-v1-direct-1352-actual';V=T/'hibiki-continuation-table-v2-actual'
H=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_bytes());r=read(A/'receipt.json');q=read(A/'independent-pages.json');m=read(A/'manifest.json')
assert r['terminal']=='HIBIKI_LINKED_PRIMARY_REFERENCE_V3_RAW_PENDING_INDEPENDENT' and q['terminal']=='HIBIKI_LINKED_PRIMARY_REFERENCE_V3_COMPLETE_3_PAGE_SCOPE_ONLY'
assert r['primaryReferenceRendered'] and r['referencePageSetComplete'] and q['primaryReferenceRendered'] and q['referencePageSetComplete'] and q['ordinaryPrimaryHold']
assert not any(q[k]for k in ['drawingSetComplete','jisCertification','physicalAdmission','publicExport'])
for k,v in r['outputs'].items():b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
assert (A/'source.canonical.json').read_bytes()==(O/'source.canonical.json').read_bytes()==(V/'source.canonical.json').read_bytes()
assert (A/'A0-ordinary.dxf').read_bytes()==(A/'A1-ordinary.dxf').read_bytes()==(O/'A0-ordinary.dxf').read_bytes()
assert (A/'original-prefix.fragment.txt').read_bytes()==(O/'primary-common-prefix.fragment.txt').read_bytes()
fixed=(A/'corrected-prefix.fragment.txt').read_bytes();assert fixed==(M/'b.fragment.txt').read_bytes() and (A/'sheets/FP-01.svg').read_bytes().startswith(fixed+b'\n')
archive=A/'linked-primary-reference-v3.zip';assert len(archive.read_bytes())==237931 and H(archive.read_bytes())==r['archiveSHA']==q['archiveSHA256']=='c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f'
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None and z.namelist()==[x['path']for x in q['memberProofs']]
 for x in q['memberProofs']:
  b=z.read(x['path']);assert b==(A/x['path']).read_bytes() and len(b)==x['bytes'] and H(b)==x['sha256'] and f'{zlib.crc32(b)&0xffffffff:08x}'==x['crc32']
assert r['memberProofs']==q['memberProofs'] and q['sourceCommonGeometryAndVerifiedMarkerRawExact'] and q['sourceRowsAndActualMarksExact'] and q['primaryPhaseAndTitlePresent']
assert q['nativeZones']==9 and q['nativeOpenings']==7 and q['nativeFixtures']==28
for p in q['pages']:
 n=p['sheet'];assert H((A/(n+'.png')).read_bytes())==p['pngSHA256']
 with Image.open(A/(n+'.png'))as x,Image.open(A/(n+'-query.png'))as y:assert x.size==y.size==(1400,990) and np.array_equal(np.array(x.convert('RGB')),np.array(y.convert('RGB')))
with Image.open(A/'FP-01-verified-marker-crop.png')as x,Image.open(M/'b.crop.png')as y:assert np.array_equal(np.array(x.convert('RGB')),np.array(y.convert('RGB')))
assert q['pages'][0]['indexGlyphMargin']>=3 and q['pages'][0]['titleGlyphMargin']>=1 and q['pages'][0]['indexTextMinGap']>=2 and all(p['actualCellGlyphMargin']>=3 for p in q['pages'][1:])
source=[1352,'1ddfafccf8c66589fd63e49759fe854643743063355c7770e8272a8f81f1c36f'];checks=[]
for k,term in [('target','TARGET_PASS_ONLY'),('app-tsc','APP-TSC_PASS_ONLY'),('node-tsc','NODE-TSC_PASS_ONLY')]:
 x=read(T/(B+k+'.json'));log=(T/(B+k+'.log')).read_bytes();assert x['terminal']==term and x['source']==source and x['actualExit']==0 and x['sourceExact'] and x['logSHA']==H(log)
 if k=='target':assert x['expectedCounts']==[6,21] and x['exactCounts'] and re.search(rb'Test Files\s+6 passed \(6\)',log) and re.search(rb'Tests\s+21 passed \(21\)',log)
 checks.append({'gate':k,'terminal':term,'receiptSHA256':H((T/(B+k+'.json')).read_bytes()),'logSHA256':H(log)})
worker=(T/'hibiki-linked-primary-v3-runners'/'actual-worker.log').read_bytes();assert re.search(rb'Tests\s+1 passed \(1\)',worker)
report=read(R/'receipt.json');assert report['terminal']=='ACTUAL_LINKED_THREE_PAGES_REPORT_ONLY' and report['sourceIndependentSHA256']==H((A/'independent-pages.json').read_bytes()) and report['reportPNG']['sha256']==H((R/'linked-three-pages-report.png').read_bytes())
out={'terminal':'HIBIKI_LINKED_PRIMARY_REFERENCE_V3_1352_INDEPENDENT_ACTUAL_COMPLETE_REFERENCE_PAGES_SCOPE_ONLY','source':source,'archiveBytes':237931,'archiveSHA256':H(archive.read_bytes()),'memberProofs':q['memberProofs'],'sourceGeometryAndVerifiedMarkerPrefixExact':True,'sourceRowsAndActualMarksExact':True,'primaryPhaseAndTitlePresent':True,'nativeRows':[9,7],'nativeFixtures':28,'pages':q['pages'],'priorMarkerCropDecodedExact':True,'ordinaryPrimaryHold':True,'validation':checks,'reportPngSHA256':report['reportPNG']['sha256'],'primaryReferenceRendered':True,'referencePageSetComplete':True,'wholeVisualHold':True,'wholeVisualNotes':['Inherited zone7 service-counter callout overlaps facade material/signage label','Mixed English/Japanese primary codes and some original nonclear leader routes remain','Physical and formal JIS certification not established'],'drawingSetComplete':False,'publicExport':False,'physicalAdmission':False,'jisCertification':False,'adoption':False}
(D/'independent.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'])
