"""Read-only B2 radiometric distribution audit; no render or modification."""
from pathlib import Path as P
import json,hashlib,importlib.util,numpy as np
from PIL import Image
D=P('/tmp/atelier-b2-frame4-full96-v1-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
r=json.loads((D/'independent.json').read_bytes());assert r['terminal']=='HOLD_B2_FRAME4_FULL96_LOCAL_QUALITY'
cap=json.loads((D/'receipt.json').read_bytes());assert cap['terminal']=='CAPTURED_B2_FRAME4_FULL96_ABA_PENDING_INDEPENDENT'and cap['sampleSequence']==[32,96,32]
p=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');assert H(p.read_bytes())=='a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494';s=importlib.util.spec_from_file_location('m',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
f={};im={}
for x in cap['frames']:
 k=x['arm'];png=D/x['file'];exr=D/x['exrFile'];assert H(png.read_bytes())==x['sha256'] and H(exr.read_bytes())==x['exrSHA'] and x['exrSameRenderResult']
 v=np.empty((360,640,3),np.float32)
 def cb(row,blk):v[row:row+len(blk)]=blk.transpose(0,2,1)
 head=m.stream(exr,(640,360),list('RGB'),cb);assert set(head['channels'])==set('RGB') and np.isfinite(v).all()and np.min(v)>=0
 assert H(v.tobytes())==r['raw'][k]['floatSHA'];f[k]=v.astype(np.float64);im[k]=np.asarray(Image.open(png).convert('RGB'),dtype=float)
assert f['A0'].tobytes()==f['A1'].tobytes()and im['A0'].tobytes()==im['A1'].tobytes()
z=np.load(D/'b2-frame4-hi-owners.npz',allow_pickle=False);assert H((D/'b2-frame4-hi-owners.npz').read_bytes())==cap['hiMaskSHA'];own=z['owner'];roles=z['roles'].tolist();assert H(own.tobytes())==cap['hiOwnerDigest']
coef=np.array([.2126,.7152,.0722]);qs=[0,1,5,10,25,50,75,90,95,99,100]
def dist(v):
 x=np.asarray(v,float).ravel();mu=float(x.mean());std=float(x.std());p=np.percentile(x,qs)
 if mu>0:
  sx=np.sort(x);n=max(1,int(np.ceil(.01*len(x))));n5=max(1,int(np.ceil(.05*len(x))));n10=max(1,int(np.ceil(.10*len(x))))
  sh=[float(sx[-i:].sum()/sx.sum())for i in (n,n5,n10)]
 else:sh=[]
 return {'pixels':len(x),'mean':mu,'std':std,'cv':std/max(abs(mu),1e-30),'skew':float(np.mean(((x-mu)/max(std,1e-30))**3)),'quantilePct':qs,'quantileValues':[float(y)for y in p],'top1_5_10pctEnergyFractions':sh}
def rel(a,b):return float((b-a)/max(abs(a),1e-30))
out={}
for k,q in r['roi'].items():
 x,y,X,Y=q['box'];code=roles.index(q['owner'])+1;assert np.all(own[y:Y,x:X]==code)
 rgb={t:f[t][y:Y,x:X]for t in ('A0','B96')};L={t:rgb[t]@coef for t in rgb};Dsp={t:im[t][y:Y,x:X]@coef for t in rgb}
 ld={t:dist(L[t])for t in L};dd={t:dist(Dsp[t])for t in L}
 rgbd={t:[dist(rgb[t][:,:,c])for c in range(3)]for t in rgb};base=L['B96'];lo,hi=np.percentile(base,[10,90]);refmedian=float(np.median(base));tails={}
 for t in L:
  v=L[t];tails[t]={'belowB96P10Fraction':float(np.mean(v<lo)),'aboveB96P90Fraction':float(np.mean(v>hi)),'belowQuarterB96MedianFraction':float(np.mean(v<.25*refmedian)),'aboveFourTimesB96MedianFraction':float(np.mean(v>4*refmedian))}
 # Diagnostic scalar concavity proxies only, not AgX/color-space output.
 proxies={}
 for name,fn in [('sqrt',np.sqrt),('gammaPower1over2p2',lambda x:x**(1/2.2)),('log1p',np.log1p)]:
  pmean={t:float(fn(L[t]).mean())for t in L};mu={t:float(fn(L[t].mean()))for t in L}
  proxies[name]={'meanOfMappedLuminance':pmean,'mappedMeanLuminance':mu,'jensenGap':{t:mu[t]-pmean[t]for t in L},'meanMappedRelativeBvsA':rel(pmean['A0'],pmean['B96']),'notAgX':True}
 # Paired point differences, not presumed independent sample prefix.
 diff=L['B96']-L['A0'];out[k]={'box':q['box'],'owner':q['owner'],'linearLuma':ld,'displayLuma':dd,'linearRGB':rgbd,'relativeLinearLumaMean':rel(ld['A0']['mean'],ld['B96']['mean']),'relativeLinearLumaMedian':rel(ld['A0']['quantileValues'][5],ld['B96']['quantileValues'][5]),'rgbChannelMeanRelativeBvsA':[rel(rgbd['A0'][j]['mean'],rgbd['B96'][j]['mean'])for j in range(3)],'displayMeanDifferenceDN':dd['B96']['mean']-dd['A0']['mean'],'tailsReferenceB96P10P90':[float(lo),float(hi)],'tails':tails,'pairedLinearLumaChange':dist(diff),'pairedLumaPearson':float(np.corrcoef(L['A0'].ravel(),L['B96'].ravel())[0,1]),'scalarConcavityProxiesNotAgX':proxies}
print(json.dumps({'terminal':'B2_EXR_DISTRIBUTION_READONLY_ANALYSIS_ONLY','priorActualHold':'HOLD_B2_FRAME4_FULL96_LOCAL_QUALITY','sourceReceiptSHA':H((D/'receipt.json').read_bytes()),'independentSHA':H((D/'independent.json').read_bytes()),'A0A1FloatAndDisplayExact':True,'actualRawPins':r['raw'],'sourceHiOwnerSHA':cap['hiMaskSHA'],'roi':out,'scope':'No render, no source mutation, no claim that sample sequences are nested or true radiometric convergence. Scalar proxies are not AgX.'},separators=(',',':')))
