from pathlib import Path
import json, collections
from pypdf import PdfReader
from PIL import Image,ImageDraw
from subprocess import run
out=Path(__file__).parent
old=Path('/tmp/floorplan-20261223/1950/pdf')
r={}
for key,d in [('prior',old),('new',out)]:
 p=PdfReader(d/'hybrid.pdf').pages[0]
 ops=p.get_contents().operations
 counts=collections.Counter(o.decode() for a,o in ops)
 lines=[];rects=[];last=None;strokeWidth=None
 for i,(a,o) in enumerate(ops):
  if o==b'w':strokeWidth=float(a[0])
  if o==b'm':last=[float(t) for t in a]
  if o==b'l' and last is not None:lines.append([*last,*map(float,a)]);last=None
  if o==b're':rects.append({'coordsPt':[*map(float,a)],'strokeWidthPt':strokeWidth,'paint':ops[i+1][1].decode()})
 r[key]={'text':p.extract_text(),'ops':{k:counts.get(k,0) for k in ['m','l','re','Tj','Do']},'mediaBoxPt':list(map(float,p.mediabox)),'lineCoordinatesPt':lines,'rectangles':rects}
 run(['pdftoppm','-r','300','-f','1','-l','1','-png',str(d/'hybrid.pdf'),str(out/(key+'-hybrid'))],check=True)
r['samePriorGeometry']=r['prior']['lineCoordinatesPt']==r['new']['lineCoordinatesPt'] and r['prior']['rectangles']==r['new']['rectangles'][:5]
r['sameText']=r['prior']['text']==r['new']['text']
r['nativeFrame']=r['new']['rectangles'][5:]
s=300/25.4;roi=tuple(round(x*s) for x in [18,254,105,283]);ims=[]
for key in ('prior','new'):
 im=Image.open(out/(key+'-hybrid-1.png')).convert('RGB')
 ims.append(im.crop(roi))
w,h=ims[0].size;comp=Image.new('RGB',(w*2,h+32),'white')
for i,im in enumerate(ims):comp.paste(im,(i*w,32))
d=ImageDraw.Draw(comp);d.text((10,10),'BEFORE: raster frame',fill='black');d.text((w+10,10),'AFTER: native vector frame (0.48 mm)',fill='black')
comp.save(out/'title-frame-comparison.jpg',quality=96)
(out/'geometry-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print(json.dumps({k:r[k]['ops'] for k in ('prior','new')},indent=2))
print('same prior geometry',r['samePriorGeometry'],'same text',r['sameText'],'native frame',r['nativeFrame'])
