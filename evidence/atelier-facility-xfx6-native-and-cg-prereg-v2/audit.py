"""Independent optical actual audit. No image modification, preserve strict whole HOLD."""
import sys,json,pathlib,hashlib
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
O=P('/tmp/atelier-facility-xfx6-cg-actual-v1')
def need(ok,msg):
 if not ok:raise ValueError(msg)
def get(p,h):
 b=p.read_bytes();need(H(b)==h,'SHA '+str(p));return b
def read(name,h):
 p=O/name;get(p,h)
 with Image.open(p)as im:need(im.size==(640,360) and im.mode=='RGB','native exact RGB PNG geometry');return np.asarray(im,dtype=np.uint8)
try:
 rec=json.loads((O/'receipt.json').read_bytes());need(rec['terminal']=='CAPTURED_ATELIER_XFX6_CG_A0_B_A1_PENDING_INDEPENDENT_OPTICS','capture terminal')
 need(rec['rawFinalReceiptSHA']=='3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c','native final actual permit')
 pf=rec['preflight'];need(pf['nativeTriangles']==55976 and pf['presentationTriangles']==59736 and len(pf['sourceBarRays'])==16 and len(pf['sourceActorRays'])==36,'actual source lineage')
 need(len(rec['analyticActors'])==6 and sum(x['energyReference']for x in rec['analyticActors'])==216,'actual source light reference budget')
 frames=rec['frames'];need([x['arm']for x in frames]==['A0','B','A1'],'all three actual arms')
 get(O/'owner-mask.npz',pf['maskSHA']);m=np.load(O/'owner-mask.npz',allow_pickle=False);owner=m['owner'];masks=m['masks'];need(owner.shape==(360,640)and masks.shape==(3,360,640)and owner.dtype==np.uint8 and masks.dtype==bool and set(np.unique(owner))<={0,1,2,3,4},'exact recorded owner mask format')
 for k in (1,2,3):
  a=np.pad(owner==k,2,constant_values=False);correct=np.logical_and.reduce([a[j:j+360,l:l+640]for j in range(5)for l in range(5)]);need(np.array_equal(correct,masks[k-1]),'independent erosion exact')
 counts=[int(x.sum())for x in masks];need(counts==pf['erodedPixels'] and all(x>=y for x,y in zip(counts,[3000,3000,500])),'fixed source role pixels')
 a,b,c=[read(x['file'],x['sha256'])for x in frames]
 luma=lambda x:np.tensordot(x.astype(np.float64),[.2126,.7152,.0722],axes=([-1],[0]))
 ya,yb=luma(a),luma(b);gates={'decodedA0A1Exact':bool(np.array_equal(a,c))};rows={}
 for i,role in enumerate(('floor','wall','cloth')):
  q=masks[i];am=float(np.median(ya[q]));bm=float(np.median(yb[q]));white=float(np.mean(yb[q]>=250));delta=bm-am
  rows[role]={'A0MedianLumaDN':am,'BMedianLumaDN':bm,'medianIncreaseDN':delta,'BNearWhite250Fraction':white,'pixelCount':counts[i]}
  gates[role+'MedianIncrease']=delta>=[8,8,5][i];gates[role+'BAbsoluteMedian']=bm>=[45,50,40][i];gates[role+'NearWhite']=white<=.02
 passed=all(gates.values());report={'terminal':'PASS_ATELIER_XFX6_CG_LOCAL_OPTICAL_ONLY_VISUAL_REVIEW_REQUIRED' if passed else 'HOLD_ATELIER_XFX6_CG_STRICT_OPTICAL','gates':gates,'rows':rows,'actualDecodedRgbSHA':[H(x.tobytes())for x in (a,b,c)],'sourceFingerprint':pf['allGeoFingerprint'],'actualCaptureReceiptSha':H((O/'receipt.json').read_bytes()),'wholeVisualAdmission':False,'formalLightOrInstallationAdmission':False}
 print(json.dumps(report,indent=2));sys.exit(0 if passed else 2)
except Exception as e:
 print(json.dumps({'terminal':'HOLD_ATELIER_XFX6_CG_INDEPENDENT_STRUCTURE','error':str(e)},indent=2));raise
