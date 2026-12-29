"""Frame4 independent holdout guide extraction, same source raw96/192/A1 guide96 exact."""
from pathlib import Path as P
import hashlib,json,importlib.util,numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
O=P('/tmp/atelier-w1-frame4-holdout-v1-actual');REF=P('/tmp/atelier-right2-successor-w1-v1-actual')
def need(ok,msg):
 if not ok:raise ValueError(msg)
def exact(p,h):b=p.read_bytes();need(H(b)==h,'exact SHA '+str(p));return b
def mod(p,h,name):
 exact(p,h);sp=importlib.util.spec_from_file_location(name,p);s=importlib.util.module_from_spec(sp);sp.loader.exec_module(s);return s
def readpfm(p):
 with p.open('rb')as f:
  need(f.readline()==b'PF\n' and f.readline()==b'320 180\n' and f.readline()==b'-1.0\n','PFM fixed RGB FLOAT little endian header')
  b=f.read()
 need(len(b)==320*180*3*4,'PFM bytes');q=np.frombuffer(b,dtype='<f4').reshape(180,320,3);need(np.isfinite(q).all(),'PFM all finite');return q
def writepfm(p,top):
 bot=np.ascontiguousarray(top[::-1],dtype='<f4')
 with p.open('xb')as f:f.write(b'PF\n320 180\n-1.0\n');f.write(bot.tobytes())
 need(readpfm(p).tobytes()==bot.tobytes(),'PFM reversed row exact readback')
def png(p):
 with Image.open(p)as im:need(im.mode=='RGB'and im.size==(320,180),'PNG 320x180 RGB');return np.asarray(im)
def main():
 out=O/'extract-receipt.json';need(not out.exists(),'fresh extraction receipt');d={'terminal':'HOLD_W1_GUIDES96_EXTRACTION','noFilter':True,'noQualityAdmission':True};g={}
 try:
  q=json.loads(exact(P('/tmp/atelier-w1-frame0-guides96-v1-actual/independent-guided.json'),'2ca44d4a57349782c7ba41ddd504adc3af1f04df244c1c6f5056923b9751cc8f'));need(q['terminal']=='HOLD_W1_GUIDED96_LOCAL_REFERENCE192','prior guided frame0 HOLD retained')
  r=json.loads((O/'receipt.json').read_bytes());need(r['terminal']=='CAPTURED_W1_FRAME4_HOLDOUT_H32_ABA_GUIDE96_PENDING_INDEPENDENT'and r['sampleSequence']==[32,96,192,96]and r['frameIndex']==4 and r['frame4HoldoutGuideArm']=='A1'and r['sourceTriangleCount']==71516 and len(r['frames'])==4 and not r['nativeMutation']and [x['guideCaptureOnly']for x in r['frames']]==[False,False,False,True]and len({x['stateDigest']for x in r['frames']})==1,'exact four-arm new source capture')
  h0,a0,ref,x=r['frames'];need([f['arm']for f in r['frames']]==['H32','A0','B192','A1']and all(a['sourceImagesExact']and a['sourceFingerprintUnchanged']and a['exrSameRenderResult']for a in r['frames']) and x['file']=='A1.png'and x['exrFile']=='A1.exr','actual guide same-render source')
  for f in r['frames']:exact(O/f['file'],f['sha256']);exact(O/f['exrFile'],f['exrSHA'])
  exact(REF/'frame-000004.png','05887bbf31de7d9bf278b7273ae2d93ec60a1a7c838ed092aac5f7ee758a8329');exact(REF/'frame-000004.receipt.json','4bf0be2d887de49fa80db27b376c7acd9d4eb8abbf653812a46f3bfc47f08071')
  g['historicalFrame4H32DecodedExact']=np.array_equal(png(O/'H32.png'),png(REF/'frame-000004.png'));g['A0A1Guide96DecodedPNGExact']=np.array_equal(png(O/'A0.png'),png(O/'A1.png'))
  msha='12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1';g['ownerExact']=exact(O/'successor-owners.npz',msha)==exact(REF/'successor-owners.npz',msha)
  ss='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1';g['staticExact']=exact(O/'static-proof.json',ss)==exact(REF/'static-proof.json',ss)
  z=np.load(O/'successor-owners.npz',allow_pickle=False);owner=z['wideOwner'][4];roles=z['roles'].tolist();need(H(owner.tobytes())==x['ownerDigest'],'exact dense frame0 owner')
  stream=mod(P('/tmp/atelier-u4-guide-source-v1/stream-exr.py'),'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494','stream')
  simple=mod(P('/tmp/atelier-c2-frame3-linear192-v1-exr.py'),'95fac9fbd162e91bea24c21be80241b7d84502afa7fabe91a9b91db9b9e04f4f','simple')
  ref96,_=simple.decode(exact(O/'A0.exr',a0['exrSHA']));ref192,_=simple.decode(exact(O/'B192.exr',ref['exrSHA']))
  beauty=['ViewLayer.Combined.'+c for c in 'RGBA'];alb=['ViewLayer.Denoising Albedo.'+c for c in 'RGB'];norm=['ViewLayer.Denoising Normal.'+c for c in 'XYZ'];noisy=['ViewLayer.Noisy Image.'+c for c in 'RGBA'];required=set(beauty+alb+norm);p=O/'A1.exr'
  with p.open('rb')as f:header=stream.parse(f,(320,180))
  ch=set(header['channels']);profile=required|{'ViewLayer.Denoising Depth.Z'};need(ch in (profile,profile|set(noisy)),'strict previously observed native guide schema; depth unused, optional Noisy RGBA only exact');need(header['dataWindow']==header['displayWindow']==[0,0,319,179],'exact full-frame guide data')
  names=beauty+alb+norm+(noisy if set(noisy)<=ch else[]);v=np.empty((180,320,len(names)),np.float32)
  def cb(row,block):v[row:row+len(block)]=block.transpose(0,2,1)
  head=stream.stream(p,(320,180),names,cb)
  a=v[:,:,:3];b=v[:,:,4:7];c=v[:,:,7:10]
  g['combined96FloatBitExact']=a.tobytes()==ref96.tobytes();g['opaqueAlphaExact']=bool(np.all(v[:,:,3]==1));g['optionalNoisyRGBAExact']=len(names)==10 or v[:,:,:4].tobytes()==v[:,:,10:14].tobytes()
  stats={}
  for kind,k,lo,hi in [('beauty',a,0,np.inf),('albedo',b,0,1),('normal',c,-1,1)]:
   bad=(~np.isfinite(k))|(k<lo)|(k>hi);badpx=np.any(bad,axis=2);u,n=np.unique(owner[badpx],return_counts=True);g[kind+'ExactValidRange']=not np.any(bad);g[kind+'SignalNonEmpty']=float(k.std())>.01
   stats[kind]={'min':float(k.min()),'max':float(k.max()),'badComponents':int(bad.sum()),'badPixels':int(badpx.sum()),'badOwnerPixels':{roles[int(i)-1]if i else 'UNOWNED':int(z0)for i,z0 in zip(u,n)},'std':float(k.std())}
  g['normalNonZeroAtLeast99pct']=int(np.sum(np.linalg.norm(c.astype(float),axis=2)>1e-8))>=.99*320*180
  # Independent holdout reference convergence (same frozen ROI definitions, no posthoc image ROI selection).
  L0=png(O/'A0.png').astype(float)@np.array([.2126,.7152,.0722]);L1=png(O/'B192.png').astype(float)@np.array([.2126,.7152,.0722]);F0=ref96.astype(float)@np.array([.2126,.7152,.0722]);F1=ref192.astype(float)@np.array([.2126,.7152,.0722])
  def hp(v):return float(np.median(abs(v[1:-1,1:-1]-(v[:-2,1:-1]+v[2:,1:-1]+v[1:-1,:-2]+v[1:-1,2:])/4)))
  convergence={}
  for name,(x0,y0,x1,y1),role in [('ceiling',(130,5,170,20),'ceiling-atelier-facility-fitout-reference'),('rearWall',(173,54,208,87),'wall-atelier-facility-rear-reference'),('floor',(120,122,190,155),'Shell_Floor')]:
   need(np.all(owner[y0:y1,x0:x1]==roles.index(role)+1),'frozen owner ROI '+name);a0p,b0p=L0[y0:y1,x0:x1],L1[y0:y1,x0:x1];a0f,b0f=F0[y0:y1,x0:x1],F1[y0:y1,x0:x1];drop=1-hp(b0p)/hp(a0p);dn=float(b0p.mean()-a0p.mean());lm=float(abs(b0f.mean()-a0f.mean())/max(abs(a0f.mean()),1e-30));lmed=float(abs(np.median(b0f)-np.median(a0f))/max(abs(np.median(a0f)),1e-30))
   g[name+'Reference192NoiseDrop25']=drop>=.25;g[name+'Reference192MeanDN5']=abs(dn)<=5;g[name+'Reference192LinearMean5pct']=lm<=.05;g[name+'Reference192LinearMedian10pct']=lmed<=.1;convergence[name]={'drop':drop,'meanDN':dn,'linearMeanRelative':lm,'linearMedianRelative':lmed}
  d.update(gates={k:bool(v)for k,v in g.items()},stats=stats,channels=head['channels'],guideEXRSHA=x['exrSHA'],sourceCaptureReceiptSHA=H((O/'receipt.json').read_bytes()),captureSeconds=x['captureSeconds'],capturePeakRssKiB=x['rssPeakKiB'],captureHostMinKiB=x['memAvailableMinKiB'],reference192RenderSeconds=ref['seconds'],reference192PNG=ref['sha256'],reference96PNG=a0['sha256'],reference192Convergence=convergence)
  need(all(g.values()),'strict guide or historical beauty validation HOLD; no clipping/repair')
  inputs={}
  for name,k in [('beauty',a),('albedo',b),('normal',c),('ref192',ref192)]:
   file=O/(name+'.pfm');writepfm(file,k);inputs[name]={'pfmSHA':H(file.read_bytes()),'topOriginFloatSHA':H(np.ascontiguousarray(k,dtype='<f4').tobytes()),'range':[float(k.min()),float(k.max())]}
  d.update(terminal='PASS_W1_GENUINE_GUIDE96_INPUTS_ONLY',inputs=inputs,orientation='EXR top-origin -> PFM bottom-up reversed exact',depthUnused=True)
 except Exception as e:d['failure']=str(e)
 with out.open('x')as f:json.dump(d,f,ensure_ascii=False,indent=2);f.write('\n')
 print(d['terminal']);return 0 if d['terminal']=='PASS_W1_GENUINE_GUIDE96_INPUTS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
