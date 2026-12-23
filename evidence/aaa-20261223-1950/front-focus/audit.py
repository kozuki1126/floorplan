from PIL import Image,ImageDraw
import numpy as np,json
from pathlib import Path
root=Path(__file__).resolve().parent
pairs=[('iso-focus-a','iso-focus-a2'),('authored-front-b','authored-front-b2'),('iso-focus-a','authored-front-b'),('overview-selected','home')]
res={'pairs':{},'note':'Current floorplan app, exact JWE far at 90° authored rotation. Camera-only front presentation, no scene, model, light, authored or export changes. Home returns safe overview but not exact same camera pixels as initial. Framing not physical clearance.'}
for a,b in pairs:
 x,y=[np.asarray(Image.open(root/(k+'.png')).convert('RGB')).astype(np.int16) for k in [a,b]]
 d=abs(x-y).max(2);c=d[110:650,:969]
 res['pairs'][a+' vs '+b]={'fullPixels':int(d.size),'fullChanged':int((d>0).sum()),'max':int(d.max()),'viewportPixels':int(c.size),'viewportChanged':int((c>0).sum()),'viewportMax':int(c.max())}
(root/'audit.json').write_text(json.dumps(res,indent=2))
W=970;H=650
canvas=Image.new('RGB',(W*2,H+76),'#172029');d=ImageDraw.Draw(canvas)
for i,k in enumerate(('iso-focus-a','authored-front-b')):
 canvas.paste(Image.open(root/(k+'.png')).crop((0,50,970,690)),(i*W,32));d.text((i*W+15,10),('A: selected isometric focus' if i==0 else 'B: selected authored front (90 degree fixture)'),fill='white')
d.text((15,H+42),'Actual floorplan UI, camera only. Same native 1/1, 19 draws, 800 triangles, 3 textures. Repeat A/A2 and B/B2 exact.',fill='white')
canvas.resize((1455,544)).save(root/'comparison.jpg',quality=92)
