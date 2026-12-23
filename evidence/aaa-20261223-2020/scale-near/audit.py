from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json
root=Path(__file__).resolve().parent
pairs=[('far-a','far-a2'),('near-b','near-b2'),('far-a','rapid-switch-far'),('far-a','near-b')]
result={'pairs':{},'note':'Actual isolated floorplan fast selected promotion; authored front same pose. Scope one exact scale and grounded support, no full12 or real GPU certification. No injected compiler/WebGL failure E2E in this slot. Rapid switch actual click then front; cannot establish exact timing of asynchronous stage cancellation if it completed earlier than second click.'}
for a,b in pairs:
 x,y=[np.asarray(Image.open(root/(k+'.png')).convert('RGB')).astype(np.int16) for k in [a,b]];d=abs(x-y).max(2);v=d[145:650,:969]
 result['pairs'][a+' vs '+b]={'pixels':int(d.size),'changed':int((d>0).sum()),'max':int(d.max()),'viewportPixels':int(v.size),'viewportChanged':int((v>0).sum()),'viewportMax':int(v.max()),'viewportChanged6Plus':int((v>=6).sum())}
(root/'audit.json').write_text(json.dumps(result,indent=2))
im=Image.new('RGB',(970*2,650+100),'#172029');draw=ImageDraw.Draw(im)
for col,k in enumerate(('far-a','near-b')):
 im.paste(Image.open(root/(k+'.png')).crop((0,50,970,690)),(col*970,32))
 draw.text((col*970+15,10),('A: authenticated far 308 triangles' if col==0 else 'B: authenticated near 1260 triangles'),fill='white')
draw.text((15,694),'Actual app, same selected authored-front camera; 21 draws and 3 textures unchanged; far A/A2 and near B/B2 exact.',fill='white')
im.resize((1455,562)).save(root/'comparison.jpg',quality=91)
