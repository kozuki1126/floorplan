#!/usr/bin/env python3
"""Independent exact local closure-roughness diagnostics; B is changed-material beauty/guide only."""
import sys,pathlib,json,hashlib,struct,zlib,collections
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
out=P(sys.argv[1]);dest=P(sys.argv[2]);assert not dest.exists()
prior=P('/tmp/mugi-glass-true-guide-crop-actual-v1');oldAudit=P('/tmp/mugi-glass-true-guide-crop-audit-v1.json')
assert H(oldAudit.read_bytes())=='ac7d7ce00ecbf6d244eaa90ffbf4cf4153911dc8ab5e8ad5a753115ce3517760'
old=json.loads(oldAudit.read_bytes());assert old['terminal']=='HOLD_GLASS_CROP_ALBEDO_RANGE_PERSISTS_AT_512SPP'
assert H((prior/'receipt.json').read_bytes())=='ce011ad283d88893cc6262581790b55b576846ee0d4c2c5807abac650550a1ef'
oldRec=json.loads((prior/'receipt.json').read_bytes())
def decoded(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(120,35);return im.tobytes()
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

report={'terminal':'HOLD_MUGI_GLASS_CLOSURE_ROUGHNESS_LOCAL_DIAGNOSTIC','scope':'source-only private glass Roughness .12/.30/.12, all64spp, B changed material appearance only. Never use B guides for original beauty. no OIDN/full/production quality admission or source cause proof. Original 64/512/64 strict HOLD retained.','priorHoldSha256':H(oldAudit.read_bytes())}
try:
 rec=json.loads((out/'receipt.json').read_bytes());assert rec['terminal']=='MUGI_GLASS_CLOSURE_ROUGHNESS_CROP_CAPTURE_PENDING'
 assert rec['sourceGLBSHA']==oldRec['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
 assert rec['sourceFingerprint']==oldRec['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'
 assert rec['sourceSupplementaryInitial']==rec['sourceSupplementaryFinal']==oldRec['sourceSupplementaryInitial']=='d71ed8c0f3fd9568b14d7d3f232dad538a16fa1cb90626f472ef80d26a726d09'
 for k in ('camera','fullCameraResolution','regions','actualSourcePixelRoleCounts','sceneLightsExactHistoricalB','sourceRayPixelsSHA','seed','denoise','adaptive'):
  assert rec[k]==oldRec[k],('old exact source/rig changed',k)
 assert len(rec['sceneLightsExactHistoricalB'])==15 and H((out/'source-ray-pixels.json').read_bytes())==rec['sourceRayPixelsSHA']=='4384180e630f109ab0e3cd95f55c710dda2c21b7680713f8f6660ec33ce89687'
 c=rec['closurePreflight'];assert (c['rawNode'],c['rawMesh'],c['rawMaterial'])==(837,815,200) and c['rawMaterialOnlyOneMesh']and c['actualUniqueObjectAndMeshUsers']
 assert c['priorTrueGuideAuditSHA']==H(oldAudit.read_bytes()) and c['priorTrueGuideCaptureReceiptSHA']==H((prior/'receipt.json').read_bytes())
 a=c['actual'];assert a['targetObject']=='Mesh_815'and a['targetOwner']=='opening-fictional-bakery-mugi-20261227-production-view'and a['material']=='透明ガラス'and a['nodeType']=='ShaderNodeBsdfPrincipled'and a['socket']=='Roughness'and not a['isLinked']and a['materialUsers']==[['Mesh_815',0]]and a['meshUsers']==[[a['targetMesh'],0]]
 assert a['roughnessF32Hex']==struct.pack('<f',.12).hex()
 assert [(q['region'],q['arm'],q['samples'])for q in rec['arms']]==[('glass','A0',64),('glass','B',64),('glass','A1',64)]
 owners={(r[0],r[1]):tuple(r[2:])for r in json.loads((out/'source-ray-pixels.json').read_text())['regions']['glass']['pixels']}
 rows={};arrays={};pix={};images={}
 for q in rec['arms']:
  arm=q['arm'];assert q['sourceRawUnchanged']and q['nonTargetSourceGraphExact']and q['restoredOriginalAfterCapture']and q['actualCropDimensions']==[120,35]
  b=q['closureBefore'];assert b==q['closureAfter']and b['rawSourceUnchanged']and b['otherSourceGraphExact']and b['normalizedDigest']==rec['sourceFingerprint']and b['normalizedSupplementary']==rec['sourceSupplementaryInitial']
  act=b['actual'];assert {k:v for k,v in act.items()if k not in ('roughness','roughnessF32Hex')}=={k:v for k,v in a.items()if k not in ('roughness','roughnessF32Hex')}
  assert act['roughnessF32Hex']==struct.pack('<f',.30 if arm=='B'else .12).hex()
  assert (b['unnormalizedDigest']!=rec['sourceFingerprint'] and b['unnormalizedSupplementary']!=rec['sourceSupplementaryInitial'])if arm=='B'else(b['unnormalizedDigest']==rec['sourceFingerprint']and b['unnormalizedSupplementary']==rec['sourceSupplementaryInitial'])
  p=out/q['file'];assert H(p.read_bytes())==q['sha256'];im=decoded(p);images[arm]=im
  prev=next(r for r in oldRec['arms']if r['arm']==arm)
  if arm!='B':
   pp=prior/prev['file'];assert H(pp.read_bytes())==prev['sha256']and im==decoded(pp)
   assert q['historicalControl']['allHistoricalControlBytesExact']and q['historicalControl']['decodedRGBSHA']==H(im)
  else:assert q['historicalControl']is None
  assert {x['kind']for x in q['trueFloatGuideFiles']}=={'beauty','albedo','normal'}
  rows[arm]={};arrays[arm]={}
  for g in q['trueFloatGuideFiles']:
   k=g['kind'];f=out/g['file'];assert H(f.read_bytes())==g['sha256']and f.stat().st_size==g['bytes']
   v=exr(f,k);assert v.shape==(35,120,3)and np.isfinite(v).all();arrays[arm][k]=v
   if arm!='B':
    pg=next(x for x in prev['trueFloatGuideFiles']if x['kind']==k);pf=prior/pg['file'];assert H(pf.read_bytes())==pg['sha256']and v.tobytes()==exr(pf,k).tobytes()and H(v.tobytes())==old['arms'][arm][k]['floatSHA']==q['historicalControl']['floatSHAs'][k]
   bad=(v<0)if k=='beauty' else (v<0)|(v>1)if k=='albedo'else(v< -1)|(v>1)
   hit={(int(x)+240,int(y)+155)for y,x in np.argwhere(bad.any(2))}
   row={'floatSHA':H(v.tobytes()),'min':float(v.min()),'max':float(v.max()),'outOfRangeComponents':int(bad.sum()),'outOfRangePixels':len(hit),'rangePass':not bool(hit)}
   if k=='albedo':
    row['invalidFirstHitCounts']=dict(collections.Counter('|'.join(owners[z])for z in hit));pix[arm]=hit
   rows[arm][k]=row
 report['arms']=rows;report['sourceGraphPreflight']=c
 assert images['A0']==images['A1']and all(arrays['A0'][k].tobytes()==arrays['A1'][k].tobytes()for k in ('beauty','albedo','normal'));report['priorAndRollbackDecodedAndAllFloatExact']=True
 assert len(pix['A0'])==len(pix['A1'])==233 and rows['A0']['albedo']['outOfRangeComponents']==696
 assert all(rows[arm][k]['rangePass']for arm in rows for k in ('beauty','normal'))
 aa=np.frombuffer(images['A0'],dtype=np.uint8).astype(np.int16).reshape(35,120,3);bb=np.frombuffer(images['B'],dtype=np.uint8).astype(np.int16).reshape(35,120,3);diff=np.abs(bb-aa)
 report['actualChangedMaterialBeautyDiagnostic']={'changedRGBPixels':int((diff>0).any(2).sum()),'meanAbsChannelDN':float(diff.mean()),'maxAbsChannelDN':int(diff.max()),'BNotOriginalBeauty':True}
 report['invalidPixelDelta']=len(pix['B'])-len(pix['A0']);report['invalidPixelIntersection']=len(pix['B']&pix['A0'])
 report['BAllThreeRangesPass']=all(rows['B'][k]['rangePass']for k in ('beauty','albedo','normal'))
 if pix['B']:report['terminal']='HOLD_GLASS_CLOSURE_RANGE_PERSISTS_AT_ROUGHNESS_030'
 elif report['BAllThreeRangesPass']:report['terminal']='PASS_GLASS_CLOSURE_ROUGHNESS_SENSITIVITY_LOCAL_ONLY'
except Exception as e:report['error']=str(e)
dest.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print(report['terminal']);raise SystemExit(0 if report['terminal'].startswith('PASS')else 2)
