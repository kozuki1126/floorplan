from PIL import Image,ImageDraw
from pathlib import Path
import numpy as np,json
root=Path(__file__).resolve().parent
R={k:json.loads((root/k/'receipt.json').read_text()) for k in ('a','b','a2')}
def img(k,n): return np.asarray(Image.open(root/k/(n+'.png')).convert('RGB')).astype(np.int16)
def stats(a,b):
 d=np.max(abs(a-b),2);return {'pixels':int(d.size),'changed':int(np.count_nonzero(d)),'max':int(d.max()),'MAE':float(abs(a-b).mean()),'lumaA':float((a@np.array([.2126,.7152,.0722])).mean()),'lumaB':float((b@np.array([.2126,.7152,.0722])).mean())}
def roi(a,b,rect):
 x,y,w,h=rect;return stats(a[y:y+h,x:x+w],b[y:y+h,x:x+w])
rects={'rt-iso':{'top':(445,230,60,25),'side':(560,353,66,70),'door':(455,340,48,60),'handle':(469,316,19,5),'background':(50,150,240,90),'floor':(700,400,100,75)},'rt-front':{'body':(255,300,100,65),'leftDoor':(390,307,80,80),'rightDoor':(570,309,80,80),'darkControl':(284,272,40,7),'grilleBlack':(280,413,55,8),'handle':(429,261,45,6),'background':(50,150,150,100),'floor':(360,540,200,12)},'bds-iso':{'side':(550,300,55,95),'door':(458,254,42,50),'background':(700,150,150,130)},'bds-front':{},'far':{}}
report={'sceneSHA':R['a']['sceneSha256'],'distSHA':{k:v['distSha256'] for k,v in R.items()},'errors':{k:v['errors'] for k,v in R.items()},'views':{},'note':'Diagnostic synthetic scene RT within floor, BDS outside authored 3x3 slab (invalid installation). Only RT material correction adopted; BDS appearance trial held and source reverted. A/B candidate contained both local corrections, RT ROI unaffected by BDS material. No final BDS correction claim.'}
metrics=['cameraFrameSafe','cameraFrameHorizontalMarginNdc','cameraFrameVerticalMarginNdc','cameraFrameReason','fastBuiltinReadyCount','fastBuiltinTriangles','fastBuiltinDraws','drawCalls','renderedTriangles','enhancementUploadTextureCount','enhancementUploadTextureTotal','fastBuiltinProofWebglError','fastBuiltinProofContextLost','selectionFitFixtureId','selectionFitContainsBounds']
for n,regions in rects.items():
 a,b,a2=(img(k,n) for k in R)
 result={'sceneCropAB':roi(a,b,(0,110,969,540)),'fullAA':stats(a,a2),'sameCameraBudget':{key:[R[k]['captures'][n].get(key) for k in R] for key in metrics},'regions':{}}
 for name,r in regions.items():result['regions'][name]={'rect':r,'AB':roi(a,b,r),'AA':roi(a,a2,r)}
 report['views'][n]=result
(root/'audit.json').write_text(json.dumps(report,indent=2))
W=920;H=620;canvas=Image.new('RGB',(W*2,2*H+70),'#172029');d=ImageDraw.Draw(canvas)
for i,n in enumerate(('rt-iso','rt-front')):
 for j,k in enumerate(('a','b')):
  canvas.paste(Image.open(root/k/(n+'.png')).crop((15,90,935,690)),(j*W,i*H+26))
  d.text((j*W+15,i*H+8),f'{n.upper()} | '+('A: original Lambert body' if j==0 else 'B: RT-only adopted body-role compensation'),fill='white')
d.text((15,2*H+25),'Actual app RT in-slab crop; A/B diagnostic also had BDS outside slab, its candidate was not adopted.',fill='white')
canvas.resize((1380,982)).save(root/'comparison.jpg',quality=92)
for k,v in report['views'].items():print(k,'changed',v['sceneCropAB']['changed'],'AA',v['fullAA']['changed'])
