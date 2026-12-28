#!/usr/bin/env python3
"""Single sample-count-only CHILLED 32→96; immutable accepted B32, no alternate camera or colors."""
import json,hashlib,sys
from pathlib import Path as P
from PIL import Image
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
D,M,F,O=map(P,sys.argv[1:]);need(not O.exists(),'fresh audit')
r={'terminal':'HOLD_LOCALMART_CHILLED_96_SAMPLE_ONLY','qualityAdmission':False,'nativeAdmission':False}
def rgb(p):a=np.array(Image.open(p).convert('RGB'));need(a.shape==(360,640,3),'RGB source profile');return a
def luma(v):return v.astype(float)@np.array([.2126,.7152,.0722])
def noise(v):return float(np.median(np.abs(np.r_[np.diff(v,axis=0).ravel(),np.diff(v,axis=1).ravel()])))
try:
 b=M.read_bytes();need(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='ad0ab00e44c487888c7e730197dcdbde77cc18b9','graphic manifest exact');m=json.loads(b)
 d=F.read_bytes();need(hashlib.sha1(b'blob '+str(len(d)).encode()+b'\0'+d).hexdigest()=='1d2833e17ca194296541407baeee8e2c9b8b696a','frozen B32 ROI exact');freeze=json.loads(d);need(freeze['terminal']=='PRE_B96_FIXED_SOURCE_ROI_FREEZE_ONLY','frozen source')
 p=json.loads((D/'receipt.json').read_bytes());need(p['terminal']=='LOCALMART_COLD_GRAPHIC_B96_SAMPLE_ONLY_ACTUAL_REVIEW_PENDING'and len(p['frames'])==1 and p['frames'][0]['phase']=='B96','one actual 96 only')
 s=p['samplingScope'];need(s['onlySampleCount32to96']and s['cfg32'][2]==32 and s['cfg96'][2]==96 and s['cfg32'][:2]+s['cfg32'][3:]==s['cfg96'][:2]+s['cfg96'][3:]and s['sourceStockGraphicRaysExact']and s['nativeDenoiseOff'],'only sample count')
 P0=P('/tmp/localmart-cold-graphic-actual-v1/receipt.json');A0=P('/tmp/localmart-cold-graphic-actual-v1-audit.json');need(H(P0.read_bytes())==freeze['baselineReceiptSHA']==s['baselineActualReceiptSHA']and H(A0.read_bytes())==freeze['baselineAuditSHA']==s['baselineActualAuditSHA'],'exact accepted B32 actual and audit')
 prior=json.loads(P0.read_bytes());need(prior['stockScope']['actualRows']==p['stockScope']['actualRows']and prior['graphicScope']['actualGraphicBoundsM']==p['graphicScope']['actualGraphicBoundsM']and p['graphicScope']['actualGraphicTriangles']==268 and prior['graphicScope']['manifestGit']==p['graphicScope']['manifestGit'],'same actual stock/graphic geometry')
 arow=prior['graphicScope']['phaseRows'][1];brow=p['graphicScope']['phaseRows'][0];need(arow['cameraSignature']==brow['cameraSignature']and arow['stockMeshCount']==brow['stockMeshCount']==18 and arow['sourceActorsExact']and brow['sourceActorsExact']and arow['sourceFingerprint']==brow['sourceFingerprint'],'same prior camera/actor/stock state')
 for typ,count in [('nonTarget',17),('graphicTarget',9)]:
  q,z=arow['rays'][typ],brow['rays'][typ];need(len(q)==len(z)==count and all(x['id']==y['id']and x['object']==y['object']and abs(x['distanceM']-y['distanceM'])<=2e-5 and np.linalg.norm(np.array(x['pointM'])-np.array(y['pointM']))<=2e-5 for x,y in zip(q,z)),'same actual ray witnesses '+typ)
 A=P('/tmp/localmart-cold-graphic-actual-v1/B-LOCALMART-cold-bank-close.png');B=D/p['frames'][0]['file'];need(H(A.read_bytes())==freeze['baselineImageSHA']and H(B.read_bytes())==p['frames'][0]['sha256'],'exact actual PNG');a=rgb(A);b=rgb(B);need(H(a.tobytes())==freeze['baselineDecodedSHA']and H(b.tobytes())==p['frames'][0]['decodedRGBSHA']and not np.array_equal(a,b),'froze exact accepted B32, actual B96 changed')
 aa,bb=luma(a),luma(b);flats=[];edges=[]
 for q in freeze['flatRegions']:
  x,y,X,Y=q['boxXYXY'];va=aa[y:Y,x:X];vb=bb[y:Y,x:X];n0=noise(va);n1=noise(vb);need(n0==q['noise32DN'],'exact baseline noise');gain=1-n1/n0;shift=abs(float(np.median(vb)-np.median(va)));flats.append({'name':q['name'],'box':q['boxXYXY'],'noise32DN':n0,'noise96DN':n1,'gain':gain,'medianShiftDN':shift,'strong':bool(gain>=.35),'pass':bool(gain>=.25 and shift<=10)})
 for q in freeze['edgeRegions']:
  x,X=q['xSpan'];pre=q['preRows'];post=q['postRows'];window=q['crossingWindow']
  def met(v):
   prof=np.median(v[:,x:X],axis=1);lo=float(np.median(prof[pre[0]:pre[1]+1]));hi=float(np.median(prof[post[0]:post[1]+1]));contrast=abs(hi-lo);need(contrast>0,'edge contrast');norm=(prof-lo)/(hi-lo);cc=[]
   for level in (.1,.5,.9):
    hits=[k+(level-norm[k])/(norm[k+1]-norm[k])for k in range(*window)if norm[k]<=level<=norm[k+1]and norm[k+1]>norm[k]]
    need(bool(hits),'edge crossing '+q['id']);cc.append(min(hits,key=lambda x:abs(x-sum(window)/2)))
   need(cc[2]>=cc[0],'edge width');return contrast,cc[1],cc[2]-cc[0]
  v0=met(aa);v1=met(bb);need(v0==(q['baselineContrastDN'],q['baselineLocationPx'],q['baselineWidthPx']),'exact baseline edge')
  ratio=v1[0]/v0[0];shift=abs(v1[1]-v0[1]);growth=v1[2]-v0[2];edges.append({'id':q['id'],'contrast32':v0[0],'contrast96':v1[0],'ratio':ratio,'shiftPx':shift,'widthGrowthPx':growth,'pass':bool(ratio>=.75 and v1[0]>=15 and shift<=2 and growth<=2)})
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

 bg=core(masks['background']);tx=core(masks['text']);acc=core(masks['accent']);need(int(total.sum())==16698 and int(bg.sum())==11492 and int(tx.sum())==1498 and int(acc.sum())==694,'same source exact projected masks')
 bg0=float(np.median(aa[bg]));bg1=float(np.median(bb[bg]));letter0=float(np.median(aa[tx]))-bg0;letter1=float(np.median(bb[tx]))-bg1;need(abs(letter0-freeze['baselineGraphicMasks']['medianLetterContrastDN'])<1e-10,'exact baseline text contrast')
 glyphs=[]
 for i,q in enumerate(m['letterRectangles']):
  mask0=np.zeros((360,640),bool)
  for rect in q['rectsPlanXFLm']:mask0|=mask(rect)
  cc=core(mask0&masks['text']);v0=float(np.median(aa[cc]))-bg0;v1=float(np.median(bb[cc]))-bg1;need(abs(v0-freeze['baselineGraphicMasks']['glyphs'][i])<1e-10,'exact baseline glyph contrast');glyphs.append({'character':q['character'],'contrast32DN':v0,'contrast96DN':v1,'retention':v1/v0,'pass':bool(v1>=15 and v1/v0>=.75)})
 ac0=float(np.linalg.norm(np.median(a[acc],axis=0)-np.median(a[bg],axis=0)));ac1=float(np.linalg.norm(np.median(b[acc],axis=0)-np.median(b[bg],axis=0)));need(abs(ac0-freeze['baselineGraphicMasks']['accentMedianRGBDistance'])<1e-10,'exact baseline accent contrast')
 r.update(flatRegions=flats,edgeRegions=edges,glyphs=glyphs,letterContrast32DN=letter0,letterContrast96DN=letter1,letterContrastRetention=letter1/letter0,accentRGBDistance32=ac0,accentRGBDistance96=ac1,accentRetention=ac1/ac0,samplingSecondsObserved=p['frames'][0]['secondsObserved'],sourceNoChange=True,scope='same CHILLED graphic B32→B96 sample-only local noise/edge/legibility, not old no-graphic B96 or OIDN scope; human whole image review required')
 need(len(flats)==4 and all(q['pass']for q in flats)and sum(q['strong']for q in flats)>=3 and all(q['pass']for q in edges)and letter1>=25 and letter1/letter0>=.75 and all(q['pass']for q in glyphs)and ac1>=5 and ac1/ac0>=.75,'fixed local sample-only noise edge legend contrast gates')
 r['terminal']='LOCALMART_CHILLED_96_SAMPLE_ONLY_LOCAL_NOISE_LEGIBILITY_PASS_HUMAN_REVIEW_PENDING'
except Exception as e:r['error']=str(e)
O.write_text(json.dumps(r,indent=2,default=lambda v:v.item() if isinstance(v,np.generic)else (_ for _ in ()).throw(TypeError(type(v).__name__)))+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].endswith('HUMAN_REVIEW_PENDING')else 2)
