"""Future actual fresh A0/B/A1; exact frozen mask and source pins, no rerender."""
import sys,json,hashlib,copy
from pathlib import Path
import numpy as np
from PIL import Image
D=Path(__file__).parent;dirs=[Path(p)for p in sys.argv[1:]];assert len(dirs)==3
A0='a8cb868fff1fcea76f3f7c0c4c4eb7225a43eebe352fec9737affcc36ffce98b';B='4d27afd1b0cbc0967d39d42f50b12f8c9f555c73d4c28980e3e158fee446eb3d'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
ims=[];receipts=[]
for d,s in zip(dirs,[A0,B,A0]):
 r=json.loads((d/'render-receipt.json').read_text());p=d/'actual-studio.png';assert r['status']=='ACTUAL_STUDIO_REFERENCE_NOT_VISUAL_ADMISSION'and r['imageSHA256']==sha(p)and r['actualNearSHA256']==s
 assert r['resolution']==[480,480]and r['spp']==32 and r['cpuThreads']==1 and not r['denoise']
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(480,480,3);ims.append(a);receipts.append(r)
def norm(r):
 a=copy.deepcopy(r)
 for k in ['imageBytes','imageSHA256','actualNearSHA256','rawReceiptSHA256','sourceBytes']:a.pop(k)
 return a
checks={'A0_A1_RGBExact':np.array_equal(ims[0],ims[2]),'A0_A1_sceneExact':norm(receipts[0])==norm(receipts[2]),'A0_B_nonTargetSceneExact':norm(receipts[0])==norm(receipts[1])}
weights=np.array([.2126,.7152,.0722]);a,b,c=[x.astype(float)@weights for x in ims];rows={}
for name,q in json.loads((D/'frozen-mask-receipt.json').read_text())['rows'].items():
 p=D/(name+'-mask.png');assert sha(p)==q['maskSHA256'];m=np.asarray(Image.open(p))>0;assert m.sum()==q['pixels']
 z=a[m]-b[m];v=np.abs(z);row={'pixels':int(m.sum()),'A0MedianDN':float(np.median(a[m])),'BMedianDN':float(np.median(b[m])),'medianDropDN':float(np.median(z)),'fractionDropGE8DN':float((z>=8).mean()),'meanSignedDropDN':float(z.mean()),'MAEDN':float(v.mean()),'p95AbsDN':float(np.quantile(v,.95))}
 ok=row['medianDropDN']>=15 and row['fractionDropGE8DN']>=.70 if name=='target'else abs(row['meanSignedDropDN'])<=3 and row['MAEDN']<=5 and row['p95AbsDN']<=12
 row['pass']=ok;rows[name]=row;checks[name]=ok
historical=np.asarray(Image.open('/tmp/epson-tm303h621w-model/actual-continuation-v2/render/actual-studio.png').convert('RGB'))
print(json.dumps({'status':'PASS_LOCAL_SYMBOLIC_VISIBILITY_ONLY'if all(checks.values())else'HOLD_LOCAL_VISUAL','checks':checks,'rows':rows,'historicalA0RGBExact':np.array_equal(historical,ims[0]),'wholeVisual':'HOLD','manufacturerExactDepthKnown':False,'allAuthorityFalse':True},indent=2))
