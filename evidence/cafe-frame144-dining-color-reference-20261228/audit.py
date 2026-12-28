#!/usr/bin/env python3
"""Frame144 one-factor 3500K→4500K artistic reference: preregistered RGB display gates only.
Not source geometry, electrical/photometry, calibration, denoise or video admission.
Use after independent strict source/actual rig gate and fresh B0/C/B1. No rendering here.
"""
import argparse,hashlib,json,statistics,math
from pathlib import Path
from PIL import Image
W,H=640,360
PINS={'receipt':'cb1b2caa585877b39cd5426fa652440b52ba9c42e7f33117b02327fea49e77fb','historicalA0':'a81fc61ccc28e308baa63755c561092e4295ee02644f08dfea7a5eff45acd487','accepted3500K':'a132ebed9bc093481fb498471ec45ed215d1cadc5a40082a5604528293549028'}
COUNTS={'table1':6,'table3':7,'wall':10,'ceiling':10,'floor':13,'kitchen-control':8,'window-control':12}
GAINS={'table1':12,'table3':12,'wall':15,'ceiling':10,'floor':10}
COLOR_MAX_RATIO={'table1':.75,'table3':.75,'wall':.90,'ceiling':.75,'floor':.90}
EDGES={'table1-top-edge':([(320,y) for y in range(205,208)],[(320,y) for y in range(208,211)]),'table3-top-edge':([(480,y) for y in range(216,219)],[(480,y) for y in range(219,222)]),'right-window-left':([(x,180)for x in range(357,360)],[(x,180)for x in range(361,364)]),'right-window-right':([(x,180)for x in range(381,384)],[(x,180)for x in range(384,387)])}
def sha(x):return hashlib.sha256(x).hexdigest()
def require(v,m):
 if not v:raise ValueError(m)
def decode(p):
 im=Image.open(p);im.load();require(im.size==(W,H) and im.mode=='RGB','exact native RGB8 size and mode');return im.tobytes()
def yint(rgb,i):return rgb[i]*2126+rgb[i+1]*7152+rgb[i+2]*722
def clip(rgb,i):return all(v>=250 for v in rgb[i:i+3])
def pix(x,y):return (y*W+x)*3
def pw(x,y):return [pix(xx,yy)for yy in range(y-1,y+2)for xx in range(x-1,x+2)]
def warmth(rgb,i):
 r,g,b=rgb[i:i+3];return (r-b)/max(1,r+g+b)
def pmed(rgb,p):
 return statistics.median(yint(rgb,i)for i in p)/10000
def percentile(v,p):
 z=sorted(v);x=p*(len(z)-1);i=math.floor(x);return z[i]*(1-(x-i))+z[min(i+1,len(z)-1)]*(x-i)
def audit(h,b0,c,b1,receipt):
 require(sha(h)==PINS['historicalA0'],'historical 3500K-unlit reference RGB')
 require(sha(b0)==PINS['accepted3500K'] and b1==b0,'fresh 3500K B0 equals immutable accepted B; restored B1 exact')
 require(receipt['terminal']=='CAFE_FRAME144_LOCAL_LIGHTING_REFERENCE_PASS_VISUAL_REVIEW_PENDING' and receipt['localAudit']['allLocalPass'] and receipt['a0a1DecodedRgbExact'],'accepted old local-only proof exact')
 m=receipt['actualLightingPreflight']['actualMasks']
 require({k:sum(q['eligible']for q in v)for k,v in m.items()}==COUNTS,'fixed source mask counts')
 groups={};gates={};oldg={}
 for k,rows in m.items():
  patches=[pw(*q['pixelXY'])for q in rows if q['eligible']];ix=set(i for p in patches for i in p)
  require(ix,'nonempty source mask')
  # Pool every patch member for chroma, retaining duplicates as originally preregistered.
  allpix=[i for p in patches for i in p];wb=statistics.median(warmth(b0,i)for i in allpix);wc=statistics.median(warmth(c,i)for i in allpix)
  db=[pmed(c,p)-pmed(b0,p)for p in patches];dh=[pmed(c,p)-pmed(h,p)for p in patches];gain=statistics.median(dh);med=statistics.median(db)
  newclip=sum(clip(c,i)and not clip(b0,i)for i in ix);oldclip=sum(clip(c,i)and not clip(h,i)for i in ix)
  g={'medianAppearanceLumaBounded':abs(med)<=15,'noNewWhiteVs3500K':newclip==0}
  old={'noNewWhiteVsHistorical':oldclip==0}
  if k in GAINS:
   old['medianGain']=gain>=GAINS[k];old['gain70Percent']=sum(v>=5 for v in dh)*10>=7*len(dh)
   old['noAllBlackCenter']=all(any(c[pix(*q['pixelXY']):pix(*q['pixelXY'])+3])for q in rows if q['eligible'])
   g['warmthReduction']=0<=wc<=wb*COLOR_MAX_RATIO[k]
  else:
   g['colorReferenceBounded']=abs(wc-wb)<=.025
   if k=='kitchen-control':old['medianDeltaBounded']=-3<=gain<=25
   else:old['medianAbsoluteDeltaBounded']=statistics.median(abs(v)for v in dh)<=12
  groups[k]={'sourcePatchCount':len(patches),'warmth3500K':wb,'warmth4500K':wc,'lumaMedianDeltaVs3500K':med,'lumaMedianGainVsHistorical':gain,'gates':g,'oldLightingGates':old}
  gates[k]=all(g.values());oldg[k]=all(old.values())
 gates['warmOakDistinction']=groups['floor']['warmth4500K']>=.15 and groups['floor']['warmth4500K']-groups['ceiling']['warmth4500K']>=.05
 yH=[yint(h,i)/10000 for i in range(0,len(h),3)];yB=[yint(b0,i)/10000 for i in range(0,len(b0),3)];yC=[yint(c,i)/10000 for i in range(0,len(c),3)]
 mb,mc,mh=statistics.median(yB),statistics.median(yC),statistics.median(yH);p95=percentile(yC,.95)
 oldg.update({'globalMedianGain':mc-mh>=20,'globalP95Bounded':p95<=220,'globalNewWhiteBounded':sum(clip(c,i)and not clip(h,i)for i in range(0,len(c),3))*100<=W*H})
 gates.update({'globalMedianPreserved':abs(mc-mb)<=15,'globalNewWhiteVs3500K':sum(clip(c,i)and not clip(b0,i)for i in range(0,len(c),3))*100<=W*H})
 edge={}
 for k,(a,b) in EDGES.items():
  aa=[pix(*p)for p in a];bb=[pix(*p)for p in b]
  x=pmed(b0,aa)-pmed(b0,bb);y=pmed(c,aa)-pmed(c,bb)
  require(abs(x)>=15,'historical source-adjacent contrast visible')
  # Preserve contrast sign with at least 80% of original; never choose different edge.
  ratio=y/x;edge[k]={'contrast3500K':x,'contrast4500K':y,'ratio':ratio,'pass':ratio>=.8}
 gates['fixedSourceEdgeContrast']=all(q['pass']for q in edge.values())
 cp=[pw(*q['pixelXY'])for q in m['ceiling']if q['eligible']];zB=[pmed(b0,p)for p in cp];zC=[pmed(c,p)for p in cp]
 sB=max(zB)-min(zB);sC=max(zC)-min(zC)
 gates['ceilingHotspotSpreadNotWorse']=sC<=sB+10
 return {'terminal':'FRAME144_COLOR_REFERENCE_LOCAL_PASS_VISUAL_REVIEW_PENDING'if all(gates.values())and all(oldg.values())else 'HOLD_FRAME144_COLOR_REFERENCE_LOCAL','scope':'one-factor 3500K to 4500K virtual light color only; source authority independently required; no broader visual/photometry admission','decodedRgb':{k:sha(x)for k,x in [('historical',h),('B0',b0),('C',c),('B1',b1)]},'groups':groups,'edgeContrast':edge,'ceilingPatchLumaSpread':{'3500K':sB,'4500K':sC},'global':{'historicalMedian':mh,'B0Median':mb,'CMedian':mc,'CP95':p95},'newGates':gates,'unchangedOldLighting10Gates':oldg,'B1Exact':True,'rendererAdmission':False,'qualityAdmission':False}
def main():
 a=argparse.ArgumentParser();a.add_argument('--receipt',type=Path,required=True);a.add_argument('--historical',type=Path,required=True);a.add_argument('--b0',type=Path,required=True);a.add_argument('--c',type=Path,required=True);a.add_argument('--b1',type=Path,required=True);p=a.parse_args();r=p.receipt.read_bytes();require(sha(r)==PINS['receipt'],'immutable accepted receipt');o=audit(*(decode(q)for q in [p.historical,p.b0,p.c,p.b1]),json.loads(r));print(json.dumps(o,indent=2,ensure_ascii=False));return 0 if o['terminal']=='FRAME144_COLOR_REFERENCE_LOCAL_PASS_VISUAL_REVIEW_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())
