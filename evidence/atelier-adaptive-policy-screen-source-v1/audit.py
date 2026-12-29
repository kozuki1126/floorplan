"""Small policy screen; no full resolution parity or renderer quality admission."""
import sys,json,hashlib,importlib.util,numpy as np
from pathlib import Path as P
from PIL import Image
D=P('/tmp/atelier-adaptive-policy-screen-source-v1');O=P('/tmp/atelier-adaptive-policy-screen-actual-v1')
def sha(b):return hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def pin(p,h):
 b=p.read_bytes();need(sha(b)==h,'SHA '+str(p));return b
def cap(k):
 d=O/k;r=json.loads((d/'receipt.json').read_bytes());need(r['terminal']=='CAPTURED_ATELIER_ADAPTIVE_POLICY_SMALL_SCREEN_ONLY' and r['screenOnly']and not r['fullHistoricalImageParityClaim'],'screen capture only')
 q=r['adaptivePolicy'];candidate=k in ('C05','C10');n=128 if candidate else 96;need(q['maxSamples']==n and q['adaptive']==candidate and(not candidate or(abs(q['threshold']-(.05 if k=='C05'else .1))<1e-7 and q['minSamples']==32))and q['seed']==17 and q['sampleCountPass']and not q['denoise']and not q['guiding']and q['clampDirect']==0 and q['clampIndirect']==10,'exact screen policy')
 f=r['frames'][0];pin(d/f['file'],f['sha256']);a=np.array(Image.open(d/f['file']));need(a.shape==(90,160,3),'screen RGB geometry')
 pin(d/'small-owner.npy',r['smallOwnerSHA']);m=np.load(d/'small-owner.npy',allow_pickle=False);need(m.shape==(90,160)and m.dtype==np.uint8 and set(np.unique(m))<={0,1,2,3,4},'source owner mask')
 ex=r['multiEXR'];raw=pin(d/ex['file'],ex['sha256']);sp=importlib.util.spec_from_file_location('exr',D/'exr-multichannel.py');mod=importlib.util.module_from_spec(sp);sp.loader.exec_module(mod);v,h=mod.decode(raw,(160,90));need(set(v)==set(ex['expectedChannels'])and len(v)==5,'exact Combined+Sample Count channels')
 u=np.stack([v['ViewLayer.Combined.'+x]for x in'RGB'],axis=-1);s=v['ViewLayer.Debug Sample Count.X'].astype(float)*n;s0=np.rint(s);need(np.max(abs(s-s0))<=1e-4 and s0.min()>=(32 if candidate else 96)and s0.max()<=n and(candidate or np.all(s0==96)),'actual count normalized')
 perf=json.loads((O/(k+'-perf.json')).read_bytes());need(perf['returncode']==0 and perf['childWallSeconds']>=f['seconds']>0 and perf['peakRssKiB']>0,'actual cost')
 return a,u,s0.astype(np.int16),m,perf,f['seconds'],r['preflight']
def luma(v):return v.astype(float)@np.array([.2126,.7152,.0722])
def erode(mask):
 a=np.pad(mask,1,constant_values=False);return np.logical_and.reduce([a[j:j+90,k:k+160]for j in range(3)for k in range(3)])
def noise(z,q):
 v=np.r_[abs(np.diff(z,axis=0))[q[:-1,:]&q[1:,:]],abs(np.diff(z,axis=1))[q[:,:-1]&q[:,1:]]];need(len(v)>=30,'enough fixed owner-interior adjacent pairs');return float(np.median(v))
def pf_exact(a,b):
 keys=('nativeFingerprint','allGeoFingerprint','nativeTriangles','presentationTriangles','signature','camera','sourceBarRays','sourceActorRays','rawRolePixels','erodedPixels','maskSHA')
 def rows(q):
  z=q['nativeOFFMaterials'];need(len(z)==18 and len({(x['owner'],x['material'])for x in z})==18,'exact OFF material rows');return sorted(json.dumps(x,sort_keys=True)for x in z)
 return all(a[k]==b[k]for k in keys)and rows(a)==rows(b)
def main():
 a,u,s,m,p,t,h=cap('A0')
 if sys.argv[1:]==['--a0-only']:return {'terminal':'PASS_SMALL_SCREEN_A0_CAPTURE_ONLY','fullHistoricalParityClaim':False}
 c,w,sc,mc,pc,tc,hc=cap('A1');need(np.array_equal(a,c)and np.array_equal(u,w)and np.array_equal(s,sc)and np.array_equal(m,mc)and pf_exact(h,hc),'small A0/A1 exact source restoration')
 A,U=luma(a),luma(u);roles={k:erode(m==i)for k,i in [('floor',1),('wall',2),('cloth',3)]};results=[]
 for k in ('C05','C10'):
  b,v,sb,mb,pb,tb,hb=cap(k);need(np.array_equal(m,mb) and pf_exact(h,hb),'same source/geometry/camera pre-policy')
  B,V=luma(b),luma(v);g={};rows=[]
  for role,q in roles.items():
   na,nb=noise(A,q),noise(B,q);da=float(np.median(B[q])-np.median(A[q]));ua,ub=float(np.median(U[q])),float(np.median(V[q]));need(ua>0,'positive raw median');ld=(ub-ua)/ua
   g[role+'Noise']=nb<=na*(.95 if role=='floor'else 1.05);g[role+'DisplayMedian']=abs(da)<=5;g[role+'RawMedian']=abs(ld)<=.08;rows.append({'role':role,'interiorPixels':int(q.sum()),'noiseRatio':nb/na,'displayMedianDriftDN':da,'rawMedianRelativeDrift':ld,'meanSamples':float(sb[q].mean())})
  g['earlyStop']=float(np.mean(sb<128))>=.10;g['meanSamples']=float(sb.mean())<=120;g['renderCost']=tb/t<=1.5;g['wallCost']=pb['childWallSeconds']/p['childWallSeconds']<=1.5;g['rssCost']=pb['peakRssKiB']/p['peakRssKiB']<=1.15
  results.append({'policy':k,'gates':{x:bool(y)for x,y in g.items()},'passed':all(g.values()),'roles':rows,'counts':[(int(x),int(y))for x,y in zip(*np.unique(sb,return_counts=True))],'meanSamples':float(sb.mean()),'earlyStopFraction':float(np.mean(sb<128)),'renderRatio':tb/t,'wallRatio':pb['childWallSeconds']/p['childWallSeconds'],'peakRssRatio':pb['peakRssKiB']/p['peakRssKiB']})
 good=sorted((r for r in results if r['passed']),key=lambda r:(r['meanSamples'],r['roles'][0]['noiseRatio'],r['policy']))
 return {'terminal':'PASS_SMALL_POLICY_SCREEN_CANDIDATE_ONLY'if good else'HOLD_SMALL_POLICY_SCREEN_NO_FULL_TRIAL','candidate':good[0]['policy']if good else None,'results':results,'fullHistoricalParityClaim':False,'wholeVisualAdmission':False,'note':'Small screen selection only; fresh full-resolution prereg required.'}
if __name__=='__main__':
 try:r=main();print(json.dumps(r,indent=2,allow_nan=False));sys.exit(0 if r['terminal'].startswith('PASS')else 2)
 except Exception as e:print(json.dumps({'terminal':'HOLD_SMALL_SCREEN_STRUCTURE','error':str(e)}));sys.exit(2)
