from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,json
root=Path(__file__).resolve().parent
pairs=[('far-a',n) for n in ['pending','cancel-waiting','retry-blocked','released-far','retry-near','final-far']]
r=json.loads((root/'receipt.json').read_text())
result={'pass':r['pass'],'documentEqual':r['documentEqual'],'probe':{k:r[k] for k in ['disabledWhilePending','retryBlocked','nearFetchHitsBeforeRetry','nearFetchHitsAfterBlockedRetry','retryEnabledAfterRelease','nearFetchHitsAfterRetry']},'pairs':{},'note':'Actual injected exact near data URI pending fetch, disabled real UI retry, explicit old release and exactly one new near fetch. Software WebGL only, isolated model.'}
for a,b in pairs:
 x,y=[np.asarray(Image.open(root/(k+'.png')).convert('RGB')).astype(np.int16) for k in [a,b]];d=abs(x-y).max(2);v=d[110:590,:969]
 result['pairs'][a+' vs '+b]={'pixels':int(d.size),'changed':int((d>0).sum()),'max':int(d.max()),'viewportPixels':int(v.size),'viewportChanged':int((v>0).sum()),'viewportMax':int(v.max()),'viewportChanged6Plus':int((v>=6).sum())}
(root/'audit.json').write_text(json.dumps(result,indent=2))
im=Image.new('RGB',(970*2,650*2+90),'#172029');draw=ImageDraw.Draw(im)
for i,k in enumerate(('pending','retry-blocked','released-far','retry-near')):
 row=i//2;col=i%2
 im.paste(Image.open(root/(k+'.png')).crop((0,50,970,690)),(col*970,row*650+32))
 draw.text((col*970+15,row*650+10),['A: old near fetch pending','B: cancelled, retry disabled','C: old request released, retry enabled','D: exactly one new near request succeeds'][i],fill='white')
draw.text((15,2*650+44),'Actual app, model retained unchanged until new near is valid; no overlapping near fetch, authored JSON equal.',fill='white')
im.resize((1455,1042)).save(root/'comparison.jpg',quality=91)
