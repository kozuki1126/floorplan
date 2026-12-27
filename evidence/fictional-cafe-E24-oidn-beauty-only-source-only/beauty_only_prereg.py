"""Independent beauty-only OIDN RT HDR prereg. Guided HOLD and historical mismatch stay separate."""
from pathlib import Path
import sys,json,hashlib,subprocess,numpy as np
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
cap=Path('/tmp/E24-oidn-actual/CAPTURE');rt=Path('/tmp/E24-oidn-actual/ROUNDTRIP');old=Path('/tmp/cafe-E-checkout-actual-W900/studio/frame-000001.png');out=Path(sys.argv[1])
pin=Path('/tmp/E-grain64-prereg/E-grain-historical-pin.json');sp=json.load(open(pin))
cli=Path('/tmp/oidn-v2.5.1-isolated/unpacked/oidn-2.5.1.x86_64.linux/bin/oidnDenoise')
P={cap/'guide-receipt.json':"35da3b7d886f48a1efb46df2dd5b7e96d76db9365824f990e43789f4a473da1e",cap/'guide/beauty-0001.exr':"4b6ba9b6cc3a4728ae8b26858665e3ad4d478248ee88a00fbe4d6139f9bfc968",rt/'beauty.pfm':"45c71bc64591339c51582fab856d17fd12102ae1605b8c5fe277261ef36bf94c",rt/'A0-direct-exr.png':"96a88e28030d1ec3daeaee07bf918b97e6bfbbfd910240fc4369c24e7ebf2a5f",rt/'A0-PFM.png':"c6b83acf5ea5a23e4655ddc48b84e5abc43aade12f27e177ebda22d8f4233899",old:"57c9b3a1d0716ac60a14e6bdbb112a2d0e1b34364586897679a15455bc035d13",pin:"32d2fcc0ea89f6561683fca7792b5414bdbe978b0abd4e931712acfd1e5faf45",cli:"1cb3a28ebc99b90d7548b0b8b16f70c163cb59abe8582458a254aa303338269c"}
assert all(H(p)==h for p,h in P.items())
r=json.load(open(cap/'guide-receipt.json'));assert r['terminal']=="PASS_TRUE_GUIDE_CAPTURE_TECHNICAL_RGB_CHECK_PENDING" and r['sourceSupplementaryInitial']==r['sourceSupplementaryFinal']=="e7494cab6964dc4bec74e60bbc8c449b96c5b8eb5cdc8d6264a9846d83bf1074"
with open(rt/'beauty.pfm','rb') as f:
 assert f.readline().strip()==b'PF' and f.readline().split()==[b'960',b'540'] and float(f.readline())==-1.0
 q=np.frombuffer(f.read(),dtype='<f4').reshape(540,960,3)
assert np.isfinite(q).all() and q.min()>=0
# Independent decoder, no conversion: native EXR planar float G/B/R, top-down vs PFM bottom-up.
f=cap/'guide/beauty-0001.exr';probe=json.loads(subprocess.run(['ffprobe','-v','error','-show_streams','-of','json',str(f)],check=True,capture_output=True,text=True).stdout)['streams'][0]
assert probe['pix_fmt']=='gbrpf32le' and probe['width']==960 and probe['height']==540 and probe['color_transfer']=='linear'
z=subprocess.run(['ffmpeg','-v','error','-i',str(f),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'],check=True,capture_output=True).stdout
raw=np.frombuffer(z,dtype='<f4').reshape(3,540,960)[[2,0,1]].transpose(1,2,0)
assert np.array_equal(raw[::-1],q),"PFM exact EXR float orientation"
def pixels(p):return np.asarray(Image.open(p).convert('RGB'))
a=pixels(rt/'A0-PFM.png');d=pixels(rt/'A0-direct-exr.png');h=pixels(old);assert np.array_equal(a,d)
v=np.abs(a.astype(np.int16)-h.astype(np.int16));prior={"changedPixels":int(np.count_nonzero(np.any(v,axis=2))),"maxChannelDelta":int(v.max()),"meanAbsChannelDelta":float(v.mean())}
assert prior['changedPixels']==366042 and prior['maxChannelDelta']==2
def stats(im):
 l=im.astype(np.float64)@np.array([.2126,.7152,.0722]);flat={};edge={}
 for k,(x0,y0,x1,y1) in sp['flatROIs'].items():
  x=l[y0:y1,x0:x1];hp=x[1:-1,1:-1]-(x[:-2,1:-1]+x[2:,1:-1]+x[1:-1,:-2]+x[1:-1,2:])/4;m=np.median(hp)
  flat[k]={'mean':float(x.mean()),'highPassRobustMAD':float(1.4826*np.median(abs(hp-m))),'highlightsGt250Fraction':float((x>250).mean())}
 for k,(x0,y0,x1,y1) in sp['edgeROIs'].items():
  q=np.median(l[y0:y1,x0:x1],axis=0);dd=np.diff(q);i=int(np.argmax(abs(dd)));edge[k]={'locationPx':x0+i,'signedGradientDN':float(dd[i]),'profile':q.tolist()}
 return {'flat':flat,'edge':edge}
result={"terminal":"PREREG_BEAUTY_ONLY_NEW_A0_ROUTE_EXACT_FLOAT_AND_RGB","sourceCaptureReceiptSHA":H(cap/'guide-receipt.json'),"sourceGLBSHA":r['sourceGLBSHA'],"sourceProjectSHA":r['sourceProjectSHA'],"pins":{str(p):h for p,h in P.items()},"inputPFM":{"width":960,"height":540,"float32LittleEndian":True,"bottomUp":True,"min":float(q.min()),"max":float(q.max()),"exactRawEXRFloat":True},"A0DirectVsPFMDecodedRGBChangedPixels":0,"historicalRouteDifference":prior,"A0NewRouteStats":stats(a),"flatROIs":sp['flatROIs'],"edgeROIs":sp['edgeROIs'],"thresholds":sp['thresholds'],"filter":{"model":"official OIDN 2.5.1 RT","device":"CPU","threads":1,"quality":"high","dataType":"float","hdr":True,"albedo":False,"normal":False,"cleanAux":False,"inplace":False,"maxMemoryMB":512},"scope":"Independent beauty-only actual, prior guided and historical roundtrip HOLD untouched; A0/B/A1 all new identical save_render route, not historical pixel-exact claim, no re-render or source change"}
assert not out.exists();out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
