import sys,pathlib,hashlib,json,numpy as np
from PIL import Image
P=pathlib.Path;out=P(sys.argv[1]);mode=sys.argv[2];H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
helper=P('/tmp/ex1-accent-hdr-source/exr.py');assert H(helper)=='b88ec1fab808636d8be98c4e025083dd01c870392f754f9be6b4fa0c1dd2678f';sys.path.insert(0,str(helper.parent));from exr import read
r=json.loads((out/'receipt.json').read_text());m=json.loads((out/'source-mask-receipt.json').read_text());assert all(m['gates'].values())and H(out/'source-masks.npz')==m['sourceMaskSHA'];z=np.load(out/'source-masks.npz',allow_pickle=False)
rgb={};img={};lin={};env={}
for q in r['frames']:
 k=q['arm'];p=out/(k+'.png');assert H(p)==q['pngSHA'];a=np.asarray(Image.open(p));assert a.shape==(360,640,3)and a.dtype==np.uint8 and hashlib.sha256(a.tobytes()).hexdigest()==q['decodedRGBSHA'];rgb[k]=a;img[k]=a@np.array([.2126,.7152,.0722])
 for key,d in [('Combined',lin),('Env',env)]:
  p=out/k/(key+'-0001.exr');assert H(p)==q['hdr'][key];v,h=read(p);assert v.shape==(360,640,3)and h['float32']and set(h['channels'])=={'R','G','B'};d[k]=v
old=P('/tmp/cafe-SITE3-oblique40-V2-render-actual/B.png');assert H(old)=='63c8d605036f286e73cd23ef4c7889b7fcfca8e4be34d708958de32460de7cb3';A=rgb['A0'];historical=bool(np.array_equal(A,np.asarray(Image.open(old))));assert historical
for k in ['skyHigh','skyLow']:
 s=z[k];assert s.sum()>=30 and np.max(abs(env['A0'][s]-.2925))<=2e-5 and np.max(abs(lin['A0'][s]-.2925))<=2e-5
if mode=='A0':
 (out/'A0-historical.json').write_text(json.dumps({'terminal':'PASS_SKY1_HISTORICAL_RAW_RGB0_NATIVE_SKY_LINEAR','historicalDecodedExact':True,'oldSkyLinearReference':.2925},indent=2)+'\n');sys.exit(0)
B=rgb['B'];a=img['A0'];b=img['B'];u=lin['A0']@np.array([.2126,.7152,.0722]);v=lin['B']@np.array([.2126,.7152,.0722]);g={};rows={}
def clip(x):return np.array([(x>250).mean(),(x<1).mean()])
def clipok(a,b):return bool((b<.01).all()and(b-a<=.005).all())
for k in ['skyHigh','skyLow']:
 s=z[k];med=np.median(B[s],axis=0);l=float(np.median(b[s])/np.median(a[s]));g[k+'Finite']=bool(np.isfinite(env['B'][s]).all()and np.isfinite(lin['B'][s]).all()and env['B'][s].min()>=0 and lin['B'][s].min()>=0);g[k+'Luma']=.65<=l<=1.35 and clipok(clip(a[s]),clip(b[s]));rows[k]={'rgbMedian':med.tolist(),'lumaRatio':l,'nativeEnvMedianRGB':np.median(env['B'][s],axis=0).tolist(),'blueMinusRed':float(med[2]-med[0])}
g['skyHighBlue']=rows['skyHigh']['blueMinusRed']>=8;g['skyGradient']=float(np.abs(np.array(rows['skyHigh']['rgbMedian'])-np.array(rows['skyLow']['rgbMedian'])).sum())>=3
s=z['lowerSky'];rows['lowerSky']={'pixels':int(s.sum()),'observable':int(s.sum())>=30}
if s.sum()>=30:g['lowerNeutralExact']=np.array_equal(A[s],B[s])and np.array_equal(lin['A0'][s],lin['B'][s])and np.array_equal(env['A0'][s],env['B'][s])
for k in ['band','door','glazing','side','street','sidewalk','entrance-approach']:
 s=z[k];r1=float(np.median(b[s])/np.median(a[s]));r2=float(np.median(v[s])/np.median(u[s]));p95=float(np.percentile(b[s],95)-np.percentile(a[s],95));rows[k]={'lumaRatio':r1,'linearRatio':r2,'p95Delta':p95};g[k]=.8<=r1<=1.2 and .75<=r2<=1.30 and clipok(clip(a[s]),clip(b[s]))and(k!='glazing'or abs(p95)<=12)
sa=z['glyph'];sb=z['band'];ca=float(abs(np.median(a[sa])-np.median(a[sb])));cb=float(abs(np.median(b[sa])-np.median(b[sb])));g['signContrast']=cb>=12 and ca-cb<=5;rows['signContrast']={'A':ca,'B':cb}
for k in ['sign','door','glass','road']:
 E=z['edge-'+k];x,y,dx,dy=E.T
 def diff(im):return float(np.median(im[y+2*dy,x+2*dx]-im[y-dy,x-dx]))
 def peak(im):
  vv=[abs(float(np.median(im[y+(j+1)*dy,x+(j+1)*dx]-im[y+j*dy,x+j*dx])))for j in [-1,0,1]];return int(np.argmax(vv))-1
 A0=diff(a);B0=diff(b);off=abs(peak(a)-peak(b));g['edge-'+k]=abs(A0)>=3 and A0*B0>0 and abs(B0/A0)>=.8 and off<=1;rows['edge-'+k]={'A':A0,'B':B0,'retention':abs(B0/A0)if A0 else None,'shiftPx':off}
g['wholeClip']=clipok(clip(a),clip(b));g={k:bool(v)for k,v in g.items()}
if mode=='final':g['A0A1DecodedExact']=bool(np.array_equal(rgb['A0'],rgb['A1']))
term=('PASS_SKY1_LOCAL_WORLD_OPTICAL_VISUAL_REVIEW_REQUIRED'if mode=='final'else'PASS_SKY1_B_OPTICAL_RESTORE_REQUIRED')if all(g.values())else'HOLD_SKY1_STRICT_WORLD_OPTICAL_GATES'
res={'terminal':term,'gates':g,'metrics':rows,'sourceUnchanged':True,'scope':'native world-only physical upper/lower presentation; no absolute sky/lux/site/visual quality or video admission'}
(out/('B-optical.json'if mode=='B'else'final-optical.json')).write_text(json.dumps(res,indent=2)+'\n');print(term,sum(g.values()),len(g));sys.exit(0 if all(g.values())else 2)
