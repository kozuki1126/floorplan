"""Independent fixed ROI, raw XML rows, Inkscape glyph bounds and 1400x990 pixel comparator. No screenshot/print certification."""
from pathlib import Path as P
import hashlib,json,subprocess,os,re,sys
import numpy as np
from PIL import Image
from lxml import etree as E
OUT=P('/tmp/atelier-schedule-panel-1319-v2-actual'); STAGE=P('/tmp/atelier-schedule-panel-1319-v2-private')
NS={'s':'http://www.w3.org/2000/svg'}
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
FACTOR=420*96/25.4/1400
R=[938,698,1333,851] # fixed before execution; 2px AA allowance around union y700..848/x940..1330; no title or plan
PINS={'a0':['0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42','e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4','83d5158e6d3548fc90a8c9a6f4a8123fc1fff7d6974a97b9e1b4ce7be0db9212'],'b':['6e08152d646db5d6b184a8ec411ebae32bb7a1c2af08b8ce9c3819616ebfcb9a','b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d','daa11650386f83be0fc093a07e4a0bfc1a93c38b3e0857bd84f3097bc6578c9a']}
PINS['a1']=PINS['a0']
Q=OUT/'raster-receipt.json'; assert not Q.exists()
receipt=json.loads((OUT/'adapter-receipt.json').read_bytes());assert receipt['terminal']=='EXACT_SOURCE_ADAPTER_A0_B_A1_ONLY'
assert H(STAGE/'src/lib/atelierSchedulePanelReferenceV2.ts')==receipt['sourceSHA']=='4ea541760c65d381520868c020864b2950acba891fa36762fe96658896521abb'
cmdprefix=['taskset','-c',re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)]
def run(args,log):
 with log.open('xb') as f:
  cp=subprocess.run(cmdprefix+args,stdout=f,stderr=subprocess.STDOUT)
 assert cp.returncode==0,(args,cp.returncode)
 return log.read_text()
def png(src,dst):
 assert not dst.exists()
 run(['inkscape',str(src),'--export-type=png','--export-filename='+str(dst),'--export-width=1400','--export-height=990'],dst.with_suffix('.log'))
 with Image.open(dst) as im:
  assert im.size==(1400,990)
  return np.array(im.convert('RGBA'))
def parse(p):return E.parse(str(p),E.XMLParser(resolve_entities=False,no_network=True))
def xp(tree,path):return tree.xpath(path,namespaces=NS)
def canon(node):return E.tostring(node,method='c14n',with_comments=True)
def only(t,path):
 a=xp(t,path);assert len(a)==1,(path,len(a));return a[0]
def bbox(p,role):
 # Diagnostic IDs only; full-frame raster continues from original exact source.
 t=parse(p)
 sels={
  'ceiling-title':'//s:g[@id="ceiling-schedule"]/s:text[1]',
  'ceiling-line1':'//s:text[@data-ceiling-schedule-row="C01"]/s:tspan[1]',
  'ceiling-line2':'//s:text[@data-ceiling-schedule-row="C01"]/s:tspan[2]',
  'phase-group':'//s:g[@data-role="phase-legend"]',
  'phase1':'//s:g[@data-role="phase-legend"]/s:text[1]',
  'phase2':'//s:g[@data-role="phase-legend"]/s:text[2]',
  'phase3':'//s:g[@data-role="phase-legend"]/s:text[3]',
  'footer1':'//s:text[@data-role="zone-schedule-scale-footer"]/s:tspan[1]',
  'footer2':'//s:text[@data-role="zone-schedule-scale-footer"]/s:tspan[2]',
 }
 for k,sel in sels.items():
  n=only(t,sel);assert 'id' not in n.attrib;n.set('id','q-'+k)
 d=OUT/(role+'-glyph-query.svg');assert not d.exists();t.write(str(d),encoding='utf-8',xml_declaration=False)
 raw=run(['inkscape',str(d),'--query-all'],OUT/(role+'-glyph-query.log'))
 vals={}
 for l in raw.splitlines():
  if l.startswith('q-'):
   k,*v=l.split(',');assert len(v)==4
   x,y,w,h=[float(q)/FACTOR for q in v]; vals[k[2:]]=[x,y,x+w,y+h]
 assert set(vals)==set(sels),vals
 return vals
def checks(a,b):
 assert a.getroot().attrib['viewBox']==b.getroot().attrib['viewBox']=='0 0 1400 990'
 for path,n in [ ('//s:g[@data-schedule-zone]',7),('//s:text[@data-opening-schedule-row]',4),('//s:text[@data-ceiling-schedule-row]',1),('//s:text[@data-role="title-kallax-anchoring-warning"]',1),('//s:g[@id="vertical-connection-schedule"]',1),('//s:rect[@data-role="title-block"]',1)]:
  x,y=xp(a,path),xp(b,path);assert len(x)==len(y)==n,(path,len(x),len(y));assert [canon(z)for z in x]==[canon(z)for z in y],path
 assert [x.attrib['data-opening-schedule-row'] for x in xp(b,'//s:text[@data-opening-schedule-row]')]==['D01','P01','W01','W02']
 assert b.getroot().get('data-drawing-profile')=='atelier-schedule-panel-reference-v2'
 assert b.getroot().get('data-whole-drawing-admission')=='false'
 assert only(b,'//s:g[@id="architectural-schedules"]').get('data-detail-bottom')=='700'
 assert canon(only(a,'//s:g[@id="architectural-schedules"]/s:rect[1]'))==canon(only(b,'//s:g[@id="architectural-schedules"]/s:rect[1]'))
 card=only(b,'//s:rect[@data-role="private-ceiling-continuation-card"]');assert (card.get('y'),card.get('height'))==('703','69')
 assert only(b,'//s:g[@id="ceiling-schedule"]').get('transform')=='translate(0 4)'
 assert bool(xp(a,'//*[@data-facade-rail-repair="unresolved"]'))==bool(xp(b,'//*[@data-facade-rail-repair="unresolved"]'))
results={}; errors=[]
for arm,pin in PINS.items():
 try:
  native=P('/tmp/atelier-xfx6-native-1317-v1-'+arm+'-cad')
  ordinary=OUT/(arm+'-ordinary.svg');reference=OUT/(arm+'-reference.svg');inverse=OUT/(arm+'-inverse.svg');canonical=OUT/(arm+'-canonical.json')
  assert H(ordinary)==H(inverse)==H(native/'plan.svg')==pin[0] and ordinary.read_bytes()==inverse.read_bytes()
  assert H(canonical)==H(native/'canonical.json')==pin[1]
  assert H(reference)==pin[2]
  a,b=parse(ordinary),parse(reference);checks(a,b)
  # independent pixel gate on actual original/actual candidate; outside fixed mask strictly byte exact
  pa=png(ordinary,OUT/(arm+'-ordinary.png'));pb=png(reference,OUT/(arm+'-reference.png'));pi=png(inverse,OUT/(arm+'-inverse.png'))
  assert np.array_equal(pa,pi),'inverse pixel mismatch'
  delta=np.any(pa!=pb,axis=2);mask=np.zeros(delta.shape,dtype=bool);x0,y0,x1,y1=R;mask[y0:y1,x0:x1]=True
  assert np.count_nonzero(delta[~mask])==0,'outside fixed panel mask pixel change'
  assert not np.any(delta[694:698,955:959]) and not np.any(delta[694:698,1311:1315]),'V1 old corner regression'
  assert np.count_nonzero(delta[mask])>0,'no visible change'
  ga=bbox(ordinary,arm+'-ordinary');gb=bbox(reference,arm+'-reference')
  ceiling=['ceiling-title','ceiling-line1','ceiling-line2'];phase=['phase-group','phase1','phase2','phase3'];footer=['footer1','footer2']
  for shift,keys in ((4,ceiling),(68,phase),(72,footer)):
   for k in keys:assert np.max(np.abs(np.array(ga[k])+[0,shift,0,shift]-gb[k]))<.02,(k,ga[k],gb[k])
  margins={
   'ceilingCardTitleMargin':gb['ceiling-title'][1]-703.5,
   'oldDetailCardToCeilingCard':702.5-700.5,
   'ceilingLineBottomToCard':771.5-max(gb[k][3] for k in ceiling),
   'ceilingGlyphToPhase':gb['phase-group'][1]-gb['ceiling-line2'][3],
   'phaseToFooter':gb['footer1'][1]-gb['phase-group'][3],
   'footerLine1ToLine2':gb['footer2'][1]-gb['footer1'][3],
   'footerBottomToPanel':848-gb['footer2'][3],
   'ceilingSafeRight':1288-max(gb[k][2]for k in ceiling),
   'phaseRightToPanel':1330-gb['phase-group'][2],
   'footerSafeRight':1310-max(gb[k][2]for k in ('footer1','footer2')),
  }
  # Hold with truthful measured values, not post-hoc threshold relaxation.
  assert min(margins.values())>=1.5,('glyph margin HOLD',margins)
  results[arm]={'terminal':'PASS_SCOPED_ACTUAL','outsideChanged':int(np.count_nonzero(delta[~mask])),'insideChanged':int(np.count_nonzero(delta[mask])),'inversePixelExact':True,'inverseSVGExact':True,'glyphsOrdinary':ga,'glyphsReference':gb,'marginsSVG':margins,'minMargin':min(margins.values()),'entranceRailHold':arm=='b'}
 except Exception as e:
  errors.append([arm,type(e).__name__,str(e)]);results[arm]={'terminal':'HOLD','message':repr(e)}
if not errors:
 for kind in ('ordinary','reference','inverse'):
  assert np.array_equal(np.array(Image.open(OUT/('a0-'+kind+'.png'))),np.array(Image.open(OUT/('a1-'+kind+'.png')))),kind
payload={'terminal':'ATELIER_REFERENCE_RASTER_SCOPED_PASS_ONLY' if not errors else 'HOLD','source':receipt['sourceSHA'],'fixedMaskHalfOpen':R,'size':[1400,990],'thresholdGlyphMarginSVG':1.5,'outsideTargetPixelTolerance':0,'results':results,'errors':errors,'adoption':False,'publicExport':False,'physicalAdmission':False,'jisCertification':False}
with Q.open('x') as f:json.dump(payload,f,ensure_ascii=False,indent=2);f.write('\n')
print(payload['terminal'])
sys.exit(bool(errors))
