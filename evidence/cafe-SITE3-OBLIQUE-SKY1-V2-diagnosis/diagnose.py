import pathlib,json,hashlib,sys,numpy as np
from PIL import Image
P=pathlib.Path;D=P(__file__).parent;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
p=P('/tmp/cafe-SITE3-OBLIQUE-SKY1-V2-render-actual');audit=json.loads((p/'B-optical.json').read_text());assert audit['terminal']=='HOLD_SKY1_STRICT_WORLD_OPTICAL_GATES' and [k for k,v in audit['gates'].items()if not v]==['lowerNeutralExact']
r=json.loads((p/'receipt.json').read_text());assert len(r['frames'])==2 and r['frames'][0]['arm']=='A0'and r['frames'][1]['arm']=='B'
helper=P('/tmp/ex1-accent-hdr-source/exr.py');assert h(helper)=='b88ec1fab808636d8be98c4e025083dd01c870392f754f9be6b4fa0c1dd2678f';sys.path.insert(0,str(helper.parent));from exr import read
assert h(p/'source-masks.npz')=='d82271337c72e58cdb8f2111a05780653de37c091edc3391267c8bc7877f7df3';z=np.load(p/'source-masks.npz');sel=z['lowerSky'];assert sel.sum()==568
imgs={}
for q in r['frames']:
 k=q['arm'];assert h(p/(k+'.png'))==q['pngSHA'];imgs[k]={'PNG':np.asarray(Image.open(p/(k+'.png'))).astype(float)}
 for kind in ['Combined','Env']:
  f=p/k/(kind+'-0001.exr');assert h(f)==q['hdr'][kind];imgs[k][kind]=read(f)[0]
rows={};changed={}
for kind in ['PNG','Combined','Env']:
 a,b=imgs['A0'][kind],imgs['B'][kind];d=abs(a-b);bad=sel&(d.max(2)>0);changed[kind]=bad;rows[kind]={'pixels':int(sel.sum()),'changed':int(bad.sum()),'maxAbs':float(d[sel].max()),'p95Abs':float(np.percentile(d[sel],95))}
assert rows['PNG']['changed']==rows['Env']['changed']==0 and rows['Combined']['changed']==2
A=imgs['A0']['Env'];C=imgs['A0']['Combined'];B=imgs['B']['Combined'];neutral=float(np.median(A[sel]));assert abs(neutral-.2925)<2e-5
mixed=[]
for y,x in zip(*np.where(changed['Combined'])):
 f=A[y,x]/neutral;assert np.max(abs(f-63/64))<1e-6
 mixed.append({'pixelXY':[int(x),int(y)],'outwardCenterZ':float(z['outwardZ'][y,x]),'nativeEnvRGB':A[y,x].tolist(),'directEnvironmentFractionOfNeutral':f.tolist(),'equivalentDirectEnvironmentSamplesOf64':63,'A0CombinedRGB':C[y,x].tolist(),'BCombinedRGB':B[y,x].tolist(),'A0CombinedMinusEnvRGB':(C[y,x]-A[y,x]).tolist(),'neighbors':{str([int(x+dx),int(y+dy)]):float(A[y+dy,x+dx,0]/neutral)for dx,dy in [(0,-1),(0,1),(-1,0),(1,0)]}})
out={'terminal':'SOURCE_ONLY_SKY1_V2_LOWER_MIXED_SAMPLE_CAUSE_SUPPORTED','oldOpticalHoldSHA':h(p/'B-optical.json'),'actualReceiptSHA':h(p/'receipt.json'),'actualRawSHA':{f'{q["arm"]}/{k}':v for q in r['frames']for k,v in q['hdr'].items()},'lowerMaskSHA':h(p/'source-masks.npz'),'oldGateResults':audit['gates'],'lowerComparison':rows,'mixedPixels':mixed,'neutralLinearMeasured':neutral,'interpretation':'same native Env pass exact on all 568 lower mask pixels, same RGB exact; two Combined cells have exactly 63/64 environment fraction in both arms, A0 Combined adds surface transport. This is evidence that source center/five-ray mask does not guarantee individual render sample purity near finite ground silhouette, not lower-world radiance leakage. Old strict Combined equality still HOLD. No new mask, renderer, threshold or adoption.'}
(D/'diagnosis.json').write_text(json.dumps(out,indent=2)+'\n');print(out['terminal'],rows)
