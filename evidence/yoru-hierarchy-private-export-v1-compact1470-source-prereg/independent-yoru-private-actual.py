"""Independent actual YORU opt-in ZIP source proof, no real browser/download/PDF."""
from pathlib import Path as P
import sys,json,hashlib,zipfile
D=P(sys.argv[1]);O=D/'independent-private-actual.json';assert not O.exists();H=lambda b:hashlib.sha256(b).hexdigest()
TRIAL=P('/tmp/yoru-hierarchy-reference-v1-compact1462-actual');r=json.loads((D/'receipt.json').read_bytes());assert r['terminal']=='YORU_HIERARCHY_PRIVATE_ACTUAL_RAW_CONTROLLER_SCOPE_ONLY'and r['deterministicRepeat']and r['ordinaryBeforeAfterSixDirectExact']and r['consentCancelNoSave'] and r['privateSaveStubOnly']
p=D/'private-yoru-hierarchy-reference.zip';assert H(p.read_bytes())==r['archiveSHA256']and p.stat().st_size==r['archiveBytes']
members=['README.txt','manifest.json','source/YORU-FP-01-original.svg','reference/YORU-FP-01-hierarchy-reference.svg']
with zipfile.ZipFile(p)as z:
 assert z.testzip() is None and z.namelist()==members and all(not i.is_dir()for i in z.infolist())
 m=json.loads(z.read('manifest.json'));assert m==json.loads((D/'manifest.json').read_bytes());proof={}
 for i in z.infolist():
  b=z.read(i.filename);proof[i.filename]={'bytes':len(b),'sha256':H(b),'crc32':f'{i.CRC:08x}'}
 assert z.read(members[2])==(TRIAL/'source-FP-01.svg').read_bytes()==(D/'source-FP-01.svg').read_bytes()
 assert z.read(members[3])==(TRIAL/'hierarchy-reference.svg').read_bytes()==(D/'reference-FP-01.svg').read_bytes()
 assert m['referenceManifest']==json.loads((TRIAL/'reference-manifest.json').read_bytes())and m['sourceInverseVerified']
 for v in m['payloadProofs']:
  assert {k:v[k] for k in ('bytes','sha256','crc32')}==proof[v['path']]
 assert m['source']['canonicalSHA256']=='e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'and m['source']['ordinarySvgSHA256']=='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296'and m['reference']['svgSHA256']=='3c0bd4bb80c8d8a69afd8826854be68491fe69ad760dbf7e84a3b0a5869fd2e4'
 assert not m['nativePdfProduced']and not m['ordinarySourceChanged']and not m['physicalAdmission']and not m['jisCertification']and not m['publicExport']
 readme=z.read('README.txt').decode();assert '5 出入口の平面番号は元図で未表示'in readme and 'ネイティブPDF、JIS適合、施工・申請、実印刷は未認証'in readme
out={'terminal':'YORU_HIERARCHY_PRIVATE_ACTUAL_ZIP_INDEPENDENT_SCOPE_ONLY','archiveSHA256':H(p.read_bytes()),'archiveBytes':p.stat().st_size,'memberProofs':proof,'allRawSourceAndReferenceBytesExactToPriorVisualPass':True,'nativePdfProduced':False,'realBrowser':False,'realDownload':False,'ordinarySourceChanged':False,'publicExport':False,'jisCertification':False}
O.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'])
