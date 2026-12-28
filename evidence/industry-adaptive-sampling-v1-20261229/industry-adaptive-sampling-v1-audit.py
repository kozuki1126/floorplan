"""Preregistered native adaptive sampling quality audit. Historical32 and two actual same-source96-cap arms."""
import json,hashlib,sys,pathlib,numpy as np
from PIL import Image
from scipy.ndimage import median_filter
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
lane=sys.argv[1];F=P(sys.argv[2]);B=P(sys.argv[3]);OUT=P(sys.argv[4]);assert not OUT.exists()
if lane=='fos6':
 A=P('/tmp/localmart-fos6-still-v1-B');name='LOCALMART-central-six-reference.png';pin='28bb509d3103163d6f188081b5dfa217b54bbf5bfb0782b78a77d53da3205038';receipt='db8f050b711ab3339c8277e9de8d0ab052fa74e489c15355910159eba507ddbb'
 FLAT={'ceiling':[265,6,370,40],'partition':[267,63,378,101],'centerFloor':[248,276,392,315]}
 MEAN=FLAT
 EDGE={'coldTop':[244,104,400,135,'y'],'coldLeft':[215,130,239,190,'x'],'coldMiddle':[262,125,288,183,'x']}
elif lane=='mugi':
 A=P('/tmp/mugi-shelf-dressing-close-actual-NEW');name='B.png';pin='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3';receipt='e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c'
 FLAT={'wall':[180,170,230,193],'window':[220,35,310,65],'wood':[130,150,139,180]}
 MEAN={'paper':[275,211,292,216],'bread':[201,215,217,223],**FLAT}
 EDGE={'leftUprightInner':[140,140,153,192,'x'],'rightUprightInner':[454,135,473,188,'x'],'leftProductSilhouette':[198,194,224,223,'y'],'rightProductSilhouette':[403,211,431,242,'y']}
else:raise ValueError(lane)
assert H(A/name)==pin and H(A/'receipt.json')==receipt
r0,rf,rb=[json.loads((p/'receipt.json').read_bytes())for p in (A,F,B)]
for r,d,mode in [(rf,F,'fixed96'),(rb,B,'adaptive96')]:
 q=r['qualitySampling'];assert q['mode']==mode and q['samplesCap']==96 and q['adaptive']==(mode=='adaptive96') and q['minSamples']==32 and abs(q['threshold']-.025)<1e-7 and q['seed']==17 and not q['denoise'] and q['noFilter']
 if lane=='fos6':
  assert all(r[k]==r0[k] for k in ('planSHA','import','cameraProof','lighting','actorScope','sourceGeometryUnchanged'))
  assert r['frames'][0]['sha256']==H(d/name)
 else:
  assert all(r[k]==r0[k] for k in ('sourceGLBSHA','sourceFingerprint','priorRig','independentCamera','propEvidence','resolution','lensMm','seed','nativeSourceFingerprintUnchanged'))
  assert r['actualImageSHA']==H(d/name)
def image(p):
 im=Image.open(p);assert im.size==(640,360) and im.mode=='RGB';return np.asarray(im,float)@np.array([.2126,.7152,.0722])
def roi(v,b):return v[b[1]:b[3],b[0]:b[2]]
def metrics(a):
 def noise(b):
  z=roi(a,b);return float(np.median(abs(z-median_filter(z,size=3,mode='nearest'))))
 edges={}
 for k,(*b,axis) in EDGE.items():
  d=np.diff(roi(a,b).mean(axis=0 if axis=='x'else 1));i=int(np.argmax(abs(d)));edges[k]=(b[0 if axis=='x'else 1]+i,float(d[i]))
 return {'noise':{k:noise(b) for k,b in FLAT.items()},'mean':{k:float(roi(a,b).mean())for k,b in MEAN.items()},'edges':edges,'clip':float((a>250).mean())}
a,f,b=[metrics(image(d/name))for d in (A,F,B)]
rows={};gates={}
for k in FLAT:
 assert a['noise'][k]>0 and f['noise'][k]>0
 rows[k]={'gainVs32':1-b['noise'][k]/a['noise'][k],'adaptiveOverFixed96':b['noise'][k]/f['noise'][k]}
 gates[k+'Noise']=rows[k]['gainVs32']>=.25 and rows[k]['adaptiveOverFixed96']<=1.15
for k in MEAN:
 rows['mean-'+k]={'deltaVs32':b['mean'][k]-a['mean'][k],'deltaVsFixed96':b['mean'][k]-f['mean'][k]}
 gates[k+'Mean']=abs(rows['mean-'+k]['deltaVs32'])<=3 and abs(rows['mean-'+k]['deltaVsFixed96'])<=3
for k in EDGE:
 p0,g0=a['edges'][k];pf,gf=f['edges'][k];pb,gb=b['edges'][k];assert g0 and gf
 rows['edge-'+k]={'ratioVs32':gb/g0,'ratioVsFixed96':gb/gf,'shiftVs32':pb-p0,'shiftVsFixed96':pb-pf}
 gates[k+'Edge']=gb/g0>=.8 and gb/gf>=.8 and abs(pb-p0)<=1 and abs(pb-pf)<=1
gates['clip']=b['clip']<=max(a['clip'],f['clip'])+.01
r={'terminal':'LOCAL_ADAPTIVE_SAMPLING_PASS_HUMAN_REVIEW_PENDING'if all(gates.values())else'HOLD_ADAPTIVE_SAMPLING_STRICT','scope':'local noise/edge/color; no photometric/product/global appearance certification, no denoise/guides, historical hold unchanged, no rollback or efficiency claim','lane':lane,'gates':gates,'metrics':rows,'A32':a,'fixed96':f,'adaptive96':b,'sourceReceipts':[H(d/'receipt.json')for d in (A,F,B)],'pngSHA':[H(d/name)for d in (A,F,B)]}
OUT.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal'],gates);sys.exit(0 if all(gates.values())else 2)
