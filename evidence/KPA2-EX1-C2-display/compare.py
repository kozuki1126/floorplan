"""Predeclared C2 display-only A0/B/A1 comparator; never modifies pixels, masks or source."""
import pathlib,json,hashlib,sys,numpy as np
from PIL import Image
from exr import read
D=pathlib.Path(__file__).parent;R=pathlib.Path('/tmp/ex1-accent-hdr-actual');O=pathlib.Path(sys.argv[1]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=O/'comparison.json';result={'terminal':'HOLD_C2_DISPLAY_ONLY','checks':{},'C1OriginalHOLD':'PRESERVED','scope':'new A0/A1 AgX from same EXR; B only Khronos PBR Neutral view; no physical colorimetry, geometry or render'}
def persist():p.write_text(json.dumps(result,indent=2)+'\n')
def ck(k,v):result['checks'][k]=bool(v)
try:
 assert H(D/'frozen-mask.json')=='4b35893968f1a7748d7756faf7801ecd22b7a37775cebda81a0a3b888cae7612' and H(D/'ocio-inventory.json')=='b610f03271cca8b344a7b284d466e582075f5d1da351cc13647a7c23fc6ed91c' and H(D/'exr.py')=='b88ec1fab808636d8be98c4e025083dd01c870392f754f9be6b4fa0c1dd2678f'
 assert H(R/'HDR-analysis.json')=='acc74c053c7fb4652d0c994348f889f1ae17c047049aadabdbb96c510a8dedd3' and H(R/'frame-EX1.png')=='d1f35848b45206692edef399c24ad1d47030ff73406684bbce1c6290fd771c0f' and H(R/'Combined-AgX-reencoded.png')=='d702e268bfa47b937efa7ac4b85d4c9bd26bc3491d551b756d9684dc8b4f8594'
 orig=json.loads((R/'HDR-analysis.json').read_bytes());assert orig['terminal']=='HOLD_ACCENT_HDR_LOCAL_LIGHT_TRANSPORT_DIAGNOSTIC' and orig['AgXReencodeMaxDN']==2 and not orig['checks']['independentAgXReencodeMax1DN']
 exr=R/'linear-passes/Combined-0001.exr';assert H(exr)=='900f7baa9bab38771fe439c42def846329c1b91e258370829ec4c6c3e469b0fb';hdr,meta=read(exr);assert hdr.shape==(540,960,3) and np.all(np.isfinite(hdr))
 def img(f):
  a=Image.open(f);assert a.size==(960,540) and a.mode=='RGB';return np.asarray(a,dtype=np.float64)
 images={};receipts={}
 for arm in ('A0','B','A1'):
  q=O/arm/'receipt.json';r=json.loads(q.read_bytes());f=O/arm/'display.png';assert r['terminal']=='PASS_C2_DISPLAY_ENCODE_ONLY' and r['arm']==arm and r['renderExecuted'] is False and r['inputSHA']==H(exr) and r['outputSHA']==H(f) and r['scriptSHA']==H(D/'display-only.py') and r['ocioInventorySHA']==H(D/'ocio-inventory.json');images[arm]=img(f);receipts[arm]=r
 def normalize(s):return {k:v for k,v in s.items()if k!='viewTransform'}
 ck('onlyViewSettingChanges',all(normalize(r['settings'])==normalize(receipts['A0']['settings']) for r in receipts.values()) and [receipts[a]['settings']['viewTransform']for a in ('A0','B','A1')]==['AgX','Khronos PBR Neutral','AgX'])
 ck('A0A1DecodedRGBExact',np.array_equal(images['A0'],images['A1']))
 historical=img(R/'frame-EX1.png');old_encode=img(R/'Combined-AgX-reencoded.png');new_a=images['A0'];old_diff=np.abs(historical-old_encode);ck('C1Original2DNHoldStillExact',old_diff.max()==2)
 result['newA0VsOldCapture']={'maxDN':int(np.abs(new_a-historical).max()),'changedPixels':int(np.any(new_a!=historical,axis=2).sum()),'role':'descriptive, does not replace C1 original 1DN HOLD'};result['newA0VsOldReencode']={'maxDN':int(np.abs(new_a-old_encode).max()),'changedPixels':int(np.any(new_a!=old_encode,axis=2).sum())}
 m=json.loads((D/'frozen-mask.json').read_bytes());assert m['size']==[960,540] and len(m['glyphPairs'])==12
 # encoded luma is display-code diagnostic; inverse sRGB and normalized opponent plane only for hue direction relative to SAME actual HDR, not source-grade/physical color.
 Y=lambda c:c@np.array([.2126,.7152,.0722]);lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
 def opp(c):
  q=c/np.maximum(c.sum(axis=1,keepdims=True),1e-12);return np.stack((q[:,0]-q[:,1],(q[:,0]+q[:,1]-2*q[:,2])/np.sqrt(3)),axis=1)
 def at(a,points):x,y=np.array(points,dtype=int).T;return a[y,x]
 def stats(v):
  y=Y(v);return {'n':len(v),'medianRGB':np.median(v,axis=0).tolist(),'medianY':float(np.median(y)),'p90MinusP10Y':float(np.percentile(y,90)-np.percentile(y,10)),'whiteAllGE250':float(np.mean(np.all(v>=250,axis=1))),'blackAllLE5':float(np.mean(np.all(v<=5,axis=1))),'anyChannelGE254':float(np.mean(np.any(v>=254,axis=1))),'anyChannelLE1':float(np.mean(np.any(v<=1,axis=1)))}
 regs={k:{arm:stats(at(images[arm],pts)) for arm in ('A0','B','A1')}for k,pts in m['regions'].items()};regs['glyphReturn']={a:stats(at(images[a],m['returnPixels']))for a in ('A0','B','A1')};regs['farBand']={a:stats(at(images[a],m['farBandPixels']))for a in ('A0','B','A1')};result['regions']=regs
 for k,s in regs.items():
  a,b=s['A0'],s['B'];ck(k+'NoWhiteBlackClipIncrease',b['whiteAllGE250']<=a['whiteAllGE250'] and b['blackAllLE5']<=a['blackAllLE5']);
  if k in ('accentStable','accentAll','canopyFascia','woodBayPanel'):
   ck(k+'NoChannelRailIncrease',b['anyChannelGE254']<=a['anyChannelGE254'] and b['anyChannelLE1']<=a['anyChannelLE1'])
  if k in ('woodBayPanel','blueFacadeGlass','doorLeaf','skyNoHit','glyphReturn','farBand'):
   ck(k+'MedianYDeltaLE20',abs(b['medianY']-a['medianY'])<=20)
   if a['p90MinusP10Y']>=5:ck(k+'WithinRegionContrastRetain80pct',b['p90MinusP10Y']>=.8*a['p90MinusP10Y'])
 points=m['regions']['accentStable'];src=opp(at(hdr,points));sn=np.linalg.norm(src,axis=1);assert len(points)==410 and np.all(sn>=.04) and np.all(at(hdr,points)>=0)
 hue={}
 for arm in ('A0','B','A1'):
  c=opp(lin(at(images[arm],points)/255));n=np.linalg.norm(c,axis=1);angle=np.degrees(np.arccos(np.clip((src*c).sum(1)/np.maximum(sn*n,1e-12),-1,1)));hue[arm]={'medianDirectionErrorDeg':float(np.median(angle)),'medianOpponentMagnitude':float(np.median(n)),'minimumMagnitude':float(n.min())}
 result['bandHue']=hue;result['bandHDRMedianOpponentMagnitude']=float(np.median(sn))
 ck('bandDirectionNotWorse1deg',hue['B']['medianDirectionErrorDeg']<=hue['A0']['medianDirectionErrorDeg']+1 and hue['B']['minimumMagnitude']>=.02)
 ck('bandOpponentMagnitudeGains25pctNoOvershoot',hue['B']['medianOpponentMagnitude']>=1.25*hue['A0']['medianOpponentMagnitude'] and hue['B']['medianOpponentMagnitude']<=1.10*float(np.median(sn)))
 ck('bandNotBrighterThanA0Plus5DN',regs['accentStable']['B']['medianY']<=regs['accentStable']['A0']['medianY']+5)
 d={a:regs['accentStable'][a]['medianY']-regs['woodBayPanel'][a]['medianY']for a in ('A0','B','A1')};result['bandWoodMedianContrast']=d;ck('bandWoodContrastSignRetain75pct',d['A0']*d['B']>0 and abs(d['B'])>=.75*abs(d['A0']))
 glyph={}
 for g,rows in m['glyphPairs'].items():
  fp=[r[0] for r in rows];bp=[r[1]for r in rows];v={}
  for a in ('A0','B','A1'):
   f,b=at(images[a],fp),at(images[a],bp);y=Y(f)-Y(b);v[a]={'faceMinusBandMedian':float(np.median(y)),'face':stats(f),'pairedBand':stats(b)}
  glyph[g]={'pairs':len(rows),**v};ck('glyph'+g+'PositiveContrastRetain80pct',v['A0']['faceMinusBandMedian']>0 and v['B']['faceMinusBandMedian']>=max(12,.80*v['A0']['faceMinusBandMedian']))
  ck('glyph'+g+'NoWhiteBlackClipIncrease',all(v['B'][k]['whiteAllGE250']<=v['A0'][k]['whiteAllGE250'] and v['B'][k]['blackAllLE5']<=v['A0'][k]['blackAllLE5']for k in ('face','pairedBand')))
 result['glyphs']=glyph;result['receipts']={a:{'sha256':H(O/a/'receipt.json'),'outputSHA':receipts[a]['outputSHA']}for a in receipts};result['inputSHA']=H(exr);result['maskSHA']=H(D/'frozen-mask.json')
 result['terminal']='PASS_C2_LOCAL_DISPLAY_RESPONSE_VISUAL_REVIEW_PENDING' if all(result['checks'].values())else'HOLD_C2_DISPLAY_ONLY';persist();print(result['terminal'],sum(result['checks'].values()),len(result['checks']));assert all(result['checks'].values())
except BaseException as exc:result['failure']=repr(exc);persist();raise
