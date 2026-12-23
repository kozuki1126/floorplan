from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np,json
r=Path(__file__).parent
receipt=json.loads((r/'receipt.json').read_text())
def z(dist,key): return np.asarray(Image.open(r/f'{dist}-{key}.png').convert('RGB')).astype(np.int16)
def delta(a,b):
 d=abs(a-b).max(2);return {'pixels':int(d.size),'changed':int(np.count_nonzero(d)),'max':int(d.max())}
def crop(a,rect):
 x,y,w,h=rect;return a[y:y+h,x:x+w]
def luma(a):
 l=a@np.asarray([.2126,.7152,.0722]);return {'mean':float(l.mean()),'gradientX':float(abs(np.diff(l,axis=1)).mean()),'gradientY':float(abs(np.diff(l,axis=0)).mean())}
audit={'receipt':receipt,'views':{},'note':'Standalone component renderer, not current floorplan app proof. 2.4 × 0.88m illustrative repeat with two 1.2 × .22m lengths and four rows; end seams stagger half-length. Texture 256², existing normal/surface repeat unchanged. No exact product, wood installation, GPU, or geometric seam claims.'}
rects={'near':{'floor':(270,320,340,125),'cube':(443,172,64,72),'background':(30,35,230,80)},'far':{'floor':(360,325,235,55),'cube':(466,218,28,40),'background':(30,35,230,80)}}
for d,regions in rects.items():
 a=z(d,'rebuilt'); result={'rollback':delta(a,z(d,'rebuilt-restore')),'baselineFloor':luma(crop(a,regions['floor']))}
 for k in ['quietBoards','clearBoards']:
  b=z(d,k);result[k]={'screen':delta(a,b),'regions':{name:delta(crop(a,rect),crop(b,rect)) for name,rect in regions.items()},'floor':luma(crop(b,regions['floor']))}
 audit['views'][d]=result
(r/'audit.json').write_text(json.dumps(audit,indent=2))
W,H=960,540
im=Image.new('RGB',(W*3,(H+34)*2+30),'#263238');draw=ImageDraw.Draw(im)
for row,d in enumerate(['near','far']):
 for col,k in enumerate(['rebuilt','quietBoards','clearBoards']):
  im.paste(Image.open(r/f'{d}-{k}.png'),(col*W,row*(H+34)+34))
  draw.text((col*W+14,row*(H+34)+12),f'{d.upper()} | '+{'rebuilt':'A current .52 grain','quietBoards':'B1 subtle joints','clearBoards':'B2 clearer joints'}[k],fill='white')
draw.text((20,2*(H+34)+10),'Actual standalone software WebGL diagnostic; same source, 2 draws / 24 triangles; floorplan app integration not performed.',fill='white')
im.resize((1920,785)).save(r/'comparison.jpg',quality=92)
print(json.dumps(audit['views'],indent=2))
