"""CEIL1 1280 actual beauty-only post diagnostic. No renderer."""
import sys,json,struct,hashlib,subprocess,time
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
W,HH=1280,720
raw=Path('/tmp/ceil1-frame144-private-v1')
MODE,OUT,PR=sys.argv[1:];out=Path(OUT);prp=Path(PR);prbytes=prp.read_bytes();assert hashlib.sha1(b'blob '+str(len(prbytes)).encode()+b'\0'+prbytes).hexdigest()=='1defabe68873314b6ff9a75b050e6078d63922d3'
p=json.loads(prbytes);r=json.loads((raw/'receipt.json').read_bytes());assert H(raw/'receipt.json')==p['sourceReceiptSHA'] and H(raw/'beauty.exr')==p['beautyEXRSHA'] and H(raw/'candidate-frame-000144.png')==p['rawPNGSHA'] and r['privateDerivativeSha256']==p['privateDerivativeSHA'];masks=r['native1280SourceMasks'];assert {k:len(v)for k,v in masks.items()}==p['maskCounts'] and all(v['eligible'] and len(v['roleHits'])==9 and all(h==v['source']for h in v['roleHits'])for a in masks.values()for v in a)
def save(path,obj):
 with path.open('x')as f:f.write(json.dumps(obj,indent=2)+'\n')
def readpfm(path):
 with path.open('rb')as f:
  assert f.readline().strip()==b'PF'and f.readline().split()==[b'1280',b'720']and float(f.readline())==-1
  b=f.read()
 assert len(b)==W*HH*3*4
 a=np.frombuffer(b,dtype='<f4').reshape(HH,W,3);assert np.isfinite(a).all()and a.min()>=0;return a
def image(path):
 a=np.asarray(Image.open(path).convert('RGB'));assert a.shape==(HH,W,3);return a
def luma(a):return a.astype(float)@np.array([.2126,.7152,.0722])
def exr():
 with (raw/'beauty.exr').open('rb')as f:
  assert f.read(4)==bytes.fromhex('762f3101');version=struct.unpack('<I',f.read(4))[0];assert version&255==2
  def z():
   b=bytearray()
   while True:
    c=f.read(1);assert c
    if c==bytes(1):return bytes(b)
    b.extend(c)
  at={}
  while(name:=z()):
   typ=z();n=struct.unpack('<I',f.read(4))[0];assert n<1000000;at[name]=(typ,f.read(n))
 assert struct.unpack('<4i',at[b'dataWindow'][1])==(0,0,W-1,HH-1)
 ch=at[b'channels'][1];i=0;channels=[]
 while ch[i]:
  j=ch.index(0,i);name=ch[i:j];px,=struct.unpack_from('<i',ch,j+1);assert px==2;channels.append(name);i=j+17
 assert sorted(channels)==[b'B',b'G',b'R']
 assert H('/usr/bin/ffmpeg')=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
 b=subprocess.check_output(['/usr/bin/ffmpeg','-v','error','-threads','1','-i',str(raw/'beauty.exr'),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'])
 a=np.frombuffer(b,dtype='<f4').reshape(3,HH,W)[[2,0,1]].transpose(1,2,0);assert np.isfinite(a).all()and a.min()>=0;return a
if MODE=='filter':
 c=json.loads((out/'capture.json').read_bytes());assert c['terminal']=='PASS_CEIL1_1280_EXR_PFM_BRIDGE_PENDING_INDEPENDENT_RGB_GATE' and c['sourceEXRSHA']==p['beautyEXRSHA'] and c['rawReceiptSHA']==p['sourceReceiptSHA'] and c['PFMSHA']==H(out/'beauty.pfm')
 lin=exr();assert hashlib.sha256(lin.astype('<f4').tobytes()).hexdigest()==c['linearTopDownSHA'] and np.array_equal(lin,readpfm(out/'beauty.pfm')[::-1]),'EXR/Blender/PFM exact source'
 A=image(out/'A0-PFM.png');assert np.array_equal(A,image(out/'A0-direct.png')),'display bridge direct and PFM exact';delta=np.abs(A.astype(int)-image(raw/'candidate-frame-000144.png').astype(int));assert int(delta.max())<=p['displayRouteMaxDN'],'HOLD source display route drift'
 exe=Path('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux/bin/oidnDenoise');lib=exe.parent.parent/'lib'
 pins={exe:'1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c',lib/'libOpenImageDenoise.so.2.5.1':'8f8b88740eb4bec96c0d0aa84ad54758b3732ed4529ee77af7892e7df618ef79',lib/'libOpenImageDenoise_core.so.2.5.1':'34282521f0456c67e1005a1b2c29b65845223af354f173c0e7993c545cab033e',lib/'libOpenImageDenoise_device_cpu.so.2.5.1':'9d43cabeaba31afe9d571c449625d76cf35b72398b7138204c41a688fbb50d11'}
 assert all(H(k)==v for k,v in pins.items())
 b=out/'B-filtered.pfm';assert not b.exists();cmd=[str(exe),'--device','cpu','--filter','RT','--hdr',str(out/'beauty.pfm'),'--quality','high','--threads','1','--affinity','0','--type','float','--output',str(b)]
 t=time.monotonic()
 with (out/'oidn.log').open('xb')as f:rc=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT).returncode
 assert rc==0 and c['PFMSHA']==H(out/'beauty.pfm');z=readpfm(b)
 save(out/'filter.json',dict(terminal='PASS_CEIL1_1280_OFFICIAL_OIDN_FLOAT_ONLY',pins={str(k):v for k,v in pins.items()},command=cmd,inputSHA=c['PFMSHA'],outputSHA=H(b),sourceEXRSHA=p['beautyEXRSHA'],linearTopDownSHA=c['linearTopDownSHA'],displayRouteMaxDN=int(delta.max()),displayRouteChangedPixels=int((delta>0).any(2).sum()),range=[float(z.min()),float(z.max())],seconds=time.monotonic()-t,noGuidesNoClamp=True))
elif MODE=='final':
 f=json.loads((out/'filter.json').read_bytes());d=json.loads((out/'display.json').read_bytes());assert f['terminal']=='PASS_CEIL1_1280_OFFICIAL_OIDN_FLOAT_ONLY' and d['filterSHA']==H(out/'filter.json') and f['inputSHA']==H(out/'beauty.pfm') and f['outputSHA']==H(out/'B-filtered.pfm') and d['BImageSHA']==H(out/'B-OIDN.png') and d['A1ImageSHA']==H(out/'A1-PFM.png')
 A,B,C=[image(out/k)for k in ('A0-PFM.png','B-OIDN.png','A1-PFM.png')];assert np.array_equal(A,C) and not np.array_equal(A,B)
 la,lb=luma(A),luma(B);a=readpfm(out/'beauty.pfm')[::-1].astype(float);b=readpfm(out/'B-filtered.pfm')[::-1].astype(float);whiteA=(A>=250).all(2);whiteB=(B>=250).all(2);clip=whiteB&~whiteA
 rows={};gates={}
 def patch(x,y,z):return z[y-1:y+2,x-1:x+2]
 def residual(v):return float(v[1,1]-(v[0,1]+v[2,1]+v[1,0]+v[1,2])/4)
 def mad(q):return float(np.median(np.abs(np.array(q)-np.median(q))))
 for k,v in masks.items():
  xs=[q['pixelXY']for q in v];dy=[float(np.median(patch(x,y,lb))-np.median(patch(x,y,la)))for x,y in xs];rgb=np.stack([patch(x,y,B).astype(float)-patch(x,y,A).astype(float)for x,y in xs]).mean((0,1,2));aa=np.stack([patch(x,y,a)for x,y in xs]).mean();bb=np.stack([patch(x,y,b)for x,y in xs]).mean();ratio=float(bb/aa) if aa>0 else None;newclip=sum(int(patch(x,y,clip).sum())for x,y in xs)
  med=float(np.median(dy));p95=float(np.percentile(np.abs(dy),95));rows[k]=dict(count=len(xs),medianDeltaDN=med,p95AbsDeltaDN=p95,RGBmeanDelta=rgb.tolist(),linearRatio=ratio,newTargetClip=newclip)
  gates[k+'Tone']=bool(abs(med)<=p['sourceMaskMedianDeltaMaxDN'] and p95<=p['sourceMaskP95AbsDeltaMaxDN'] and max(abs(rgb))<=p['aggregateRGBMeanDeltaMaxDN']);gates[k+'LinearClip']=ratio is not None and p['linearRatio'][0]<=ratio<=p['linearRatio'][1] and newclip==p['newTargetClipMax']
  if k in p['noiseGroups']:
   ma=mad([residual(patch(x,y,la))for x,y in xs]);mb=mad([residual(patch(x,y,lb))for x,y in xs]);rr=mb/ma if ma>0 else None;rows[k]['noiseProxy']=dict(rawMAD=ma,postMAD=mb,ratio=rr);gates[k+'NoiseProxy']=rr is not None and rr<=p['noiseMADRatioMax']
 def edge(z,box):
  x,y,X,Y,axis=box;d=np.diff(z[y:Y,x:X].mean(axis=0 if axis=='x' else 1));i=int(np.argmax(abs(d)));return dict(coord=int((x if axis=='x' else y)+i),peak=float(d[i]),secondary=float(max([abs(v)for j,v in enumerate(d)if abs(j-i)>1]or[0])))
 for k,box in p['edgeROIs'].items():
  u,v=edge(la,box),edge(lb,box);ra=v['peak']/u['peak']if u['peak'] else None;shift=v['coord']-u['coord'];bound=max(abs(v['peak'])*p['ghostSecondaryRatioMax'],u['secondary']+p['ghostSecondaryIncreaseMaxDN']);rows[k]=dict(raw=u,post=v,signedPeakRatio=ra,shiftPx=shift,secondaryBound=bound);gates[k+'EdgeProxy']=ra is not None and ra>=p['edgeRatioMin'] and abs(shift)<=p['edgeShiftMaxPx'];gates[k+'GhostProxy']=v['secondary']<=bound
 gates['WholeClip']=bool(whiteB.mean()<p['wholeWhiteFractionMax'] and clip.mean()<=p['newWhiteFractionMax'])
 result=dict(terminal='PASS_CEIL1_1280_BEAUTY_POST_LOCAL_ONLY_WHOLE_QUALITY_HOLD'if all(gates.values())else'HOLD_CEIL1_1280_BEAUTY_POST_STRICT',gates=gates,passed=sum(gates.values()),total=len(gates),rows=rows,A0A1DecodedRGBExact=True,sourceEXRSHA=p['beautyEXRSHA'],rawPNGSHA=p['rawPNGSHA'],rawReceiptSHA=p['sourceReceiptSHA'],noRender=True,noGuides=True,prior640HOLDUnchanged=True,physicalContactAdmission=False,rendererAdmission=False,videoAdmission=False,packageAdmission=False,qualityAdmission=False,scope=p['scope'])
 save(out/'comparison.json',result);print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
else:raise ValueError(MODE)
