"""Verify new native tape against actual primary XML, every leaf in document draw order.
No PDF/raster produced; exact source styles, source IDs and physical geometry are retained."""
from pathlib import Path as P
import json,sys,hashlib,re,math,collections,zipfile
from lxml import etree as E
D=P(sys.argv[1]);out=D/'independent-tape.json';assert not out.exists()
raw=(D/'source-FP-01.svg').read_bytes();h=lambda b:hashlib.sha256(b).hexdigest()
assert h(raw)=='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296'
r=E.fromstring(raw);q=json.loads((D/'actual-tape.json').read_bytes());assert q['ok'] and q['nativePdfProduced']is False and q['sourceSvgSHA256']==h(raw)
tag=lambda e:E.QName(e).localname
def source_path(e):
 parts=[]
 while e.getparent()is not None:
  parent=e.getparent();parts.append(str(parent.index(e)));e=parent
 return '/'.join(reversed(parts))
actual=[e for e in r.iter()if tag(e)in ('rect','line','polygon','path','circle','ellipse','text')and not any(tag(a)=='defs'for a in e.iterancestors())]
assert len(actual)==len(q['ops'])==276
styles={'fill':'#000000','stroke':'none','fill-opacity':'1','stroke-opacity':'1','stroke-width':'1','stroke-linecap':'butt','stroke-linejoin':'miter','stroke-dasharray':'','fill-rule':'nonzero','font-size':'16','font-weight':'normal','text-anchor':'start','dominant-baseline':'alphabetic','paint-order':'normal'}
color=lambda s:None if s=='none'else [int(s[i:i+2],16)for i in (1,3,5)]
def same(a,b):return abs(a-b)<1e-10
def xy(e,k):return float(e.get(k,'0'))
def ls(v):return list(map(float,re.split(r'[ ,]+',v.strip())))
def mat(a,b):return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]]
def transform(x):
 o=[1,0,0,1,0,0]
 for m in re.finditer(r'(translate|rotate)\(([^()]*)\)',x):
  a=ls(m[2])
  if m[1]=='translate':t=[1,0,0,1,*a]
  else:
   cs=round(math.cos(math.radians(a[0])));sn=round(math.sin(math.radians(a[0])));cx,cy=a[1:]if len(a)==3 else (0,0)
   t=[cs,sn,-sn,cs,cx-cs*cx+sn*cy,cy-sn*cx-cs*cy]
  o=mat(o,t)
 return o
counts=collections.Counter();stylechecks=0
for e,o in zip(actual,q['ops']):
 k=tag(e);assert o['kind']==('ellipse'if k=='circle'else k);counts[k]+=1
 assert o['sourcePath']==source_path(e),(o['sourcePath'],source_path(e))
 ancestors=[*reversed(list(e.iterancestors())),e];s=dict(styles);matrix=[1,0,0,1,0,0];clip=False;refs=[]
 for a in ancestors[1:]:
  s.update({k:v for k,v in a.attrib.items()if k in styles});matrix=mat(matrix,transform(a.get('transform','')));clip|=a.get('clip-path')=='url(#plan-shell-clip)'
  ids={k:v for k,v in a.attrib.items()if k.startswith('data-')or k in ('id','aria-label')}
  if ids:refs.append({'element':tag(a),'attributes':ids})
 assert all(same(a,b)for a,b in zip(matrix,o['matrix']))and clip==o['clip'] and refs==o['sourceReferences']
 expected={'fill':color(s['fill']),'stroke':color(s['stroke']),'fillAlpha':float(s['fill-opacity']),'strokeAlpha':float(s['stroke-opacity']),'strokeWidth':float(s['stroke-width']),'lineCap':s['stroke-linecap'],'lineJoin':s['stroke-linejoin'],'dash':ls(s['stroke-dasharray'])if s['stroke-dasharray']else [],'fillRule':s['fill-rule'],'fontSize':float(s['font-size']),'bold':s['font-weight']=='bold','anchor':s['text-anchor'],'baseline':s['dominant-baseline'],'paintOrder':s['paint-order']}
 assert expected==o['style'];stylechecks+=len(expected)
 if k=='rect':assert all(same(xy(e,a),o[a])for a in ('x','y','width','height','rx'))
 elif k=='line':assert o['from']==[xy(e,'x1'),xy(e,'y1')]and o['to']==[xy(e,'x2'),xy(e,'y2')]
 elif k=='polygon':a=ls(e.get('points'));assert o['points']==[a[i:i+2]for i in range(0,len(a),2)]
 elif k in ('ellipse','circle'):assert o['center']==[xy(e,'cx'),xy(e,'cy')]and o['rx']==xy(e,'r'if k=='circle'else'rx')and o['ry']==xy(e,'r'if k=='circle'else'ry')
 elif k=='path':
  tokens=e.get('d').split();ops=[];at=None;start=None
  while tokens:
   c=tokens.pop(0)
   if c in 'ML':at=[float(tokens.pop(0)),float(tokens.pop(0))];ops.append({'op':c,'point':at});start=at if c=='M'else start
   elif c in 'Zz':ops.append({'op':'Z'});at=start
   else:raise AssertionError(c)
  assert ops==o['commands']
 elif k=='text':
  assert o['x']==xy(e,'x')and o['y']==xy(e,'y')
  # Independent lxml child/tail traversal: each SVG tspan style and source
  # path follows the exact XML child order. First child of positioned row
  # receives the explicit x/y; later inline runs retain implicit position.
  runs=[]
  def append(text,bold,fill,sp,position=None,role=None):
   x={'text':text,'bold':bold,'fill':color(fill),'sourceSpanPath':sp}
   if position:x.update(x=position[0],y=position[1])
   if role:x['role']=role
   runs.append(x)
  if e.text:
   append(e.text,s['font-weight']=='bold',s['fill'],o['sourcePath']+'/0')
  for i,c in enumerate(e):
   # Exact source has no mixed direct text + tspan at root.
   assert e.text is None and c.tail is None
   sp=o['sourcePath']+'/'+str(i);pos=[xy(c,'x'),xy(c,'y')]if c.get('x')is not None else None;role=c.get('data-role')
   if not len(c):
    assert c.text is not None;append(c.text,s['font-weight']=='bold',s['fill'],sp+'/0',pos,role)
   else:
    # All 3 nested source rows have exactly one styled ID and its text tail.
    assert c.text is None and len(c)==1 and pos is not None
    d=c[0];assert d.get('font-weight')=='bold'and d.get('fill')=='#29473f'and not len(d)
    append(d.text,True,d.get('fill'),sp+'/0/0',pos,role)
    assert d.tail;append(d.tail,s['font-weight']=='bold',s['fill'],sp+'/1',None,role)
  assert o['spans']==runs,(o['spans'],runs)

assert dict(counts)==q['geometryCounts']
assert q['scale']=={'paperMm':[420,297],'viewBox':[0,0,1400,990],'denominator':100,'mmPerSvg':.3,'physicalMmPerMeter':10}
assert q['unusedDeclaredResources']==['plan-blocked-hatch','plan-ceiling-hatch','plan-void-hatch','plan-retired-footprint-hatch','plan-dim-arrow']
assert q['clip']['uses']==2 and q['clip']['rule']=='evenodd' and sum(o['clip']for o in q['ops'])==21
d=r.find('{*}defs');cp=d.find('{*}clipPath').find('{*}path');tokens=cp.get('d').split();clip=[]
while tokens:
 c=tokens.pop(0)
 if c in ('M','L'):clip.append({'op':c,'point':[float(tokens.pop(0)),float(tokens.pop(0))]})
 elif c in ('Z','z'):clip.append({'op':'Z'})
 else:raise AssertionError(c)
assert q['clip']['commands']==clip and len(set(o['sourcePath']for o in q['ops']))==276
md=[]
for e in r.iter():
 if tag(e) in ('title','desc','metadata'):
  ids={k:v for k,v in e.attrib.items()if k.startswith('data-')or k in ('id','aria-label')}
  md.append({'sourcePath':source_path(e),'kind':tag(e),'text':''.join(e.itertext()),'identifiers':ids})
assert md==q['metadata']
assert {ord(c)for e in actual if tag(e)=='text'for c in ''.join(e.itertext())}==set(q['fontCodepoints'])
assert all(q['sourceIds'][name]==list(dict.fromkeys(e.get(attr)for e in r.iter()if e.get(attr))) for name,attr in [('fixtureIds','data-fixture-id'),('wallIds','data-wall-id'),('openingIds','data-opening-id'),('zoneMarks','data-zone-label')])
native=(D/'source-native.json').read_bytes();assert h(native)=='e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'
d=json.loads(native);assert len(d['fixtures'])==24 and len(d['zones'])==5 and len(d['walls'])==1 and len(d['openings'])==3
assert q['flatTextRuns']==77 and q['mixedStyledTextNodes']==3 and q['explicitLineTextNodes']==4 and q['fontCodepoints'] and len(q['fontCodepoints'])==200
assert len(q['sourceIds']['zoneMarks'])==4 and q['inheritedSourceLimit']['nativeZones']==5 and any('5. 出入口 entrance'==''.join(e.itertext())for e in r.findall('.//{*}text'))
with out.open('x')as f:json.dump({'terminal':'YORU_NATIVE_TAPE_EXACT_XML_SCOPE_ONLY','nativePdfProduced':False,'paintedLeavesCompared':len(actual),'styleFieldsCompared':stylechecks,'sourceSvgSHA256':h(raw),'actualTapeSHA256':h((D/'actual-tape.json').read_bytes()),'geometryCounts':counts,'allSourceIdsAndReferencesExact':True,'fontCoverage200':True,'allSourceXmlPathsExact':True,'allMetadataExact':True,'flatTextRuns':77,'mixedStyledRows':3,'explicitPositionedLineNodes':4,'inheritedUnmarkedEntranceZone5SchedulePresent':True,'clippedPaintLeaves':21,'scale1to100SourcePreserved':True,'jisCertification':False,'physicalPrintTested':False},f,indent=2);f.write('\n')
