#!/usr/bin/env python3
"""Independent source-bound sample-offset RGB linear film merge proof. No guide/denoise/production."""
import pathlib,sys,json,hashlib,struct,zlib,math
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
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

def merge_partition(slots,total=64):
 # Pure contract: exact common source identity, integer ranges, complete disjoint cover, opacity and full count.
 assert type(total)is int and total>0 and slots
 ids={x['identity']for x in slots};assert len(ids)==1
 ranges=sorted((x['offset'],x['count'],i)for i,x in enumerate(slots));pos=0
 shape=slots[0]['rgb'].shape
 assert len(shape)==3 and shape[2]==3
 result=np.zeros(shape,dtype=np.float64)
 for offset,count,i in ranges:
  x=slots[i];assert type(offset)is int and type(count)is int and count>0 and offset==pos and offset+count<=total
  v=x['rgb'];assert v.dtype==np.dtype('<f4')and v.shape==shape and np.isfinite(v).all()and bool((v>=0).all())
  for k in ('alpha','sampleCountNormalized'):
   q=x[k];assert q.shape==shape and q.dtype==np.dtype('<f4')and np.array_equal(q,np.ones(shape,dtype='<f4')),('opaque/count gate',k)
  result+=v.astype(np.float64)*count;pos+=count
 assert pos==total
 return np.ascontiguousarray(result/total,dtype='<f4')
def summation_bound(a,b,n=64):
 # Predeclared ideal same nonnegative-sample rounding hypothesis. Not proof of internal per-path signs.
 # Float32 unit roundoff u, gamma_n=n*u/(1-n*u). Strict per-channel gate; no broad color offset.
 u=2**-24;gamma=n*u/(1-n*u);scale=np.maximum(np.abs(a.astype(np.float64)),np.abs(b.astype(np.float64)))
 delta=np.abs(a.astype(np.float64)-b.astype(np.float64));limit=2*gamma*scale
 return {'unitRoundoff':u,'gammaN':gamma,'factorRelative':2*gamma,'maxAbs':float(delta.max()),'meanAbs':float(delta.mean()),'maxRelativeOnNonzero':float((delta[scale>0]/scale[scale>0]).max())if (scale>0).any()else 0.,'maxBound':float(limit.max()),'outsideBoundComponents':int((delta>limit).sum()),'pass':bool((delta<=limit).all()),'exactComponents':int((delta==0).sum()),'totalComponents':delta.size}
def decoded(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(120,35);return im.tobytes()
def flat_stats(x):
 # existing glass flat/stripe/edge source ROIs, linear diagnostics only, no noise improvement claim.
 l=x.astype(np.float64)@np.array([.2126,.7152,.0722])
 q=l[178-155:188-155,245-240:355-240]
 hp=q[1:-1,1:-1]-(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:])*.25
 prof=np.median(l[0:11,5:115],axis=1);d=np.diff(prof);i=int(np.argmax(np.abs(d)))
 return {'flatLinearMean':float(q.mean()),'flatLinearRobustMAD':float(1.4826*np.median(np.abs(hp-np.median(hp)))),'edgeY':155+i,'edgeSignedLinearGradient':float(d[i]),'rgbMean':[float(v)for v in x.astype(np.float64).mean((0,1))]}
def main():
 base=P(sys.argv[1]);dest=P(sys.argv[2]);assert not dest.exists()
 prior=P('/tmp/mugi-glass-true-guide-crop-actual-v1');old=P('/tmp/mugi-glass-true-guide-crop-audit-v1.json')
 assert H(old.read_bytes())=='ac7d7ce00ecbf6d244eaa90ffbf4cf4153911dc8ab5e8ad5a753115ce3517760'
 priorRec=json.loads((prior/'receipt.json').read_bytes());assert H((prior/'receipt.json').read_bytes())=='ce011ad283d88893cc6262581790b55b576846ee0d4c2c5807abac650550a1ef'
 report={'terminal':'HOLD_MUGI_SAMPLE_OFFSET_PARTITION_LINEAR_ONLY','scope':'same source/camera/rig equal total spp; actual 4 independent CPU captures, merge linear means only. No Denoising Albedo/Normal consumed, no production/video/quality admission, no speed/noise gain claim at equal samples. Original guide/beauty-only HOLDs retained.'}
 try:
  plans={'A0':(64,0),'B0':(32,0),'B1':(32,32),'A1':(64,0)};rows={};arrays={};pngs={};common=None
  for arm,(count,offset) in plans.items():
   d=P(str(base)+'-'+arm);r=json.loads((d/'receipt.json').read_bytes())
   assert r['terminal']=='MUGI_GLASS_SAMPLE_OFFSET_ARM_CAPTURE_PENDING_MERGE'
   for k in ('sourceGLBSHA','sourceFingerprint','sourceSupplementaryInitial','sourceSupplementaryFinal','camera','fullCameraResolution','regions','actualSourcePixelRoleCounts','sceneLightsExactHistoricalB','sourceRayPixelsSHA','seed','denoise','adaptive'):
    assert r[k]==priorRec[k],(arm,k,'original source/rig change')
   assert H((d/'source-ray-pixels.json').read_bytes())==r['sourceRayPixelsSHA']=='4384180e630f109ab0e3cd95f55c710dda2c21b7680713f8f6660ec33ce89687'
   p=r['sampleOffsetExperiment'];assert (p['arm'],p['sampleCount'],p['sampleOffset'],p['totalPlannedSamples'],p['seed'])==(arm,count,offset,64,17)
   assert not p['adaptive']and not p['pathGuiding']and not p['animatedSeed']and p['timeLimit']==p['viewLayerSamplesOverride']==0 and p['noGuideConsumption']and p['alphaRequiredOpaque']
   ident={k:v for k,v in p.items()if k not in ('arm','sampleCount','sampleOffset')}
   ident['source']={k:r[k]for k in ('sourceGLBSHA','sourceFingerprint','sourceSupplementaryInitial','camera','fullCameraResolution','sceneLightsExactHistoricalB','sourceRayPixelsSHA')}
   ident=H(json.dumps(ident,sort_keys=True,separators=(',',':')).encode())
   if common is None:common=ident
   assert ident==common
   assert len(r['arms'])==1;q=r['arms'][0];assert (q['region'],q['arm'],q['samples'],q['sampleOffset'],q['sampleCountReadback'],q['sampleOffsetReadback'])==('glass',arm,count,offset,count,offset)
   assert q['sourceUnchanged']and q['actualCropDimensions']==[120,35]and q['alphaOpaqueAllPixels']and q['normalizedDebugSampleCountAllPixels1']
   f=d/q['file'];assert H(f.read_bytes())==q['sha256'];png=decoded(f);pngs[arm]=png
   if arm in ('A0','A1'):
    prev=next(z for z in priorRec['arms']if z['arm']==arm);pp=prior/prev['file'];assert H(pp.read_bytes())==prev['sha256']and png==decoded(pp)and q['historicalControl']=={'historicalRGBExact':True,'historicalBeautyFloatExact':True}
   else:assert q['historicalControl']is None
   assert {g['kind']for g in q['linearCaptureFiles']}=={'beauty','alpha','sample-count'}
   z={}
   for g in q['linearCaptureFiles']:
    k=g['kind'];gf=d/g['file'];assert H(gf.read_bytes())==g['sha256']and gf.stat().st_size==g['bytes']
    # all captures are RGB float (scalar output sockets replicate; validated all1 independently)
    v=exr(gf,'beauty');assert v.dtype==np.dtype('<f4')and v.shape==(35,120,3)and np.isfinite(v).all()and H(v.tobytes())==q['linearFloatSHAs'][k]
    if k=='beauty':assert bool((v>=0).all())
    else:assert np.array_equal(v,np.ones(v.shape,dtype='<f4'))
    z[k]=v
   if arm in ('A0','A1'):
    pb=next(g for g in prev['trueFloatGuideFiles']if g['kind']=='beauty');pf=prior/pb['file'];assert H(pf.read_bytes())==pb['sha256']and z['beauty'].tobytes()==exr(pf,'beauty').tobytes()
   arrays[arm]=z;rows[arm]={'sourceIdentity':ident,'receiptSHA':H((d/'receipt.json').read_bytes()),'sampleOffset':offset,'sampleCountReadback':count,'normalizedDebugSampleCountAll1':True,'alphaOpaqueAll1':True,'linearBeautySHA':H(z['beauty'].tobytes()),'decodedDisplayRGBSHA':H(png),'renderSeconds':q['renderSeconds'],'flatStats':flat_stats(z['beauty'])}
  assert pngs['A0']==pngs['A1']and all(arrays['A0'][k].tobytes()==arrays['A1'][k].tobytes()for k in ('beauty','alpha','sample-count'))
  merged=merge_partition([{'identity':common,'offset':32*i,'count':32,'rgb':arrays[arm]['beauty'],'alpha':arrays[arm]['alpha'],'sampleCountNormalized':arrays[arm]['sample-count']}for i,arm in enumerate(('B0','B1'))])
  mono=arrays['A0']['beauty'];gate=summation_bound(mono,merged)
  flat=flat_stats(merged);ref=flat_stats(mono)
  report.update(arms=rows,sourceIdentity=common,allHistoricalAndRollbackExact=True,completeDisjointRanges=[[0,32],[32,64]],linearWeightedMerge='(32*L0+32*L1)/64 in float64 then FLOAT32; equal weights only after count/alpha gates',linearComparison=gate,mergedStats=flat,mergedVsMonoFlatMADRatio=flat['flatLinearRobustMAD']/ref['flatLinearRobustMAD'],mergedVsMonolinearRGBMeanDelta=[x-y for x,y in zip(flat['rgbMean'],ref['rgbMean'])],mergedVsMonoEdgeYDelta=flat['edgeY']-ref['edgeY'],mergedVsMonoEdgeGradientRatio=flat['edgeSignedLinearGradient']/ref['edgeSignedLinearGradient'],noiseQualityAdmission=False,guideConsumption=False)
  if gate['pass']:
   # Explicit bounded artifact only after strict gate, bottom-up linear PFM for separate verified display.
   pf=dest.with_suffix('.pfm');assert not pf.exists();payload=b'PF\n120 35\n-1.0\n'+merged[::-1].astype('<f4').tobytes();pf.write_bytes(payload)
   report.update(terminal='PASS_MUGI_SAMPLE_OFFSET_PARTITION_LOCAL_LINEAR_ONLY',mergedPFM=str(pf),mergedPFMSHA=H(payload),mergedTopDownFloatSHA=H(merged.tobytes()))
 except Exception as e:report['error']=str(e)
 dest.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n');print(report['terminal']);raise SystemExit(0 if report['terminal'].startswith('PASS')else 2)
if __name__=='__main__':main()
