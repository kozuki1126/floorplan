"""Read ZIP via stdlib, verify central CRC/hash/all rows, V2 raw sheets exact to prior actual (no re-render)."""
from pathlib import Path as P
import json,hashlib,zipfile,zlib
A=P('/tmp/hibiki-continuation-zip-v2-1339-typed-actual');O=P('/tmp/hibiki-continuation-zip-1319-actual');V=P('/tmp/hibiki-continuation-table-v2-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
r=json.loads((A/'receipt.json').read_bytes());assert r['terminal']=='HIBIKI_FULL_WIDTH_V2_ZIP_RAW_PENDING_INDEPENDENT'
assert r['ordinaryHold']=='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）'
for k,v in r['outputs'].items():
 b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
assert (A/'source.canonical.json').read_bytes()==(V/'source.canonical.json').read_bytes()
assert (A/'A0-old-reference.zip').read_bytes()==(O/'continuation-reference.zip').read_bytes()
assert (A/'A0-ordinary.dxf').read_bytes()==(A/'A1-ordinary.dxf').read_bytes()==(V/'A0-ordinary.dxf').read_bytes()
archive=A/'continuation-full-width-v2.zip';assert H(archive.read_bytes())==r['archiveSHA256']
names=['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg'];proofs=[]
with zipfile.ZipFile(archive)as z:
 assert z.testzip() is None and z.namelist()==names
 for n in names:
  b=z.read(n);i=z.getinfo(n);assert i.compress_type==zipfile.ZIP_STORED and not i.is_dir() and b==(A/n).read_bytes()
  crc=f'{zlib.crc32(b)&0xffffffff:08x}';assert i.CRC==int(crc,16)
  proofs.append({'path':n,'bytes':len(b),'sha256':H(b),'crc32':crc})
assert proofs==r['memberProofs']
m=json.loads((A/'manifest.json').read_bytes());v=json.loads((V/'manifest.json').read_bytes())
assert m['continuationSourceManifest']==v and m['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':0} and m['continuationPageCount']==2
assert m['primary']['file']is None and m['primary']['state']=='ordinary-single-sheet-hold' and m['primary']['reason']==r['ordinaryHold']
assert not any(m[k]for k in ['primaryPlanRendered','drawingSetComplete','rasterAdmission','physicalAdmission','jisCertification','publicExport'])
assert m['readme']=={k:proofs[0][k]for k in ['path','bytes','sha256']}
for f in m['continuationFiles']:
 b=(A/f['path']).read_bytes();assert b==(V/f['path']).read_bytes() and f['sha256']==H(b)
assert [x for f in m['continuationFiles']for x in f['rowIds']]==[r['rowId']for r in v['rows']]
q={'terminal':'HIBIKI_FULL_WIDTH_V2_ZIP_INDEPENDENT_RAW_REFERENCE_ONLY','archiveBytes':archive.stat().st_size,'archiveSHA256':H(archive.read_bytes()),'memberProofs':proofs,'memberCRCAndRawHashExact':True,'oldZipRawExact':True,'priorFullWidthRawPagesExact':True,'nativeRows':[9,7],'primaryPlanRendered':False,'drawingSetComplete':False,'physicalAdmission':False,'jisCertification':False,'ordinaryPrimaryHold':True,'rerendered':False}
with (A/'independent-zip.json').open('x')as f:json.dump(q,f,ensure_ascii=False,indent=2);f.write('\n')
print(q['terminal'],q['archiveBytes'],q['archiveSHA256'])
