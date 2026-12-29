from pathlib import Path as P
from zipfile import ZipFile,ZipInfo,ZIP_STORED
from io import BytesIO
import hashlib,json,zlib,subprocess
D=P(__file__).parent;A=P('/tmp/a3-primary-native-pdf-v1-1433-v3-actual')
old=P('/workspace/scratch/ccdb7c42ce26/hibiki-v4-native-continuation-pdf-modifier-archive1427-work/raw-B/private-v4-native-continuation-pdf-package.zip').read_bytes()
H=lambda b:hashlib.sha256(b).hexdigest()
def build(items):
 f=BytesIO()
 with ZipFile(f,'w',compression=ZIP_STORED,strict_timestamps=True)as z:
  for name,b in items:
   i=ZipInfo(name,(1980,1,1,0,0,0));i.compress_type=0;i.create_system=3;i.create_version=30;i.extract_version=10;i.external_attr=0x81a40000;z.writestr(i,b)
 return f.getvalue()
with ZipFile(BytesIO(old))as z:items=[(i.filename,z.read(i))for i in z.infolist()]
assert build(items)==old and H(old)=='a82789ed5a067ea51e4aa25588fcbeda0324084e5a928cf96065ed2bc41a26d8'
m=json.loads((A/'actual-result.json').read_bytes())['manifest'];pdf=(A/'FP-01-native-trial.pdf').read_bytes();assert H(pdf)=='4164084123ffaf8cf30c501b8b160eac1b609d2ee14ecb4c83052e8a76630b66'
ref={'sheet':'FP-01','filename':'FP-01_A3-native-vector-trial.pdf','sourceSvgSHA256':m['sourceSvgSHA256'],'pdfSHA256':H(pdf),'pdfBytes':len(pdf),'paperMm':[420,297],'scale':'1:100','physicalMmPerMeter':10,'nativeGeometryOps':421,'nativeTextRuns':64,'nativeHaloPaths':8,'clipApplications':30,'imageOps':0,'embeddedFontCount':2,'sourceMapSHA256':m['sourceMapSHA256'],'centralBaselineShiftFraction':.38,'independentOperatorScopeReceiptSHA256':H((A/'independent-native-operators.json').read_bytes()),'independentFixedRasterReceiptSHA256':H((A/'independent-raster/independent-raster-receipt.json').read_bytes()),'independentCentralParityReceiptSHA256':H((A/'independent-v2-v3-parity.json').read_bytes()),'primaryReferenceApproved':False}
(D/'old-manifest.json').write_bytes(dict(items)['manifest.json']);(D/'primary-ref.json').write_text(json.dumps(ref,ensure_ascii=False,indent=2)+'\n')
script="""const fs=require('fs');const d=process.argv[1];const m=JSON.parse(fs.readFileSync(d+'/old-manifest.json','utf8'));const ref=JSON.parse(fs.readFileSync(d+'/primary-ref.json','utf8'));const manifest={...m,profile:'hibiki-linked-primary-reference-v4-native-all-pdf-v2',referencePackage:{...m.referencePackage,primaryNativePdf:true,wholePrimaryPlanNativeImplemented:true,sourceV1ArchiveSHA256:'a82789ed5a067ea51e4aa25588fcbeda0324084e5a928cf96065ed2bc41a26d8',nativePrimaryPdf:ref,wholePrimaryReferenceApproved:false}};fs.writeFileSync(d+'/manifest.json',JSON.stringify(manifest,null,2)+'\\n');"""
subprocess.check_call(['node','-e',script,str(D)])
readme='平面図・続き表ネイティブPDF 3枚（参考）\n\n改訂4の本図 FP-01（A3 1:100）と続き表 FP-01-Z01／FP-01-O01（A3 NTS）の原本SVG3枚を変更せず収録。検索・拡大可能な日本語フォント埋込のネイティブPDF3枚を追加。\n本図は図面命令・固定画像範囲の独立検証を通過した試験成果。全16行・原本ID・記号・縮尺・検証ハッシュはmanifestに保持。\n通常の単一図面出力は保留。施工・申請用途不可、JIS適合・物理印刷・施工性は未認証。FONT-LICENSE.txt参照。正本バックアップではありません。\n'
(D/'README.txt').write_text(readme)
items=[(k,(D/'README.txt').read_bytes()if k=='README.txt'else(D/'manifest.json').read_bytes()if k=='manifest.json'else b)for k,b in items]
items.insert(5,('sheets/FP-01_A3-native-vector-trial.pdf',pdf));new=build(items)
with ZipFile(BytesIO(new))as z:assert z.testzip()is None and len(z.infolist())==9;proofs=[{'path':i.filename,'bytes':i.file_size,'sha256':H(z.read(i)),'crc32':f'{i.CRC:08x}'}for i in z.infolist()]
(D/'predicted.zip').write_bytes(new);r={'terminal':'FULL_NATIVE_PDF_V2_PREDICTION_ONLY','archiveBytes':len(new),'archiveSHA256':H(new),'memberProofs':proofs,'nativePrimaryRef':ref,'oldV1ReconstructedExact':True,'actualRuntime':False};(D/'prediction.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(len(new),H(new));print(json.dumps(proofs,indent=2))
