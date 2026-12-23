import json,numpy as np
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
modes=['A','sourceOnly','rebuilt','normalOff','roughnessOff','allScalar']
img={m:Image.open(m+'.png').convert('RGB') for m in modes};arr={m:np.array(i,dtype=np.int16) for m,i in img.items()};A=arr['A']
regions={'floor_left':[250,300,400,395],'floor_right':[550,300,700,395]}
def metrics(x):
 y=x@np.array([.2126,.7152,.0722]);grad=np.r_[np.abs(np.diff(y,axis=0)).ravel(),np.abs(np.diff(y,axis=1)).ravel()];return {'meanLuma':float(y.mean()),'sdLuma':float(y.std()),'adjacentMean':float(grad.mean()),'adjacentP95':float(np.percentile(grad,95))}
r={'meta':json.load(open('receipt.json'))['meta'],'comparisons':{}}
for m,a in arr.items():
 d=np.max(abs(a-A),axis=2);z={'frameChanged':int(np.count_nonzero(d)),'framePixels':int(d.size),'frameMaxDelta':int(d.max()),'regions':{}}
 for k,(x0,y0,x1,y1) in regions.items():
  s=a[y0:y1,x0:x1];v=d[y0:y1,x0:x1];z['regions'][k]={**metrics(s),'changed':int(np.count_nonzero(v)),'pixels':int(v.size),'maxDelta':int(v.max())}
 r['comparisons'][m]=z
Path('audit.json').write_text(json.dumps(r,indent=2))
out=Image.new('RGB',(1440,620),'#182223');draw=ImageDraw.Draw(out);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',16)
labels=['A exact source+CPU mips','Source-only attenuated / old mips','Rebuilt attenuated / new mips','Normal response off','Roughness map off','All scalar / diagnostic']
for i,(m,k) in enumerate(zip(modes,labels)):
 x=(i%3)*480;y=(i//3)*310;draw.text((x+8,y+6),k,font=font,fill='white');out.paste(img[m].resize((480,270)),(x,y+30))
out.save('comparison.jpg',quality=95)
print(json.dumps(r['comparisons'],indent=2))
