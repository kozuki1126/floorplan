from pathlib import Path
import json,collections
from pypdf import PdfReader
from PIL import Image,ImageDraw
from subprocess import run
out=Path(__file__).parent
old=Path('/tmp/floorplan-20261223/1935/pdf')
r={}
for key,d in [('prior',old),('new',out)]:
 p=PdfReader(d/'hybrid.pdf').pages[0]
 ops=p.get_contents().operations
 counts=collections.Counter(o.decode() for a,o in ops)
 lines=[];rects=[];last=None
 for a,o in ops:
  if o==b'm':last=[float(t) for t in a]
  if o==b'l' and last is not None:lines.append([*last,*map(float,a)]);last=None
  if o==b're':rects.append([*map(float,a)])
 r[key]={'text':p.extract_text(),'ops':{k:counts.get(k,0) for k in ['m','l','re','Tj','Do']},'mediaBoxPt':list(map(float,p.mediabox)),'lineCoordinatesPt':lines,'rectangleCoordinatesPt':rects}
 run(['pdftoppm','-r','180','-f','1','-l','1','-png',str(d/'hybrid.pdf'),str(out/(key+'-hybrid'))],check=True)
r['sameNativeGeometry']=r['prior']['lineCoordinatesPt']==r['new']['lineCoordinatesPt'] and r['prior']['rectangleCoordinatesPt']==r['new']['rectangleCoordinatesPt']
r['singleStreetLabel']=r['new']['text'].count('▼ 道路・入口側')==1
# Same exact physical paper ROI, 180 dpi crop.
s=180/25.4;roi=tuple(round(x*s) for x in [100,212,190,252]); labelRoi=tuple(round(x*s) for x in [110,227,180,234])
ims=[]
for key in ('prior','new'):
 im=Image.open(out/(key+'-hybrid-1.png')).convert('RGB')
 crop=im.crop(roi)
 label=im.crop(labelRoi)
 # foreground grey-blue street glyph pixels not pale sheet, and not brown callout.
 pts=[(x,y) for y in range(label.height) for x in range(label.width) if (lambda rgb:rgb[2]>=rgb[0]+7 and rgb[1]>=rgb[0]+5 and rgb[0]<175)(label.getpixel((x,y)))]
 if pts:r[key]['streetInkBoxMm']=[round((labelRoi[0]+min(x for x,y in pts))/s,3),round((labelRoi[1]+min(y for x,y in pts))/s,3),round((labelRoi[0]+max(x for x,y in pts))/s,3),round((labelRoi[1]+max(y for x,y in pts))/s,3)]
 ims.append(crop)
w,h=ims[0].size
comp=Image.new('RGB',(w*2,h+32),'white')
for i,im in enumerate(ims):comp.paste(im,(i*w,32))
d=ImageDraw.Draw(comp);d.text((10,10),'BEFORE: raster street label',fill='black');d.text((w+10,10),'AFTER: selectable Japanese street label',fill='black')
comp.save(out/'street-label-comparison.jpg',quality=95)
(out/'geometry-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print(json.dumps({k:{'ops':r[k]['ops'],'text':r[k]['text'],'streetInkBoxMm':r[k].get('streetInkBoxMm')} for k in ('prior','new')},ensure_ascii=False,indent=2))
print('geometry equal',r['sameNativeGeometry'],'street exactly once',r['singleStreetLabel'])
