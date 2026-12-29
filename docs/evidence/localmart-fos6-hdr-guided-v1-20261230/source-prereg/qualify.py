"""Root-only strict capture qualification. No render, filter, guide correction or synthetic substitute."""
from pathlib import Path as P
import hashlib,json,importlib.util,numpy as np,os,shutil,sys
from PIL import Image
D=P('/tmp/fos6-hdr-guided-v1');O=D/'actual';W=P('/workspace/scratch/ccdb7c42ce26');S=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');H=lambda b:hashlib.sha256(b).hexdigest()
assert H(S.read_bytes())=='a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494';sp=importlib.util.spec_from_file_location('stream',S);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
beauty=['ViewLayer.Combined.'+x for x in 'RGBA'];alb=['ViewLayer.Denoising Albedo.'+x for x in 'RGB'];normal=['ViewLayer.Denoising Normal.'+x for x in 'XYZ'];noisy=['ViewLayer.Noisy Image.'+x for x in 'RGBA']
def read(p,guide):
 with p.open('rb')as f:h=m.parse(f,(640,360))
 ch=set(h['channels']);must=set(beauty+(alb+normal if guide else []));assert ch==must or (guide and ch==must|set(noisy)),ch
 names=beauty+(alb+normal if guide else [])+(noisy if set(noisy)<=ch else []);a=np.empty((360,640,len(names)),np.float32)
 def block(row,b):a[row:row+len(b)]=b.transpose(0,2,1)
 hh=m.stream(p,(640,360),names,block);assert hh['dataWindow']==hh['displayWindow']==[0,0,639,359];return a,names,hh
def png(p):
 with Image.open(p)as x:assert x.size==(640,360)and x.mode=='RGB';return np.asarray(x)
def pfm(p,a):
 a=np.ascontiguousarray(a,dtype='<f4');assert a.shape==(360,640,3)
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n'+a[::-1].tobytes())
 raw=p.read_bytes();assert np.array_equal(np.frombuffer(raw[16:],dtype='<f4').reshape(360,640,3)[::-1],a)
def main():
 assert sys.argv[1:]==['root-authorized-fos6-hdr-guided-v1']and len(os.sched_getaffinity(0))==1
 out=O/'qualified';assert not out.exists();out.mkdir();q={'terminal':'HOLD_FOS6_HDR_GENUINE_GUIDE_VALIDITY','noFilterApplied':True,'guideRepair':False,'sourceNativeMutation':False,'wholeQualityAdmission':False,'videoAdmission':False};g={}
 try:
  rs={};data={};p={};hd={}
  for arm in ('A0','G','A1'):
   r=json.loads((O/arm/'receipt.json').read_bytes());rs[arm]=r;assert r['terminal']=='CAPTURED_FOS6_HDR_GENUINE_PASS_PENDING_INDEPENDENT'and r['arm']==arm and r['snapshotSHA']=='99fa7e360ff4587eb64918a89c87f7ab0f3209908a2651beb75e836df2ece144'and r['aliasMaterializerReceiptSHA']=='c38c283f41db8c577f53629c7adcda30ceaa677685ffb07c247e57051ae11006'and r['actualIndependentCapture']and r['freshPostRenderExact']and r['auxRestoredExact']and r['sourceGeometryRolesRigCameraExact']and r['packedImageClosureExact']and r['guidePassOnly']==(arm=='G')
   f=r['frames'][0];assert len(r['frames'])==1 and f['sameRenderResult'];ep=O/arm/f['exrFile'];pp=O/arm/f['pngFile'];assert m.file_sha(ep)==f['exrSHA256']and m.file_sha(pp)==f['sha256'];data[arm],names,hd[arm]=read(ep,arm=='G');p[arm]=png(pp)
  gr=data['G'];g['IndependentFreshA0A1DecodedRGBExact']=np.array_equal(p['A0'],p['A1']);g['PassiveGuideCapturePNGExact']=np.array_equal(p['A0'],p['G']);g['IndependentFreshA0A1LinearCombinedRGBAExact']=np.array_equal(data['A0'],data['A1']);g['PassiveGuideLinearCombinedRGBAExact']=np.array_equal(data['A0'],gr[:,:,:4]);g['OptionalNoisyRGBAExactCombined']=gr.shape[2]==10 or np.array_equal(gr[:,:,:4],gr[:,:,10:14]);g['SourceGeometryPropMaterialRigSettingsExactAllArms']=all(rs['A0'][k]==rs['G'][k]==rs['A1'][k]for k in ('sourceMaterialSHA','staticSourceGeometrySHA','propGeometrySHA','canonicalFloatDecodeSHA','auxBefore'));g['GuideFlagOnly']=all(rs[a]['auxDuring']=={**rs[a]['auxBefore'],'guides':a=='G'}for a in rs)
  ar=gr[:,:,4:7];nr=gr[:,:,7:10];hdr=gr[:,:,:3];a=gr[:,:,3];g['HDRFiniteNonnegativeAndOpaque']=np.isfinite(hdr).all() and hdr.min()>=0 and np.all(a==1);g['AlbedoFiniteRangeExact']=np.isfinite(ar).all() and ar.min()>=0 and ar.max()<=1;g['NormalFiniteRangeExact']=np.isfinite(nr).all()and nr.min()>=-1 and nr.max()<=1;g['AllSignalsNonempty']=all(float(x.std())>.01 for x in (hdr,ar,nr));norms=np.linalg.norm(nr.astype(float),axis=2);g['NormalNonzeroAtLeast99pct']=np.count_nonzero(norms>1e-8)>=.99*norms.size
  # OIDN accepts arbitrary vector length; no renormalization. Lattice owners can identify invalid sample points, not assign every invalid pixel to dense geometry.
  stat={};sr=json.loads(P('/tmp/fos6-inner204-material-v1/historical-stock-B-receipt.json').read_bytes());assert H(P('/tmp/fos6-inner204-material-v1/historical-stock-B-receipt.json').read_bytes())=='ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f'
  for k,v,lo,hi in [('hdr',hdr,0,float('inf')),('albedo',ar,0,1),('normal',nr,-1,1)]:
   bad=(v<lo)|(v>hi);px=np.any(bad,axis=2);owners={}
   for x,y,_,_,owner,_ in sr['merchScope']['grid4']:
    if px[y,x]:owners[owner]=owners.get(owner,0)+1
   stat[k]={'min':float(v.min()),'max':float(v.max()),'std':float(v.std()),'badComponents':int(bad.sum()),'badPixels':int(px.sum()),'badHistoricalGridSampleOwners':owners,'floatSHA':H(np.ascontiguousarray(v).tobytes())}
  q.update(stats=stat,normalNormMinMax=[float(norms.min()),float(norms.max())],normalNonzero=int(np.count_nonzero(norms>1e-8)),normalUnitNotRequiredByOIDN=True,headers=hd,inputFrameHashes={k:rs[k]['frames'][0]for k in rs})
  if all(bool(x)for x in g.values()):
   for k,v in [('beauty',hdr),('albedo',ar),('normal',nr)]:pfm(out/(k+'.pfm'),v)
   q['inputPFM']={x.name:{'sha256':m.file_sha(x),'bytes':x.stat().st_size}for x in out.glob('*.pfm')};q['terminal']='PASS_FOS6_GENUINE_HDR_GUIDE_INPUTS_ONLY'
 except Exception as e:q['error']=repr(e);g['CompleteCaptureAudit']=False
 q['gates']={k:bool(v)for k,v in g.items()};(out/'receipt.json').write_text(json.dumps(q,indent=2,allow_nan=False)+'\n');print(q['terminal']);return 0 if q['terminal'].startswith('PASS_')else 2
if __name__=='__main__':raise SystemExit(main())
