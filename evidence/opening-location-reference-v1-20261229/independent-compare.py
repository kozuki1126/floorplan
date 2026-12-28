"""Independent explicit opening location sheet check. Main ordinary output is historical invalid-MARK control, not admitted."""
from pathlib import Path
import hashlib,json,math,re,sys,xml.etree.ElementTree as ET
H=lambda b:hashlib.sha256(b).hexdigest()
def root(p):return ET.parse(p).getroot()
def xml(e):return ET.tostring(e,encoding='unicode')
def one(r,key,val):
 q=[e for e in r.iter()if e.attrib.get(key)==val];assert len(q)==1,(key,val,len(q));return q[0]
def boxes(r):
 out={}
 for e in r.iter():
  if e.attrib.get('data-role')!='opening-tag':continue
  k=e.attrib['data-opening-tag'];assert k not in out
  out[k]=[float(e.attrib['data-tag-screen-'+n])for n in ['x','y','width','height']]
 return out
def overlap(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def leads(r):
 out={}
 for e in r.iter():
  if e.attrib.get('data-role')!='opening-tag-leader':continue
  k=e.attrib['data-opening-tag-leader'];assert k not in out
  m=re.fullmatch(r'M ([^ ]+) ([^ ]+) L ([^ ]+) ([^"]+)',e.attrib['d']);assert m
  x,y,u,v=map(float,m.groups());out[k]=math.hypot(x-u,y-v)
 return out
p=Path(sys.argv[1]);receipt=json.loads((p/'receipt.json').read_bytes());assert receipt['terminal']=='OPENING_LOCATION_REFERENCE_SVG_ACTUAL_WRITTEN_ONLY'
assert not receipt['primaryPlanRendered']and not receipt['drawingSetComplete']
out=[]
for case in receipt['cases']:
 d=p/case['id']
 for n,v in case['files'].items():
  raw=(d/n).read_bytes();assert H(raw)==v['sha256']and len(raw)==v['bytes']
 a=root(d/'ordinary-plan.svg');b=root(d/'opening-location.svg');m=json.loads((d/'opening-location-manifest.json').read_bytes())
 assert b.attrib['data-drawing-profile']=='opening-location-reference-v1'and b.attrib['data-primary-plan-rendered']=='false'and b.attrib['data-drawing-set-complete']=='false'
 assert b.attrib['data-drawing-number']=='FP-01-O01'and m['parentDrawingNumber']=='FP-01'and not m['primaryPlanRendered']and not m['drawingSetComplete']
 for k in ['width','height','viewBox','data-scale-mode','data-scale-denominator','data-scale-svg-units-per-meter','data-physical-mm-per-meter','data-project-id','data-level-id']:
  assert a.attrib[k]==b.attrib[k],k
 for k,v in [('id','walls'),('id','openings'),('data-role','footprint-floor'),('data-role','overall-dimensions'),('data-role','scale-bar')]:
  assert xml(one(a,k,v))==xml(one(b,k,v)),(case['id'],k,v)
 # All opening schedule rows (including original mark/name/full source details) and ceiling rows remain.
 for attr in ['data-opening-schedule-row','data-ceiling-schedule-row']:
  aa={e.attrib[attr]:xml(e)for e in a.iter()if attr in e.attrib};bb={e.attrib[attr]:xml(e)for e in b.iter()if attr in e.attrib}
  assert aa==bb and len(aa)==(5 if attr=='data-opening-schedule-row'else 1)
 old,new=boxes(a),boxes(b);assert set(old)==set(new)=={'D01','D02','W01','W02','D03'}
 assert len(set(map(tuple,old.values())))==1 and len(set(map(tuple,new.values())))==5
 for i,x in enumerate(new.values()):
  for y in list(new.values())[i+1:]:assert overlap(x,y)<=.25
 assert max(leads(b).values())<240
 assert len(m['rows'])==5 and all(x['origin']=='registered'for x in m['rows'])
 for e in b.iter():
  assert e.attrib.get('id') not in ('fixtures','ceilings') and e.attrib.get('data-role')!='ceiling-reference-overlay'
 for n in ['plan.dxf','fixtures.csv','zones.csv','native.json']:
  assert (d/n).read_bytes()==(Path('/tmp/ceiling-mark-recovery-actual-v3-A0')/case['id']/n).read_bytes()
 out.append({'case':case['id'],'sameScaleAndPhysicalWallOpeningGeometry':True,'all5MarksAndScheduleRows':True,'maxLeader':max(leads(b).values()),'ordinaryNativeCadByteExact':True,'explicitViewMask':True,'mainNotRendered':True})
print(json.dumps({'terminal':'OPENING_LOCATION_REFERENCE_SVG_ACTUAL_PASS_ONLY','cases':out,'primaryPlanRendered':False,'drawingSetComplete':False,'physicalAdmission':False},indent=2))
