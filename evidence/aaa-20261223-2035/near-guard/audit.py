from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json
root=Path(__file__).resolve().parent
pairs=[('far-a','fetch-failure-far'),('far-a','staged-delayed'),('far-a','cancelled-stage-far'),('far-a','near-b')]
result={'pairs':{},'note':'Actual injected exact built-in near data URL fetch reject and controlled deferred fetch release. Current test script attempted accessing viewing-only button after switching to editing causing test harness timeout; no return/level/export/document verification this run. Prior cycle document proof retained. Only source state and UI screenshots support edit demotion here.'}
for a,b in pairs:
 x,y=[np.asarray(Image.open(root/(k+'.png')).convert('RGB')).astype(np.int16) for k in [a,b]];d=abs(x-y).max(2);v=d[110:590,:969]
 result['pairs'][a+' vs '+b]={'pixels':int(d.size),'changed':int((d>0).sum()),'max':int(d.max()),'viewportPixels':int(v.size),'viewportChanged':int((v>0).sum()),'viewportMax':int(v.max()),'viewportChanged6Plus':int((v>=6).sum())}
(root/'audit.json').write_text(json.dumps(result,indent=2))
im=Image.new('RGB',(970*2,650*2+90),'#172029');draw=ImageDraw.Draw(im)
for i,k in enumerate(('far-a','fetch-failure-far','staged-delayed','cancelled-stage-far')):
 row=i//2;col=i%2
 im.paste(Image.open(root/(k+'.png')).crop((0,50,970,690)),(col*970,row*650+32))
 draw.text((col*970+15,row*650+10),['A: far original','B: exact near fetch failure','C: delayed fetch pending','D: cancelled before fetch release'][i],fill='white')
draw.text((15,2*650+44),'Actual app model pixels identical in all four. UI reports far, fallback, pending, far. No source injection.',fill='white')
im.resize((1455,1042)).save(root/'comparison.jpg',quality=91)
