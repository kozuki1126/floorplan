from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np,json
root=Path(__file__).resolve().parent
R={k:json.loads((root/k/'receipt.json').read_text()) for k in ('a','b','a2')}
def img(k,n): return np.asarray(Image.open(root/k/(n+'.png')).convert('RGB')).astype(np.int16)
def stats(a,b):
 d=np.max(abs(a-b),2);return {'pixels':int(d.size),'changed':int(np.count_nonzero(d)),'max':int(d.max()),'MAE':float(abs(a-b).mean())}
def roi(a,b,rect):
 x,y,w,h=rect
 return stats(a[y:y+h,x:x+w],b[y:y+h,x:x+w])
def grads(z,r):
 x,y,w,h=r; z=z[y:y+h,x:x+w].astype(float); l=z@np.asarray([.2126,.7152,.0722])
 return {'luma':float(l.mean()),'gradientX':float(abs(np.diff(l,axis=1)).mean()),'gradientY':float(abs(np.diff(l,axis=0)).mean())}
rects={'far':{'floorLeft':(350,345,85,62),'floorRight':(540,340,70,48),'background':(60,170,230,100),'chairBack':(451,216,26,14)},'near':{'floorLeft':(65,443,250,182),'floorRight':(635,465,240,155),'background':(50,140,250,125),'chairBack':(394,204,52,27)}}
report={'sceneSHA':R['a']['sceneSha256'],'distSHA':{k:v['distSha256'] for k,v in R.items()},'errors':{k:v['errors'] for k,v in R.items()},'views':{}}
metrics=['cameraFrameSafe','cameraFrameHorizontalMarginNdc','cameraFrameVerticalMarginNdc','cameraFrameReason','fastBuiltinReadyCount','fastBuiltinTriangles','fastBuiltinDraws','drawCalls','renderedTriangles','enhancementUploadTextureCount','enhancementUploadTextureTotal','fastBuiltinProofWebglError','fastBuiltinProofContextLost','selectionFitFixtureId','selectionFitContainsBounds']
for n,regions in rects.items():
 a,b,a2=(img(k,n) for k in R)
 result={'sceneCropAB':roi(a,b,(0,100,969,550)),'sceneCropAA':roi(a,a2,(0,100,969,550)),'sameCameraBudget':{key:[R[k]['captures'][n].get(key) for k in R] for key in metrics},'regions':{}}
 for name,r in regions.items():
  values={'rect':r,'AB':roi(a,b,r),'AA':roi(a,a2,r)}
  if name.startswith('floor'):
   values.update({'A':grads(a,r),'B':grads(b,r),'A2':grads(a2,r)})
   values['gradientXchangePercent']=100*(values['B']['gradientX']/values['A']['gradientX']-1)
   values['gradientYchangePercent']=100*(values['B']['gradientY']/values['A']['gradientY']-1)
  result['regions'][name]=values
 report['views'][n]=result
report['farReturnAA']={k:stats(img(k,'far'),img(k,'far-return')) for k in R}
(root/'audit.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
W=970; H=630
canvas=Image.new('RGB',(W*2,2*H+64),'#172029');d=ImageDraw.Draw(canvas)
for i,n in enumerate(('far','near')):
 for j,k in enumerate(('a','b')):
  canvas.paste(Image.open(root/k/(n+'.png')).crop((0,90,970,690)),(j*W,i*H+32))
  d.text((j*W+15,i*H+10),f'{n.upper()} | '+('A: original explicit mip' if j==0 else 'B: contrast 0.52 + rebuilt mip'),fill='white')
d.text((15,2*H+10),'Actual floorplan UI - identical scene/camera - software WebGL. Not native GPU benchmark.',fill='white')
canvas.resize((1455,993)).save(root/'comparison.jpg',quality=90)
