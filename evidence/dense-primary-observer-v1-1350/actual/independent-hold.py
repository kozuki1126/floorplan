"""In-memory XML parse of raw incomplete prefix only; no SVG/PNG/primary output written."""
from pathlib import Path as P
from lxml import etree as E
import json,hashlib,math
A=P('/tmp/dense-primary-observer-v1-1350-actual');V=P('/tmp/hibiki-continuation-table-v2-actual');S=P('/tmp/dense-primary-observer-v1-1350-private')
H=lambda b:hashlib.sha256(b).hexdigest();r=json.loads((A/'receipt.json').read_bytes());o=json.loads((A/'observation.json').read_bytes())
assert r['terminal']=='DENSE_PRIMARY_OBSERVER_RAW_PENDING_INDEPENDENT' and not any(r[k]for k in ['primaryPlanRendered','drawingSetComplete','publicExport','jisCertification','physicalAdmission','svgExported'])
for k,v in r['outputs'].items():b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
assert r['ordinaryHold']=='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）'
assert (A/'A0-ordinary.dxf').read_bytes()==(A/'A1-ordinary.dxf').read_bytes()==(V/'A0-ordinary.dxf').read_bytes()
assert (A/'source.canonical.json').read_bytes()==(V/'source.canonical.json').read_bytes()
d=json.loads((A/'source.canonical.json').read_bytes());p=(A/'primary-common-prefix.fragment.txt').read_bytes()
assert not p.endswith(b'</svg>') and b'id="zone-schedule"' not in p
# Prefix is XML-balanced up to root; append root closing tag only in memory.
t=E.fromstring(p+b'\n</svg>',E.XMLParser(resolve_entities=False,no_network=True));N={'s':'http://www.w3.org/2000/svg'}
assert t.get('data-drawing-number')==o['drawingNumber']=='FP-01' and t.get('data-drawing-identity')==o['drawingIdentity'] and t.get('data-document-revision')==d['updatedAt']==o['revision']
assert t.get('width')=='420mm' and t.get('height')=='297mm' and t.get('viewBox')=='0 0 1400 990'
scale=o['scale'];assert t.get('data-scale-mode')==scale['mode']=='jis' and int(t.get('data-scale-denominator'))==scale['denominator'] and t.get('data-scale-label')==scale['label']
assert abs(float(t.get('data-scale-svg-units-per-meter'))-scale['svgUnitsPerMeter'])<1e-6 and abs(float(t.get('data-physical-mm-per-meter'))-scale['physicalMillimetersPerMeter'])<1e-6
assert abs(scale['svgUnitsPerMeter']*420/1400-1000/scale['denominator'])<1e-9
assert abs(o['plan']['width']-d['project']['frontage']*scale['svgUnitsPerMeter'])<1e-9 and abs(o['plan']['height']-d['project']['depth']*scale['svgUnitsPerMeter'])<1e-9
openings=t.xpath('//s:g[@data-opening-id and @data-opening-mark]',namespaces=N);tags=t.xpath('//s:g[@data-role="opening-tag"]',namespaces=N)
assert len(openings)==len(tags)==len(o['openingRows'])==7
assert [x.get('data-opening-mark')for x in openings]==[r['mark']for r in o['openingRows']]==[x.get('data-opening-tag')for x in tags]
assert [x.get('data-opening-id')for x in openings]==[r['sourceId']for r in o['openingRows']]==[x['id']for x in d['openings']]
for row,node,native in zip(o['openingRows'],openings,d['openings']):
 assert row['sourceId']==native['id'] and row['hostWallId']==native['hostWallId'] and row['mark']==node.get('data-opening-mark')
 assert row['widthM']==native['width'] and row['heightM']==native['height'] and row['offsetM']==native['offset'] and row['sillM']==native['sillHeight']
 assert abs(row['placedWidthM']-native['width'])<=1e-9 and abs(row['placedCenterOffsetM']-native['offset'])<=1e-9
 for key,attr in [('operation','data-operation'),('variant','data-opening-variant'),('handing','data-handing'),('opensToward','data-opens-toward')]:assert str(row[key])==node.get(attr)
 assert str(row['leafCount'])==node.get('data-leaf-count')
zones=t.xpath('//s:g[@data-zone-label]',namespaces=N)
expected=[r['rowNumber']for r in o['zoneRows']];actual=[int(x.get('data-zone-label'))for x in zones];missing=[i for i in expected if i not in actual]
assert expected==list(range(1,10)) and actual==[1,2,3,4,5,7,8,9] and missing==[6]
row=o['zoneRows'][5];native=d['zones'][5];assert row['sourceId']==native['id']=='zone-fictional-mini-super-hibiki-20261227-queue' and native['width']==3.9 and native['depth']==1.05
widthPx=native['width']*scale['svgUnitsPerMeter'];depthPx=native['depth']*scale['svgUnitsPerMeter'];assert abs(widthPx-130)<1e-9 and abs(depthPx-35)<1e-9 and depthPx<38
assert d['viewSettings']['layers']['spaces'] and d['viewSettings']['layers']['annotations'] and o['layersAllVisible']
assert 'if (widthPx < 58 || depthPx < 38) return;' in (S/'src/lib/planSvg.ts').read_text()
queue=t.xpath('//s:polygon[@data-print-zone-kind="queue"]',namespaces=N);assert len(queue)==1
assert queue[0].get('points')=='460.66666666666663,564 590.6666666666667,564 590.6666666666667,599 460.66666666666663,599'
assert not t.xpath('//s:path[@data-zone-leader="6"]',namespaces=N)
assert [r['sourceId']for r in o['zoneRows']]==[z['id']for z in d['zones']]
fixtures=t.xpath('//s:polygon[@data-fixture-id]',namespaces=N);assert len(fixtures)==28 and set(x.get('data-fixture-id')for x in fixtures)==set(o['fixtureIds'])==set(x['id']for x in d['fixtures'])
for role,key in [('frontage-dimension','frontage'),('depth-dimension','depth')]:
 x=t.xpath(f'//s:text[@data-role="{role}"]',namespaces=N);assert len(x)==1 and int(x[0].get('data-dimension-value-mm'))==round(d['project'][key]*1000)
bar=t.xpath('//s:rect[@data-role="scale-bar-segment"]',namespaces=N);assert abs(sum(float(x.get('width'))for x in bar)-5*scale['svgUnitsPerMeter'])<1e-7
for phase in ['new','existing','demolish']:
 total=sum(math.hypot(w['end']['x']-w['start']['x'],w['end']['y']-w['start']['y'])for w in d['walls']if w['phase']==phase);assert abs(o['wallPhaseLengthM'][phase]-total)<1e-9
q={'terminal':'DENSE_PRIMARY_OBSERVER_INDEPENDENT_HOLD_MISSING_ZONE6_MARK','sourceSHA256':r['sourceSHA'],'prefixBytes':len(p),'prefixSHA256':H(p),'actualPrimaryNumber':o['drawingNumber'],'scale':scale,'plan':o['plan'],'panel':o['panel'],'nativeZones':9,'nativeOpenings':7,'nativeFixtures':28,'openingMarks':[r['mark']for r in o['openingRows']],'otherSourceRowsAndGeometryChecksPassed':True,'allZoneMarksExact':False,'expectedZoneMarks':expected,'actualZoneMarks':actual,'missingZoneMarks':missing,'missingSourceId':row['sourceId'],'missingSourceName':native['name'],'zoneWidthPx':widthPx,'zoneDepthPx':depthPx,'existingMinimumDepthPx':38,'queueGeometryPresent':True,'queueLeaderAbsent':True,'originalIndependentHoldRetained':True,'ordinaryPrimaryHold':True,'primaryPlanRendered':False,'drawingSetComplete':False,'svgExported':False,'rasterRendered':False,'jisCertification':False,'physicalAdmission':False}
with (P('/tmp/dense-primary-observer-v1-1350-archive')/'independent-hold-diagnosis.json').open('x')as f:json.dump(q,f,ensure_ascii=False,indent=2);f.write('\n')
print(q['terminal'],q['prefixSHA256'],q['scale'])
