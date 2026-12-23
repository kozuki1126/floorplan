from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np,json
root=Path(__file__).resolve().parent
R={k:json.loads((root/k/'receipt.json').read_text()) for k in ('a','b','a2')}
def img(k,n): return np.asarray(Image.open(root/k/(n+'.png')).convert('RGB')).astype(np.int16)
def stats(a,b):
 d=np.max(abs(a-b),2);return {'pixels':int(d.size),'changed':int(np.count_nonzero(d)),'max':int(d.max()),'MAE':float(abs(a-b).mean()),'meanRGB_A':a.mean((0,1)).tolist(),'meanRGB_B':b.mean((0,1)).tolist()}
def roi(a,b,rect):
 x,y,w,h=rect;return stats(a[y:y+h,x:x+w],b[y:y+h,x:x+w])
rects={'far':{'jweMetalTop':(448,221,29,12),'jweMetalDoor':(418,264,21,23),'hmnMetalTop':(550,217,28,11),'hmnDarkWindow':(530,249,19,10),'counter':(519,307,45,41),'background':(60,170,230,100)},'near':{'jweMetalTop':(430,190,100,27),'jweMetalDoor':(354,290,85,48),'jweMetalSide':(486,310,36,83),'jweDarkControl':(370,235,26,11),'hmnDarkWindow':(842,191,88,47),'counter':(639,427,105,72),'background':(50,140,250,125),'floor':(50,460,225,120)}}
report={'sceneSHA':R['a']['sceneSha256'],'distSHA':{k:v['distSha256'] for k,v in R.items()},'errors':{k:v['errors'] for k,v in R.items()},'views':{}}
metrics=['cameraFrameSafe','cameraFrameHorizontalMarginNdc','cameraFrameVerticalMarginNdc','cameraFrameReason','fastBuiltinReadyCount','fastBuiltinTriangles','fastBuiltinDraws','drawCalls','renderedTriangles','enhancementUploadTextureCount','enhancementUploadTextureTotal','fastBuiltinProofWebglError','fastBuiltinProofContextLost','selectionFitFixtureId','selectionFitContainsBounds']
for n,regions in rects.items():
 a,b,a2=(img(k,n) for k in R)
 result={'sceneCropAB':roi(a,b,(0,100,969,550)),'sceneCropAA':roi(a,a2,(0,100,969,550)),'sameCameraBudget':{key:[R[k]['captures'][n].get(key) for k in R] for key in metrics},'regions':{}}
 for name,r in regions.items():result['regions'][name]={'rect':r,'AB':roi(a,b,r),'AA':roi(a,a2,r)}
 report['views'][n]=result
report['farReturnAA']={k:stats(img(k,'far'),img(k,'far-return')) for k in R}
(root/'audit.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
W=970; H=630;canvas=Image.new('RGB',(W*2,2*H+64),'#172029');d=ImageDraw.Draw(canvas)
for i,n in enumerate(('far','near')):
 for j,k in enumerate(('a','b')):
  canvas.paste(Image.open(root/k/(n+'.png')).crop((0,90,970,690)),(j*W,i*H+32))
  d.text((j*W+15,i*H+10),f'{n.upper()} | '+('A: original Lambert' if j==0 else 'B: metallic-only Phong candidate'),fill='white')
d.text((15,2*H+10),'Actual floorplan UI - identical scene/camera - software WebGL. Not native GPU benchmark.',fill='white')
canvas.resize((1455,993)).save(root/'comparison.jpg',quality=90)
