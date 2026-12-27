import pathlib,json,hashlib,sys,numpy as np,struct
from PIL import Image
from exr import read
D=pathlib.Path(__file__).parent;R=pathlib.Path('/tmp/ex1-accent-hdr-actual');O=pathlib.Path(sys.argv[1]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();p=O/'comparison.json';res={'terminal':'HOLD_C3_EXPOSURE_ONLY','checks':{},'C1OriginalHOLD':'PRESERVED','C2OriginalHOLD':'PRESERVED','scope':'AgX exposure only, fixed fictional neutral apron relative normalization; no physical color/lux or new renderer'}
def persist():p.write_text(json.dumps(res,indent=2)+'\n')
def ck(k,v):res['checks'][k]=bool(v)
try:
 f=D/'frozen-reference.json';assert H(f)=='381225b5626e5c41e68ec080e152dcbc26ae955f6f5cab819808a27095e52237';m=json.loads(f.read_bytes());assert m['terminal']=='PASS_C3_SOURCE_REFERENCE_ONLY' and m['exposureEVFixed']==-4.8 and all(m['checks'].values())
 assert H(R/'HDR-analysis.json')=='acc74c053c7fb4652d0c994348f889f1ae17c047049aadabdbb96c510a8dedd3' and H(pathlib.Path('/tmp/ex1-accent-C2-display-actual/comparison.json'))==m['c2OriginalHOLDComparisonSHA'];c1=json.loads((R/'HDR-analysis.json').read_bytes());c2=json.loads(pathlib.Path('/tmp/ex1-accent-C2-display-actual/comparison.json').read_bytes());assert c1['AgXReencodeMaxDN']==2 and c1['terminal'].startswith('HOLD') and c2['terminal']=='HOLD_C2_DISPLAY_ONLY'
 exr=R/'linear-passes/Combined-0001.exr';assert H(exr)==m['passPins']['Combined'];hdr,_=read(exr);assert hdr.shape==(540,960,3) and np.all(np.isfinite(hdr))
 def img(p):a=Image.open(p);assert a.mode=='RGB' and a.size==(960,540);return np.asarray(a,dtype=float)
 im={};rec={}
 for a in ('A0','B','A1'):
  r=json.loads((O/a/'receipt.json').read_bytes());q=O/a/'display.png';assert r['terminal']=='PASS_C3_DISPLAY_ENCODE_ONLY' and r['arm']==a and not r['renderExecuted'] and r['inputSHA']==H(exr) and r['outputSHA']==H(q) and r['scriptSHA']==H(D/'display-only.py') and r['frozenReferenceSHA']==H(f);im[a]=img(q);rec[a]=r
 norm=lambda r:{k:v for k,v in r['settings'].items()if k!='exposure'};ev=struct.unpack('f',struct.pack('f',-4.8))[0];ck('exposureOnlyChange',all(norm(r)==norm(rec['A0'])for r in rec.values()) and [rec[x]['settings']['exposure']for x in ('A0','B','A1')]==[0.0,ev,0.0] and all(r['settings']['viewTransform']=='AgX'for r in rec.values()))
 ck('A0A1DecodedRGBExact',np.array_equal(im['A0'],im['A1']));ck('A0ExactC2AgXControl',np.array_equal(im['A0'],img(R/'Combined-AgX-reencoded.png')));ck('C1OldCapture2DNPreserved',np.abs(im['A0']-img(R/'frame-EX1.png')).max()==2)
 Y=lambda a:a@np.array([.2126,.7152,.0722]);lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
 def opp(c):q=c/np.maximum(c.sum(axis=1,keepdims=True),1e-12);return np.stack((q[:,0]-q[:,1],(q[:,0]+q[:,1]-2*q[:,2])/np.sqrt(3)),axis=1)
 def at(a,pts):x,y=np.array(pts,dtype=int).T;return a[y,x]
 def stat(v):y=Y(v);return {'n':len(v),'medianRGB':np.median(v,axis=0).tolist(),'medianY':float(np.median(y)),'p10Y':float(np.percentile(y,10)),'p90Y':float(np.percentile(y,90)),'contrastY':float(np.percentile(y,90)-np.percentile(y,10)),'whiteClip':float(np.mean(np.all(v>=250,axis=1))),'blackClip':float(np.mean(np.all(v<=5,axis=1))),'channelHigh':float(np.mean(np.any(v>=254,axis=1))),'channelLow':float(np.mean(np.any(v<=1,axis=1)))}
 regions={k:{a:stat(at(im[a],pts))for a in im}for k,pts in m['regions'].items()};res['regions']=regions
 for k,s in regions.items():
  a,b=s['A0'],s['B'];ck(k+'NoWhiteBlackClipIncrease',b['whiteClip']<=a['whiteClip'] and b['blackClip']<=a['blackClip']);ck(k+'NoChannelRailIncrease',b['channelHigh']<=a['channelHigh'] and b['channelLow']<=a['channelLow'])
  if k in ('shadow-receiving-ground','street','site-apron','woodBayPanel','blueFacadeGlass','doorLeaf','glyphReturn','farBand','accentStable'):ck(k+'DarkP10AtLeast12',b['p10Y']>=12)
  if k in ('woodBayPanel','blueFacadeGlass','doorLeaf','glyphReturn','farBand') and a['contrastY']>=5:ck(k+'ContrastRetain60pct',b['contrastY']>=.60*a['contrastY'])
 def med(k,a):return regions[k][a]['medianY']
 ck('meterApronDisplayMedian60to160',60<=med('site-apron','B')<=160)
 ck('skyDisplayMedian100to240',100<=med('skyNoHit','B')<=240)
 ck('darkGroundStreetMedianAtLeast20',min(med('shadow-receiving-ground','B'),med('street','B'))>=20)
 ck('woodMedianAtLeast45',med('woodBayPanel','B')>=45)
 ck('glassDoorMedianAtLeast65',min(med('blueFacadeGlass','B'),med('doorLeaf','B'))>=65)
 ck('accentDarkens15DNButNotBelow35',35<=med('accentStable','B')<=med('accentStable','A0')-15)
 # Relative visual colour direction only, both reference vectors from exact scene data.
 pts=m['regions']['accentStable'];ref=opp(at(hdr,pts));design=opp(np.tile(m['designColorDirectionProxyActualDiffuseColorMedianRGB'],(len(pts),1)));n=np.linalg.norm(ref,axis=1);assert len(pts)==410 and np.all(n>=.04)
 def angles(a,b):return np.degrees(np.arccos(np.clip((a*b).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1),1e-12),-1,1)))
 hue={}
 for a in im:
  q=opp(lin(at(im[a],pts)/255));hue[a]={'hdrDirectionErrorMedianDeg':float(np.median(angles(ref,q))),'diffuseProxyDirectionErrorMedianDeg':float(np.median(angles(design,q))),'opponentMagnitudeMedian':float(np.median(np.linalg.norm(q,axis=1))),'opponentMagnitudeMin':float(np.linalg.norm(q,axis=1).min())}
 res['bandHue']=hue;ck('bandHDRHueDirectionWithin5degreesA0',hue['B']['hdrDirectionErrorMedianDeg']<=hue['A0']['hdrDirectionErrorMedianDeg']+5 and hue['B']['opponentMagnitudeMin']>=.02);ck('bandDiffuseProxyDirectionWithin5degreesA0',hue['B']['diffuseProxyDirectionErrorMedianDeg']<=hue['A0']['diffuseProxyDirectionErrorMedianDeg']+5);ck('bandOpponentMagnitudeRetainOrGain10pct',hue['B']['opponentMagnitudeMedian']>=1.10*hue['A0']['opponentMagnitudeMedian'] and hue['B']['opponentMagnitudeMedian']<=1.10*float(np.median(n)))
 assert len(m['glyphPairs'])==12;glyph={}
 for g,rows in m['glyphPairs'].items():
  fp=[r[0]for r in rows];bp=[r[1]for r in rows];v={}
  for a in im:
   f,b=at(im[a],fp),at(im[a],bp);v[a]={'faceMinusBandMedian':float(np.median(Y(f)-Y(b))),'face':stat(f),'pairedBand':stat(b)}
  glyph[g]={'pairs':len(rows),**v};ck('glyph'+g+'ContrastPositiveRetain80pct',v['A0']['faceMinusBandMedian']>0 and v['B']['faceMinusBandMedian']>=max(12,.8*v['A0']['faceMinusBandMedian']));ck('glyph'+g+'NoWhiteBlackClipIncrease',all(v['B'][k]['whiteClip']<=v['A0'][k]['whiteClip'] and v['B'][k]['blackClip']<=v['A0'][k]['blackClip']for k in ('face','pairedBand')))
 res['glyphs']=glyph;res['receipts']={a:{'outputSHA':rec[a]['outputSHA'],'receiptSHA':H(O/a/'receipt.json')}for a in rec};res['frozenReferenceSHA']=H(D/'frozen-reference.json');res['inputSHA']=H(exr);res['terminal']='PASS_C3_LOCAL_EXPOSURE_RESPONSE_VISUAL_REVIEW_PENDING' if all(res['checks'].values()) else 'HOLD_C3_EXPOSURE_ONLY';persist();print(res['terminal'],sum(res['checks'].values()),len(res['checks']));assert all(res['checks'].values())
except BaseException as e:res['failure']=repr(e);persist();raise
