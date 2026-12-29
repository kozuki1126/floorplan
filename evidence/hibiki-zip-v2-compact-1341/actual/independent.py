from pathlib import Path as P
import json,hashlib,zipfile,zlib,re
T=P('/tmp');D=T/'hibiki-zip-v2-compact-1341-archive';B='hibiki-zip-v2-compact-1341-';A=T/(B+'actual');V=T/'hibiki-continuation-table-v2-actual';O=T/'hibiki-continuation-zip-1319-actual'
H=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_bytes())
source=[1341,'08e9bd7c05422ec7c7f3cf9d8c2d13655bbd0ca7ac4b6d85fb092e67d1109123'];oldsrc=[1339,'5fd9e04e0cbc375ae46b78963c474ba115d662e1894f17260ebc8e55d16a594f']
r=read(A/'receipt.json');q=read(A/'independent-zip.json');assert r['terminal']=='HIBIKI_FULL_WIDTH_V2_ZIP_RAW_PENDING_INDEPENDENT'and q['terminal']=='HIBIKI_FULL_WIDTH_V2_ZIP_INDEPENDENT_RAW_REFERENCE_ONLY'
for k,v in r['outputs'].items():
 b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
archive=A/'continuation-full-width-v2.zip';assert len(archive.read_bytes())==89453 and H(archive.read_bytes())==r['archiveSHA256']==q['archiveSHA256']=='555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef'
names=['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg'];proofs=[]
with zipfile.ZipFile(archive)as z:
 assert z.namelist()==names and z.testzip()is None
 for n in names:
  b=z.read(n);i=z.getinfo(n);assert b==(A/n).read_bytes() and i.compress_type==zipfile.ZIP_STORED and not i.is_dir()
  crc=f'{zlib.crc32(b)&0xffffffff:08x}';assert i.CRC==int(crc,16);proofs.append({'path':n,'bytes':len(b),'sha256':H(b),'crc32':crc})
assert proofs==r['memberProofs']==q['memberProofs']
assert archive.read_bytes()==(T/'hibiki-continuation-zip-v2-1339-typed-actual/continuation-full-width-v2.zip').read_bytes()
assert (A/'A0-old-reference.zip').read_bytes()==(O/'continuation-reference.zip').read_bytes()
assert (A/'A0-ordinary.dxf').read_bytes()==(A/'A1-ordinary.dxf').read_bytes()==(V/'A0-ordinary.dxf').read_bytes()
assert (A/'source.canonical.json').read_bytes()==(V/'source.canonical.json').read_bytes()==(O/'source.canonical.json').read_bytes()
m=read(A/'manifest.json');v=read(V/'manifest.json');assert m['continuationSourceManifest']==v and m['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':0}
for f in m['continuationFiles']:
 b=(A/f['path']).read_bytes();assert b==(V/f['path']).read_bytes() and H(b)==f['sha256']
assert m['primary']['file']is None and m['primary']['state']=='ordinary-single-sheet-hold' and m['primary']['reason']==r['ordinaryHold']=='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）'
assert not any(m[k]for k in ['primaryPlanRendered','drawingSetComplete','rasterAdmission','physicalAdmission','jisCertification','publicExport'])
checks=[]
for k,term in [('target','TARGET_PASS_ONLY'),('app-tsc','APP-TSC_PASS_ONLY'),('node-tsc','NODE-TSC_PASS_ONLY'),('build-off','HIBIKI_ZIP_V2_COMPACT_1341_OFF_STATIC_PASS_ONLY'),('build-floor','HIBIKI_ZIP_V2_COMPACT_1341_FLOOR_STATIC_PASS_ONLY'),('build-atelier','HIBIKI_ZIP_V2_COMPACT_1341_ATELIER_STATIC_PASS_ONLY')]:
 x=read(T/(B+k+'.json'));log=(T/(B+k+'.log')).read_bytes();assert x['terminal']==term and x['source']==source and x['actualExit']==0 and x['sourceExact'] and x['logSHA']==H(log)
 if k=='target':assert x['expectedCounts']==[6,21] and x['exactCounts'] and re.search(rb'Test Files\s+6 passed \(6\)',log) and re.search(rb'Tests\s+21 passed \(21\)',log)
 if k.startswith('build-'):
  mode=k.removeprefix('build-');dist=T/(B+'dist-'+mode);prior=T/('catalog-support-compact-frozen1337-dist-'+mode+'-b');files={p.relative_to(dist).as_posix():p for p in dist.rglob('*')if p.is_file()};assert len(files)==8 and x['all8DirectByteExactAdoptedCompact1339'] and set(files)==set(x['artifacts'])
  for n,p in files.items():b=p.read_bytes();assert b==(prior/n).read_bytes() and x['artifacts'][n]==[len(b),H(b)]
 checks.append({'gate':k,'terminal':term,'receiptSHA256':H((T/(B+k+'.json')).read_bytes()),'logSHA256':H(log)})
old=read(T/'hibiki-continuation-zip-v2-1339-app-tsc.json');oldlog=(T/'hibiki-continuation-zip-v2-1339-app-tsc.log').read_bytes();assert old['terminal']=='HOLD'and old['source']==oldsrc and old['actualExit']==1 and H(oldlog)==old['logSHA'] and b'TS7034' in oldlog and b'TS7005' in oldlog
oldp=T/'hibiki-continuation-zip-v2-payload';newp=T/'hibiki-continuation-zip-v2-typed-payload';p='continuationScheduleReferenceZipV2.ts';assert (newp/p).read_bytes().replace(b"const sheets:Array<Omit<(typeof files)[number],'filename'|'svg'>&{path:string}>=[];",b'const sheets=[];')==(oldp/p).read_bytes()
assert (newp/'continuationScheduleReferenceZipV2.test.ts').read_bytes()==(oldp/'continuationScheduleReferenceZipV2.test.ts').read_bytes()
worker=(T/'hibiki-zip-v2-compact-1341-runners'/'actual-worker.log').read_bytes();assert re.search(rb'Tests\s+1 passed \(1\)',worker)
for f in newp.iterdir():
 if f.is_file():assert f.read_bytes()==(T/'hibiki-zip-v2-compact-1341-payload'/f.name).read_bytes()
out={'terminal':'HIBIKI_ZIP_V2_COMPACT_1341_INDEPENDENT_ACTUAL_RAW_REFERENCE_ONLY','source':source,'archiveBytes':89453,'archiveSHA256':H(archive.read_bytes()),'memberProofs':proofs,'rows':[9,7],'priorFullWidthPagesDirectExact':True,'oldV1ZipRawExact':True,'ordinaryDxfRawExact':True,'ordinaryPrimaryHold':True,'originalTscHoldPreserved':True,'typeAnnotationInverseSourceExact':True,'targetTestSemanticsExact':True,'threeBuildsAll8DirectByteExactAdoptedCompact1339':True,'typed1339ArchiveDirectExact':True,'validation':checks,'primaryPlanRendered':False,'drawingSetComplete':False,'jisCertification':False,'physicalAdmission':False,'publicExport':False,'rerendered':False,'adoption':False}
(D/'independent.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'])
