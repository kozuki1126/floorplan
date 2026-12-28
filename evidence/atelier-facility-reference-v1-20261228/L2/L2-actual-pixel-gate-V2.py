"""Independent L2 actual whole-room display diagnostic; fixed prereg, no tuning."""
import argparse,hashlib,json,pathlib,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v: raise ValueError(m)
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--actual',type=P,required=True);parser.add_argument('--prior',type=P,required=True);parser.add_argument('--out',type=P,required=True);a=parser.parse_args();need(not a.out.exists(),'fresh verifier output');r={'terminal':'HOLD_L2_ROOM_DISPLAY_GATE','wholeQualityAdmission':False,'scope':'Actual whole-room diffuse CG display diagnostic only. No manufactured fixture/photometry/lux/electrical/installation or calibrated reflectance and no final presentation quality.'}
 try:
  rb=(a.actual/'receipt.json').read_bytes();d=json.loads(rb);r['actualReceiptSha']=H(rb);need(d['terminal']=='PASS_ATELIER_L2_THREE_ACTUAL_ARMS_AWAIT_PIXEL_GATE_ONLY' and d['driverSha']=='e3b08d39e372bfb4b9084e1bf596bf94f8d4973fe0c136186b40d33b753b16d8','exact driver terminal');need(d['source']['glb']=='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba' and d['source']['native']=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0' and d['lightStaticSha']=='2980cd49cb2117484247b026ae2a4089a7cd843b6d3339a08723e00880064c97','exact source pins')
  need(d['priorL1']=={'actualReceiptSha':'1c4d65eb480dce24020593ae0490332e885db410ad8fa1edaaac2cae24f84742','pixelGateSha':'73ae7992a2f9269ceb733fd68c84b6ce12367c21c86f65dfd7466f556c3ef475','terminal':'HOLD_L1_PIXEL_GATE'},'original L1 HOLD unchanged');need(d['canonicalSettingsProof']['priorAndCurrentCanonicalSha']=='29ae37f733f1cf883a43eded53132939ad8d7e52f6c329c9777f978b41abb684' and len(d['canonicalSettingsProof']['negativeFieldsRejected'])==13,'exact original scene settings')
  need([f['id'] for f in d['frames']]==['A0','B','A1'] and [f['virtualCount']for f in d['frames']]==[0,5,0] and len(d['virtualObjects'])==5 and [len(l['samples'])for l in d['roomLightProof']['emitterPlanes']]==[5]*5 and all(l['planeAabbNoIntersection'] for l in d['roomLightProof']['emitterPlanes']) and [len(p['rays'])for p in d['roomLightProof']['patches']]==[9]*6,'actual arm/plane/receiver ray proof')
  need(d['pairedEdgeReceiptSha']=='e0d9b0d05e15e5ae0ec36637353ca3e0a68fc17ea70e48b29fc6903cc964e727' and d['pairedEdge']['originalCentralRayStillHold'] and len(d['pairedEdge']['triangleBijection'])==24 and d['pairedEdge']['maxTriangleVertexErrorM']<=2e-5 and [x['offsetMm']for x in d['pairedEdge']['samples']]==[-1,0,1] and [x['below']['sameRawHit']for x in d['pairedEdge']['samples']]==[True,False,True] and len(d['diagnosis']['failedPlanePairs'])==1 and not d['diagnosis']['failedPatchRays'],'exact determined paired edge and original boundary HOLD');r['originalCentralBoundaryRayHold']=True;pics={};r['images']={}
  for fr in d['frames']:
   p=a.actual/fr['file'];b=p.read_bytes();need(H(b)==fr['sha256'],'frame exact '+fr['id']);im=Image.open(p);need(im.mode=='RGB'and im.size==(640,360),'exact RGB image size');pics[fr['id']]=np.asarray(im,dtype=np.uint8);r['images'][fr['id']]={'sha256':H(b),'decodedSha256':H(pics[fr['id']].tobytes())}
  b=a.prior.read_bytes();need(H(b)=='44769b23cb764d4bfb7ff1d77d768148159a13d7302de074f9e1a96e2f4f9687','prior exact actual facility');prior=np.asarray(Image.open(a.prior),dtype=np.uint8);need(prior.shape==(360,640,3),'prior exact RGB dimensions');r['priorDecodedExact']=bool(np.array_equal(prior,pics['A0']));r['A0A1DecodedExact']=bool(np.array_equal(pics['A0'],pics['A1']))
  def y(p):return np.sum(p.astype(float)*np.array([.2126,.7152,.0722]),axis=-1)
  r['patches']=[];r['wholeFrame']={}
  fixed=[(80,150),(540,205),(350,90),(400,280),(570,320),(120,300)];need([tuple(p['pixelCenterXY']) for p in d['roomLightProof']['patches']]==fixed,'exact prereg patches')
  for cx,cy in fixed:
   q={arm:y(im[cy-4:cy+5,cx-4:cx+5])for arm,im in pics.items()};gain=float(np.median(q['B'])-np.median(q['A0']));clip=int(np.count_nonzero(q['B']>250));r['patches'].append(dict(centerXY=[cx,cy],size=9,medianY={arm:float(np.median(z))for arm,z in q.items()},BMedianGain=gain,BNearWhiteYOver250=clip,passed=gain>=20 and clip==0))
  for arm,im in pics.items():
   yy=y(im);r['wholeFrame'][arm]={'meanY':float(yy.mean()),'p05p50p95':np.percentile(yy,[5,50,95]).tolist(),'nearWhiteYOver250':int(np.count_nonzero(yy>250)),'nearWhiteFractionYOver250':float(np.mean(yy>250))}
  aa=r['wholeFrame']['A0'];bb=r['wholeFrame']['B'];dg=bb['p05p50p95'][1]-aa['p05p50p95'][1];r['wholeGate']={'medianGain':dg,'B_p95':bb['p05p50p95'][2],'B_nearWhiteFraction':bb['nearWhiteFractionYOver250'],'passed':dg>=25 and bb['p05p50p95'][2]<=245 and bb['nearWhiteFractionYOver250']<=.005}
  need(r['A0A1DecodedExact'],'A0/A1 decoded pixel equality');need(all(p['passed']for p in r['patches']),'all six prereg 9x9 patches median gain>=20 and no Y>250');need(r['wholeGate']['passed'],'whole-frame median gain>=25, p95<=245, >250 fraction<=.005')
  r['terminal']='PASS_ATELIER_L2_LOCAL_ROOM_DISPLAY_LIGHT_ONLY_VISUAL_REVIEW_REQUIRED'
 except Exception as e:r['failure']=str(e)
 a.out.write_text(json.dumps(r,indent=2,allow_nan=False)+'\n');print(json.dumps(r));return 0 if r['terminal'].startswith('PASS')else 2
if __name__=='__main__':sys.exit(main())
