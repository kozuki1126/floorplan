"""Independent actual zone7 annotation scope only. No ROI widening or threshold relaxation."""
from pathlib import Path as P
import hashlib,json,subprocess,os,re,sys,math
import numpy as np
from PIL import Image
from lxml import etree as E
OUT=P('/tmp/atelier-zone7-rail-v1-actual');UP=P('/tmp/atelier-schedule-panel-1319-v2-actual');STAGE=P('/tmp/atelier-zone7-rail-v1-private')
NS={'s':'http://www.w3.org/2000/svg'};H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();FACTOR=420*96/25.4/1400
MASK=[[419,505,555,540],[482,534,492,644],[413,637,554,672]]
FACADE=[228,630,746,669];DIMENSION=[438,605,535,625];PANEL=[938,68,1333,851];THRESHOLD=1.5
Q=OUT/'raster-receipt.json';assert not Q.exists()
receipt=json.loads((OUT/'adapter-receipt.json').read_bytes());assert receipt['terminal']=='EXACT_ZONE7_SOURCE_ADAPTER_A0_B_A1_ONLY'
assert H(STAGE/'src/lib/atelierZone7RailReferenceV1.ts')==receipt['sourceSHA']=='0ca2a0816249cf1d75a653a5b58dbddac9daf9f58f89b4c4856106aa77b4db9c'
cmdprefix=['taskset','-c',re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)]
def run(args,log):
 with log.open('xb')as f:cp=subprocess.run(cmdprefix+args,stdout=f,stderr=subprocess.STDOUT)
 assert cp.returncode==0,(args,cp.returncode)
 return log.read_text()
def png(src,dst):
 assert not dst.exists();run(['inkscape',str(src),'--export-type=png','--export-filename='+str(dst),'--export-width=1400','--export-height=990'],dst.with_suffix('.log'))
 with Image.open(dst)as im:assert im.size==(1400,990);return np.array(im.convert('RGBA'))
def parse(p):return E.parse(str(p),E.XMLParser(resolve_entities=False,no_network=True))
def xp(t,q):return t.xpath(q,namespaces=NS)
def one(t,q):
 a=xp(t,q);assert len(a)==1,(q,len(a));return a[0]
def canon(n):return E.tostring(n,method='c14n',with_comments=True)
def bbox(p,role):
 t=parse(p);sels={'zone7-card':'//*[@data-zone-label="7"]/s:rect','zone7-text':'//*[@data-zone-label="7"]/s:text','zone7-leader':'//*[@data-zone-leader="7"]','facade1':'//s:text[@data-role="facade-design-label"]','facade2':'//s:text[@data-role="facade-material-signage-schedule"]','street':'//s:text[@data-role="street-label"]','width':'//s:text[@data-role="frontage-dimension"]','open':'//s:text[normalize-space(.)="OPEN"]','zone4-card':'//*[@data-zone-label="4"]/s:rect','zone5-card':'//*[@data-zone-label="5"]/s:rect'}
 for k,q in sels.items():n=one(t,q);assert 'id' not in n.attrib;n.set('id','q-'+k)
 for z in xp(t,'//*[@data-fixture-id and local-name()="polygon"]'):assert 'id' not in z.attrib;z.set('id','q-fixture-'+z.get('data-fixture-id'))
 path=OUT/(role+'-glyph-query.svg');assert not path.exists();t.write(str(path),encoding='utf-8')
 raw=run(['inkscape',str(path),'--query-all'],OUT/(role+'-glyph-query.log'));o={}
 for l in raw.splitlines():
  if l.startswith('q-'):
   k,*v=l.split(',');x,y,w,h=[float(q)/FACTOR for q in v];o[k[2:]]=[x,y,x+w,y+h]
 assert all(k in o for k in sels);return o
def dist(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def roi(im,box):x,y,X,Y=box;return im[y:Y,x:X]
def srcchecks(a,b,arm,c):
 # Every non-target authoritative drawing block preserved, including full V2 right panel,
 # actual dimensions, facade texts, original P01 leader, and title safety.
 for q in ['//s:g[@id="zone-schedule"]','//s:g[@data-role="overall-dimensions"]','//s:text[@data-role="facade-design-label"]','//*[@data-role="facade-material-signage-schedule"]','//s:text[@data-role="street-label"]','//s:text[@data-role="frontage-dimension"]','//s:text[@data-role="depth-dimension"]','//s:text[@data-role="title-kallax-anchoring-warning"]','//*[@data-opening-tag-leader]','//*[@data-opening-tag]','//*[@data-fixture-id]','//s:g[@id="architectural-schedules"]','//*[@data-role="private-ceiling-continuation-card"]']:
  x,y=xp(a,q),xp(b,q);assert len(x)==len(y)>0 and [canon(k)for k in x]==[canon(k)for k in y],q
 for q in ['//*[@data-zone-label and @data-zone-label!="7"]','//*[@data-zone-leader and @data-zone-leader!="7"]']:
  assert [canon(k)for k in xp(a,q)]==[canon(k)for k in xp(b,q)]
 r=one(b,'//*[@data-zone-label="7"]/s:rect');t=one(b,'//*[@data-zone-label="7"]/s:text');old=one(a,'//*[@data-zone-label="7"]/s:text')
 assert t.text==old.text and t.get('font-size')==old.get('font-size')=='14'
 leader=one(b,'//*[@data-zone-leader="7"]');oldleader=one(a,'//*[@data-zone-leader="7"]')
 for k in ('data-anchor-world-x','data-anchor-world-y','data-anchor-screen-x','data-anchor-screen-y'):assert leader.get(k)==oldleader.get(k)
 if arm=='b':
  assert [r.get(k)for k in ('x','y','width','height')]==['422','507','130','30']
  assert leader.get('d')=='M 487 548 L 487 537' and leader.get('data-route-length')=='11.00'
  zone=next(z for z in c['zones']if z['id']=='zone-fiction-atelier-7')
  assert zone['x']<=4.2<=zone['x']+zone['width'] and zone['y']<=9.39<=9.72<=zone['y']+zone['depth']
 else:
  assert canon(one(a,'//*[@data-zone-label="7"]'))==canon(one(b,'//*[@data-zone-label="7"]')) and canon(oldleader)==canon(leader)
results={};errors=[];images={}
for arm in ('a0','b','a1'):
 try:
  src=OUT/(arm+'-upstream.svg');ref=OUT/(arm+'-reference.svg');inv=OUT/(arm+'-inverse.svg');can=OUT/(arm+'-canonical.json')
  rr=receipt['arms'][arm];assert H(src)==H(inv)==H(UP/(arm+'-reference.svg'))==rr['sourceSchedulePanelSHA256'] and src.read_bytes()==inv.read_bytes()
  assert H(can)==H(UP/(arm+'-canonical.json'))==rr['sourceCanonicalSHA256'];assert H(ref)==rr['outputSHA256']
  a,b=parse(src),parse(ref);srcchecks(a,b,arm,json.loads(can.read_bytes()))
  pa=png(src,OUT/(arm+'-upstream.png'));pb=png(ref,OUT/(arm+'-reference.png'));pi=png(inv,OUT/(arm+'-inverse.png'))
  with Image.open(UP/(arm+'-reference.png'))as historical:assert np.array_equal(pa,np.array(historical.convert('RGBA'))),'historical V2 baseline decoded difference HOLD'
  assert np.array_equal(pa,pi),'inverse pixel mismatch'
  delta=np.any(pa!=pb,axis=2);mask=np.zeros(delta.shape,dtype=bool)
  for x,y,X,Y in MASK:mask[y:Y,x:X]=True
  assert np.count_nonzero(delta[~mask])==0,'outside fixed mask changed'
  assert np.array_equal(roi(pa,PANEL),roi(pb,PANEL)),'V2 panel pixel change'
  inside=int(delta[mask].sum());assert (inside>0)==(arm=='b')
  if arm=='b':
   assert 'a0' in images
   assert np.array_equal(roi(pb,FACADE),roi(images['a0'],FACADE)),'B facade two-line pixels failed exact A0 control recovery (existing P01 crossing not solved)'
   assert np.array_equal(roi(pb,DIMENSION),roi(images['a0'],DIMENSION)),'B frontage dimension pixels failed A0 exact control'
   ga=bbox(src,'b-upstream');gb=bbox(ref,'b-reference')
   for k in ga:
    if k not in ('zone7-card','zone7-text','zone7-leader'):assert np.max(np.abs(np.array(ga[k])-gb[k]))<.02,(k,ga[k],gb[k])
   card=gb['zone7-card'];glyph=gb['zone7-text'];assert np.max(np.abs(np.array(card)-[421.4,506.4,552.6,537.6]))<.02
   fixtureMargins={k:dist(card,v)for k,v in gb.items()if k.startswith('fixture-')};assert len(fixtureMargins)==19
   margins={'fixtureMinimum':min(fixtureMargins.values()),'cardToZone4':dist(card,gb['zone4-card']),'cardToZone5':dist(card,gb['zone5-card']),'cardToFacade1':dist(card,gb['facade1']),'cardToFacade2':dist(card,gb['facade2']),'cardToOpen':dist(card,gb['open']),'leaderAnchorDotToOpen':gb['open'][1]-551.2,'glyphLeft':glyph[0]-(422+.6),'glyphRight':(552-.6)-glyph[2],'glyphTop':glyph[1]-(507+.6),'glyphBottom':(537-.6)-glyph[3]}
   assert min(margins.values())>=THRESHOLD,('glyph/fixture clearance HOLD',margins)
   extra={'fixtureMarginsSVG':fixtureMargins,'glyphsUpstream':ga,'glyphsReference':gb,'marginsSVG':margins,'minMarginSVG':min(margins.values()),'facadeRoiExactA0':True,'dimensionRoiExactA0':True}
  else:extra={'baselineWholeFrameExact':True}
  images[arm]=pb
  results[arm]={'terminal':'PASS_SCOPED_ACTUAL','outsideChanged':0,'insideChanged':inside,'inverseRawAndPixelExact':True,'historicalV2DecodedExact':True,'sourceGeometryAndPanelExact':True,'p01CrossingHold':True,**extra}
 except Exception as e:
  errors.append([arm,type(e).__name__,str(e)]);results[arm]={'terminal':'HOLD','message':repr(e)}
if not errors:assert np.array_equal(images['a0'],images['a1'])
out={'terminal':'ATELIER_ZONE7_RAIL_SCOPED_ACTUAL_PASS_ONLY'if not errors else'HOLD','source':receipt['sourceSHA'],'fixedMaskUnionHalfOpen':MASK,'fixedFacadeRecoveryRoiHalfOpen':FACADE,'fixedDimensionRoiHalfOpen':DIMENSION,'minMarginSVGThreshold':THRESHOLD,'outsideChangedTolerance':0,'results':results,'errors':errors,'wholeVisualHold':True,'p01LeaderCrossingHold':True,'mixedLanguageCodesHold':True,'adoption':False,'publicExport':False,'physicalAdmission':False,'jisCertification':False}
with Q.open('x')as f:json.dump(out,f,ensure_ascii=False,indent=2);f.write('\n')
print(out['terminal']);sys.exit(bool(errors))
