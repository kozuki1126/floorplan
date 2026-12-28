#!/usr/bin/env python3
"""Read-only post-render numerical screen, not visual/material admission."""
import json,sys,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
P=Path(sys.argv[1]);old=Path(sys.argv[2]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
raw='c78ef973f0c4619becb1af95753cda88c82f916c9b5f676d0e1bb159eaf34710';target='SUS430_body_number4_proxy'
historical={'front-top':'eb1a28e4fb16711c090ef75e4d44227074e71889ef811bbe4fecaac65b472c73','rear-top':'72d6f711de9bb483e22b76648e3c256db7bef16359be892f388ad608b1510439'}
gates=[];results={}
def gate(name,ok):gates.append({'name':name,'passed':bool(ok)})
def pix(p):
 im=Image.open(p);assert im.mode=='RGB' and im.size==(640,640);return np.array(im).astype(float)
def luma(a):return a@np.array([.2126,.7152,.0722])
def edge(y,x,y0,y1): # fixed vertical outer silhouette, y rows avg and horizontal edge
 v=y[y0:y1,x-9:x+10].mean(axis=0);g=np.abs(np.diff(v));return int(np.argmax(g)),float(g.max())
def smooth(q):
 # Fixed aligned 8x8 means; no using B colors to select regions.
 h,w=q.shape;h=h//8*8;w=w//8*8
 z=q[:h,:w].reshape(h//8,8,w//8,8)
 block=z.mean(axis=(1,3));noise=(z-block[:,None,:,None]).std()
 return float(np.percentile(block,90)-np.percentile(block,10)),float(noise)
if len(sys.argv)>3 and sys.argv[3]=='--a0-only':
 proofs={}
 for view in ('front-top','rear-top'):
  png=P/f'{view}-A0.png';receipt=P/f'{view}-A0.json';r=json.loads(receipt.read_bytes());oldpng=old/f'studio-{view}.png'
  assert H(oldpng)==historical[view] and H(png)==r['imageSha256'] and np.array_equal(pix(png),pix(oldpng))
  assert r['rawSha']==raw and r['arm']=='A0' and r['actualImportedTriangles']==2808 and r['graphBefore']==r['graphAfter']
  assert all(len(q['core'])>=60 for q in r['roiProof'].values())
  x=113 if view=='front-top' else 104
  assert edge(luma(pix(png)),x,315,345)[1]>=3
  proofs[view]={'receiptSha':H(receipt),'pngSha':H(png),'historicalSha':H(oldpng),'roiNames':list(r['roiProof'])}
 print(json.dumps({'terminal':'MEW_CG_BRUSHED_A0_PREFREEZE_PASS_ONLY','proofs':proofs},indent=2));sys.exit(0)
qprofile=None;strong=0
for view in ('front-top','rear-top'):
 oldpng=old/f'studio-{view}.png';gate(view+' historical raw pin',H(oldpng)==historical[view])
 R={a:json.loads((P/f'{view}-{a}.json').read_bytes())for a in ('A0','B','A1')};I={a:pix(P/f'{view}-{a}.png')for a in R}
 a,b,c=R['A0'],R['B'],R['A1'];A,B,C=I['A0'],I['B'],I['A1']
 for arm,r in R.items():
  gate(view+' '+arm+' exact capture identity',r['terminal']=='MEW_S350_ACTUAL_STUDIO_CAPTURE_ONLY_VISUAL_REVIEW_PENDING' and r['arm']==arm and r['rawSha']==raw and r['actualImportedTriangles']==2808 and H(P/f'{view}-{arm}.png')==r['imageSha256'])
 for k in ['rawSha','actualImportedTriangles','actualImportedBoundsMm','materialReadback','profile','roiProof','graphBefore']:
  gate(view+' '+k+' exact',a[k]==b[k]==c[k])
 gate(view+' A0/A1 shader exact',a['graphBefore']==a['graphAfter']==c['graphBefore']==c['graphAfter'])
 gate(view+' B target only shader',all(b['graphAfter'][k]==b['graphBefore'][k] for k in b['graphBefore'] if k!=target) and b['graphAfter'][target]!=b['graphBefore'][target])
 gate(view+' A0 old and A1 restored pixel exact',np.array_equal(A,pix(oldpng)) and np.array_equal(A,C))
 la,lb=luma(A),luma(B);rr={}
 for name,r in a['roiProof'].items():
  core=np.array(r['core']);xx,yy=core[:,0],core[:,1];av=la[yy,xx];bv=lb[yy,xx];delta=float(np.mean(bv)-np.mean(av));p95=float(np.percentile(np.abs(bv-av),95))
  rec={'coreCount':len(xx),'A0Mean':float(av.mean()),'BMean':float(bv.mean()),'meanDelta':delta,'absP95':p95}
  if name.startswith('cabinet_'):
   x0,y0,x1,y1=r['box'];s0,n0=smooth(la[y0:y1,x0:x1]);s1,n1=smooth(lb[y0:y1,x0:x1]);w0=float(np.mean(av>=245));w1=float(np.mean(bv>=245))
   rec.update(blockSpreadA0=s0,blockSpreadB=s1,blockResidualA0=n0,blockResidualB=n1,nearWhiteA0=w0,nearWhiteB=w1,meanAbs=float(np.mean(np.abs(bv-av))))
   ok=s1-s0>=2 and rec['meanAbs']>=1 and n1<=1.15*n0
   strong+=int(ok)
   gate(view+' '+name+' bounded mean/clipping/noise',abs(delta)<=12 and w1<=w0+.02 and n1<=1.15*n0)
  else:
   gate(view+' '+name+' indirect control bounded',abs(delta)<=3 and p95<=12 and len(xx)>=60)
  rr[name]=rec
 x=113 if view=='front-top'else 104;ea=edge(la,x,315,345);eb=edge(lb,x,315,345)
 gate(view+' silhouette edge',ea[1]>=3 and abs(ea[0]-eb[0])<=1 and eb[1]>=.8*ea[1])
 results[view]={'rois':rr,'edgeA0':ea,'edgeB':eb,'A0A1Exact':bool(np.array_equal(A,C)),'fullFrameChangedPixelsDiagnosticOnly':int(np.count_nonzero(np.any(A!=B,axis=2)))}
gate('at least two of four direct cabinet panels show directional-reflection candidate signal',strong>=2)
ok=all(g['passed']for g in gates);print(json.dumps({'terminal':'MEW_S350_CG_BRUSHED_LOCAL_SCREEN_PASS_ONLY_VISUAL_REVIEW_REQUIRED'if ok else'HOLD_MEW_CG_BRUSHED_LOCAL_SCREEN','scope':'geometry/source unchanged, local luminance response proxy only; no measured BRDF, physical material match, registration, actual AAAness or whole visual admission. Indirect illumination permits control pixel changes within predeclared bound; rollback exactly entire image. Prior V2 visual HOLD retained.','gates':gates,'results':results},indent=2));sys.exit(0 if ok else 2)
