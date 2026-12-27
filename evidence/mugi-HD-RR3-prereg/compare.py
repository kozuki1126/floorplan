"""Independent future native/raw audit for the frozen RR3 experiment. Never renders."""
import hashlib,json,sys,subprocess,struct
from pathlib import Path
from PIL import Image
import numpy as np
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
OLD=Path('/tmp/mugi-shelf-dressing-HD-actual-NEW/B.png')
FLAT={'ceiling':[273,17,366,47],'partitionWall':[300,140,366,200],'centerAisleFloor':[280,297,366,343]}
EDGE={'leftBreadDisplayRightUpright':[243,188,254,217],'rightBreadDisplayLeftUpright':[386,188,395,217],'productionWindowRightJamb':[263,121,272,164]}
GLASS=[173,109,223,118]
def image(p):
 a=np.asarray(Image.open(p).convert('RGB'));assert a.shape==(360,640,3);return a
def roi(a,b):x,y,X,Y=b;return a[y:Y,x:X]
def luma(a):return a.astype(np.float64)@np.array([.2126,.7152,.0722])
def flat(a):
 h=a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4
 return {'mean':float(a.mean()),'mad':float(np.median(np.abs(h-np.median(h)))),'fractionAbove250':float((a>250).mean())}
def edge(a,b):
 d=np.diff(roi(a,b).mean(axis=0));i=int(np.argmax(np.abs(d)));return {'x':int(b[0]+i),'gradient':float(d[i])}
def metrics(a):
 L=luma(a)
 return {'flat':{k:flat(roi(L,b))for k,b in FLAT.items()},'edge':{k:edge(L,b)for k,b in EDGE.items()},'glassMean':float(roi(L,GLASS).mean())}
def exr(p):
 with p.open('rb') as f:
  assert f.read(4)==bytes.fromhex('762f3101');version=struct.unpack('<I',f.read(4))[0];assert version&255==2
  def z():
   b=bytearray()
   while True:
    c=f.read(1);assert c
    if c==bytes(1):return bytes(b)
    b.extend(c)
  attrs={}
  while (name:=z()):
   typ=z();n=struct.unpack('<I',f.read(4))[0];assert n<1_000_000;attrs[name]=(typ,f.read(n))
 assert struct.unpack('<4i',attrs[b'dataWindow'][1])==(0,0,639,359)
 ch=attrs[b'channels'][1];i=0;channels=[]
 while ch[i]:
  j=ch.index(0,i);name=ch[i:j];px,=struct.unpack_from('<i',ch,j+1);assert px==2;channels.append(name);i=j+17
 assert sorted(channels)==[b'B',b'G',b'R']
 assert H('/usr/bin/ffmpeg')=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
 raw=subprocess.check_output(['/usr/bin/ffmpeg','-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'])
 arr=np.frombuffer(raw,dtype='<f4').reshape(3,360,640)[[2,0,1]].transpose(1,2,0)
 assert np.isfinite(arr).all() and arr.min()>=0
 return arr
if __name__=='__main__':
 assert H(OLD)=='ec930c2fd43e3169079c522198a51bb7e31d2f9ab63c0deb3048c2d1b5f7eb52'
 if sys.argv[1]=='--historical':
  print(json.dumps({'historicalDressedSHA':H(OLD),'rois':{'flat':FLAT,'edge':EDGE,'glass':GLASS},'metrics':metrics(image(OLD))},indent=2));sys.exit()
 out=Path(sys.argv[1]);r=json.loads((out/'receipt.json').read_text())
 assert r['terminal']=='MUGI_HD_RR3_SINGLE_SAMPLING_PARAMETER_ACTUAL_PENDING'
 assert r['historicalDressedImageSHA']==H(OLD) and r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
 assert r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'
 a,b,c=r['arms'];assert [x['arm']for x in (a,b,c)]==['A0','B','A1']
 assert a['settings']==c['settings'] and a['settings']['minLightBounces']==0 and b['settings']=={**a['settings'],'minLightBounces':3}
 assert len(set(x['dressedPropFingerprint'] for x in (a,b,c)))==1 and all(x['nativeSourceFingerprintUnchanged'] and x['sceneLights']==r['priorRig']for x in(a,b,c))
 imgs=[];lin=[]
 for x in (a,b,c):
  p=out/(x['arm']+'.png');q=out/(x['arm']+'.exr');assert H(p)==x['sha256'] and H(q)==x['linearEXR']['sha256'] and q.stat().st_size==x['linearEXR']['bytes']
  imgs.append(image(p));lin.append(exr(q))
 A,B,C=imgs;LA,LB,LC=lin
 assert np.array_equal(A,C) and np.array_equal(A,image(OLD)) and np.array_equal(LA,LC)
 assert not np.array_equal(A,B) and not np.array_equal(LA,LB)
 ma,mb,mc=map(metrics,imgs);gates={};rows={}
 for k in FLAT:
  x,y=ma['flat'][k],mb['flat'][k];ratio=y['mad']/x['mad'];mean=y['mean']-x['mean']
  rows[k]={'A0':x,'B':y,'madRatio':ratio,'meanDeltaDN':mean,'linearMeanA0':float(roi(LA,FLAT[k]).mean()),'linearMeanB':float(roi(LB,FLAT[k]).mean())}
  gates[k]=ratio<=.8 and abs(mean)<=3 and y['fractionAbove250']<.01
 for k in EDGE:
  x,y=ma['edge'][k],mb['edge'][k];ratio=abs(y['gradient']/x['gradient'])
  rows[k]={'A0':x,'B':y,'edgeRatio':ratio,'positionDeltaPx':y['x']-x['x']}
  gates[k]=ratio>=.8 and y['gradient']*x['gradient']>0 and abs(y['x']-x['x'])<=1
 delta=mb['glassMean']-ma['glassMean'];gates['glassMean']=abs(delta)<=3
 tr=b['elapsedSeconds']/((a['elapsedSeconds']+c['elapsedSeconds'])/2);gates['timeCost']=tr<=1.6
 # Engineering proxy, not a Monte Carlo variance estimate.
 gates['madSquaredTimeProxy']=all(rows[k]['madRatio']**2*tr<=1 for k in FLAT)
 result={'terminal':'PASS_RR3_LOCAL_SAMPLING_ONLY_VISUAL_HOLD'if all(gates.values())else'HOLD_RR3_STRICT_GATES','gates':gates,'rows':rows,'glassMeanDeltaDN':delta,'timeCostRatio':tr,'changedPixels':int(np.any(A!=B,axis=2).sum()),'sourceControlDecodedRGB0':True,'sourceControlDecodedLinear0':True,'scope':'noise proxy and edge/exposure stability only; prior product visual HOLD unchanged; independent second seed required before adoption'}
 (out/'comparison.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2));sys.exit(0 if all(gates.values())else 2)
