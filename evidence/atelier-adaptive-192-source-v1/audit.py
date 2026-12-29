"""Independent same-source adaptive quality/cost/actual sample count; no quality admission."""
import sys,json,hashlib,importlib.util,math
from pathlib import Path as P
import numpy as np
from PIL import Image
D=P('/tmp/atelier-adaptive-192-source-v1');O=P('/tmp/atelier-adaptive-192-actual-v1');H=P('/tmp/atelier-facility-xfx6-cg-actual-v1');L=P('/tmp/atelier-xfx6-floor-linear-full-actual-v1/B')
def sha(b):return hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def pin(p,h):
 b=p.read_bytes();need(sha(b)==h,'SHA '+str(p));return b
def img(p):
 with Image.open(p)as q:need(q.mode=='RGB'and q.size==(640,360),'actual RGB geometry');return np.array(q)
def canonical(a):need(len(a)==18 and len({(x['owner'],x['material'])for x in a})==18,'OFF rows');return sorted(json.dumps(x,sort_keys=True)for x in a)
def luma(v):return v.astype(float)@np.array([.2126,.7152,.0722])
def noise(v):return float(np.median(np.abs(np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()])))
def cap(k,h,hm):
 d=O/k;r=json.loads((d/'receipt.json').read_bytes());p=r['preflight'];hp=h['preflight'];sig=p['signature'][:];need(sig[6]==96,'pre-policy fixed96');sig[6]=32
 need(r['terminal']=='CAPTURED_ATELIER_ADAPTIVE_192_PENDING_INDEPENDENT' and sig==hp['signature']and r['analyticActors']==h['analyticActors'],'exact historical source pre-policy')
 need(all(p[i]==hp[i]for i in ('nativeFingerprint','allGeoFingerprint','nativeTriangles','presentationTriangles','sourceBarRays','sourceActorRays','camera','rawRolePixels','erodedPixels'))and canonical(p['nativeOFFMaterials'])==canonical(hp['nativeOFFMaterials']),'all source geometry/mat/camera exact')
 for i in ('nativeMutation','physicalInstallationAdmission','luxAdmission','videoAdmission','wholeVisualAdmission'):need(r[i] is False,'no admission '+i)
 pin(d/'owner-mask.npz',p['maskSHA']);m=np.load(d/'owner-mask.npz',allow_pickle=False);need(np.array_equal(m['owner'],hm['owner'])and np.array_equal(m['masks'],hm['masks']),'same source role mask')
 q=r['adaptivePolicy'];n=192 if k=='B'else 96;need(q['maxSamples']==n and q['adaptive']==(k=='B')and(k!='B'or(abs(q['threshold']-.02)<1e-7 and q['minSamples']==64))and q['sampleCountPass']and not q['denoise']and not q['guiding']and q['clampDirect']==0 and q['clampIndirect']==10 and q['seed']==17,'exact policy')
 f=r['frames'];need(len(f)==1 and f[0]['arm']==k and f[0]['samples']==n,'actual samples max');pin(d/f[0]['file'],f[0]['sha256']);a=img(d/f[0]['file'])
 ex=r['multiEXR'];need(ex['sameRender'],'same render EXR');raw=pin(d/ex['file'],ex['sha256']);sp=importlib.util.spec_from_file_location('exr',D/'exr-multichannel.py');exmod=importlib.util.module_from_spec(sp);sp.loader.exec_module(exmod);v,header=exmod.decode(raw,(640,360));need(set(v)==set(ex['expectedChannels'])and len(v)==5,'exact Combined+Sample Count channels only')
 u=np.stack([v['ViewLayer.Combined.'+ch]for ch in'RGB'],axis=-1);s=v['ViewLayer.Debug Sample Count.X'].astype(np.float64)*n;s0=np.rint(s);need(np.max(abs(s-s0))<=1e-4 and s0.min()>=(64 if k=='B'else 96)and s0.max()<=n and(k=='B'or np.all(s0==96)),'normalized sample count integer/limits')
 count=s0.astype(np.int16);perf=json.loads((O/(k+'-perf.json')).read_bytes());need(perf['returncode']==0 and perf['peakRssKiB']>0 and perf['childWallSeconds']>=f[0]['seconds']>0,'actual cost')
 return a,u,count,perf,f[0]['seconds']
def main():
 h=json.loads(pin(H/'receipt.json','10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'));hm=np.load(H/'owner-mask.npz',allow_pickle=False)
 a,u,sa,pa,ta=cap('A0',h,hm);need(sha(a.tobytes())=='c88230bcc270399d35c2768867b91eac026f3821452472bfe6f939358c4793ab','prior S96 decoded exact A0')
 oldrec=json.loads((L/'receipt.json').read_bytes());pin(L/'linear-rgb.npy',oldrec['linearCapture']['arraySha256']);old=np.load(L/'linear-rgb.npy',allow_pickle=False);need(np.array_equal(u,old),'prior full96 linear Combined exact A0')
 if sys.argv[1:]==['--a0-only']:return {'terminal':'PASS_ADAPTIVE_A0_PRIOR96_PNG_LINEAR_EXACT_ONLY','priorSamplingHOLD':True}
 b,v,sb,pb,tb=cap('B',h,hm);c,w,sc,pc,tc=cap('A1',h,hm);g={'A0A1DecodedRawSamplesExact':np.array_equal(a,c)and np.array_equal(u,w)and np.array_equal(sa,sc)}
 ya,yb=luma(a),luma(b);U,V=luma(u),luma(v);roi=json.loads(pin(D/'roi-freeze.json','e5c1895b5ee4337a31937f1bd652012547e1fa38558b693c070054781acefd88'));rows=[]
 for i,r in enumerate(roi['roi'],1):
  x,y,X,Y=r['boxXYXY'];q=(slice(y,Y),slice(x,X));na,nb=noise(ya[q]),noise(yb[q]);da=float(np.median(yb[q])-np.median(ya[q]));la,lb=float(np.median(U[q])),float(np.median(V[q]));need(la>0,'positive reference linear median');ld=(lb-la)/la
  g['ROI'+str(i)+'noise']=nb<=na*(.80 if r['role']=='floor'else 1.00)
  g['ROI'+str(i)+'displayMedian']=abs(da)<=5
  g['ROI'+str(i)+'linearMedian']=abs(ld)<=.08
  rows.append({'role':r['role'],'boxXYXY':r['boxXYXY'],'A0adjacentDN':na,'BadjacentDN':nb,'ratio':nb/na,'displayMedianDriftDN':da,'linearMedianRelativeDrift':ld,'BMeanSamples':float(sb[q].mean())})
 def edge(z):
  w=[];f=[]
  for x,y in roi['edge']['points']:w.append(float(np.mean(z[y-2:y+1,x])));f.append(float(np.mean(z[y+1:y+4,x])))
  return abs(float(np.median(w)-np.median(f)))
 ea,eb=edge(ya),edge(yb);g['edgeContrast']=eb>=ea*.8;g['nearWhite']=all(float(np.mean(yb[hm['masks'][i]]>=250))<=.02 for i in range(3))
 # Actual sample distribution and policy value; no claim of speed relative to unrendered uniform192.
 hist=[(int(k),int(v))for k,v in zip(*np.unique(sb,return_counts=True))];g['adaptiveEarlyStop']=bool(np.any(sb<192));g['meanSamplesLessThanUniform192']=float(sb.mean())<192;g['renderCost']=tb/ta<=1.9;g['wallCost']=pb['childWallSeconds']/pa['childWallSeconds']<=1.9;g['peakRssCost']=pb['peakRssKiB']/pa['peakRssKiB']<=1.15
 return {'terminal':'PASS_ADAPTIVE_192_LOCAL_QUALITY_COST_ONLY_WHOLE_VISUAL_HOLD'if all(g.values())else'HOLD_ADAPTIVE_192_STRICT','gates':{k:bool(v)for k,v in g.items()},'roi':rows,'edgeContrastDN':[ea,eb],'BsampleHistogram':hist,'BmeanSamples':float(sb.mean()),'BearlyStopPixels':int(np.sum(sb<192)),'renderRatio':tb/ta,'wallRatio':pb['childWallSeconds']/pa['childWallSeconds'],'peakRssRatio':pb['peakRssKiB']/pa['peakRssKiB'],'priorSamplingHOLD':True,'historicalParity':False,'wholeVisualAdmission':False,'noUniform192TimeClaim':True}
if __name__=='__main__':
 try:r=main();print(json.dumps(r,indent=2,allow_nan=False));sys.exit(0 if r['terminal'].startswith('PASS')else 2)
 except Exception as e:print(json.dumps({'terminal':'HOLD_ADAPTIVE_STRUCTURE','error':str(e)}));sys.exit(2)
