"""W1 frame0 fixed semantic textile protection; no reference192 used to construct output."""
from pathlib import Path as P
import hashlib,json,time,numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
S=P('/tmp/atelier-w1-frame0-guides96-v1-actual');O=P('/tmp/atelier-w1-semantic-textile-blend-v1-frame0')
def exact(p,h):b=p.read_bytes();assert H(b)==h;return b
def readpfm(p,h):
 b=exact(p,h);header=b'PF\n320 180\n-1.0\n';assert b.startswith(header)and len(b)==len(header)+180*320*3*4;v=np.frombuffer(b[len(header):],dtype='<f4').reshape(180,320,3)[::-1].copy();assert np.isfinite(v).all()and v.min()>=0;return v
# Only source owner/guide HOLD metadata and actual A96/B96 float inputs are read for construction.
j=json.loads(exact(S/'independent-guided.json','2ca44d4a57349782c7ba41ddd504adc3af1f04df244c1c6f5056923b9751cc8f'));assert j['terminal']=='HOLD_W1_GUIDED96_LOCAL_REFERENCE192'and len(j['gates'])==50 and sum(j['gates'].values())==45
z=(S/'successor-owners.npz');exact(z,'12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1');a=np.load(z,allow_pickle=False);m=a['wideOwner'][0];roles=a['roles'].tolist();assert H(m.tobytes())=='31481c4e2fd398a17c6e842f8bac059fce92c3c7103dab18409488abe0244e47'
ids=[i+1 for i,n in enumerate(roles)if n.startswith('CG_ONLY_ATELIER_')and n.endswith('_cloth')];assert len(ids)==14
cloth=np.isin(m,ids)
def dil(v):
 p=np.pad(v,1);return np.logical_or.reduce([p[y:y+180,x:x+320]for y in range(3)for x in range(3)])
d1=dil(cloth);d2=dil(d1);w=np.zeros((180,320),dtype='<f4');w[d2]=.125;w[d1]=.25;w[cloth]=.5
assert H(w.tobytes())=='120b198c9817388f7b6bd5fe0f0cf7899c32218b0992e5fdc9ca87362f7cd0c8';assert dict(zip(map(float,np.unique(w,return_counts=True)[0]),map(int,np.unique(w,return_counts=True)[1])))=={0.:53023,.125:722,.25:925,.5:2930}
A=readpfm(S/'beauty.pfm','ed2119b65b3547fa88cea74f3d25dd9c9687925c419ab36d05b92cf1e7296f25');B=readpfm(S/'B-guided.pfm','7161aa3b2894ea73b1fa8addf38595dce67a77cf2c40d7ee0429e2fdb24f453b')
t=time.monotonic();ww=w[:,:,None];C=np.ascontiguousarray(B*(np.float32(1)-ww)+A*ww,dtype='<f4');secs=time.monotonic()-t;assert np.isfinite(C).all()and C.min()>=0 and C[w==0].tobytes()==B[w==0].tobytes()and np.any(C[cloth]!=B[cloth])
assert not O.exists();O.mkdir();np.save(O/'weight.npy',w,allow_pickle=False);p=O/'C-hybrid.pfm';header=b'PF\n320 180\n-1.0\n';p.write_bytes(header+np.ascontiguousarray(C[::-1],dtype='<f4').tobytes());assert readpfm(p,H(p.read_bytes())).tobytes()==C.tobytes()
r={'terminal':'CAPTURED_W1_FRAME0_SEMANTIC_BLEND_FLOAT_ONLY','frame':0,'shape':[180,320,3],'policy':'fixed semantic source-owner mask, 0.5 raw on all cloth; 0.25 first outer 8-neighbor ring; 0.125 second outer ring; elsewhere existing guided96 exact','clothRoles':[roles[i-1]for i in ids],'weightCounts':{'0':53023,'0.125':722,'0.25':925,'0.5':2930},'weightNPYSHA':H((O/'weight.npy').read_bytes()),'weightRawSHA':H(w.tobytes()),'sourceOwnerSHA':H(m.tobytes()),'raw96PFMSHA':H((S/'beauty.pfm').read_bytes()),'guided96PFMSHA':H((S/'B-guided.pfm').read_bytes()),'outputPFMSHA':H(p.read_bytes()),'outputTopFloatSHA':H(C.tobytes()),'outsideBandExactGuided':True,'reference192NotUsedInConstruction':True,'outputRange':[float(C.min()),float(C.max())],'blendSeconds':secs,'newTexture':False,'clippingOrRepair':False,'qualityAdmission':False,'temporalAdmission':False}
(O/'blend-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(r['terminal'])
