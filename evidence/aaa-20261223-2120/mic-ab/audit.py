from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np,json
root=Path(__file__).resolve().parent
R={k:json.loads((root/k/'receipt.json').read_text()) for k in ('a','b','a2')}
def img(k,n): return np.asarray(Image.open(root/k/(n+'.png')).convert('RGB')).astype(np.int16)
def stats(a,b):
 d=np.max(abs(a-b),2);return {'pixels':int(d.size),'changed':int(np.count_nonzero(d)),'max':int(d.max()),'MAE':float(abs(a-b).mean()),'meanRGB_A':a.mean((0,1)).tolist(),'meanRGB_B':b.mean((0,1)).tolist(),'lumaA':float((a@np.array([.2126,.7152,.0722])).mean()),'lumaB':float((b@np.array([.2126,.7152,.0722])).mean())}
def roi(a,b,rect):
 x,y,w,h=rect;return stats(a[y:y+h,x:x+w],b[y:y+h,x:x+w])
rects={'front':{'polymer':(460,276,130,20),'window':(474,328,104,71),'controlWindow':(340,299,28,36),'metalHandle':(406,329,10,87),'counter':(320,547,210,34),'background':(60,170,230,100)},'iso':{'steelTop':(455,254,75,25),'steelSide':(540,345,92,61),'polymerSide':(480,375,10,73),'window':(402,365,28,21),'metalHandle':(349,333,5,50),'counter':(618,502,62,30),'background':(50,140,250,125)},'far':{}}
report={'sceneSHA':R['a']['sceneSha256'],'distSHA':{k:v['distSha256'] for k,v in R.items()},'errors':{k:v['errors'] for k,v in R.items()},'views':{}}
metrics=['cameraFrameSafe','cameraFrameHorizontalMarginNdc','cameraFrameVerticalMarginNdc','cameraFrameReason','fastBuiltinReadyCount','fastBuiltinTriangles','fastBuiltinDraws','drawCalls','renderedTriangles','enhancementUploadTextureCount','enhancementUploadTextureTotal','fastBuiltinProofWebglError','fastBuiltinProofContextLost','selectionFitFixtureId','selectionFitContainsBounds']
for n,regions in rects.items():
 a,b,a2=(img(k,n) for k in R)
 result={'sceneCropAB':roi(a,b,(0,110,969,540)),'sceneCropAA':roi(a,a2,(0,110,969,540)),'sameCameraBudget':{key:[R[k]['captures'][n].get(key) for k in R] for key in metrics},'regions':{}}
 for name,r in regions.items():result['regions'][name]={'rect':r,'AB':roi(a,b,r),'AA':roi(a,a2,r)}
 report['views'][n]=result
report['farReturnAA']={k:stats(img(k,'far'),img(k,'far-return')) for k in R}
(root/'audit.json').write_text(json.dumps(report,indent=2))
W=970;H=630;canvas=Image.new('RGB',(W*2,3*H+64),'#172029');d=ImageDraw.Draw(canvas)
for i,n in enumerate(('front','iso','far')):
 for j,k in enumerate(('a','b')):
  canvas.paste(Image.open(root/k/(n+'.png')).crop((0,90,970,690)),(j*W,i*H+32))
  d.text((j*W+15,i*H+10),f'{n.upper()} | '+('A: original Lambert' if j==0 else 'B: source-colour local ambient compensation'),fill='white')
d.text((15,3*H+10),'Actual isolated floorplan UI at fixed camera; source materials unchanged; software WebGL.',fill='white')
canvas.resize((1455,1465)).save(root/'comparison.jpg',quality=92)
for n,v in report['views'].items():
 print(n,v['sceneCropAB']['changed'],v['sceneCropAB']['max'],v['sceneCropAA']['changed'],{k:(x['AB']['lumaA'],x['AB']['lumaB'],x['AB']['max']) for k,x in v['regions'].items()})
