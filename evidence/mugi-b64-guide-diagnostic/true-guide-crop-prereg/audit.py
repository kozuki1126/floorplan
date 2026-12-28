#!/usr/bin/env python3
"""Independent bounded crop true-guide decoder and range/rollback audit; no filter, clamp, or full-scene admission."""
import sys,pathlib,json,hashlib,struct,zlib,collections
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
out=P(sys.argv[1]);dest=P(sys.argv[2]);assert not dest.exists()
prior=P('/tmp/mugi-xfx-crop-convergence-v2-actual')
priorH={'glass-A0.png':'dd7543f896faec72ec8beec0a7a5d7ece220c8d07bce914456d2d34304023649','glass-B.png':'61254a16ec71d2167baf73088e18b2b63c0e3edfcd9871c955683d09125d37b2','glass-A1.png':'d3cef80a202e66af2c138ea175115f42496c5c7e0533544c0be0ec1a86ac36dc'}
def decoded(p):
 with Image.open(p)as im:assert im.mode=='RGB' and im.size==(120,35);return im.tobytes()
def exr(p,kind):
 b=p.read_bytes();assert struct.unpack_from('<II',b)==(20000630,2)
 def zstr(i):
  k=b.index(b'\0',i);return b[i:k].decode(),k+1
 a={};i=8
 while b[i]!=0:
  n,i=zstr(i);t,i=zstr(i);l=struct.unpack_from('<I',b,i)[0];i+=4;a[n]=(t,b[i:i+l]);i+=l
 i+=1
 assert a['compression']==('compression',b'\x03') and struct.unpack('<iiii',a['dataWindow'][1])==(0,0,119,34),'crop EXR extent exact'
 ch=[];x=a['channels'][1];k=0
 while x[k]!=0:
  n=x.index(b'\0',k);name=x[k:n].decode();t,lin,xs,ys=struct.unpack_from('<iB3xii',x,n+1);assert (t,lin,xs,ys)==(2,0,1,1);ch.append(name);k=n+17
 want=['X','Y','Z']if kind=='normal'else['R','G','B'];assert set(ch)==set(want)and len(ch)==3
 offsets=struct.unpack_from('<QQQ',b,i);rows=[]
 for bi,o in enumerate(offsets):
  y,n=struct.unpack_from('<ii',b,o);assert y==bi*16
  h=min(16,35-y);z=b[o+8:o+8+n];need=h*3*120*4
  if n==need:raw=z
  else:
   d=zlib.decompress(z);assert len(d)==need
   q=np.frombuffer(d,dtype=np.uint8).astype(np.int64);q[1:]-=128;q=np.cumsum(q).astype(np.uint8);v=np.empty(need,dtype=np.uint8);half=(need+1)//2;v[::2]=q[:half];v[1::2]=q[half:];raw=v.tobytes()
  a0=np.frombuffer(raw,dtype='<f4').reshape(h,3,120).transpose(0,2,1);rows.append(a0[:,:,[ch.index(k)for k in want]])
 return np.ascontiguousarray(np.concatenate(rows,axis=0))
report={'terminal':'HOLD_MUGI_GLASS_TRUE_GUIDE_CROP_DIAGNOSTIC','scope':'actual historical source glass crop only. no full-frame true-guide acceptance, no OIDN/quality admission, no source or pixel mutation. Full B64 range HOLD and former 64/512 whole-crop and beauty-only OIDN HOLDs retained.'}
try:
 rec=json.loads((out/'receipt.json').read_bytes())
 assert rec['terminal']=='MUGI_GLASS_TRUE_GUIDE_CROP_CAPTURE_RANGE_PENDING' and rec['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and rec['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and rec['sourceSupplementaryInitial']==rec['sourceSupplementaryFinal']=='d71ed8c0f3fd9568b14d7d3f232dad538a16fa1cb90626f472ef80d26a726d09'
 assert rec['sourceRayPixelsSHA']=='4384180e630f109ab0e3cd95f55c710dda2c21b7680713f8f6660ec33ce89687' and H((out/'source-ray-pixels.json').read_bytes())==rec['sourceRayPixelsSHA']
 assert rec['seed']==17 and not rec['denoise'] and not rec['adaptive'] and len(rec['sceneLightsExactHistoricalB'])==15
 assert [ (a['region'],a['arm'],a['samples'])for a in rec['arms']]==[('glass','A0',64),('glass','B',512),('glass','A1',64)]
 hist=json.loads((prior/'source-ray-pixels.json').read_text());owners={(x[0],x[1]):tuple(x[2:])for x in hist['regions']['glass']['pixels']};old={tuple(x[:2])for x in hist['historicInvalidAlbedoPixels']}
 arms={};arrays={};pix={}
 for arm in rec['arms']:
  a=arm['arm'];p=out/arm['file'];assert H(p.read_bytes())==arm['sha256'] and arm['sourceUnchanged'] and arm['actualCropDimensions']==[120,35]
  earlier=prior/arm['file'];assert H(earlier.read_bytes())==priorH[arm['file']]
  assert decoded(p)==decoded(earlier),('historical same-spp crop beauty exact gate',a)
  assert {x['kind']for x in arm['trueFloatGuideFiles']}=={'beauty','albedo','normal'}
  rows={};arrays[a]={}
  for g in arm['trueFloatGuideFiles']:
   f=out/g['file'];assert H(f.read_bytes())==g['sha256'] and f.stat().st_size==g['bytes']
   k=g['kind'];v=exr(f,k);assert v.shape==(35,120,3)and np.isfinite(v).all();arrays[a][k]=v
   bad=(v<0)if k=='beauty' else (v<0)|(v>1)if k=='albedo'else(v< -1)|(v>1)
   hit={(int(x)+240,int(y)+155)for y,x in np.argwhere(bad.any(2))}
   row={'floatSHA':H(v.tobytes()),'min':float(v.min()),'max':float(v.max()),'outOfRangeComponents':int(bad.sum()),'outOfRangePixels':len(hit),'rangePass':not bool(hit)}
   if k=='albedo':
    row.update(invalidFirstHitCounts=dict(collections.Counter('|'.join(owners[q])for q in hit)),overlapHistoricalFull64Invalid=len(hit&old));pix[a]=hit
   rows[k]=row
  arms[a]=rows
 report['arms']=arms
 assert all(arrays['A0'][k].tobytes()==arrays['A1'][k].tobytes()for k in ('beauty','albedo','normal')),'exact float guide rollback'
 report['allFloatGuideA0A1Exact']=True
 assert all(arms[a][k]['rangePass']for a in arms for k in ('beauty','normal')),'beauty/normal strict ranges'
 report['baselineCropReproducedSomeAlbedoViolation']=bool(pix['A0']);report['BAllCropAlbedoRangeValid']=not bool(pix['B'])
 report['BInvalidPixelCountDelta']=len(pix['B'])-len(pix['A0']);report['BInvalidMax']=arms['B']['albedo']['max']
 if not pix['A0']:report['terminal']='HOLD_BASELINE_CROP_DID_NOT_REPRODUCE_FULL_GUIDE_FAILURE'
 elif pix['B']:report['terminal']='HOLD_GLASS_CROP_ALBEDO_RANGE_PERSISTS_AT_512SPP'
 else:report['terminal']='PASS_GLASS_CROP_512SPP_GUIDE_RANGE_LOCAL_ONLY'
except Exception as e:report['error']=str(e)
dest.write_text(json.dumps(report,indent=2)+'\n');print(report['terminal']);raise SystemExit(0 if report['terminal'].startswith('PASS')else 2)
