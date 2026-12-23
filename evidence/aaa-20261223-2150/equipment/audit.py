import json,math,collections,io
from pathlib import Path
import fitz
from pypdf import PdfReader
from PIL import Image,ImageDraw
out=Path(__file__).parent;r={}
s=json.loads((out/'prior/scene.json').read_text())
def mm(v):return str(math.floor(v*1000+.5)) if v is not None else '未設定'
def num(v,d=3):return (f'{v:.{d}f}'.rstrip('0').rstrip('.') if '.' in f'{v:.{d}f}' else f'{v:.{d}f}') or '0'
expected=[]
for f in s['fixtures']:
 expected += [f"登録寸法 W{mm(f.get('width'))} × D{mm(f.get('depth'))} × H{mm(f.get('height'))} mm",f"座標 X{num(f['x'])}m Y{num(f['y'])}m / 回転 {num(f['rotation'],2)}°"]
docs={}
for key in ('prior','new'):
 path=out/key/'schedule.pdf';d=fitz.open(path);docs[key]=d;p=PdfReader(path)
 spans=[];pages=[]
 for idx,(page,raw) in enumerate(zip(d,p.pages)):
  q=collections.Counter(op.decode() for _,op in raw.get_contents().operations)
  pageSpans=[{'text':sp['text'],'bbox':list(sp['bbox']),'origin':list(sp['origin']),'sizePt':sp['size'],'font':sp['font'],'page':idx+1} for b in page.get_text('dict')['blocks'] if 'lines' in b for l in b['lines'] for sp in l['spans']]
  spans.extend(pageSpans)
  images=page.get_image_info(xrefs=True)
  pages.append({'mediaBox':list(page.rect),'nativeTextOps':q['Tj'],'imageDrawOps':q['Do'],'images':[{'width':i['width'],'height':i['height'],'xref':i['xref']} for i in images]})
 r[key]={'pages':pages,'nativeSpans':spans,'textLines':[s['text'] for s in spans]}
r['allExactExpectedFacts']=collections.Counter(r['new']['textLines'])==collections.Counter(expected)
r['samePageDimensions']=len(r['prior']['pages'])==len(r['new']['pages']) and all(a['mediaBox']==b['mediaBox'] for a,b in zip(r['prior']['pages'],r['new']['pages']))
r['leftColumnGuard']=all(sp['bbox'][2] <= 604*210/1240*72/25.4 for sp in r['new']['nativeSpans'])
# Underlying page JPEG pixels: verify each nominal text lane is not duplicated.
for key in ('prior','new'):
 d=docs[key];image0=d[0].get_image_info(xrefs=True)[0];im=Image.open(io.BytesIO(d.extract_image(image0['xref'])['image'])).convert('RGB')
 # First two rows of numeric cells y316,348 px, left column through x604.
 region=(58,294,604,353);crop=im.crop(region);dark=sum(max(pixel)<180 for pixel in crop.getdata())
 r[key]['rasterFirstNumericLaneDarkPixels']=dark
 crop.save(out/(key+'-raster-lane.png'))
 # Actual same paper crop includes fixture heading, both columns and following fixture.
 pix=d[0].get_pixmap(matrix=fitz.Matrix(2,2),clip=fitz.Rect(18,110,580,230),alpha=False)
 Image.frombytes('RGB',[pix.width,pix.height],pix.samples).save(out/(key+'-page-crop.png'))
ims=[Image.open(out/(k+'-page-crop.png')).convert('RGB') for k in ['prior','new']]
w,h=ims[0].size
comp=Image.new('RGB',(w,h*2+60),'white');draw=ImageDraw.Draw(comp)
for i,im in enumerate(ims):comp.paste(im,(0,i*(h+30)+30))
draw.text((12,8),'BEFORE: raster-only dimensions and placement coordinates',fill='black')
draw.text((12,h+38),'AFTER: selectable dimensions and coordinates; other cells remain raster',fill='black')
comp.save(out/'equipment-numeric-comparison.jpg',quality=96)
(out/'geometry-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print('exact expected facts:',r['allExactExpectedFacts'],'count',len(r['new']['nativeSpans']))
print('same pages',r['samePageDimensions'],'left column guard',r['leftColumnGuard'])
print('prior/new first raster numeric dark pixels',r['prior']['rasterFirstNumericLaneDarkPixels'],r['new']['rasterFirstNumericLaneDarkPixels'])
print('pages',r['new']['pages'])
