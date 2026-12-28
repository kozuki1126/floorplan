"""Visualize exact actual 1314 ZIP member sheets using existing byte-pinned 1309 PNG renders.
No new rendering, UI screenshot, source geometry change or certification. Paste original pixels."""
from pathlib import Path as P
import hashlib,json,io,zipfile
from PIL import Image,ImageDraw,ImageFont
H=lambda b:hashlib.sha256(b).hexdigest()
ACT=P('/tmp/opening-pair-private-zip-actual-1314/atomic-archives')
PRIOR=P('/tmp/opening-location-panel-actual-quarter1309-preview')
OUT=P('/tmp/opening-pair-private-zip-1314-comparison')
raw=(PRIOR/'receipt.json').read_bytes();assert H(raw)=='a74772da51be4bd59d4a1ad93cecd042e96fb9a93ead83fecdd12905d4968469'
rec=json.loads(raw);assert rec['terminal']=='ACTUAL_PANEL_V2_QUARTERTURN1309_RASTER_REQUALIFICATION_EXACT'
cases={'fos6':('FOS6','b15601ace36c27958c789aba073807b782cb4b9da4a187fee352b9dbf4e22452'),'wallpair':('WALLPAIR','8c5ebf10137efff4f5660b02fdf68ea6d7fa0883567ede57c2088f9b35d36230')}
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
assert P(font).is_file()
big=ImageFont.truetype(font,36,index=0);label=ImageFont.truetype(font,30,index=0);small=ImageFont.truetype(font,23,index=0)
assert not OUT.exists();OUT.mkdir()
rows=[]
for case,(title,zsha)in cases.items():
 base=ACT/case;z=(base/'opening-pair-reference.zip').read_bytes();assert H(z)==zsha
 inputs=[]
 canvas=Image.new('RGBA',(3432,1354),(244,247,245,255));d=ImageDraw.Draw(canvas)
 d.text((24,16),f'{title}  実ZIP内の図面2枚（参考）',font=big,fill=(32,50,43,255))
 for i,(name,caption) in enumerate((('FP-01','主図 FP-01'),('FP-01-O01','建具位置図 FP-01-O01'))):
  ref=next(x for x in rec['images']if x['case']==case and x['name']==name)
  with zipfile.ZipFile(io.BytesIO(z))as zf:svg=zf.read(name+'.svg')
  assert svg==(base/'members'/(name+'.svg')).read_bytes()and H(svg)==ref['svgSHA256']
  png=(PRIOR/(case+'-'+name+'.png')).read_bytes();assert H(png)==ref['pngSHA256'] and len(png)==ref['pngBytes']
  im=Image.open(io.BytesIO(png)).convert('RGBA');assert im.size==(1680,1188)
  x=24+i*1704;y=108
  d.text((x,66),caption,font=label,fill=(38,66,55,255));canvas.paste(im,(x,y))
  assert canvas.crop((x,y,x+1680,y+1188)).tobytes()==im.tobytes()
  inputs.append({'sheet':name,'ZIPMemberSVG_SHA256':H(svg),'priorPNG_SHA256':H(png),'pasteXY':[x,y],'originalPixelsUnchanged':True})
 d.text((24,1307),'ZIP内SVGと完全一致する既存の実描画を左右に配置。新規のブラウザ画面ではありません。施工・申請・規格適合未認証。',font=small,fill=(67,80,72,255))
 p=OUT/(case+'-zip-two-sheets.png');canvas.save(p,format='PNG',compress_level=6);b=p.read_bytes()
 rows.append({'case':case,'ZIP_SHA256':zsha,'inputs':inputs,'output':str(p),'outputSHA256':H(b),'bytes':len(b),'dimensions':[3432,1354]})
receipt={'terminal':'ACTUAL_ZIP_SOURCE_SHEETS_EXISTING_RASTER_COMPOSITION_ONLY','source1314ActualZIP':True,'existing1309RasterRawExact':True,'priorActualRasterReceiptSHA256':H(raw),'font':big.getname(),'sourceDrawingsChanged':False,'newBrowserScreenshot':False,'newRasterRender':False,'JISCertification':False,'images':rows}
(OUT/'receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print((OUT/'receipt.json').read_text())
