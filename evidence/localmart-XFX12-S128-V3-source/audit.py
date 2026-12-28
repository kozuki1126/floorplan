import os,sys,pathlib,json,hashlib,struct,subprocess,numpy as np
from PIL import Image
P=pathlib.Path;out=P(sys.argv[1]);H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();r=json.loads((out/'receipt.json').read_text());m=json.loads((out/'source-mask-receipt.json').read_text());assert r['terminal']=='S128_V3_ALL_NATIVE_ARMS_READY_FOR_AUDIT' and r['historicalA17Exact'] and r['restoredSettings'] and all(m['gates'].values()) and r['pairedSettings']['sourceMaskSHA']==H(out/'source-masks.npz')==m['sourceFieldSHA']
W,HH=640,360; F='/usr/bin/ffmpeg';assert H(F)=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
def exr(p):
 b=p.read_bytes();assert b[:4]==b'v/1\x01';i=8;names=[];typ=[]
 while b[i]:
  j=b.index(0,i);n=b[i:j];i=j+1;j=b.index(0,i);t=b[i:j];i=j+1;s=struct.unpack_from('<I',b,i)[0];i+=4;v=b[i:i+s];i+=s
  if n==b'channels':
   u=0
   while v[u]:
    k=v.index(0,u);names.append(v[u:k]);typ.append(struct.unpack_from('<i',v,k+1)[0]);u=k+17
 assert sorted(names)==[b'B',b'G',b'R'] and typ==[2,2,2]
 x=subprocess.check_output([F,'-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'])
 z=np.frombuffer(x,dtype='<f4').reshape(3,HH,W)[[2,0,1]].transpose(1,2,0);assert np.isfinite(z).all()and z.min()>=0;return z
pix={};lin={};g={};rows={}
for q in r['actualArms']:
 k=q['arm'];p=out/(k+'.png');e=out/(k+'.exr');assert H(p)==q['pngSHA'] and H(e)==q['exrSHA'];z=np.asarray(Image.open(p));assert z.shape==(HH,W,3)and z.dtype==np.uint8 and hashlib.sha256(z.tobytes()).hexdigest()==q['decodedRGBSHA'];pix[k]=z@np.array([.2126,.7152,.0722]);lin[k]=exr(e).astype(np.float64)@np.array([.2126,.7152,.0722])
assert set(pix)=={'A17','A18','B17','B18'}
z=np.load(out/'source-masks.npz',allow_pickle=False)
def clip(a):return np.array([(a>250).mean(),(a<1).mean()])
def clipok(a,b):return bool((b<.01).all()and(b-a<=.005).all())
for k in ['chilled','gondola','aisle-floor','ceiling']:
 s=z[k];assert s.sum()>=100;A=(pix['A17'][s]+pix['A18'][s])/2;B=(pix['B17'][s]+pix['B18'][s])/2;L=(lin['A17'][s]+lin['A18'][s])/2;M=(lin['B17'][s]+lin['B18'][s])/2
 u=float(np.median(abs(pix['A17'][s]-pix['A18'][s])));v=float(np.median(abs(pix['B17'][s]-pix['B18'][s])));a=float(np.median(abs(lin['A17'][s]-lin['A18'][s])));b=float(np.median(abs(lin['B17'][s]-lin['B18'][s])))
 row={'count':int(s.sum()),'displayNoiseA':u,'displayNoiseB':v,'displayRatio':v/u if u else None,'linearNoiseA':a,'linearNoiseB':b,'linearRatio':b/a if a else None,'meanDelta':float((B-A).mean()),'linearMeanRatio':float(M.mean()/L.mean())};rows[k]=row
 g['noise-display-'+k]=u>0 and v/u<=.75;g['noise-linear-'+k]=a>0 and b/a<=.75
 g['mean-'+k]=abs(row['meanDelta'])<=3 and .95<=row['linearMeanRatio']<=1.05
 for seed in ['17','18']:g['clip-'+k+seed]=clipok(clip(pix['A'+seed][s]),clip(pix['B'+seed][s]))
for k in ['chilled','gondola','ceiling','base-floor','base-floor-1','base-floor-2','base-floor-3','base-floor-4','base-floor-5']:
 E=z['edge-'+k];assert len(E)>=(20 if k.startswith('base-floor-')else 30);x,y,dx,dy=E.T
 def contrast(a):return float(np.median(a[y+3*dy,x+3*dx]-a[y-2*dy,x-2*dx]))
 def peak(a):
  t=[abs(float(np.median(a[y+(p+1)*dy,x+(p+1)*dx]-a[y+p*dy,x+p*dx])))for p in [-2,-1,0,1,2]];return int(np.argmax(t))-2
 for seed in ['17','18']:
  A=pix['A'+seed];B=pix['B'+seed];a=contrast(A);b=contrast(B);d=abs(peak(A)-peak(B));g['edge-'+k+seed]=abs(a)>=3 and a*b>0 and abs(b/a)>=.8 and d<=1;rows['edge-'+k+seed]={'A':a,'B':b,'retention':abs(b/a)if a else None,'displacement':d}
for k in ['metal','glass']:
 s=z['optical-'+k]
 if not s.any():rows[k]={'scope':'no qualifying visible source class'};continue
 assert s.sum()>=30
 for seed in ['17','18']:
  A=pix['A'+seed][s];B=pix['B'+seed][s];a=lin['A'+seed][s].mean();b=lin['B'+seed][s].mean();rr=float(b/a)if a else None;d=float(np.percentile(B,95)-np.percentile(A,95));g[k+seed]=rr is not None and .9<=rr<=1.1 and abs(d)<=6 and clipok(clip(A),clip(B));rows[k+seed]={'linearRatio':rr,'p95Delta':d}
for seed in ['17','18']:g['wholeClip'+seed]=clipok(clip(pix['A'+seed]),clip(pix['B'+seed]))
g={k:bool(v)for k,v in g.items()};term='PASS_S128_V3_LOCAL_NOISE_VISUAL_REVIEW_REQUIRED'if all(g.values())else'HOLD_S128_V3_STRICT_PAIRED_OPTICAL_GATES'
res={'terminal':term,'gates':g,'metrics':rows,'priorV2FloorWallHold':m['priorV2FloorWallHold'],'scope':'one native sample count factor, independent paired seeds; no denoise, temporal, source adoption or whole quality claim'}
(out/'paired-audit.json').write_text(json.dumps(res,indent=2)+'\n');print(term,sum(g.values()),len(g));sys.exit(0 if all(g.values())else 2)
