"""Extract exact actual app raw archive PDFs and make a user contact sheet.
Requires independent raw PASS. No app browser/download/printing claim."""
from pathlib import Path as P
from zipfile import ZipFile
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,subprocess,sys,numpy as np
W=P(sys.argv[1]);A=W/'raw-B/private-full-native-pdf-v2-package.zip';O=W/'actual-full-native-pdf-contact-sheet';assert not O.exists();O.mkdir()
H=lambda b:hashlib.sha256(b).hexdigest();r=json.loads((W/'independent-raw.json').read_bytes());assert r['terminal']=='HIBIKI_FULL_NATIVE_PDF_V2_1450_ACTUAL_RAW_SCOPE_ONLY'and r['newFullV2ActualMatchesIndependentPrediction']and r['primaryNativePdf']and r['newFullV2ReferenceNotApproved']and r['oldV1DirectExact']
raw=A.read_bytes();assert len(raw)==486617 and H(raw)=='5fd54d04617f15ba1da0320ec5b6dc4de0a015114bed3d3e94e68bc320fec630'
prior=P('/workspace/scratch/ccdb7c42ce26/a3-native-vector-reference-v1-1403-s73-v2-work/independent-pdf-qa')
sources=[
 ('FP-01','本図｜A3・1:100','sheets/FP-01_A3-native-vector-trial.pdf','4164084123ffaf8cf30c501b8b160eac1b609d2ee14ecb4c83052e8a76630b66',P('/tmp/a3-primary-native-pdf-v1-1433-v3-actual/independent-raster/native-FP-01.pdf.png')),
 ('FP-01-Z01','ゾーン続き表｜A3・NTS・9行','sheets/FP-01-Z01_A3-native-vector-reference.pdf','22a3727e97646e9239739d836695f5e4f46dfe162812104cfdc65ff4eb0f8b2b',prior/'FP-01-Z01-native.png'),
 ('FP-01-O01','開口・建具続き表｜A3・NTS・7行','sheets/FP-01-O01_A3-native-vector-reference.pdf','91404dc57c4fa41d904cb2f9c7108536f66fc8d2c2d32573f26f0a486608f35a',prior/'FP-01-O01-native.png')]
records=[];images=[]
with ZipFile(A)as z:
 assert z.testzip()is None and len(z.namelist())==9
 m=json.loads(z.read('manifest.json'));assert m['referencePackage']['primaryNativePdf']and not m['referencePackage']['wholePrimaryReferenceApproved'] and m['sourceRowCount']==16 and m['primary']['scale']=='1:100'
 assert all(x['scale']=='NTS'for x in m['referencePackage']['nativeContinuationPdfs'])
 for sheet,label,name,pin,old in sources:
  b=z.read(name);assert H(b)==pin;p=O/(sheet+'.pdf');p.write_bytes(b);v=O/(sheet+'.png')
  with (O/(sheet+'-render.log')).open('xb')as f:assert subprocess.run(['pdftoppm','-png','-singlefile','-scale-to-x','1400','-scale-to-y','990',str(p),str(v.with_suffix(''))],stdout=f,stderr=subprocess.STDOUT).returncode==0
  img=Image.open(v).convert('RGB');assert img.size==(1400,990);oldimg=Image.open(old).convert('RGB');assert oldimg.size==img.size
  pix=np.asarray(img);priorpix=np.asarray(oldimg);assert np.array_equal(pix,priorpix),(sheet,np.count_nonzero(np.any(pix!=priorpix,axis=2)))
  images.append(img);records.append({'sheet':sheet,'label':label,'member':name,'pdfSHA256':pin,'pdfBytes':len(b),'rasterSHA256':H(v.read_bytes()),'sameDecodedPixelsAsEarlierIndependentActual':True,'resolution':[1400,990]})
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';f=lambda n:ImageFont.truetype(font,n,index=0)
canvas=Image.new('RGB',(1480,1740),'#eaf0f4');d=ImageDraw.Draw(canvas)
d.text((40,16),'ひびき市場｜本図・続き表 ネイティブPDF 3枚',font=f(29),fill='#20374b')
d.text((40,58),'アプリ候補からの実生成ZIPを展開し、3枚とも実PDFを独立描画',font=f(19),fill='#486273')
d.text((40,96),'FP-01  本図｜A3・1:100',font=f(21),fill='#20374b')
canvas.paste(images[0].resize((1120,792),Image.Resampling.LANCZOS),(180,132));d.rectangle((179,131,1301,925),outline='#8da3b3')
for i in range(2):
 x=30+i*730;y=944;d.text((x,y),sources[i+1][0]+'  '+sources[i+1][1],font=f(20),fill='#20374b')
 canvas.paste(images[i+1].resize((700,495),Image.Resampling.LANCZOS),(x,y+42));d.rectangle((x-1,y+41,x+701,y+538),outline='#8da3b3')
d.text((40,1530),'原本SVG・PDF各3枚／全16記録行／日本語埋込・検索可能／画像埋込なし',font=f(22),fill='#23564b')
d.text((40,1580),'参考試験成果。実ブラウザー操作・施工申請・実印刷・JIS適合は未確認。',font=f(20),fill='#546675')
out=O/'actual-three-pdf-reference-contact-sheet.png';canvas.save(out)
q={'terminal':'ACTUAL_APP_RAW_THREE_PDF_CONTACT_SHEET_SCOPE_ONLY','archiveSHA256':H(raw),'archiveBytes':len(raw),'actualPdfPages':records,'contactSheetSHA256':H(out.read_bytes()),'allPdfRasterDecodedExactPreviousActual':True,'realBrowserActual':False,'realDownload':False,'primaryReferenceApproved':False,'physicalPrintTested':False,'jisCertification':False}
(O/'contact-sheet-receipt.json').write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n');print(q['terminal'],str(out),q['contactSheetSHA256'])
