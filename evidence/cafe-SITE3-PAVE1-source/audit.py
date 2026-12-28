import sys,pathlib,hashlib,json,numpy as np
from PIL import Image
P=pathlib.Path;out=P(sys.argv[1]);mode=sys.argv[2];H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
helper=P('/tmp/ex1-accent-hdr-source/exr.py');assert H(helper)=='b88ec1fab808636d8be98c4e025083dd01c870392f754f9be6b4fa0c1dd2678f';sys.path.insert(0,str(helper.parent));from exr import read
r=json.loads((out/'receipt.json').read_text());m=json.loads((out/'pave-mask-receipt.json').read_text());assert all(m['gates'].values())and H(out/'pave-masks.npz')==m['paveMaskSHA'];z=np.load(out/'pave-masks.npz',allow_pickle=False)
rgb={};img={};lin={}
for q in r['frames']:
 k=q['arm'];p=out/(k+'.png');assert H(p)==q['pngSHA'];a=np.asarray(Image.open(p));assert a.shape==(360,640,3)and a.dtype==np.uint8 and hashlib.sha256(a.tobytes()).hexdigest()==q['decodedRGBSHA'];rgb[k]=a;img[k]=a@np.array([.2126,.7152,.0722])
 p=out/k/'Combined-0001.exr';assert H(p)==q['hdr']['Combined'];v,h=read(p);assert v.shape==(360,640,3)and h['float32']and set(h['channels'])=={'R','G','B'}and np.isfinite(v).all()and v.min()>=0;lin[k]=v
old=P('/tmp/cafe-SITE3-oblique40-V2-render-actual/B.png');assert H(old)=='63c8d605036f286e73cd23ef4c7889b7fcfca8e4be34d708958de32460de7cb3';A=rgb['A0'];assert np.array_equal(A,np.asarray(Image.open(old)))
if mode=='A0':
 (out/'A0-historical.json').write_text(json.dumps({'terminal':'PASS_PAVE1_HISTORICAL_RGB0','historicalDecodedExact':True},indent=2)+'\n');sys.exit(0)
a=img['A0'];b=img['B'];u=lin['A0']@np.array([.2126,.7152,.0722]);v=lin['B']@np.array([.2126,.7152,.0722]);g={};rows={}
def clip(x):return np.array([(x>250).mean(),(x<1).mean()])
groups={}
for q in m['groups']:
 i,j=q['ij'];k=f'group-{i}-{j}';s=z[k];assert int(s.sum())==q['count']
 dd=float(np.median(b[s])-np.median(a[s]));lr=float(np.median(v[s])/np.median(u[s]));groups[(i,j)]={'displayDeltaDN':dd,'linearRatio':lr,'factor':q['factor'],'pixels':q['count']}
signed=[]
for q in m['pairs']:
 A=groups[tuple(q['a'])];B=groups[tuple(q['b'])];gain=float(np.sign(q['factorDelta'])*(A['displayDeltaDN']-B['displayDeltaDN']));signed.append(gain)
g['pairSignedCount']=sum(x>=1 for x in signed)>=11 and len(signed)==14
g['pairMedianGain']=np.median(signed)>=2
eligible=[q for q in groups.values()if abs(q['factor']-1)>=.02];g['groupLinearDirection']=len(eligible)==18 and sum((q['factor']-1)*(q['linearRatio']-1)>0 for q in eligible)>=16
rows['groups']=[{'ij':list(k),**v}for k,v in groups.items()];rows['pairSignedGainsDN']=signed;rows['eligibleGroupCount']=len(eligible)
s=z['sidewalk'];ratio=float(np.median(v[s])/np.median(u[s]));shift=float(np.median(b[s])-np.median(a[s]));g['sidewalkWhole']=.85<=ratio<=1.15 and abs(shift)<=8 and (clip(b[s])<.01).all()and (clip(b[s])-clip(a[s])<=.005).all();rows['sidewalkWhole']={'linearRatio':ratio,'displayShiftDN':shift,'clipA':clip(a[s]).tolist(),'clipB':clip(b[s]).tolist()}
seam=z['top']&(z['jointDistanceM']<=.009);rows['unscoredSubpixelJointWitness']={'pixels':int(seam.sum()),'medianDisplayDeltaDN':float(np.median((b-a)[seam]))if seam.any()else None}
for k in ['glyph','band','door','glazing','side','street','sidewalk','entrance-approach','doorframe','windowframe']:
 s=z[k];delta=float(np.median(abs(a[s]-b[s])));ratio=float(np.median(v[s])/np.median(u[s]));p95=float(np.percentile(b[s],95)-np.percentile(a[s],95));g[k]=delta<=3 and .85<=ratio<=1.15 and (clip(b[s])<.01).all()and (clip(b[s])-clip(a[s])<=.005).all()and(k!='glazing'or abs(p95)<=6);rows[k]={'medianAbsDN':delta,'linearRatio':ratio,'p95Delta':p95,'clipA':clip(a[s]).tolist(),'clipB':clip(b[s]).tolist()}
sa=z['glyph'];sb=z['band'];ca=float(abs(np.median(a[sa])-np.median(a[sb])));cb=float(abs(np.median(b[sa])-np.median(b[sb])));g['signContrast']=cb>=12 and cb>=.8*ca;rows['signContrast']={'A':ca,'B':cb}
for k in ['sign','door','glass','road']:
 x,y,dx,dy=z['edge-'+k].T
 def diff(im):return float(np.median(im[y+2*dy,x+2*dx]-im[y-dy,x-dx]))
 def peak(im):return int(np.argmax([abs(float(np.median(im[y+(j+1)*dy,x+(j+1)*dx]-im[y+j*dy,x+j*dx])))for j in [-1,0,1]]))-1
 A0=diff(a);B0=diff(b);off=abs(peak(a)-peak(b));g['edge-'+k]=abs(A0)>=3 and A0*B0>0 and abs(B0/A0)>=.8 and off<=1;rows['edge-'+k]={'A':A0,'B':B0,'retention':abs(B0/A0)if A0 else None,'shiftPx':off}
if mode=='final':g['A0A1DecodedExact']=np.array_equal(rgb['A0'],rgb['A1']);g['A0A1NativeLinearExact']=np.array_equal(lin['A0'],lin['A1'])
g={k:bool(v)for k,v in g.items()};term=('PASS_PAVE1_R1_LOCAL_OPTICAL_VISUAL_REVIEW_REQUIRED'if mode=='final'else'PASS_PAVE1_B_OPTICAL_RESTORE_REQUIRED')if all(g.values())else'HOLD_PAVE1_STRICT_OPTICAL_GATES'
(out/('B-optical.json'if mode=='B'else'final-optical.json')).write_text(json.dumps({'terminal':term,'gates':g,'metrics':rows,'scope':'fictional CG sidewalk albedo only; no native design/actual construction certification or whole quality'},indent=2)+'\n');print(term,sum(g.values()),len(g));sys.exit(0 if all(g.values())else 2)
