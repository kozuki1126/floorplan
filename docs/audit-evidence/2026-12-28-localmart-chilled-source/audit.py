#!/usr/bin/env python3
"""Independent LOCAL MART B32 painted graphic: source identity, ray geometry, projected legibility. No photometry/installation/AAA claim."""
import json,hashlib,sys
from pathlib import Path as P
from PIL import Image
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
D,M,O=map(P,sys.argv[1:]);need(not O.exists(),'fresh output')
r={'terminal':'HOLD_LOCALMART_COLD_GRAPHIC_B32','qualityAdmission':False,'nativeAdmission':False,'physicalAdmission':False}
def rgb(p):a=np.array(Image.open(p).convert('RGB'));need(a.shape==(360,640,3),'RGB source profile');return a
def luma(v):return v.astype(float)@np.array([.2126,.7152,.0722])
try:
 b=M.read_bytes();need(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='ad0ab00e44c487888c7e730197dcdbde77cc18b9','exact source graphic manifest')
 m=json.loads(b);p=json.loads((D/'receipt.json').read_bytes());need(p['terminal']=='LOCALMART_COLD_GRAPHIC_B32_ACTUAL_REVIEW_PENDING'and p['import']['sourceFingerprint']=='5b7c871fb788d7977e2f216d32c168aabb9821dbc50b902e73b781f562023d92','exact actual source/render terminal')
 sc=p['graphicScope'];need(sc['manifestGit']=='ad0ab00e44c487888c7e730197dcdbde77cc18b9'and sc['actualGraphicTriangles']==268 and sc['nativeUnchanged']and sc['stockAllArms']and sc['matteNoEmission']and sc['sourceWitnesses']==33,'strict conceptual paint scope')
 arms=sc['phaseRows'];need([q['graphicCount']for q in arms]==[0,1,0]and all(q['stockMeshCount']==18 and q['sourceActorsExact'] and q['cameraSignature']==arms[0]['cameraSignature']for q in arms),'only B graphic with exact source/stock lights/camera')
 def same(a,b):return len(a)==len(b)and all(x['id']==y['id']and x['object']==y['object']and abs(x['distanceM']-y['distanceM'])<=2e-5 and np.linalg.norm(np.array(x['pointM'])-np.array(y['pointM']))<=2e-5 for x,y in zip(a,b))
 need(len(arms[0]['rays']['nonTarget'])==17 and same(arms[0]['rays']['nonTarget'],arms[1]['rays']['nonTarget'])and same(arms[0]['rays']['nonTarget'],arms[2]['rays']['nonTarget']),'17 non-target actual first-hit exact identity and points; only existing numeric 20um gate')
 need(len(arms[1]['rays']['graphicTarget'])==9 and all(q['object']=='CG_ONLY_PAINTED_CHILLED_GRAPHIC'and abs(q['pointM'][1]-4.719)<=2e-5 for q in arms[1]['rays']['graphicTarget'])and same(arms[0]['rays']['graphicTarget'],arms[2]['rays']['graphicTarget']),'9 actual graphic hits B only and A1 source wall rollback')
 prior=json.loads(P('/tmp/localmart-close-cold-actual-v2/receipt.json').read_bytes());need(H(P('/tmp/localmart-close-cold-actual-v2/receipt.json').read_bytes())==m['baselineReceiptSHA']and prior['stockScope']['actualRows']==p['stockScope']['actualRows']and prior['cameraOnlyScope']['phaseCameraSignatures'][1]['signature']==arms[0]['cameraSignature'],'same accepted actual stock/camera')
 frames={}
 for f in p['frames']:
  fp=D/f['file'];need(H(fp.read_bytes())==f['sha256'],'actual PNG bytes');a=rgb(fp);need(H(a.tobytes())==f['decodedRGBSHA'],'actual PNG decoded');frames[f['phase']]=a
 a,b,z=[frames[k]for k in ('A0','B','A1')];need(np.array_equal(a,z)and H(a.tobytes())=='d8cced5e7696440a9e35c37f4ba4669a46f16372b9761d175581cf0bf135da7c','historical close B32 exact/rollback')
 # Exact source camera/procedural plane projection masks, no B-selected pixels.
 e=np.array([.365,1.4,1.62]);f=np.array([.365,4.25,.945])-e;f/=np.linalg.norm(f);right=np.cross(f,[0,0,1]);right/=np.linalg.norm(right);up=np.cross(right,f)
 def proj(x,z):
  v=np.array([x-5.4,4.719,z])-e;return [320+320*(v@right)/(v@f)/(18/28),180-320*(v@up)/(v@f)/(18/28)]
 yy,xx=np.mgrid[:360,:640];xx=xx+.5;yy=yy+.5
 def mask(rect):
  x,z,X,Z=rect;pts=np.array([proj(x,z),proj(X,z),proj(X,Z),proj(x,Z)]);vals=[]
  for i in range(4):
   v=pts[(i+1)%4]-pts[i];vals.append(v[0]*(yy-pts[i,1])-v[1]*(xx-pts[i,0]))
  return np.all(np.array(vals)>=-1e-9,axis=0)|np.all(np.array(vals)<=1e-9,axis=0)
 def core(m0):
  out=m0.copy()
  for dy in (-1,0,1):
   for dx in (-1,0,1):out&=np.roll(np.roll(m0,dy,axis=0),dx,axis=1)
  out[[0,-1],:]=False;out[:,[0,-1]]=False;return out
 masks={k:np.zeros((360,640),bool)for k in ('text','background','accent')}
 for c in m['cells']:masks[c['role']]|=mask(c['rect'])
 total=masks['text']|masks['background']|masks['accent'];need(total.sum()>14000 and not (masks['text']&masks['background']).any(),'predeclared graphic projected area and nonoverlapping role masks')
 ca,cb=luma(a),luma(b);bg=core(masks['background']);tx=core(masks['text']);acc=core(masks['accent']);need(bg.sum()>8000 and tx.sum()>600 and acc.sum()>250,'source projection role eligibility')
 mb=float(np.median(cb[bg]));mt=float(np.median(cb[tx]));orig=float(np.median(ca[bg]));glyphs=[]
 for q in m['letterRectangles']:
  m0=np.zeros((360,640),bool)
  for rect in q['rectsPlanXFLm']:m0|=mask(rect)
  core0=core(m0&masks['text']);need(core0.sum()>=10,'source letter projected core eligibility')
  val=float(np.median(cb[core0]));glyphs.append({'id':q['id'],'character':q['character'],'corePixels':int(core0.sum()),'medianLumaDN':val,'contrastAgainstGraphicBackgroundDN':val-mb,'pass':val-mb>=15})
 changed=float(np.mean(np.max(np.abs(a.astype(int)-b.astype(int)),axis=2)[total]>=20))
 accentDelta=float(np.linalg.norm(np.median(b[acc],axis=0)-np.median(b[bg],axis=0)))
 r.update(graphicProjectedPixels=int(total.sum()),graphicBgCorePixels=int(bg.sum()),graphicTextCorePixels=int(tx.sum()),graphicAccentCorePixels=int(acc.sum()),backgroundA0DN=orig,backgroundBDN=mb,letterMedianDN=mt,letterContrastDN=mt-mb,changedGraphicFractionAtLeast20DN=changed,accentMedianRGBDistance=accentDelta,glyphs=glyphs,A0A1PriorDecodedExact=True,sourceNonTargetRaysExact=True,scope='coarse projected painted graphic visibility/contrast, not formal sign readability, physical install or whole visual. Human read CHILLED and composition review required.')
 need(orig-mb>=15 and mt-mb>=25 and all(q['pass']for q in glyphs)and changed>=.25 and accentDelta>=5,'fixed projected visible coverage and contrast/legibility gates')
 r['terminal']='LOCALMART_COLD_GRAPHIC_B32_LOCAL_SIGNAL_PASS_HUMAN_REVIEW_PENDING'
except Exception as e:r['error']=str(e)
O.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('HUMAN_REVIEW_PENDING')else 2)
