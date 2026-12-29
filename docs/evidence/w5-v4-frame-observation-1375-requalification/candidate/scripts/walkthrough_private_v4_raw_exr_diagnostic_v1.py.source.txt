"""Optional future same-render raw observation. Current W5 slot48 has no raw receipt and HOLDs.
No EXR extraction output, no denoise or renderer, no frame ledger or quality admission.
"""
import argparse,json,hashlib
from pathlib import Path
import walkthrough_private_v4_frame_observation_v1 as o
try:
 import numpy as np
 import walkthrough_streamed_exr_v1 as s
except ImportError:
 if __name__=='__main__':
  print(json.dumps({'terminal':'HOLD_PRIVATE_BOUND_RAW_INPUT','issue':'optional-numpy-dependency-unavailable','filterApplied':False,**o.FLAGS}));raise SystemExit(2)
 raise
def check(observation,obs_sha,capture,exr,expected_raw_sha):
 need=o.need;l=o.l
 need(l.sha_ok(obs_sha)and l.hashed(observation)==obs_sha,'observation-pin')
 v=l.strict_json(observation,'observation-json');need(v['schema']==o.SCHEMA and v['observationIntegritySha256']==o.digest({k:x for k,x in v.items()if k!='observationIntegritySha256'}),'observation-integrity');o.no_admission(v)
 need(v['terminal']=='PASS_PRIVATE_STAGED_FRAME_IDENTITY_AND_RESOURCE_OBSERVATION_ONLY' and v['state']=='STAGED_PREVIEW_ONLY_VISUAL_HOLD_NO_DISPATCH' and l.hashed(capture)==v['inputs']['capture'],'capture-authority')
 c=l.strict_json(capture,'capture-json');need(c['frameIdentitySha256']==v['frameIdentitySha256'] and c['configurationSha256']==v['configurationSha256'] and c['sourceSha256']==v['sceneSha256'],'capture-raw-authority')
 # An external post-hoc sidecar alone cannot bind EXR to the observed image.
 raw=c.get('rawEXR')
 need(type(raw)is dict and set(raw)=={'sameRender','fileSha256','fileBytes','pngSha256','profile','width','height'} and raw['sameRender']is True,'original-capture-no-same-render-raw')
 need(l.int_ok(raw['fileBytes'],1,256*1024*1024)and l.sha_ok(expected_raw_sha)and raw['fileSha256']==expected_raw_sha,'raw-original-sha')
 w,h=v['settings']['width'],v['settings']['height'];need(l.int_ok(w,320,3840) and l.int_ok(h,180,2160) and type(raw['width'])is int and type(raw['height'])is int and raw['width']==w and raw['height']==h and raw['pngSha256']==v['png']['fileSha256'],'raw-frame-size-image')
 beauty=['ViewLayer.Combined.'+k for k in 'RGBA'];count=['ViewLayer.Debug Sample Count.X'];alb=['ViewLayer.Denoising Albedo.'+k for k in 'RGB'];nor=['ViewLayer.Denoising Normal.'+k for k in 'XYZ'];depth=['ViewLayer.Denoising Depth.Z']
 guides=raw['profile']=='cycles-float-zip-combined-genuine-guides11-v1'
 need(guides or raw['profile']=='cycles-float-zip-combined-sample-count5-v1','raw-profile')
 names=beauty+alb+nor if guides else beauty+count;all_names=names+depth if guides else names
 d=hashlib.sha256();n=0;normal_nonzero=0;stats={}
 for k in ('beauty','albedo','normal')if guides else('beauty',):stats[k]={'min':float('inf'),'max':-float('inf'),'sum':0.,'sumSq':0.,'n':0}
 def cb(y,b):
  nonlocal n,normal_nonzero
  d.update(np.ascontiguousarray(b,dtype='<f4').tobytes());need(np.all(b[:,3,:]==1),'opaque-alpha')
  if not guides:need(np.all(b[:,4,:]==1),'fixed-sample-count')
  ranges={'beauty':(0,np.inf,slice(0,3))}
  if guides:ranges.update({'albedo':(0,1,slice(4,7)),'normal':(-1,1,slice(7,10))});normal_nonzero+=int((np.linalg.norm(b[:,7:10,:].astype(float),axis=1)>1e-8).sum())
  for k,(lo,hi,sl)in ranges.items():
   q=b[:,sl,:].astype(float);need(q.min()>=lo and q.max()<=hi,'raw-range-'+k);z=stats[k];z['min']=min(z['min'],float(q.min()));z['max']=max(z['max'],float(q.max()));z['sum']+=float(q.sum());z['sumSq']+=float((q*q).sum());z['n']+=q.size
  n+=len(b)*w
 hrow=s.stream_pinned(exr,expected_raw_sha,raw['fileBytes'],(w,h),names,cb);need(set(hrow['channels'])==set(all_names)and hrow['dataWindow']==hrow['displayWindow']==[0,0,w-1,h-1]and n==w*h,'raw-complete-schema')
 for k,z in stats.items():z['std']=float(np.sqrt(max(0,z['sumSq']/z['n']-(z['sum']/z['n'])**2)));need(z['std']>.01,'raw-nonempty-'+k)
 if guides:need(normal_nonzero>=.99*n,'guide-normal-nonempty')
 out={'terminal':'PASS_PRIVATE_BOUND_RAW_INPUT_OBSERVATION_ONLY','frameIdentitySha256':v['frameIdentitySha256'],'observationSha256':obs_sha,'rawEXRSha256':expected_raw_sha,'profile':raw['profile'],'decodedFloatSha256':d.hexdigest(),'pixelCount':n,'stats':stats,'normalNonzeroPixels':normal_nonzero if guides else None,'fixedSampleCountPixels':n if not guides else None,'peakDecodedBlockBytes':hrow['peakDecodedBlockBytes'],'rawDepthUnused':guides,'genuineGuideRangeValid':guides,'filterApplied':False,'OIDNAutomatic':False,'frameAcceptance':False,'scope':'explicit original capture declaration plus bound raw bytes, not independent execution attestation; diagnostic only',**o.FLAGS}
 return out
if __name__=='__main__':
 a=argparse.ArgumentParser(description=__doc__);a.add_argument('--observation',type=Path,required=True);a.add_argument('--expected-observation-sha',required=True);a.add_argument('--capture',type=Path,required=True);a.add_argument('--exr',type=Path,required=True);a.add_argument('--expected-raw-sha',required=True);v=a.parse_args()
 try:
  r=check(o.l.safe_read(v.observation,2*1024*1024),v.expected_observation_sha,o.l.safe_read(v.capture,512*1024),v.exr,v.expected_raw_sha);print(json.dumps(r,indent=2,allow_nan=False))
 except Exception as e:print(json.dumps({'terminal':'HOLD_PRIVATE_BOUND_RAW_INPUT','issue':str(e)if isinstance(e,o.l.Hold)else'raw-format-range-or-input-hold','filterApplied':False,**o.FLAGS}));raise SystemExit(2)
