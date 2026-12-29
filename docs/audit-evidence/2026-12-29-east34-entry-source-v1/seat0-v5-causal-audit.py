"""Independent seat0 CG-only causal audit; actual A0/B/A1 only. No renderer or source modification."""
from pathlib import Path as P
import json,hashlib,os,sys,struct,zlib,numpy as np
from PIL import Image
S=P('/tmp/east34-entry-source-v1');B=P('/workspace/scratch/ccdb7c42ce26/east34-seat0-cg-delta-v1');V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot')
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();J=lambda p:json.loads(P(p).read_bytes())
bp=B/'materialized-B/receipt.json';bSHA=os.environ.get('EAST34_SEAT0_B_MATERIALIZED_SHA');assert bSHA and H(bp)==bSHA
bm=J(bp);assert bm['terminal']=='MATERIALIZED_EAST34_SEAT0_CG_B_STATIC_PASS_PENDING_FRESH_CAUSAL_STILLS'and all(bm['actualLocalStaticGates'].values())and bm['baseCandidatePreSaveExact']and bm['baseCandidatePostSaveExact']and bm['snapshotReadOnlyBaseExact']
maskp=bp.parent/'seat0-actual-owner-masks.npz';assert H(maskp)==bm['candidateMaskSHA'];m=np.load(maskp,allow_pickle=False);prior=np.load(S/'actual-static-v3/anchor-masks.npz',allow_pickle=False)
assert H(S/'actual-static-v3/anchor-masks.npz')=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb'and np.array_equal(m['native'],prior['owner14'])and np.array_equal(m['ownerNames'],prior['ownerNames'])
baseReceipt=V/'render-14/receipt.json';basePng=V/'render-14/anchor-14.png'
assert H(baseReceipt)=='ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6'and H(basePng)=='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6'
br=J(baseReceipt);assert br['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'
def image(p,x):
 im=Image.open(p);assert im.format=='PNG'and im.mode=='RGB'and im.size==(640,360);im.verify();a=np.asarray(Image.open(p));assert a.shape==(360,640,3)and hashlib.sha256(a.tobytes()).hexdigest()==x['decodedRgbSHA256']and H(p)==x['rawSHA256']and p.stat().st_size==x['bytes'];return a,p.read_bytes()
old,oRaw=image(basePng,br['frames'][0]);assert br['frames'][0]['decodedRgbSHA256']=='423fe59567ec1543c3276f286e080b216a1f5084efaa264a0b7a46fa58d55105'
sourceKeys=('combinedSourceFingerprint','sourceSupplementalFingerprint','rig','settings');refs=[];ims=[];raws=[]
for arm in ('A0','B','A1'):
 d=B/('render-'+arm);rr=J(d/'receipt.json')
 assert all(rr[k]==br[k] for k in sourceKeys)and len(rr['frames'])==1
 x=rr['frames'][0];assert x['frameIndex']==14 and x['actualCamera']==br['frames'][0]['actualCamera']
 if arm=='B':
  assert rr['terminal']=='CAPTURED_EAST34_SEAT0_CG_B_PENDING_A0_A1_INDEPENDENT_VISUAL'and rr['candidateMaterializationReceiptSHA']==bSHA and rr['candidateMaskSHA']==bm['candidateMaskSHA']and rr['candidateFingerprint']==bm['candidateFingerprint']and rr['candidateSupplementalFingerprint']==bm['candidateSupplementalFingerprint']and rr['freshPreRenderSourceCandidateCameraRigExact']and rr['freshPostRenderSourceCandidateCameraRigExact']and rr['bothSnapshotsReadOnlyExact']
 else:
  assert rr['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'and rr['causalArm']==arm and rr['candidateMaterializationSHA']==bSHA and rr['historicalBaselineDecodedExact']and rr['snapshotReadOnlyExact']and rr['freshPreRenderSourceCameraRigExact']and rr['freshPostRenderSourceCameraRigExact']
 assert rr['resourceAtFreshOpen']['MemAvailableKiB']>=4500000 and rr['resourceBeforeRender']['MemAvailableKiB']>=4500000
 im,raw=image(d/x['file'],x);ims.append(im);raws.append(raw);refs.append({'arm':arm,'receiptSHA':H(d/'receipt.json'),'frame':x,'sourceRigExact':True})
def chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;rows=[]
 while i<len(b):
  n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc;rows.append((t,d,crc));i+=12+n
 assert i==len(b)and rows[-1][0]==b'IEND';return rows
def control(a,b,ia,ib):
 x,y=chunks(a),chunks(b);assert [v[0]for v in x]==[v[0]for v in y]
 allowed={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};diffs=[];other=True
 for i,(v,w)in enumerate(zip(x,y)):
  if v==w:continue
  k=v[1].split(b'\0',1)[0].decode(errors='replace');l=w[1].split(b'\0',1)[0].decode(errors='replace')
  if v[0]==w[0]==b'tEXt'and k==l and k in allowed:diffs.append({'index':i,'key':k,'old':v[1].split(b'\0',1)[1].decode(),'new':w[1].split(b'\0',1)[1].decode()})
  else:other=False
 return {'decodedExact':bool(np.array_equal(ia,ib)),'IDATExact':all(v==w for v,w in zip(x,y)if v[0]==b'IDAT'),'nonVolatileChunksExact':other,'rawExact':a==b,'predeclaredVolatileTextDiffs':diffs}
oldControl=control(oRaw,raws[0],old,ims[0]);restoreControl=control(raws[0],raws[2],ims[0],ims[2]);g={name+key:p[key]for name,p in [('actualBaselineToFreshA0',oldControl),('freshA0ToFreshA1',restoreControl)]for key in ('decodedExact','IDATExact','nonVolatileChunksExact')}
pix=m['new']>=0;prot=m['protected'];floor=m['floor'];host=m['host'];pn=m['propNames'];assert pix.sum()>=100 and prot.sum()>=100 and floor.sum()>=100 and host.sum()==3386
delta=np.max(np.abs(ims[0].astype(np.int16)-ims[1].astype(np.int16)),axis=2);v={'targetMedianDN':float(np.median(delta[pix])),'target20DNFraction':float((delta[pix]>=20).mean()),'protected20DNFraction':float((delta[prot]>=20).mean()),'floor20DNFraction':float((delta[floor]>=20).mean()),'retainedTable20DNFraction':float((delta[host&~pix]>=20).mean()),'byPropMedianDN':{str(k):float(np.median(delta[m['new']==i]))for i,k in enumerate(pn)}}
g.update(localMedianDN15=v['targetMedianDN']>=15,local20DN45pct=v['target20DNFraction']>=.45,protected20DNMax2pct=v['protected20DNFraction']<=.02,floor20DNMax2pct=v['floor20DNFraction']<=.02)
print(json.dumps({'terminal':'PASS_EAST34_SEAT0_CG_ONLY_LOCAL_PIXEL_CAUSAL_PENDING_VISUAL'if all(g.values())else'HOLD_EAST34_SEAT0_CG_ONLY_LOCAL_PIXEL_CAUSAL','scope':'Actual one-table CG-only A0/B/A1 fixed source/camera/rig local change; source receipt and historic baseline exact. No native/stock/price/physical support, whole visual PASS or video claim. Local metric not noise solution.','candidateStaticSHA':bSHA,'candidateMaskSHA':H(maskp),'historicalBaselineSHA':H(basePng),'freshArms':refs,'actualBaselineToFreshA0':oldControl,'freshA0ToFreshA1':restoreControl,'localGates':g,'localValues':v,'visualReviewPending':True},ensure_ascii=False,indent=2));sys.exit(0 if all(g.values())else 2)
