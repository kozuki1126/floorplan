"""Independent W1 frame0 H32 source replay and 96/192/96 local convergence; no full clip admission."""
from pathlib import Path as P
import hashlib,json,numpy as np,importlib.util
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
root=P('/tmp/atelier-w1-frame0-linear192-v2-actual');hist=P('/tmp/atelier-right2-successor-w1-v1-actual');prior=P('/tmp/atelier-c2-frame3-sampling96-v1-actual')
out=root/'independent.json';assert not out.exists()
def exact(p,sha):b=p.read_bytes();assert H(b)==sha;return b
r=json.loads((root/'receipt.json').read_bytes());p=P('/tmp/atelier-c2-frame3-linear192-v1-exr.py');assert H(p.read_bytes())=='95fac9fbd162e91bea24c21be80241b7d84502afa7fabe91a9b91db9b9e04f4f';sp=importlib.util.spec_from_file_location('exr',p);ex=importlib.util.module_from_spec(sp);sp.loader.exec_module(ex)
priorJudge=json.loads(exact(prior/'independent.json','fe5bd5d4807bf57b5ebcf726bdabc0b6c796f5fac73f13ee809b2e7c282f16dd'));assert priorJudge['terminal']=='HOLD_C2_FRAME3_SAMPLING96_LOCAL_NOISE_MEMORY' and not priorJudge['gates']['ceilingMeanDNWithin5'] and not priorJudge['gates']['floorMeanDNWithin5']
c2=json.loads(exact(P('/tmp/atelier-c2-frame3-linear192-v1-actual/independent.json'),'8d3e01fe83828b3fc7191462dcbd8690be2fa35d3380262bc9d88bca90bb8f26'));assert c2['terminal']=='C2_FRAME3_LINEAR192_LOCAL_CONVERGENCE_PASS_ONLY' and all(c2['gates'].values())
assert r['terminal']=='CAPTURED_W1_FRAME0_LINEAR192_V2_H32_ABA_PENDING_INDEPENDENT' and r['sourceTriangleCount']==71516 and r['frameIndex']==0 and r['resolution']==[320,180] and r['seed']==17 and r['sampleSequence']==[32,96,192,96] and r['noDenoise'] and r['noAdaptive'] and not r['nativeMutation'] and not r['videoAdmission']
assert [x['arm']for x in r['frames']]==['H32','A0','B192','A1'] and [x['samples']for x in r['frames']]==[32,96,192,96]
assert len({x['stateDigest']for x in r['frames']})==1 and len({x['ownerDigest']for x in r['frames']})==1
masksha='12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1';assert r['maskSHA']==masksha
assert exact(root/'successor-owners.npz',masksha)==exact(hist/'successor-owners.npz',masksha)
staticsha='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1'
assert exact(root/'static-proof.json',staticsha)==exact(hist/'static-proof.json',staticsha)
z=np.load(root/'successor-owners.npz',allow_pickle=False);m=z['wideOwner'][0];roles=z['roles'];assert m.shape==(180,320)and H(m.tobytes())==r['frames'][0]['ownerDigest']
def decode(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(320,180);return np.array(im)
historicalSha='0e0efbca7e68bf8d197b177e4380ac0caa2f468b030e2c46918162944d9214aa';exact(hist/'frame-000000.png',historicalSha);h=decode(hist/'frame-000000.png');assert r['historicalFrameSHA']==historicalSha and r['combinedLinearFloatEXR'] and r['priorC2SamplingHold']=='9c7a9c3b1dbe204974ea4fdd913242b6aab06908'
assert r['referenceW1ReceiptSHA']=='4a324b8d92280e3262e78fe1ff24f84e6ec209bc94c72547db96b56a46c97d87';ref=json.loads(exact(hist/'receipt.json',r['referenceW1ReceiptSHA']));assert ref['terminal']=='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW' and len(ref['frames'])==8 and ref['frames'][0]['sha256']==historicalSha and ref['frames'][0]['receiptSHA']=='9530a2eec5e719b9290d038c28a62ff4906515608dc07fa4f46f574db959cfbc'
exact(hist/'frame-000000.receipt.json',ref['frames'][0]['receiptSHA'])
imgs={};raw={};linear={}
for x in r['frames']:
 assert x['sourceImagesExact'] and x['sourceFingerprintUnchanged'] and x['file']==x['arm']+'.png';p=root/x['file'];b=exact(p,x['sha256']);assert len(b)==x['bytes'];imgs[x['arm']]=decode(p);raw[x['arm']]={'pngSHA':x['sha256'],'rgbDecodedSHA':H(imgs[x['arm']].tobytes()),'samples':x['samples']};assert x['exrSameRenderResult'] and x['exrFile']==x['arm']+'.exr';b=exact(root/x['exrFile'],x['exrSHA']);assert len(b)==x['exrBytes'];v,meta=ex.decode(b);assert v.dtype==np.float32 and v.shape==(180,320,3) and np.isfinite(v).all();linear[x['arm']]=v;raw[x['arm']].update(exrSHA=x['exrSHA'],floatDecodedSHA=H(v.tobytes()),exr=meta,linearRange=[float(v.min()),float(v.max())])
gates={'A0A1DecodedExact':np.array_equal(imgs['A0'],imgs['A1']),'historicalW1Frame0H32DecodedExact':np.array_equal(imgs['H32'],h)}
gates['A0A1LinearFloatBitExact']=linear['A0'].tobytes()==linear['A1'].tobytes();gates['allCombinedLinearNonnegative']=all(np.min(v)>=0 for v in linear.values())
L={k:v.astype(np.float64)@np.array([.2126,.7152,.0722])for k,v in imgs.items()}
# Rectangles preselected from prior frame3 source-owner mask; x0,y0 inclusive x1,y1 exclusive.
rois=[('ceiling',(130,5,170,20),'ceiling-atelier-facility-fitout-reference'),('rearWall',(135,47,170,80),'wall-atelier-facility-rear-reference'),('floor',(120,122,190,155),'Shell_Floor')]
def hp(a):return float(np.median(np.abs(a[1:-1,1:-1]-(a[:-2,1:-1]+a[2:,1:-1]+a[1:-1,:-2]+a[1:-1,2:])/4)))
noise={};convergence={};historical32={};linearL={k:v.astype(np.float64)@np.array([.2126,.7152,.0722])for k,v in linear.items()}
for label,(x0,y0,x1,y1),owner in rois:
 role=roles.tolist().index(owner)+1;assert np.all(m[y0:y1,x0:x1]==role)
 q={k:v[y0:y1,x0:x1]for k,v in L.items()};a,b=hp(q['A0']),hp(q['B192']);delta=float(q['B192'].mean()-q['A0'].mean());assert a>0
 drop=1-b/a
 lin={k:v[y0:y1,x0:x1]for k,v in linearL.items()}
 def summarize(v):
  v=v.ravel();mu=float(v.mean());med=float(np.median(v));p5,p95,p99=np.percentile(v,[5,95,99]);tail=float(v[v>=p99].sum()/max(v.sum(),1e-30))
  return {'mean':mu,'median':med,'p5':float(p5),'p95':float(p95),'p99':float(p99),'max':float(v.max()),'top1pctTailFraction':tail}
 l0,l1,l2=(summarize(lin[k])for k in ('A0','B192','A1'));md=abs(l1['mean']-l0['mean'])/max(abs(l0['mean']),1e-30);medd=abs(l1['median']-l0['median'])/max(abs(l0['median']),1e-30)
 gates[label+'LinearMeanRelative5pct']=l0['mean']>0 and md<=.05;gates[label+'LinearMedianRelative10pct']=l0['median']>0 and medd<=.10
 convergence[label]={'A0':l0,'B192':l1,'A1':l2,'meanRelativeAbsDrift':md,'medianRelativeAbsDrift':medd};lh=summarize(lin['H32']);hnoise=hp(q['H32']);hdelta=float(q['B192'].mean()-q['H32'].mean());hmd=abs(l1['mean']-lh['mean'])/max(abs(lh['mean']),1e-30);hmed=abs(l1['median']-lh['median'])/max(abs(lh['median']),1e-30);historical32[label]={'H32HighPassMedianDN':hnoise,'B192HighPassMedianDN':b,'noiseDropFraction':1-b/max(hnoise,1e-30),'displayMeanDeltaDN':hdelta,'rawMeanRelativeAbsDrift':hmd,'rawMedianRelativeAbsDrift':hmed,'diagnosticParity':abs(hdelta)<=5 and hmd<=.05 and hmed<=.10}
 gates[label+'NoiseDrop25']=drop>=.25;gates[label+'MeanDNWithin5']=abs(delta)<=5
 noise[label]={'roi':[x0,y0,x1,y1],'owner':owner,'pixels':int(q['A0'].size),'A0HighPassMedianDN':a,'B192HighPassMedianDN':b,'A1HighPassMedianDN':hp(q['A1']),'dropFraction':drop,'meanDNDifference':delta}
# Owner-derived geometric edge, no hand-picked post-B pixels. Averaging along visible source edge only.
stock=roles.tolist().index('opening-atelier-stock')+1;wall=roles.tolist().index('wall-atelier-facility-rear-reference')+1;floor=roles.tolist().index('Shell_Floor')+1
floorcoords=[(103,x)for x in range(135,176)];assert all(m[y-1,x]==wall and m[y,x]==floor for y,x in floorcoords)
doorcoords=[(y,int(np.where(m[y,65:90]==stock)[0][0]+65))for y in range(58,83)];assert all(m[y,x]==stock and m[y,x-1]!=stock for y,x in doorcoords)
coat=roles.tolist().index('CG_ONLY_ATELIER_RIGHT2_COAT_cloth')+1;east=roles.tolist().index('wall-atelier-facility-east-reference')+1
coatcoords=[(y,int(np.where(m[y]==coat)[0][-1])+1)for y in range(100,120)];assert all(m[y,x-1]==coat and m[y,x]==east for y,x in coatcoords)
D=np.arange(-7,8,dtype=float)
def profile(v,coords,vertical):
 return np.array([[v[y,x+d]if vertical else v[y+d,x]for d in range(-7,8)]for y,x in coords]).mean(axis=0)
def measure(p):
 hi=float(p[:4].mean());lo=float(p[-4:].mean());contrast=hi-lo;assert contrast>0
 q=(p-lo)/contrast
 def cross(t):
  ii=[i for i in range(3,11)if q[i]>=t and q[i+1]<t]
  assert ii,'edge threshold not crossed'
  i=min(ii,key=lambda j:abs(D[j]+.5));return float(D[i]+(q[i]-t)/(q[i]-q[i+1]))
 pos=cross(.5);width=cross(.1)-cross(.9);assert width>0
 return {'contrastDN':contrast,'positionPx':pos,'width10to90Px':width,'profileDN':p.tolist()}
edges={}
for label,coords,vertical,polarity in [('rearWallFloor',floorcoords,False,1),('stockDoorLeft',doorcoords,True,1),('right2CoatRightSilhouette',coatcoords,True,-1)]:
 try:
  a=measure(polarity*profile(L['A0'],coords,vertical));b=measure(polarity*profile(L['B192'],coords,vertical));ratio=b['contrastDN']/a['contrastDN'];shift=abs(b['positionPx']-a['positionPx']);growth=b['width10to90Px']-a['width10to90Px'];gates[label+'Contrast80to125']=.8<=ratio<=1.25;gates[label+'ShiftWithin1Px']=shift<=1;gates[label+'WidthGrowthWithin1Px']=growth<=1;edges[label]={'A0':a,'B192':b,'contrastRatio':ratio,'edgeShiftPx':shift,'edgeWidthGrowthPx':growth,'ownerEdgeCoords':coords,'profilePolarity':polarity}
 except Exception as e:gates[label+'Measurable']=False;edges[label]={'failure':str(e)}
h0,a,b,c=r['frames'];trace={}
for x in (h0,a,b,c):
 t=x['memoryTrace'];assert len(t)>=3 and x['memAvailableBeforeKiB']==t[0][0] and x['rssBeforeKiB']==t[0][1] and x['memAvailableMinKiB']==min(q[0]for q in t)and x['rssPeakKiB']==max(q[1]for q in t)
 trace[x['arm']]={k:x[k]for k in ('memAvailableBeforeKiB','memAvailableMinKiB','rssBeforeKiB','rssPeakKiB','processHighWaterKiB','seconds')};trace[x['arm']]['samples']=len(t)
gates['preArmAvailable4GiB']=all(x['memAvailableBeforeKiB']>=4194304 for x in(h0,a,b,c));gates['minDuringArm3GiB']=all(x['memAvailableMinKiB']>=3145728 for x in(a,b,c));gates['BPeakRssWithin15pctOr128MiBOfA0']=b['rssPeakKiB']<=max(a['rssPeakKiB']*1.15,a['rssPeakKiB']+131072);gates['A1PostBStartRssWithinBound']=c['rssBeforeKiB']<=max(a['rssPeakKiB']*1.15,a['rssPeakKiB']+131072);gates['B192TimeWithin4x96']=b['seconds']<=4*max(a['seconds'],c['seconds'])
gates={k:bool(v)for k,v in gates.items()};ok=all(gates.values());record={'terminal':'W1_FRAME0_LINEAR192_V2_LOCAL_CONVERGENCE_PASS_ONLY'if ok else'HOLD_W1_FRAME0_LINEAR192_V2_LOCAL_CONVERGENCE','raw':raw,'gates':gates,'noise':noise,'linearConvergence':convergence,'historical32To192Diagnostic':historical32,'historical32To192DisplayLinearParity':'PASS_DIAGNOSTIC_ONLY'if all(x['diagnosticParity']for x in historical32.values())else'HOLD_DIAGNOSTIC_ONLY','edges':edges,'memoryAndTime':trace,'sourceExact':True,'wholeVisualAdmission':False,'videoAdmission':False,'nativeMutation':False,'noDenoisingOrFiltering':True,'noResolutionChange':True,'priorSamplingHoldRetained':True,'scope':'W1 single frame0 local 96→192 convergence only, H32 exact source replay and separate 32→192 diagnostics not quality admission. Prior C2 32→96 HOLD remains, no whole clip/temporal/AAA/installation/material/camera adoption.'}
with out.open('x')as f:json.dump(record,f,ensure_ascii=False,indent=2);f.write('\n')
print(record['terminal']);raise SystemExit(0 if ok else 2)
