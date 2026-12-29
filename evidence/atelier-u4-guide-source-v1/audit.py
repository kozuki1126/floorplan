"""Strict independent capture qualification; never correct, clamp or reconstruct invalid guides."""
import numpy as np,json,sys,hashlib,importlib.util
from PIL import Image
from pathlib import Path as P
D=P('/tmp/atelier-u4-guide-source-v1');O=P('/tmp/atelier-u4-guide-actual-v1')
sp=importlib.util.spec_from_file_location('stream',D/'stream-exr.py');s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s)
def need(v,m):
 if not v:raise ValueError(m)
def main():
 a=P('/tmp/atelier-right1-u4-b32-v1-actual')
 r=json.loads((O/'receipt.json').read_text());need(r['terminal']=='CAPTURED_U4_GENUINE_GUIDE_PASS_PENDING_INDEPENDENT','terminal capture')
 for p,h in [(a/'receipt.json','6eafec7a7824307acf4d55746ae84fd785b790760740f4584eea82b42104bac1'),(a/'U4-B.png','fd0874fb7ac053241b74598e00cebeb4814c6ab15c854a32f7e94ae3dee65627'),(a/'U4-B-owners.npz','bd5b960e5ea5c1c61593de7fafce7c701e8674aa4361489d5fa93c150f8674c7'),(O/'U4-B.png',r['frames'][0]['sha256']),(O/'U4-B-owners.npz',r['maskSHA']),(O/'U4-guides.exr',r['guideEXR']['sha256'])]:need(s.file_sha(p)==h,'exact pin '+str(p))
 def png(p):
  im=Image.open(p);need(im.mode=='RGB'and im.size==(640,360),'exact PNG size/type');return np.asarray(im)
 x,y=png(a/'U4-B.png'),png(O/'U4-B.png');d=np.abs(x.astype(int)-y.astype(int));g={'historicalDecodedBeautyExact':not np.any(d),'ownerNPZExact':r['maskSHA']=='bd5b960e5ea5c1c61593de7fafce7c701e8674aa4361489d5fa93c150f8674c7','guidePassOnly':r['guidePolicy']=={'source':'Cycles Denoising Data','denoise':False,'passEnabled':True,'sampleCount':32,'seed':17,'guideCaptureOnly':True}}
 with np.load(a/'U4-B-owners.npz',allow_pickle=False)as z: owner=z['candidate'];roles=z['roles'].tolist()
 p=O/'U4-guides.exr'
 with p.open('rb')as f:head=s.parse(f,(640,360))
 beauty=['ViewLayer.Combined.'+c for c in 'RGBA'];albedo=['ViewLayer.Denoising Albedo.'+c for c in 'RGB'];normal=['ViewLayer.Denoising Normal.'+c for c in 'XYZ'];noisy=['ViewLayer.Noisy Image.'+c for c in 'RGBA']
 ch=set(head['channels']);mandatory=set(beauty+albedo+normal);need(ch==mandatory or ch==mandatory|set(noisy),'exact named guide channels; missing/unexpected format HOLD')
 names=beauty+albedo+normal+(noisy if set(noisy)<=ch else[]);need(head['dataWindow']==head['displayWindow']==[0,0,639,359],'exact full frame')
 stats={k:{'min':float('inf'),'max':-float('inf'),'badComponents':0,'badPixels':0,'badOwnerPixels':{},'sum':0.,'sumSquares':0.,'components':0}for k in ('beauty','albedo','normal')};ranges={'beauty':(0,float('inf'),slice(0,3)),'albedo':(0,1,slice(4,7)),'normal':(-1,1,slice(7,10))};dig=hashlib.sha256();eq=True;normalNonzero=0
 def block(start,b):
  nonlocal eq,normalNonzero
  dig.update(np.ascontiguousarray(b,dtype='<f4').tobytes())
  for k,(lo,hi,sl)in ranges.items():
   vals=b[:,sl,:];bad=(vals<lo)|(vals>hi);px=np.any(bad,axis=1);v=stats[k];v['min']=min(v['min'],float(vals.min()));v['max']=max(v['max'],float(vals.max()));v['badComponents']+=int(bad.sum());v['badPixels']+=int(px.sum());vals64=vals.astype(float);v['sum']+=float(vals64.sum());v['sumSquares']+=float((vals64*vals64).sum());v['components']+=vals.size
   if np.any(px):
    unique,num=np.unique(owner[start:start+len(b)][px],return_counts=True)
    for i,n in zip(unique,num):
     key=roles[i-1]if i else 'UNOWNED';v['badOwnerPixels'][key]=v['badOwnerPixels'].get(key,0)+int(n)
  normalNonzero+=int(np.sum(np.linalg.norm(b[:,7:10,:].astype(float),axis=1)>1e-8))
  if len(names)>10:eq=eq and np.array_equal(b[:,:4,:],b[:,10:14,:])
 s.stream(p,(640,360),names,block)
 g.update({k+'ExactValidRange':v['badComponents']==0 for k,v in stats.items()});g['optionalNoisyRGBAExact']=eq
 for k,v in stats.items():
  n=v['components'];v['std']=float(np.sqrt(max(0,v['sumSquares']/n-(v['sum']/n)**2)));g[k+'SignalNotEmpty']=v['std']>.01
 g['normalNonzeroPixelsAtLeast99pct']=normalNonzero>=.99*640*360
 print(json.dumps({'terminal':'PASS_U4_GENUINE_GUIDE_INPUTS_ONLY_OIDN_UNAVAILABLE'if all(g.values())else'HOLD_U4_GENUINE_GUIDE_INPUTS','gates':g,'beautyDifferentPixels':int(np.any(d,axis=2).sum()),'beautyMaxDN':int(d.max()),'stats':stats,'normalNonzeroPixels':normalNonzero,'channels':names,'decodedRawSHA256':dig.hexdigest(),'noFilterApplied':True,'noQualityAdmission':True},indent=2));return 0 if all(g.values())else 2
if __name__=='__main__':
 try:raise SystemExit(main())
 except Exception as e:print(json.dumps({'terminal':'HOLD_U4_GENUINE_GUIDE_INPUTS','failure':str(e),'noFilterApplied':True}));raise SystemExit(2)
