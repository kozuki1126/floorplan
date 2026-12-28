"""Independent fixed source-mask optical screen; no denoise or global gain."""
import pathlib,sys,hashlib,json,numpy as np
from PIL import Image
P=pathlib.Path;D=P(sys.argv[1]);stage=sys.argv[2];H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
helper=P('/tmp/ex1-accent-hdr-source/exr.py');assert H(helper)=='b88ec1fab808636d8be98c4e025083dd01c870392f754f9be6b4fa0c1dd2678f';sys.path.insert(0,str(helper.parent));from exr import read
r=json.loads((D/'receipt.json').read_text());m=json.loads((D/'source-mask-receipt.json').read_text());assert all(m['gates'].values())and H(D/'source-masks.npz')==m['sourceMasksSHA'];z=np.load(D/'source-masks.npz',allow_pickle=False);rgb={};img={};lin={}
for q in r['frames']:
 k=q['arm'];p=D/q['file'];assert H(p)==q['pngSha256'];a=np.asarray(Image.open(p));assert a.shape==(360,640,3)and a.dtype==np.uint8 and hashlib.sha256(a.tobytes()).hexdigest()==q['decodedRgbSha256'];rgb[k]=a;img[k]=a@np.array([.2126,.7152,.0722])
 p=D/k/'Combined-0001.exr';assert H(p)==q['hdrSHA'];v,h=read(p);assert v.shape==(360,640,3)and h['float32']and set(h['channels'])=={'R','G','B'}and np.isfinite(v).all()and v.min()>=0;lin[k]=v
old=P('/tmp/east-court-context-stills-v1/B-new-court.png');assert H(old)=='e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784';assert np.array_equal(rgb['A0'],np.asarray(Image.open(old)))
if stage=='A0':
 (D/'A0-historical.json').write_text(json.dumps({'terminal':'PASS_WALLMACRO1_HISTORICAL_EAST_B_RGB0_NATIVE_HDR','historicalDecodedExact':True},indent=2)+'\n');sys.exit(0)
a=img['A0'];b=img['B'];u=lin['A0']@np.array([.2126,.7152,.0722]);v=lin['B']@np.array([.2126,.7152,.0722]);delta=b-a;g={};rows={}
def clip(x):return np.array([(x>250).mean(),(x<1).mean()])
def clipok(a,b):return (b<.01).all()and(b-a<=.005).all()
for k in ['positive','negative','neutral']:
 s=z[k];rows[k]={'pixels':int(s.sum()),'signedMedianDN':float(np.median(delta[s])),'medianLinearRatio':float(np.median(v[s])/np.median(u[s]))}
g['sourcePositive']=rows['positive']['signedMedianDN']>=.5;g['sourceNegative']=rows['negative']['signedMedianDN']<=-.5;g['sourceDifferential']=rows['positive']['signedMedianDN']-rows['negative']['signedMedianDN']>=1.5;g['sourceNeutral']=abs(rows['neutral']['signedMedianDN'])<=1
s=z['wall'];ratio=float(np.median(v[s])/np.median(u[s]));shift=float(np.median(delta[s]));g['wallMeanAndClip']=.90<=ratio<=1.10 and abs(shift)<=3 and clipok(clip(a[s]),clip(b[s]));rows['wall']={'linearRatio':ratio,'signedMedianDN':shift,'clipA':clip(a[s]).tolist(),'clipB':clip(b[s]).tolist()}
for k in ['floor','ceiling','glass','frame','chair','table','other-wall']:
 s=z[k];d=float(np.median(abs(delta[s])));ratio=float(np.median(v[s])/np.median(u[s]));p95=float(np.percentile(b[s],95)-np.percentile(a[s],95));g[k]=d<=3 and .85<=ratio<=1.15 and clipok(clip(a[s]),clip(b[s]))and(k!='glass'or abs(p95)<=6);rows[k]={'medianAbsDN':d,'linearRatio':ratio,'p95Delta':p95,'clipA':clip(a[s]).tolist(),'clipB':clip(b[s]).tolist()}
for k in ['window','chair','table']:
 x,y,dx,dy=z['edge-'+k].T
 def diff(im):return float(np.median(im[y+2*dy,x+2*dx]-im[y-dy,x-dx]))
 def peak(im):return int(np.argmax([abs(float(np.median(im[y+(j+1)*dy,x+(j+1)*dx]-im[y+j*dy,x+j*dx])))for j in [-1,0,1]]))-1
 A0=diff(a);B0=diff(b);off=abs(peak(a)-peak(b));g['edge-'+k]=abs(A0)>=3 and A0*B0>0 and abs(B0/A0)>=.8 and off<=1;rows['edge-'+k]={'A':A0,'B':B0,'retention':abs(B0/A0)if A0 else None,'shiftPx':off}
if stage=='final':g['A0A1DecodedExact']=np.array_equal(rgb['A0'],rgb['A1']);g['A0A1LinearExact']=np.array_equal(lin['A0'],lin['A1'])
g={k:bool(v)for k,v in g.items()};term=('PASS_EAST_WALLMACRO1_LOCAL_OPTICAL_VISUAL_REVIEW_REQUIRED'if stage=='final'else'PASS_EAST_WALLMACRO1_B_OPTICAL_RESTORE_REQUIRED')if all(g.values())else'HOLD_EAST_WALLMACRO1_STRICT_OPTICAL_GATES'
(D/('B-optical.json'if stage=='B'else'final-optical.json')).write_text(json.dumps({'terminal':term,'gates':g,'metrics':rows,'scope':'existing source material macro only; no noise reduction or whole visual/quality claim'},indent=2)+'\n');print(term,sum(g.values()),len(g));sys.exit(0 if all(g.values())else 2)
