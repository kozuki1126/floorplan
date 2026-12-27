"""Independent 32-bit EXR header + FFmpeg true float decode and range audit; no clamp."""
from pathlib import Path
import hashlib,json,sys,struct,subprocess,numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
CAP=Path(sys.argv[1]);OUT=Path(sys.argv[2]);assert not OUT.exists()
r=json.loads((CAP/'guide-receipt.json').read_bytes())
assert r['terminal']=='MUGI_XFX12_B64_TRUE_GUIDE_TECHNICAL_CAPTURE_RANGE_PENDING' and r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and r['sourceSupplementaryInitial']==r['sourceSupplementaryFinal'] and r['sourceFingerprintUnchanged'] and r['resolution']==[960,540] and r['samples']==64 and r['denoise'] is False
assert r['actualImageSHA']==H(CAP/'B64.png') and r['captureSettings']['sockets']=={'beauty':'Image','albedo':'Denoising Albedo','normal':'Denoising Normal'} and r['captureSettings']['depth']==32
ff=Path('/usr/bin/ffmpeg');assert H(ff)=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
W,Ht=960,540
def header(path,kind):
 with path.open('rb')as f:
  magic,v=struct.unpack('<II',f.read(8));assert magic==20000630 and (v&255)==2 and not v&0x200 and not v&0x1000
  def z():
   b=b''
   while True:
    t=f.read(1);assert t
    if t==b'\0':return b.decode('ascii')
    b+=t;assert len(b)<1024
  a={}
  while True:
   n=z()
   if not n:break
   t=z();s=struct.unpack('<I',f.read(4))[0];assert s<1000000;v0=f.read(s);assert len(v0)==s and n not in a;a[n]=(t,v0)
 assert a['channels'][0]=='chlist' and a['dataWindow'][0]=='box2i' and struct.unpack('<4i',a['dataWindow'][1])==(0,0,W-1,Ht-1) and a['compression'][1] in (b'\x02',b'\x03')
 b=a['channels'][1];i=0;c={}
 while b[i]:
  j=b.index(0,i);k=b[i:j].decode('ascii');i=j+1;typ,pl,xs,ys=struct.unpack_from('<iB3xii',b,i);i+=16;c[k]={'pixelType':typ,'perceptualLinear':pl,'xSampling':xs,'ySampling':ys}
 assert i==len(b)-1 and set(c)==({'X','Y','Z'}if kind=='normal'else{'R','G','B'}) and all(z['pixelType']==2 and z['xSampling']==z['ySampling']==1 for z in c.values())
 return {'version':v&255,'dataWindow':[0,0,W-1,Ht-1],'channels':c,'compressionCode':a['compression'][1][0]}
def raw(p):
 v=subprocess.run([str(ff),'-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
 assert len(v.stdout)==W*Ht*3*4 and not v.stderr
 return np.frombuffer(v.stdout,dtype='<f4').reshape(3,Ht,W)[[2,0,1]].transpose(1,2,0).copy()
im=np.asarray(Image.open(CAP/'B64.png').convert('RGB'));assert im.shape==(Ht,W,3)
l=im.astype(np.float64)@np.array([.2126,.7152,.0722]);result={'terminal':'HOLD_MUGI_XFX12_B64_TRUE_GUIDE_RANGE','captureReceiptSHA':H(CAP/'guide-receipt.json'),'sourceGLBSHA':r['sourceGLBSHA'],'imageSHA':H(CAP/'B64.png'),'resolution':[W,Ht],'samples':64,'guide':{},'imageEncodedRGBProxy':{'meanLumaDN':float(l.mean()),'medianLumaDN':float(np.median(l)),'below20Fraction':float(np.mean(l<20)),'allChannelClip250Fraction':float(np.mean(np.min(im,axis=2)>=250))},'noClamping':True,'scope':'true raw float-input validation, not OIDN or calibrated lux or finished CGI quality. Prior E64/OIDN HOLDs remain.'}
for kind,lo,hi in [('beauty',0,float('inf')),('albedo',0,1),('normal',-1,1)]:
 rec=r['guideEXR'][kind];p=CAP/rec['file'];assert H(p)==rec['sha256'] and p.stat().st_size==rec['bytes'];hdr=header(p,kind)
 q=raw(p);finite=bool(np.isfinite(q).all());outside=(q<lo)|(q>hi)|~np.isfinite(q)
 info={'EXRSHA':H(p),'floatHeader':hdr,'topDownRGBSHA':hashlib.sha256(q.astype('<f4',copy=False).tobytes()).hexdigest(),'finite':finite,'min':float(q.min())if finite else None,'max':float(q.max())if finite else None,'std':float(q.std())if finite else None,'outOfRangeComponents':int(outside.sum()),'outOfRangePixels':int(np.any(outside,axis=2).sum())}
 info['pass']=bool(finite and not outside.any() and info['std']>.01)
 if kind=='normal' and finite:
  nlen=np.linalg.norm(q,axis=2);info['normalVectorLengthRange']=[float(nlen.min()),float(nlen.max())];info['nonzeroVectorFraction']=float(np.mean(nlen>1e-8))
 if kind=='beauty' and finite:info['componentsAbove1']=int((q>1).sum())
 result['guide'][kind]=info
if all(z['pass']for z in result['guide'].values()):result['terminal']='MUGI_XFX12_B64_TRUE_GUIDE_FLOAT_RANGE_PASS_ONLY'
OUT.write_text(json.dumps(result,indent=2,allow_nan=False)+'\n');print(result['terminal'],{k:{'pass':v['pass'],'min':v['min'],'max':v['max'],'outside':v['outOfRangeComponents']}for k,v in result['guide'].items()},flush=True);sys.exit(0 if result['terminal'].endswith('PASS_ONLY')else 2)
