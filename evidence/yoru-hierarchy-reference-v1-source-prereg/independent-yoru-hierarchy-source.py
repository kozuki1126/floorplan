"""Independent actual source proof: exact reversible Y1 private SVG, no raster/PDF."""
from pathlib import Path as P
from lxml import etree as E
import json,hashlib,sys
D=P(sys.argv[1]);A=P(sys.argv[2]);O=D/'independent-hierarchy-source.json';assert not O.exists()
H=lambda b:hashlib.sha256(b).hexdigest()
s=(D/'source-FP-01.svg').read_bytes();c=(D/'source-native.json').read_bytes();v=(D/'hierarchy-reference.svg').read_bytes();inv=(D/'inverse-original.svg').read_bytes()
assert H(s)=='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296'and H(c)=='e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'
assert H(v)=='3c0bd4bb80c8d8a69afd8826854be68491fe69ad760dbf7e84a3b0a5869fd2e4'and inv==s
assert H(A.read_bytes())=='767c0bdd4672bf2abfeaa4fed0c21ed3abce7f7deeaa6d08df46396bd9e0a88b'
# Verify prereg by SHA256 computed independently in source pins, not Git SHA.
q=json.loads(A.read_bytes());assert q['terminal']=='YORU_HIBIKI_PROFESSIONAL_DRAWING_HIERARCHY_SOURCE_PREREG_ONLY';plan=q['Y1']
m=json.loads((D/'reference-manifest.json').read_bytes());ed=json.loads((D/'edits.json').read_bytes());nd=json.loads(c)
assert m['sourceSvgSHA256']==H(s) and m['sourceDocumentSHA256']==H(c) and m['referenceSvgSHA256']==H(v)
assert len(ed)==6 and [a['kind']for a in ed]==['root-reference-metadata']+['plan-zone-display-name']*4+['right-schedule-display']
# Independent forward/inverse raw replacements; no alternate normalization.
b=s
for e in ed:
 old=e['before'].encode();new=e['after'].encode();assert b.count(old)==1;b=b.replace(old,new,1)
assert b==v
for e in reversed(ed):
 old=e['before'].encode();new=e['after'].encode();assert b.count(new)==1;b=b.replace(new,old,1)
assert b==s
ar=E.fromstring(s);br=E.fromstring(v);tag=lambda e:E.QName(e).localname;txt=lambda e:''.join(e.itertext())
assert len(ar)==len(br)
root_changes={'data-drafting-profile':'reference-only','data-drawing-profile':'yoru-hierarchy-reference-v1','data-drawing-identity':ar.get('data-drawing-identity')+':yoru-hierarchy-reference-v1','data-source-ordinary-drawing-identity':ar.get('data-drawing-identity'),'data-source-ordinary-svg-sha256':H(s),'data-source-document-sha256':H(c),'data-whole-drawing-admission':'false','data-reference-manifest-required':'true'}
assert dict(br.attrib)==(dict(ar.attrib)|root_changes)
plan_allowed={int(p['sourcePath'].split('/')[0]):p for p in plan['planLabelEdits']};outside=0
for i,(a,b) in enumerate(zip(ar,br)):
 if i==39:continue
 if i in plan_allowed:
  p=plan_allowed[i];assert a.attrib==b.attrib and len(a)==len(b)
  j=int(p['sourcePath'].split('/')[1]);assert a[j].attrib==b[j].attrib and txt(a[j])==p['sourceText']and txt(b[j])==p['displayText']
  for k,(x,y)in enumerate(zip(a,b)):
   if k!=j:assert E.tostring(x,with_tail=True)==E.tostring(y,with_tail=True)
 else:assert E.tostring(a,with_tail=True)==E.tostring(b,with_tail=True);outside+=1
assert [x.get('data-zone-label')for x in br.xpath('//*[@data-zone-label]')]==['1','2','3','4']
for attr in ('data-fixture-id','data-wall-id','data-opening-id'):
 old=[e.get(attr)for e in ar.xpath('//*[@'+attr+']')];new=[e.get(attr)for e in br.xpath('//*[@'+attr+']')];assert old==new
# Right panel outer, phase and footer source subtrees exactly unchanged.
ag,bg=ar[39],br[39];assert ag.attrib==bg.attrib and E.tostring(ag[0],with_tail=True)==E.tostring(bg[0],with_tail=True)
for selector in ['.//*[@data-role="phase-legend"]','.//*[@data-role="zone-schedule-scale-footer"]']:
 a=ag.xpath(selector);b=bg.xpath(selector);assert len(a)==len(b)==1 and E.tostring(a[0],with_tail=True)==E.tostring(b[0],with_tail=True)
# Divider before phase legend unchanged; plan/title warning and all other source
# bytes outside the six admitted edits are preserved by the inverse.
a=ag.xpath('./*[local-name()="line" and @y1="712"]');b=bg.xpath('./*[local-name()="line" and @y1="712"]');assert len(a)==len(b)==1 and E.tostring(a[0],with_tail=True)==E.tostring(b[0],with_tail=True)
assert [txt(x)for x in br.findall('.//{*}text')if txt(x)=='初期検討用図面（施工・申請用途不可）']==['初期検討用図面（施工・申請用途不可）']
zones=bg.xpath('.//*[@data-schedule-zone]');assert len(zones)==5
for e,z in zip(zones,plan['zoneRows']):
 assert int(e.get('data-schedule-zone'))==z['number'] and e.get('data-source-zone-id')==z['sourceZoneId'] and e.get('data-source-zone-name')==z['sourceName']and e.get('data-source-zone-kind')==z['sourceKindCode']
 sw=e.find('{*}rect');assert [float(sw.get(k))for k in ('x','y','width','height')]==z['candidateSwatch']
 for key in ('fill','stroke','stroke-width','data-print-zone-kind','data-print-zone-swatch','rx'):assert sw.get(key)==z['sourceSwatchAttributes'][key]
 old={'name':z['oldDisplayTexts'][0],'area':z['oldDisplayTexts'][1],'dimensions':z['oldDisplayTexts'][2]}
 for cell in z['proposedCells']:
  a=e.xpath('./*[@data-role="zone-schedule-'+cell['role']+'"]');assert len(a)==1;a=a[0]
  assert txt(a)==cell['display']and a.get('data-source-text')==old[cell['role']]and float(a.get('x'))==cell['x']and float(a.get('y'))==cell['baselineY']and float(a.get('font-size'))==cell['fontSize'] and a.get('text-anchor','start')==cell['anchor']
assert txt(bg.xpath('.//*[@data-role="zone-schedule-unmarked-source-note"]')[0])=='5 出入口：平面番号未表示'
ops=bg.xpath('.//*[@data-opening-schedule-row]');assert len(ops)==3
for e,o in zip(ops,plan['openingRows']):
 code=o['proposedDisplayLines'][0].split(' ',1)[0]
 assert e.get('data-opening-schedule-row')==code and e.get('data-source-opening-id')==o['sourceOpeningId'] and e.get('data-source-host-wall-id')==o['sourceHostWallId'] and e.get('data-source-text')==o['oldSourceText']
 assert len(e)==2 and [txt(x)for x in e]==o['proposedDisplayLines'] and float(e[0].get('y'))==o['proposedCodeStyle']['y'] and float(e[1].get('y'))==o['proposedDetailStyle']['y']
 assert len(e[0])==1 and txt(e[0][0])==code and e[0][0].get('font-weight')=='bold' and e[0][0].get('fill')=='#29473f'
assert '施工未確認'in txt(ops[0])and '窓下端650・固定'in txt(ops[1])and '窓下端650・固定'in txt(ops[2])
assert txt(bg.xpath('.//*[@data-role="reference-warning"]')[0])=='設計仮定｜施工・申請用途不可'
assert txt(bg.xpath('.//*[@data-role="reference-manifest-note"]')[0])=='原本ID・数値・仕様コードは付属記録'
assert txt(bg.xpath('.//*[@data-role="wall-phase-length"]')[0])=='壁 新8.0m / 既0.0m / 撤0.0m'
assert txt(bg.xpath('.//*[@id="vertical-connection-schedule"]')[0])=='垂直動線 登録なし' and txt(bg.xpath('.//*[@id="ceiling-schedule"]')[0])=='天井 登録なし'
for x in plan['proposedPanelExtras']:
 matches=[e for e in bg.findall('.//{*}text')if txt(e)==x['text'] and float(e.get('x','-1'))==x['x'] and float(e.get('y','-1'))==x['baselineY']];assert len(matches)==1,(x['text'],matches)
assert m['sourceCanonicalZoneRows']==nd['zones']and m['sourceCanonicalOpeningRows']==nd['openings']and m['sourceProjectNotes']==nd['project']['notes']
assert m['sourceNativeCounts']=={'zones':5,'openings':3,'fixtures':24,'walls':1,'ceilings':0,'verticalConnections':0}and m['sourcePlanZoneMarks']==[1,2,3,4]and m['inheritedMissingZone5Mark']and m['missingZone5VisibleScheduleNote']
assert m['sourceTitleWarningUnchanged']and m['sourceDimensionsAndPhaseFooterUnchanged']and m['inverseSourceByteExact']and m['manifestRequired']and not m['referenceApproved']and not m['ordinarySourceChanged']and not m['publicExport']and not m['jisCertification']
rec={'terminal':'YORU_Y1_PRIVATE_HIERARCHY_EXACT_SOURCE_SCOPE_ONLY','sourceSvgSHA256':H(s),'canonicalSHA256':H(c),'referenceSvgSHA256':H(v),'inverseSourceByteExact':True,'rootMetadataOnly':True,'unchangedRootChildrenOutsideFourLabelsAndSchedule':outside,'planLabelNamesOnly':4,'sourceGeometryAndDimensionsExactOutsideSchedule':True,'rightPanelOuterPhaseFooterExact':True,'sourceTitleWarningExact':True,'nativeZoneRows':5,'openingRows':3,'sourceStableIdsAndExactNumericRecordsPreserved':True,'inheritedMissingZone5MarkAndExplicitNote':True,'allProposalTextCoordinatesExact':True,'sourceOriginalCssFontFamilyExact':ar.get('font-family')==br.get('font-family'),'referenceManifestSHA256':H((D/'reference-manifest.json').read_bytes()),'actualRaster':False,'nativePdfProduced':False,'ordinarySourceChanged':False,'referenceApproved':False,'jisCertification':False}
O.write_text(json.dumps(rec,indent=2)+'\n');print(rec['terminal'])
