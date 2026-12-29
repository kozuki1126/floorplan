"""Strict same-render W1 genuine guide extraction. Invalid guide => HOLD, no PFM/filter."""
from pathlib import Path as P
import hashlib,json,importlib.util,numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
O=P('/tmp/atelier-w1-frame0-guides96-v1-actual');REF=P('/tmp/atelier-w1-frame0-linear192-v2-actual')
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
  q=json.loads(exact(REF/'independent.json','2f6cd258bfbf7776a84c6bf2a853ba908d9e42794f68917d4eb12b4f475bf61b'));need(q['terminal']=='W1_FRAME0_LINEAR192_V2_LOCAL_CONVERGENCE_PASS_ONLY'and all(q['gates'].values())and q['historical32To192DisplayLinearParity']=='HOLD_DIAGNOSTIC_ONLY','exact prior local96/192 scope')
  r=json.loads((O/'receipt.json').read_bytes());need(r['terminal']=='CAPTURED_W1_FRAME0_GENUINE_GUIDES96_PENDING_INDEPENDENT'and r['sampleSequence']==[96]and r['guidePolicy']=={'source':'Cycles Denoising Data','nativeDenoise':False,'sampleCount':96,'seed':17,'passOnly':True}and r['sourceTriangleCount']==71516 and len(r['frames'])==1 and not r['nativeMutation'],'exact new source capture')
  x=r['frames'][0];need(x['arm']=='G96'and x['samples']==96 and x['sourceImagesExact']and x['sourceFingerprintUnchanged']and x['exrSameRenderResult']and x['file']=='G96.png'and x['exrFile']=='G96.exr','actual guide same-render source')
  exact(O/'G96.png',x['sha256']);exact(O/'G96.exr',x['exrSHA']);exact(REF/'A0.png','81562d5337761e1956e5b684418d471f5ce03087aa3c06484f9710e4c39071f2');exact(REF/'B192.png','05926710f5e748d091e9cd2b63cb77fdb092c4af011541bbb76b9e07af328739')
  g['historical96DecodedPNGExact']=np.array_equal(png(O/'G96.png'),png(REF/'A0.png'))
  msha='12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1';g['ownerExact']=exact(O/'successor-owners.npz',msha)==exact(REF/'successor-owners.npz',msha)
  ss='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1';g['staticExact']=exact(O/'static-proof.json',ss)==exact(REF/'static-proof.json',ss)
  z=np.load(O/'successor-owners.npz',allow_pickle=False);owner=z['wideOwner'][0];roles=z['roles'].tolist();need(H(owner.tobytes())==x['ownerDigest'],'exact dense frame0 owner')
  stream=mod(P('/tmp/atelier-u4-guide-source-v1/stream-exr.py'),'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494','stream')
  simple=mod(P('/tmp/atelier-c2-frame3-linear192-v1-exr.py'),'95fac9fbd162e91bea24c21be80241b7d84502afa7fabe91a9b91db9b9e04f4f','simple')
  ref96,_=simple.decode(exact(REF/'A0.exr','7a5b3a7e682f8063fa75f429cec1f5367b596ceeb4388f5364acc2f23af06f52'));ref192,_=simple.decode(exact(REF/'B192.exr','80d3fea4808cc1cf26198b7e67bf614f34ef6fd2b2aa529722b297da5d920714'))
  beauty=['ViewLayer.Combined.'+c for c in 'RGBA'];alb=['ViewLayer.Denoising Albedo.'+c for c in 'RGB'];norm=['ViewLayer.Denoising Normal.'+c for c in 'XYZ'];noisy=['ViewLayer.Noisy Image.'+c for c in 'RGBA'];required=set(beauty+alb+norm);p=O/'G96.exr'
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
  d.update(gates={k:bool(v)for k,v in g.items()},stats=stats,channels=head['channels'],guideEXRSHA=x['exrSHA'],sourceCaptureReceiptSHA=H((O/'receipt.json').read_bytes()),captureSeconds=x['captureSeconds'],capturePeakRssKiB=x['rssPeakKiB'],captureHostMinKiB=x['memAvailableMinKiB'])
  need(all(g.values()),'strict guide or historical beauty validation HOLD; no clipping/repair')
  inputs={}
  for name,k in [('beauty',a),('albedo',b),('normal',c),('ref192',ref192)]:
   file=O/(name+'.pfm');writepfm(file,k);inputs[name]={'pfmSHA':H(file.read_bytes()),'topOriginFloatSHA':H(np.ascontiguousarray(k,dtype='<f4').tobytes()),'range':[float(k.min()),float(k.max())]}
  d.update(terminal='PASS_W1_GENUINE_GUIDE96_INPUTS_ONLY',inputs=inputs,orientation='EXR top-origin -> PFM bottom-up reversed exact',depthUnused=True)
 except Exception as e:d['failure']=str(e)
 with out.open('x')as f:json.dump(d,f,ensure_ascii=False,indent=2);f.write('\n')
 print(d['terminal']);return 0 if d['terminal']=='PASS_W1_GENUINE_GUIDE96_INPUTS_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
