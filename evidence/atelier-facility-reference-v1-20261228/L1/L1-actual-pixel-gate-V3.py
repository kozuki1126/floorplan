"""Fixed preregistered actual L1 5x5 display patch gate; independent of Blender."""
import argparse,hashlib,json,pathlib,sys,numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v: raise ValueError(m)
def main():
 a=argparse.ArgumentParser();a.add_argument('--actual',type=P,required=True);a.add_argument('--prior',type=P,required=True);a.add_argument('--out',type=P,required=True);a=a.parse_args();need(not a.out.exists(),'fresh verifier output');r={'terminal':'HOLD_L1_PIXEL_GATE','wholeQualityAdmission':False,'scope':'Actual local floor display-pixel diagnostic only; not photometry, calibrated reflectance, showroom quality or installation.'}
 try:
  rb=(a.actual/'receipt.json').read_bytes();d=json.loads(rb);r['actualReceiptSha']=H(rb);need(d['terminal']=='PASS_ATELIER_L1_THREE_ACTUAL_ARMS_AWAIT_PIXEL_GATE_ONLY' and d['driverSha']=='7813f0cdf58e67e9fcfb1e305d2dd7ca1c55955f6de3365fcbdf75c86504d650','exact driver terminal');need(d['source']['glb']=='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba' and d['source']['native']=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0' and d['lightStaticSha']=='1450db76e80c483fae27eb0fd4ebef464e9fe72478ce13067b30daef8c8ecf52','source pins');need(d['canonicalSettingsProof']['priorAndCurrentCanonicalSha']=='29ae37f733f1cf883a43eded53132939ad8d7e52f6c329c9777f978b41abb684' and len(d['canonicalSettingsProof']['negativeFieldsRejected'])==13,'exact canonical settings and negative mutations');need([f['id'] for f in d['frames']]==['A0','B','A1'] and [f['virtualCount']for f in d['frames']]==[0,2,0] and len(d['localLightProof']['centerRays'])==2 and [len(p['rays'])for p in d['localLightProof']['floorPatches']]==[9,9,9],'actual arm and ray checks')
  pics={};r['images']={}
  for f in d['frames']:
   p=a.actual/f['file'];b=p.read_bytes();need(H(b)==f['sha256'],'frame exact '+f['id']);im=Image.open(p);need(im.mode=='RGB'and im.size==(640,360),'exact RGB image size');pics[f['id']]=np.asarray(im,dtype=np.uint8);r['images'][f['id']]={'sha256':H(b),'decodedSha256':H(pics[f['id']].tobytes())}
  p=a.prior;b=p.read_bytes();need(H(b)=='44769b23cb764d4bfb7ff1d77d768148159a13d7302de074f9e1a96e2f4f9687','prior facility exact');prior=np.asarray(Image.open(p),dtype=np.uint8);need(prior.shape==(360,640,3),'prior RGB dimensions');r['priorDecodedExact']=bool(np.array_equal(prior,pics['A0']));r['A0A1DecodedExact']=bool(np.array_equal(pics['A0'],pics['A1']))
  def y(p):return np.sum(p.astype(float)*np.array([.2126,.7152,.0722]),axis=-1)
  r['patches']=[]; r['wholeFrame']={}
  for i,(cx,cy) in enumerate([(296,257),(278,264),(159,316)]):
   q={a:y(im[cy-2:cy+3,cx-2:cx+3])for a,im in pics.items()};gain=float(np.median(q['B'])-np.median(q['A0']));clip=int(np.count_nonzero(q['B']>250));r['patches'].append(dict(centerXY=[cx,cy],size=5,medianY={a:float(np.median(z))for a,z in q.items()},BMedianGain=gain,BNearWhiteYOver250=clip,passed=gain>=12 and clip==0))
  for arm,im in pics.items():
   yy=y(im);r['wholeFrame'][arm]={'meanY':float(yy.mean()),'p05p50p95':np.percentile(yy,[5,50,95]).tolist(),'nearWhiteYOver250':int(np.count_nonzero(yy>250))}
  need(r['A0A1DecodedExact'],'A0/A1 decoded pixel equality');need(all(x['passed']for x in r['patches']),'all preregistered local floor patches median display gain≥12, no near-white Y>250')
  r['terminal']='PASS_ATELIER_L1_LOCAL_DISPLAY_LIGHT_ONLY_VISUAL_REVIEW_REQUIRED'
 except Exception as e:r['failure']=str(e)
 a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+'\n');print(json.dumps(r));return 0 if r['terminal'].startswith('PASS')else 2
if __name__=='__main__':sys.exit(main())
