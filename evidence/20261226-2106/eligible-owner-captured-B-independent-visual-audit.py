#!/usr/bin/env python3
"""Independent visual receipt. Exact source/old overview SHA, no original image edits."""
import argparse,hashlib,json
from pathlib import Path
from PIL import Image
import numpy as np
p=argparse.ArgumentParser();p.add_argument('--overview',type=Path,required=True);p.add_argument('--detail',type=Path);p.add_argument('--ordinary-overview',type=Path,required=True);p.add_argument('--prior-overview',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pins={'ordinary-A0':'5a307cc36b3ac1c744d65dd03f8cb38f90a1065213fd1d695aac3bc6eefab38b','actual-B':'c08d896f270eb071c48a208e8b111ff1fe77486421e426d745b35296a687ece5','prior-offline-reference':'e729bf8439088d81d07e44d61467a8617a18cd709157b0282e8b1bb7a8dbd8c3'}
expected={'overview':{'camera':[6.5,-14,5.6],'target':[0,-6,2.8],'orthoScale':11.6,'resolution':[1120,800]},'boundary-detail':{'camera':[5.8,-10.7,3.9],'target':[2.75,-6.1,3.0],'orthoScale':4.4,'resolution':[900,900]}}
q={'status':'HOLD','geometryAdmission':False,'originalRawHold':True,'M12Hold':True,'t300ContactHold':True,'manualVisualReview':'PENDING','imageChecks':[],'errors':[]}
def sha(p,h):assert H(p)==h,(str(p),H(p),h)
def audit_receipt(folder,tags,view):
 r=json.loads((folder/'render-receipt.json').read_text());assert r['status']=='CAPTURED_B_RAW_VISUAL_COMPLETE_INDEPENDENT_REVIEW_PENDING'
 assert r['sourcePins']==pins and r['views']==expected and not r['geometryAdmission'] and r['originalA0A1RawGateStillHold'] and r['actualM12HoldUnchanged'] and r['t300ContactHoldUnchanged']
 assert r['commonLighting']=={'key':[[1,-12,8],[0,-6,2.6],1700,7],'fill':[[-8,-10,5],[0,-6,2.6],750,5],'worldColor':[.22,.22,.22]}
 assert r['commonRender']=={'cyclesSamples':24,'denoise':False,'adaptiveSampling':False,'seed':0,'threads':1,'viewTransform':'AgX'}and r['sceneUsesNoAddedMesh']
 assert len(r['frames'])==len(tags) and [f['tag'] for f in r['frames']]==tags
 paths={}
 for f in r['frames']:
  tag=f['tag'];assert f['view']==view and f['sourceSha']==pins[tag] and f['settingsExact'] and f['sourceUnchanged'] and f['meshCount']==(708 if tag=='ordinary-A0' else 638)
  dst=folder/(tag+'-'+view+'.png');sha(dst,f['imageSha']);assert list(Image.open(dst).size)==expected[view]['resolution'];paths[tag]=dst
 return paths
def compare(view,b,prior,ordinary):
 x,y=[np.asarray(Image.open(p).convert('RGB'),dtype=np.int16)for p in (b,prior)];assert x.shape==y.shape
 d=np.abs(x-y).mean(axis=2);mean=float(d.mean());p95=float(np.percentile(d,95));q['imageChecks'].append({'view':view,'actualB':H(b),'priorOffline':H(prior),'ordinaryA0':H(ordinary),'size':list(Image.open(b).size),'meanEncodedRgbAbs':mean,'p95OfPerPixelMeanAbs':p95,'meanThreshold':5,'p95Threshold':18,'pass':mean<=5 and p95<=18,'A0vsBWholePixelParity':'not claimed due intentional local geometry and optical change'})
try:
 sha(a.ordinary_overview,'aedfc0b1408724c34f2cd00532440fff7774e3b52b6d24fee5b6efc39de335ac')
 sha(a.prior_overview,'3d263a073651e5ecc762ec87f57996701238899d9b185675b97dbabb389a4794')
 paths=audit_receipt(a.overview,['actual-B'],'overview');compare('overview',paths['actual-B'],a.prior_overview,a.ordinary_overview)
 if a.detail:
  paths=audit_receipt(a.detail,['ordinary-A0','actual-B','prior-offline-reference'],'boundary-detail');compare('boundary-detail',paths['actual-B'],paths['prior-offline-reference'],paths['ordinary-A0'])
 if all(c['pass']for c in q['imageChecks']):q['status']='METRICS_PASS_MANUAL_REVIEW_PENDING' if a.detail else 'OVERVIEW_METRICS_PASS_DETAIL_AND_MANUAL_PENDING'
except Exception as e:q['errors'].append(repr(e))
finally:
 with a.out.open('x')as f:json.dump(q,f,indent=2)
print(json.dumps(q,indent=2));raise SystemExit(0 if q['status']!='HOLD'else 1)
