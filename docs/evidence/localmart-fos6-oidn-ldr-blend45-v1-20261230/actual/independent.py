from pathlib import Path as P
import hashlib,json,numpy as np
from PIL import Image
D=P('/tmp/fos6-oidn-ldr-blend45-v1');O=D/'actual';S=P('/tmp/fos6-inner204-material-v1');H=lambda b:hashlib.sha256(b).hexdigest()
r=json.loads((O/'receipt.json').read_bytes());q=json.loads((D/'roi.json').read_bytes());assert H((D/'roi.json').read_bytes())==r['fixedROI_SHA'];assert r['terminal']=='HOLD_FOS6_EXTERNAL_OIDN_LDR_BLEND45_LOCAL'and len(r['gates'])==35 and sum(r['gates'].values())==29
for n,m in r['raw'].items():b=(O/n).read_bytes();assert H(b)==m['sha256'] and len(b)==m['bytes']
assert (S/'historical-stock-B.png').read_bytes()==(O/'A0.png').read_bytes()==(O/'A1.png').read_bytes();assert H((S/'historical-stock-B-receipt.json').read_bytes())==r['sourceReceiptSHA']
def read(n):
 b=(O/n).read_bytes();h=b'PF\n640 360\n-1.0\n';assert b.startswith(h);x=np.frombuffer(b[len(h):],dtype='<f4').reshape(360,640,3)[::-1];assert np.isfinite(x).all()and x.min()>=0 and x.max()<=1;return np.ascontiguousarray(x)
def png(n):
 with Image.open(O/n)as x:assert x.size==(640,360)and x.mode=='RGB';return np.asarray(x)
a=png('A0.png');f=read('filtered.pfm');d=read('A0.pfm');b=read('B45.pfm');assert np.array_equal(d,read('A1.pfm')) and np.array_equal(d,a.astype(np.float32)/np.float32(255));assert H(f.tobytes())==r['filterFloatSHA'];assert H(b.tobytes())==r['blendFloatSHA'];assert np.array_equal(b,(.55*d.astype(np.float64)+.45*f.astype(np.float64)).astype(np.float32));B=png('B45.png');assert np.array_equal(B,np.rint(b*255).astype(np.uint8));assert not np.array_equal(B,a)
y=a.astype(float)@np.array([.2126,.7152,.0722]);z=B.astype(float)@np.array([.2126,.7152,.0722]);ff=f.astype(float)@np.array([.2126,.7152,.0722])*255;dd=d.astype(float)@np.array([.2126,.7152,.0722])*255
hp=lambda t:float(np.std(t[1:-1,1:-1]-(t[1:-1,:-2]+t[1:-1,2:]+t[:-2,1:-1]+t[2:,1:-1])/4))
ro={}
for s in q['rectangles']:
 k=s['name'];x,y0,X,Y=s['box'];aa=y[y0:Y,x:X];bb=z[y0:Y,x:X];v=r['roi'][k];n0,n1=hp(aa),hp(bb);mean=float(bb.mean()-aa.mean());med=float(np.median(bb)-np.median(aa));assert np.allclose([n0,n1,mean,med],[v['beforeHP'],v['afterHP'],v['displayMeanDeltaDN'],v['displayMedianDeltaDN']],rtol=0,atol=1e-10)
 rawdelta=float((ff[y0:Y,x:X]-dd[y0:Y,x:X]).mean());ro[k]={'noiseReduction':1-n1/n0,'meanDN':mean,'medianDN':med,'actualFloatFullFilterMeanDeltaDN':rawdelta}
# Exact linear display-domain mixing tradeoff; no new alpha or filtered output generated. The ceiling mean sets bound before nearest quantization.
ceil=ro['neutralCeiling']['actualFloatFullFilterMeanDeltaDN'];bound=3/abs(ceil)
assert bound<.35 and abs(ceil)>3
out=dict(terminal='INDEPENDENT_FOS6_RAW_FLOAT_AND_FIXED_ROI_HOLD_CONFIRMED',receiptSHA=H((O/'receipt.json').read_bytes()),exactRawMemberHashes=True,exactImmutableHistoricalCopies=True,exactFloatUniform45AndNearestPNGPixels=True,sourceUnchanged=True,gateCount=35,gatePass=29,failed=[k for k,v in r['gates'].items()if not v],roi=ro,ceilingFloatMeanFullFilterDN=ceil,ceilingMean3FloatMixUpperBound=bound,scope='Display-domain float arithmetic diagnostic, not an alternative alpha test; quantized thresholds need independent prereg. Prior material/source snapshot holds unchanged. No universal post-filter, HDR, radiance, temporal, or AAA admission.')
(D/'independent.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
