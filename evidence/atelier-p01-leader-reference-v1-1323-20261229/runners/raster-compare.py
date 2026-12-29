"""Independent P01 route-only actual prereg. Leader-off source is diagnostic only, never product output."""
from pathlib import Path as P
import hashlib,json,subprocess,re,math,sys
import numpy as np
from PIL import Image
from lxml import etree as E
OUT=P('/tmp/atelier-p01-leader-v1-actual');UP=P('/tmp/atelier-zone7-rail-v1-actual')
N={'s':'http://www.w3.org/2000/svg'};H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();FACTOR=420*96/25.4/1400
OLD=[(447,584),(448.3214285714286,745.0000000000001)]
NEW=[(447,584),(447,596),(431,598),(338,633),(226,649),(226,671),(448.3214285714286,745.0000000000001)]
R={'facade1':[368,631,606,645],'facade2':[231,652,744,667],'street':[437,675,536,689],'dimension':[443,607,531,623]}
PANEL=[938,68,1333,851];THRESHOLD=1.5;RADIUS=4.5
Q=OUT/'raster-receipt.json';assert not Q.exists()
receipt=json.loads((OUT/'adapter-receipt.json').read_bytes());assert receipt['terminal']=='EXACT_P01_SOURCE_ADAPTER_A0_B_A1_ONLY'
cmdprefix=['taskset','-c',re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)]
def run(args,log):
 with log.open('xb')as f:cp=subprocess.run(cmdprefix+args,stdout=f,stderr=subprocess.STDOUT)
 assert cp.returncode==0,(args,cp.returncode);return log.read_text()
def png(src,dst):
 assert not dst.exists();run(['inkscape',str(src),'--export-type=png','--export-filename='+str(dst),'--export-width=1400','--export-height=990'],dst.with_suffix('.log'))
 with Image.open(dst)as im:assert im.size==(1400,990);return np.array(im.convert('RGBA'))
def parse(p):return E.parse(str(p),E.XMLParser(resolve_entities=False,no_network=True))
def xp(t,q):return t.xpath(q,namespaces=N)
def one(t,q):
 a=xp(t,q);assert len(a)==1,(q,len(a));return a[0]
def canon(n):return E.tostring(n,method='c14n',with_comments=True)
def roi(im,b):x,y,X,Y=b;return im[y:Y,x:X]
def route_mask():
 yy,xx=np.indices((990,1400),dtype=float);xx+=.5;yy+=.5;m=np.zeros(xx.shape,dtype=bool)
 for route in (OLD,NEW):
  for (x,y),(X,Y)in zip(route,route[1:]):
   vx,vy=X-x,Y-y;t=np.clip(((xx-x)*vx+(yy-y)*vy)/(vx*vx+vy*vy),0,1)
   m|=((xx-x-t*vx)**2+(yy-y-t*vy)**2)<=RADIUS**2
 return m
MASK=route_mask()
def pd(p,a,b):
 v=[b[i]-a[i]for i in(0,1)];t=max(0,min(1,sum((p[i]-a[i])*v[i]for i in(0,1))/sum(x*x for x in v)));return math.hypot(*(p[i]-a[i]-t*v[i]for i in(0,1)))
def rd(p,r):return math.hypot(max(r[0]-p[0],p[0]-r[2],0),max(r[1]-p[1],p[1]-r[3],0))
def sd(a,b,r):
 lo,hi=0,1
 for i in (0,1):
  v=b[i]-a[i]
  if v==0:
   if not r[i]<=a[i]<=r[i+2]:lo=2
  else:
   t,u=sorted(((r[i]-a[i])/v,(r[i+2]-a[i])/v));lo=max(lo,t);hi=min(hi,u)
 if lo<=hi:return 0
 return min(rd(a,r),rd(b,r),*(pd((x,y),a,b)for x in (r[0],r[2])for y in(r[1],r[3])))
def bbox(p,role):
 t=parse(p);sels={'facade1':'//s:text[@data-role="facade-design-label"]','facade2':'//s:text[@data-role="facade-material-signage-schedule"]','street':'//s:text[@data-role="street-label"]','dimension':'//s:text[@data-role="frontage-dimension"]','dimension-knockout':'//*[@data-role="frontage-dimension-knockout"]','W01':'//*[@data-opening-tag="W01"]','W02':'//*[@data-opening-tag="W02"]','P01':'//*[@data-opening-tag="P01"]','P01-leader':'//*[@data-opening-tag-leader="P01"]','W01-leader':'//*[@data-opening-tag-leader="W01"]','W02-leader':'//*[@data-opening-tag-leader="W02"]'}
 for k,q in sels.items():n=one(t,q);assert 'id' not in n.attrib;n.set('id','q-'+k)
 path=OUT/(role+'-glyph-query.svg');assert not path.exists();t.write(str(path),encoding='utf-8')
 raw=run(['inkscape',str(path),'--query-all'],OUT/(role+'-glyph-query.log'));o={}
 for l in raw.splitlines():
  if l.startswith('q-'):
   k,*v=l.split(',');x,y,w,h=[float(q)/FACTOR for q in v];o[k[2:]]=[x,y,x+w,y+h]
 assert set(o)==set(sels);return o
def srcchecks(a,b):
 for q in ['//s:g[@id="zone-schedule"]','//s:g[@data-role="overall-dimensions"]','//s:text[@data-role="facade-design-label"]','//*[@data-role="facade-material-signage-schedule"]','//s:text[@data-role="street-label"]','//s:text[@data-role="frontage-dimension"]','//s:text[@data-role="depth-dimension"]','//s:text[@data-role="title-kallax-anchoring-warning"]','//*[@data-opening-tag-leader and @data-opening-tag-leader!="P01"]','//*[@data-opening-tag]','//*[@data-fixture-id]','//s:g[@id="architectural-schedules"]','//*[@data-zone-label="7"]','//*[@data-zone-leader="7"]']:
  x,y=xp(a,q),xp(b,q);assert len(x)==len(y)>0 and [canon(k)for k in x]==[canon(k)for k in y],q
 l=one(b,'//*[@data-opening-tag-leader="P01"]')
 assert l.get('d')=='M 447 584 L 447 596 L 431 598 L 338 633 L 226 649 L 226 671 L 448.3214285714286 745.0000000000001'
 assert l.get('stroke-width')=='1.25'
 k=one(b,'//*[@data-role="opening-tag-leader-knockout" and @d="'+l.get('d')+'"]');assert k.get('stroke-width')=='5'
results={};errors=[];images={}
for arm in ('a0','b','a1'):
 try:
  src=OUT/(arm+'-upstream.svg');ref=OUT/(arm+'-reference.svg');inv=OUT/(arm+'-inverse.svg');can=OUT/(arm+'-canonical.json');control=OUT/(arm+'-diagnostic-leader-off-control.svg')
  rr=receipt['arms'][arm];assert H(src)==H(inv)==H(UP/(arm+'-reference.svg'))==rr['sourceZone7RailSHA256'] and src.read_bytes()==inv.read_bytes()
  assert H(can)==H(UP/(arm+'-canonical.json'))==rr['sourceCanonicalSHA256'];assert H(ref)==rr['outputSHA256'];assert H(control)==rr['diagnosticLeaderOffControlSHA256'] and rr['controlNotProductOutput']
  a,b,c=parse(src),parse(ref),parse(control);srcchecks(a,b);assert not xp(c,'//*[@data-opening-tag-leader="P01"]')
  old=one(a,'//*[@data-opening-tag-leader="P01"]');block=old.getprevious();assert block.get('data-role')=='opening-tag-leader-knockout';s=src.read_text();paths=[l for l in s.splitlines(keepends=True)if old.get('d')in l];assert len(paths)==2 and s.replace(''.join(paths),'')==control.read_text()
  pa=png(src,OUT/(arm+'-upstream.png'));pb=png(ref,OUT/(arm+'-reference.png'));pi=png(inv,OUT/(arm+'-inverse.png'));pc=png(control,OUT/(arm+'-diagnostic-leader-off-control.png'))
  with Image.open(UP/(arm+'-reference.png'))as h:assert np.array_equal(pa,np.array(h.convert('RGBA'))),'historical upstream decoded HOLD'
  assert np.array_equal(pa,pi)
  delta=np.any(pa!=pb,axis=2);assert np.count_nonzero(delta[~MASK])==0,'outside fixed stroke-distance mask changed'
  assert int(delta[MASK].sum())>0 and np.array_equal(roi(pa,PANEL),roi(pb,PANEL))
  controlDelta=np.any(pa!=pc,axis=2);assert not np.any(controlDelta[~MASK])
  restored={k:int(np.count_nonzero(np.any(roi(pa,box)!=roi(pc,box),axis=2)))for k,box in R.items()}
  for k,box in R.items():assert np.array_equal(roi(pb,box),roi(pc,box)),('glyph failed unoccluded diagnostic control',k)
  assert restored['facade1']>0 and restored['facade2']>0 and restored['street']>0
  routeSignal=[]
  for (x,y),(X,Y)in zip(NEW,NEW[1:]):
   px=int((x+X)/2);py=int((y+Y)/2);v=int(np.count_nonzero(np.any(pb[py-2:py+3,px-2:px+3]!=pc[py-2:py+3,px-2:px+3],axis=2)));assert v>0,'route segment not visible at fixed midpoint';routeSignal.append(v)
  ga=bbox(src,arm+'-upstream');gb=bbox(ref,arm+'-reference')
  for k in ga:
   if k!='P01-leader':assert np.max(np.abs(np.array(ga[k])-gb[k]))<.02,(k,ga[k],gb[k])
  margins={k:min(sd(a,b,gb[k])for a,b in zip(NEW,NEW[1:]))-2.5 for k in ('facade1','facade2','street','dimension','dimension-knockout','W01','W02','W01-leader','W02-leader')}
  assert min(margins.values())>=THRESHOLD,('glyph/tag clearance HOLD',margins)
  results[arm]={'terminal':'PASS_SCOPED_ACTUAL','outsideChanged':0,'insideChanged':int(delta[MASK].sum()),'oldOccludedGlyphPixels':restored,'allUnoccludedGlyphROIsExact':True,'routeMidpointSignalCounts':routeSignal,'minMarginSVG':min(margins.values()),'marginsSVG':margins,'historicalDecodedExact':True,'inverseRawAndPixelExact':True,'sourceGeometryLabelsPanelExact':True};images[arm]=pb
 except Exception as e:errors.append([arm,type(e).__name__,str(e)]);results[arm]={'terminal':'HOLD','message':repr(e)}
if not errors:assert np.array_equal(images['a0'],images['a1'])
out={'terminal':'ATELIER_P01_LEADER_SCOPED_ACTUAL_PASS_ONLY'if not errors else'HOLD','source':receipt['sourceSHA'],'fixedStrokeDistanceMaskRadiusSVG':RADIUS,'oldRoute':OLD,'newRoute':NEW,'maskPixels':int(MASK.sum()),'fixedGlyphROIsHalfOpen':R,'minMarginSVGThreshold':THRESHOLD,'outsideChangedTolerance':0,'diagnosticLeaderOffControlNotProductOutput':True,'results':results,'errors':errors,'wholeVisualHold':True,'longLeaderVisualHold':True,'mixedLanguageCodesHold':True,'adoption':False,'publicExport':False,'physicalAdmission':False,'jisCertification':False}
with Q.open('x')as f:json.dump(out,f,indent=2);f.write('\n')
print(out['terminal']);sys.exit(bool(errors))
