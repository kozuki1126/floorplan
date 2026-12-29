from pathlib import Path as P
import json,hashlib,numpy as np
from PIL import Image
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');S=P('/tmp/east34-entry-source-v1');H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
p=json.load(open(S/'oidn45-exterior-entrance-prereg.json'));assert H(S/'oidn45-exterior-entrance-prereg.json')=='4db79ac1df53e719da7a31fd476ec78e5a0300f1c9b3b9041ea1bc2573321883'
z=np.load(S/'actual-static-v3/anchor-masks.npz',allow_pickle=False);assert H(S/'actual-static-v3/anchor-masks.npz')==p['historicalV3OwnerMaskSHA']
def pfm(f):
 with f.open('rb')as q:
  assert q.readline()==b'PF\n'and q.readline()==b'640 360\n'and float(q.readline())==-1.;a=np.frombuffer(q.read(),dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all()and 0<=a.min()<=a.max()<=1;return a
def hp(a):return float(np.std(a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4))
def edge(y,r):
 cc=r['coords'];offs=r['offsets'];axis=r['axis'];n=r['nSide'];v=np.mean([[y[j+(d if axis=='v'else 0),k+(d if axis=='h'else 0)]for d in offs]for j,k in cc],axis=0);v=v[::-1]if r['reverse']else v;c=float(v[:n].mean()-v[-n:].mean());assert c>10
 f=(v-v[-n:].mean())/c
 def cr(t):
  a=[i for i in range(len(f)-1)if f[i]>=t and f[i+1]<t];assert a;i=min(a,key=lambda i:abs(offs[i]+.5));return float(offs[i]+(f[i]-t)/(f[i]-f[i+1]))
 return {'contrastDN':c,'positionPx':cr(.5),'widthPx':cr(.1)-cr(.9),'profileDN':v.tolist(),'sourceSupport':len(cc)}
rows=[]
for i in (2,8):
 f=V/('external-oidn32-ldr-blend45-generalization-v1-frame'+str(i));r=json.load(open(f/'receipt.json'));pre=p['frames'][str(i)];orig=V/pre['dir']/pre['png'];a=np.asarray(Image.open(orig));b=np.asarray(Image.open(f/'B45.png'))
 assert r['terminal']=='EAST34_OIDN45_EXTERIOR_ENTRANCE_GENERALIZATION_LOCAL_METRICS_PASS_PENDING_MANUAL_REVIEW'and all(r['gates'].values())and len(r['gates'])==(50 if i==2 else 44)
 for n,x in r['raw'].items():assert H(f/n)==x['sha256']and (f/n).stat().st_size==x['bytes']
 assert H(orig)==H(f/'A0.png')==H(f/'A1.png')==pre['pngSHA']and (f/'A0.png').read_bytes()==(f/'A1.png').read_bytes()==orig.read_bytes()and H(f/'A0.pfm')==H(f/'A1.pfm')and (f/'A0.pfm').read_bytes()==(f/'A1.pfm').read_bytes()
 d=pfm(f/'A0.pfm');full=pfm(f/'B-full.pfm');blend=pfm(f/'B45.pfm');ref=(d.astype(np.float64)*.55+full.astype(np.float64)*.45).astype(np.float32)
 assert np.array_equal(d,a.astype(np.float32)/np.float32(255))and np.array_equal(blend,ref)and np.array_equal(b,np.rint(ref*255).astype(np.uint8))and not np.array_equal(a,b)and not np.array_equal(b,np.rint(full*255).astype(np.uint8))
 assert hashlib.sha256(blend.tobytes()).hexdigest()==r['blendFloatSHA'] and hashlib.sha256(full.tobytes()).hexdigest()==r['outputRawFilterFloatSHA']
 Y0=a.astype(float)@np.array([.2126,.7152,.0722]);Y1=b.astype(float)@np.array([.2126,.7152,.0722]);m=z['owner'+str(i)];feat=z['feature'+str(i)]
 roi={}
 for q in pre['rois']:
  k=q['name'];x,y,X,Y=q['box'];U=Y0[y:Y,x:X];W=Y1[y:Y,x:X];mm=m if q['selector']=='owner'else feat;assert np.all(mm[y:Y,x:X]==q['id']);n0,n1=hp(U),hp(W);mu=float(W.mean()-U.mean());md=float(np.median(W)-np.median(U));ca=int(np.sum(np.max(a[y:Y,x:X],axis=2)>=250));cb=int(np.sum(np.max(b[y:Y,x:X],axis=2)>=250));assert abs(mu)<=3 and abs(md)<=5 and cb<=ca and (n1<=.65*n0 if q['requireHP35']else True)
  rr=r['roi'][k];assert all(abs(rr[t]-v)<1e-10 for t,v in [('baselineHP',n0),('afterHP',n1),('meanDeltaDN',mu),('medianDeltaDN',md)])and rr['baselineNearWhiteCount']==ca and rr['blendNearWhiteCount']==cb
  roi[k]={'targetHPGate':q['requireHP35'],'hpReductionPct':float((1-n1/n0)*100),'meanDeltaDN':mu,'medianDeltaDN':md,'clipCountA0B45':[ca,cb]}
 if pre['glyphProtection']:
  q=pre['glyphProtection'];x,y,X,Y=q['box'];gm=np.zeros(m.shape,bool);gm[y:Y,x:X]=np.isin(m[y:Y,x:X],q['ownerIds']);U=Y0[gm];W=Y1[gm];mu=float(W.mean()-U.mean());md=float(np.median(W)-np.median(U));ca=int(np.sum(np.max(a[gm],axis=1)>=250));cb=int(np.sum(np.max(b[gm],axis=1)>=250));assert int(gm.sum())==q['pixels']and abs(mu)<=3 and abs(md)<=5 and cb<=ca;assert abs(mu-r['glyphProtection']['meanDeltaDN'])<1e-10 and abs(md-r['glyphProtection']['medianDeltaDN'])<1e-10
  roi['glyphProtection']={'pixels':int(gm.sum()),'meanDeltaDN':mu,'medianDeltaDN':md,'clipCountA0B45':[ca,cb]}
 edges={}
 for q in pre['edges']:
  e0=edge(Y0,q);e1=edge(Y1,q);k=q['name'];ratio=e1['contrastDN']/e0['contrastDN'];shift=abs(e1['positionPx']-e0['positionPx']);wg=e1['widthPx']-e0['widthPx'];assert .85<=ratio<=1.15 and shift<=.75 and wg<=.5
  rr=r['edges'][k];assert all(abs(rr[t]-v)<1e-10 for t,v in [('contrastRetention',ratio),('shiftPx',shift),('widthGrowthPx',wg)])
  edges[k]={'contrastRetentionPct':100*ratio,'shiftPx':shift,'widthGrowthPx':wg}
 ca=int(np.sum(np.max(a,axis=2)>=250));cb=int(np.sum(np.max(b,axis=2)>=250));assert cb<=ca and r['globalMaxChannelNearWhiteCounts']=={'A0':ca,'B45':cb}
 rgbDelta=(b.astype(float)-a.astype(float)).mean(axis=(0,1));assert np.max(abs(rgbDelta))<=3 and np.allclose(rgbDelta,r['globalRgbChannelMeanDeltaDN'],rtol=0,atol=1e-12)
 rows.append({'frame':i,'terminal':r['terminal'],'gates':len(r['gates']),'receiptSHA':H(f/'receipt.json'),'a0PngSHA':H(orig),'B45PngSHA':H(f/'B45.png'),'B45PfmSHA':H(f/'B45.pfm'),'BFullPfmSHA':H(f/'B-full.pfm'),'A0PfmSHA':H(f/'A0.pfm'),'actualFloatExact':True,'actualNearestQuantizationExact':True,'originalAliasesExact':True,'gatesIndependentNumericalRecount':True,'rois':roi,'edges':edges,'globalClipCounts':[ca,cb],'globalMeanRGBDeltaDN':rgbDelta.tolist(),'filterWallSeconds':r['filterWallSeconds'],'blendWallSeconds':r['blendWallSeconds'],'minimumHostAvailableKiB':r['minimumHostAvailableKiB']})
print(json.dumps({'terminal':'PASS_BOTH_HELDOUT_FRAMES_INDEPENDENT_LOCAL_METRICS_ONLY','scope':'Only actual LDR display-domain numerical comparisons, first-hit source ROI masks historical, high-pass residual includes texture/shading/noise, no HDR/radiometry/visual/temporal/video/AAA claim. Exact actual external output used, no new render/filter. Whole visual HOLD separate.','rows':rows},indent=2))
