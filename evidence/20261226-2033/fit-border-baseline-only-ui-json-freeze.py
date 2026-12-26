"""Independent baseline-only raster repeatability envelope. No candidate access.
Fixed source/viewport/element and physical arc criterion must be satisfied BEFORE
admitting a bounded observed-only color envelope. Every old strict HOLD remains.
"""
import argparse,hashlib,json,math,sys,re
from pathlib import Path
from PIL import Image,ImageChops

P=argparse.ArgumentParser()
P.add_argument('--pin',type=Path,required=True)
P.add_argument('--runs',type=Path,nargs=5,required=True)
P.add_argument('--out',type=Path,required=True)
A=P.parse_args()
assert not A.out.exists()
SHA=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
PIN=json.loads(A.pin.read_text())
CAP=3
UNION_CAP=100
CASE='mpr-1281'
EXPECTED_LANES=['CAL1','CAL2','CAL3','CAL4','CAL5']
result={'scope':'Five independent same adopted baseline only; no candidate access. First initial full-viewport image only. Same semantics, geometry, AX, source, actual openings, JSON before/after ONLY (other 6 ordinary outputs unrun; not adoption-certified), Fit/Crosshair measured physical state. Predeclared max encoded channel pairwise3, union<=100, observed pixels only rounded corner AA boundary, glyph+1px excluded. If all five exact, envelope exact. Prior strict HOLD not reclassified.','version':1,'capChannel':CAP,'capUnion':UNION_CAP,'pinSHA256':SHA(A.pin),'ordinaryOutputsScope':'UI_JSON_ONLY','checks':{},'pass':False}
def ck(k,v):
 result['checks'][k]=bool(v)
def exact_or_stop():
 if not all(result['checks'].values()):
  raise ValueError('Failed calibration witness')
def vrect(box):
 x,y,w,h,r,b=box
 return x,y,r,b

try:
 ck('baseline-only-pin-fields',set(PIN)=={'base','baseBuild','baselineFiles','oracleSHA256'})
 exact_or_stop()
 roots=[x.resolve()for x in A.runs]
 ck('five-distinct-roots',len(set(roots))==5)
 reports=[json.loads((d/'receipt.json').read_text())for d in roots]
 result['receiptSHA256']=[SHA(d/'receipt.json')for d in roots]
 ck('explicit-ui-json-only-separate-scope',all(r['ordinaryOutputsScope']=='UI_JSON_ONLY'for r in reports))
 ck('five-baseline-only-lanes',[r['lane']for r in reports]==EXPECTED_LANES and all(r['pass']and r['sourceExactAfter']and r['widths']==[1281]and r['case']=='mpr'and r['build']==PIN['baseBuild']and r['pinSHA256']==result['pinSHA256']and r['oracleSHA256']==PIN['oracleSHA256']for r in reports))
 ck('independent-driver-browser-processes',len({r['driverPID']for r in reports})==len({r['browserPID']for r in reports})==5)
 ck('same-source-runner-input-clock-browser',all(all(r[k]==reports[0][k]for k in ('runnerSHA256','inputSHA256','clock','chromiumVersion','chromiumSHA256'))for r in reports))
 rows=[r['runs'][CASE]for r in reports]
 ck('all-local-checks-and-no-errors',all(all(r['checks'].values())and not r['errors']for r in rows))
 # Compare only semantic/geometry fields; raw screenshot timestamps/process
 # IDs differ by design and are retained, never used for pixel allowances.
 for key in ('metrics','locations','clearFocusObservations','fitPose','fitObservations','downloads','checks'):
  ck('baseline-'+key+'-exact',all(r[key]==rows[0][key]for r in rows))
 # JSON before + after ONLY, exact bytes across all acquisitions.
 expected=['before.json','after.json']
 ck('raw-two-json-files-only-exact-roster',sorted(rows[0]['downloads'])==sorted(expected))
 for name in expected:
  files=[d/CASE/name for d in roots]
  ck('raw-'+name+'-all-exact',all(f.is_file()and SHA(f)==r['downloads'][name]['sha256']and f.stat().st_size==r['downloads'][name]['bytes']for f,r in zip(files,rows))and len({f.read_bytes()for f in files})==1)
 witnesses=[r['fitBorderCalibration']for r in rows]
 pre=witnesses[0]['pre']
 ck('same-physical-witness-pre-post-all5',all(w['pre']==w['post']==pre for w in witnesses))
 ck('actual-viewport-fixed',pre['view']['inner']==[1281,900]and pre['view']['dpr']==1 and pre['view']['scroll']==[0,0] and pre['view']['visualViewport']==[0,0,1281,900,1]and pre['view']['fontStatus']=='loaded')
 ck('neutral-idle-no-hover-active-focus',pre['pointer']['trusted']and pre['pointer']['pointerType']=='mouse'and [pre['pointer']['x'],pre['pointer']['y']]==[1,1]and pre['pointer']['buttons']==0 and not any(pre['state'][k]for k in ('hover','active','focus','focusVisible','disabled')) and pre['state']['pressed']is None)
 ck('source-fit-tool-identical',pre['identity']['tag']=='BUTTON' and pre['identity']['name']=='図面全体を表示' and pre['identity']['klass']=='icon-tool'and pre['text'].strip()==''and pre['box'][2:4]==[30,30]and 'Crosshair' not in pre['text'])
 style=pre['style']
 border=[style[k]for k in ('borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth')]
 radii=[style[k]for k in ('borderTopLeftRadius','borderTopRightRadius','borderBottomRightRadius','borderBottomLeftRadius')]
 ck('source-border-exact-1px-7px-solid',border==['1px']*4 and radii==['7px']*4 and all(style[k]=='solid'for k in ('borderTopStyle','borderRightStyle','borderBottomStyle','borderLeftStyle')))
 ck('plain-no-transform-filter-opacity-outline-shadow',style['transform']=='none'and style['filter']=='none'and style['opacity']=='1'and style['visibility']=='visible'and style['boxShadow']=='none'and style['outlineStyle']=='none'and all(n['transform']=='none'and n['filter']=='none'and n['opacity']=='1'for n in pre['ancestors']))
 exact_or_stop()
 # Physically predicted boundary set: actual measured CSS box at DPR1.
 # A pixel square can occur in the mask if it crosses an outer or inner
 # quarter-circle edge of this single rounded border. No generic ROI, no
 # tolerance around every edge, no observed-difference-derived geometry.
 x0,y0,x1,y1=vrect(pre['box'])
 gx0,gy0,gx1,gy1=vrect(pre['glyph']['box'])
 gx0-=1;gy0-=1;gx1+=1;gy1+=1
 def intersects_curve(px,py,cx,cy,rad,sx,sy):
  # Clip pixel square to corresponding quarter-plane before computing
  # exact min/max distances (analytic; no raster result used).
  l,t,r,b=px,py,px+1,py+1
  if sx<0:r=min(r,cx)
  else:l=max(l,cx)
  if sy<0:b=min(b,cy)
  else:t=max(t,cy)
  if l>=r or t>=b:return False
  dx=max(l-cx,0,cx-r);dy=max(t-cy,0,cy-b)
  mn=math.hypot(dx,dy)
  mx=max(math.hypot(xx-cx,yy-cy)for xx in (l,r)for yy in (t,b))
  return mn<=rad<=mx and mn<mx
 def overlaps_glyph(px,py):
  return px<gx1 and px+1>gx0 and py<gy1 and py+1>gy0
 corners=[(x0+7,y0+7,-1,-1),(x1-7,y0+7,1,-1),(x1-7,y1-7,1,1),(x0+7,y1-7,-1,1)]
 mask=set()
 for py in range(max(0,math.floor(y0)-1),min(900,math.ceil(y1)+1)):
  for px in range(max(0,math.floor(x0)-1),min(1281,math.ceil(x1)+1)):
   if overlaps_glyph(px,py):continue
   if any(intersects_curve(px,py,cx,cy,r,sx,sy)for cx,cy,sx,sy in corners for r in (6,7)):mask.add((px,py))
 # Mask and hard caps are fixed solely from pre-image DOM geometry.
 mask_order=sorted(mask)
 result['physicalMask']={'definition':'DPR1 pixel square analytically intersects exactly one radius7 outer or radius6 inner quarter-circle from measured 30px box; glyph measured bounding box expanded1px strictly excluded','box':pre['box'],'glyphBox':pre['glyph']['box'],'coordinates':mask_order,'sha256':hashlib.sha256(json.dumps(mask_order,separators=(',',':')).encode()).hexdigest()}
 result['physicalWitness']=pre
 paths=[d/CASE/'validation-default.png'for d in roots]
 ck('all-original-images-hash-match',all(SHA(f)==w['screenSHA256']==r['screens']['validation-default']for f,w,r in zip(paths,witnesses,rows)))
 ims=[Image.open(f).convert('RGB')for f in paths]
 ck('full-viewport-size-exact',all(im.size==(1281,900)for im in ims))
 # Explicit flat-color witnesses, from untransformed integer CSS edges.
 # Rounded arc samples must be within channel extrema of a known stable
 # straight border and stable resolved background (including toolbar backdrop).
 ck('integer-origin-border-box-for-flat-samples',all(v==int(v)for v in (x0,y0,x1,y1)))
 exact_or_stop()
 x0,y0,x1,y1=map(int,(x0,y0,x1,y1));cx=(x0+x1)//2;cy=(y0+y1)//2
 bp=[(cx,y0),(cx,y1-1),(x0,cy),(x1-1,cy)]
 gp=[(cx,y0+2),(cx,y1-3),(x0+2,cy),(x1-3,cy),(cx,y0-1),(cx,y1),(x0-1,cy),(x1,cy)]
 borderRGB=tuple(map(int,re.fullmatch(r'rgb\((\d+), (\d+), (\d+)\)',style['borderTopColor']).groups()))
 flat=[[im.getpixel(p)for p in bp+gp]for im in ims];bgRGB=flat[0][len(bp)]
 ck('all5-straight-border-and-background-flat-exact',all(f==[borderRGB]*len(bp)+[bgRGB]*len(gp)for f in flat)and borderRGB!=bgRGB)
 result['flatColorWitness']={'borderPoints':bp,'backgroundPoints':gp,'borderRGB':borderRGB,'backgroundRGB':bgRGB,'allObserved':flat}
 exact_or_stop()
 lo=ims[0].copy();hi=ims[0].copy()
 for im in ims[1:]:
  lo=ImageChops.darker(lo,im);hi=ImageChops.lighter(hi,im)
 diff=ImageChops.difference(hi,lo)
 bbox=diff.getbbox();observed=[];outside=[];maxdelta=0
 if bbox:
  for y in range(bbox[1],bbox[3]):
   for x in range(bbox[0],bbox[2]):
    dl=diff.getpixel((x,y))
    if not any(dl):continue
    maxdelta=max(maxdelta,*dl)
    lo3=lo.getpixel((x,y));hi3=hi.getpixel((x,y))
    if (x,y) not in mask:outside.append([x,y])
    observed.append({'x':x,'y':y,'minRGB':list(lo3),'maxRGB':list(hi3)})
 ck('union-within-predeclared-maximum100',len(observed)<=UNION_CAP)
 ck('all10-pairwise-encoded-channel-deltas-max3',maxdelta<=CAP)
 ck('only-predeclared-physical-arc-boundary-no-glyph-text-or-other-region',not outside)
 ck('arc-colors-within-actual-border-background-channel-range',all(min(borderRGB[i],bgRGB[i])<=p['minRGB'][i]<=p['maxRGB'][i]<=max(borderRGB[i],bgRGB[i]) for p in observed for i in range(3)))
 result['observed']={'unionCount':len(observed),'bbox':bbox,'maxPairwiseChannelDelta':maxdelta,'outsideMaskCount':len(outside),'outsideMaskCoordinates':outside,'pixels':observed,'screenSHA256':[SHA(f)for f in paths]}
 exact_or_stop()
 result['frozen']={'mode':'EXACT'if not observed else'OBSERVED_BORDER_ONLY','referenceName':'CAL1/mpr-1281/validation-default.png','referenceSHA256':SHA(paths[0]),'pixels':observed,'strictOutsideEveryObservedPixel':True,'maxAllowedChannelDelta':CAP,'maxAllowedUnion':UNION_CAP,'sourceBuild':PIN['baseBuild'],'runnerSHA256':reports[0]['runnerSHA256'],'chromiumSHA256':reports[0]['chromiumSHA256'],'chromiumVersion':reports[0]['chromiumVersion'],'inputSHA256':reports[0]['inputSHA256'],'oracleSHA256':PIN['oracleSHA256'],'ordinaryOutputsScope':'UI_JSON_ONLY','scopeOnly':'1281 MPR initial snapshot, measured same Fit button physical conditions; not reusable across new source/view/browser/width or unrelated widget; B not opened. This UI/JSON-only envelope cannot satisfy full-7 adoption. Freeze immutable before any candidate trial.'}
 result['pass']=True
except Exception as e:
 result['fatal']=str(e)
 result['pass']=False
A.out.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
print('CALIBRATION PASS'if result['pass']else'CALIBRATION HOLD',sum(result['checks'].values()),'/',len(result['checks']),result.get('fatal',''))
sys.exit(0 if result['pass']else 1)
