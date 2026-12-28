"""Independent XML/CAD comparison for exact current A0/B/A1; no source or physical admission."""
from pathlib import Path
import hashlib,json,math,re,sys,xml.etree.ElementTree as ET
H=lambda b:hashlib.sha256(b).hexdigest()
def tag(e):return e.tag.split('}')[-1]
def root(p):return ET.parse(p).getroot()
def xml(e):return ET.tostring(e,encoding='unicode')
def boxes(r,role,prefix):
 out={}
 for e in r.iter():
  if e.attrib.get('data-role')!=role:continue
  k=e.attrib['data-opening-tag']if role=='opening-tag'else e.attrib['data-ceiling-annotation'];assert k not in out
  out[k]=[float(e.attrib[prefix+n])for n in ['x','y','width','height']]
 return out
def area(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def lengths(r):
 out={}
 for e in r.iter():
  if e.attrib.get('data-role')=='opening-tag-leader':
   k=e.attrib['data-opening-tag-leader'];assert k not in out
   m=re.fullmatch(r'M ([^ ]+) ([^ ]+) L ([^ ]+) ([^ ]+)',e.attrib['d']);assert m
   x,y,u,v=map(float,m.groups());out[k]=math.hypot(x-u,y-v)
 return out
def non_annotations(r):
 # Explicit opening-tag groups and zone annotation dependency only. Zone leader
 # endpoint circles accepted only adjacent to the matching zone leader and style.
 clean=[]
 children=list(r)
 for i,e in enumerate(children):
  if e.attrib.get('id')in ('opening-tag-leaders','opening-tags'):continue
  if 'data-zone-label'in e.attrib or e.attrib.get('data-role')in ('zone-leader','zone-leader-knockout'):continue
  if tag(e)=='circle'and i and children[i-1].attrib.get('data-role')=='zone-leader':
   assert e.attrib.get('r')=='2.6'and e.attrib.get('fill')=='#52675f'and e.attrib.get('stroke')=='#fffef9'
   continue
  clean.append(xml(e))
 return clean
def ids(r,attr):return sorted(e.attrib[attr]for e in r.iter()if attr in e.attrib)
A0,B,A1=map(Path,sys.argv[1:4])
manifest=[]
for p,arm,inv in [(A0,'A0',[1301,'3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c']),(B,'B',[1302,'45e16d56b052aaf9b4bbd5137ea749cd3a3b06252a616117064441c1a605ad1c']),(A1,'A1',[1301,'3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c'])]:
 receipt=json.loads((p/'receipt.json').read_bytes());assert receipt['terminal']=='SOURCE_ONLY_OPENING_TAG_ARTIFACTS_WRITTEN'and receipt['arm']==arm and receipt['source']==inv
 assert not receipt['physicalAdmission']and not receipt['renderer']and not receipt['browser']
 for c in receipt['cases']:
  for n,v in c['files'].items():
   b=(p/c['id']/n).read_bytes();assert len(b)==v['bytes']and H(b)==v['sha256']
for case in ['fos6','wallpair','ordinary']:
 a,b,c=[p/case for p in [A0,B,A1]]
 for n in ['plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json']:
  old=(a/n).read_bytes();new=(b/n).read_bytes();assert old==(c/n).read_bytes()
  if n!='plan.svg'or case=='ordinary':assert old==new,(case,n)
 ra,rb=root(a/'plan.svg'),root(b/'plan.svg')
 if case=='ordinary':
  assert not ids(rb,'data-tag-recovery');manifest.append({'case':case,'allFiveByteExact':True});continue
 assert ra.attrib==rb.attrib and non_annotations(ra)==non_annotations(rb),(case,'non-target XML HOLD')
 for attr in ['data-opening-id','data-opening-mark','data-opening-schedule-row','data-ceiling-schedule-row','data-zone-label']:
  assert ids(ra,attr)==ids(rb,attr),(case,attr)
 old=boxes(ra,'opening-tag','data-tag-screen-')
 new=boxes(rb,'opening-tag','data-tag-screen-')
 notes=boxes(rb,'ceiling-callout','data-callout-screen-')
 assert len(old)==len(new)==5 and set(old)==set(new)=={'D01','D02','W01','W02','D03'} and len(notes)==1
 assert len({tuple(x)for x in old.values()})==1,(case,'actual old duplicate not reproduced')
 assert len({tuple(x)for x in new.values()})==5
 # Two-decimal screen metadata; 0.25 square SVG units is the declared rounding envelope.
 for i,(k,u) in enumerate(new.items()):
  for v in list(new.values())[i+1:]+list(notes.values()):assert area(u,v)<=.25,(case,k,'box overlap')
 oldL,newL=lengths(ra),lengths(rb);assert oldL.keys()==newL.keys()==new.keys()
 assert max(newL.values())<240 and max(newL.values())<max(oldL.values()),(case,'long leader HOLD')
 assert len(ids(rb,'data-tag-recovery'))>0
 manifest.append({'case':case,'nonTargetXMLExact':True,'nativeDxfCsvByteExact':True,'oldUniqueTagRects':1,'newUniqueTagRects':5,'oldLeaderMax':max(oldL.values()),'newLeaderMax':max(newL.values()),'zoneAnnotationLayoutMayReflow':True,'openingAndCeilingScheduleExact':True})
print(json.dumps({'terminal':'OPENING_TAG_LAYOUT_RAW_TARGET_ONLY_PASS','cases':manifest,'physicalAdmission':False,'browserAdmission':False,'rendererAdmission':False,'priorCustomCadHoldReclassified':False},indent=2))
