"""Read-only exact source station correspondence, not an ownership/physical link."""
from pathlib import Path
import json,hashlib,xml.etree.ElementTree as E
from decimal import Decimal as D
P=Path('/tmp/generic-opening-detail-1317-v3-source-actual/cases/atelier')
H=lambda b:hashlib.sha256(b).hexdigest()
raw=(P/'input.floorplan.json').read_bytes();assert H(raw)=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'
d=json.loads(raw,parse_float=D);proj=d['project'];c=proj['tenantContext'];lay=proj['tenantFrontageLayouts'][0]
edge=next(x for x in c['edges']if x['id']==c['primaryFrontEdgeId']);verts={v['id']:v for v in c['vertices']};a=verts[edge['startVertexId']];b=verts[edge['endVertexId']]
assert (a['x'],a['y'],b['x'],b['y'])==(D('8.4'),D('10.8'),D(0),D('10.8')) and edge['owner']=='shared'
wall=next(w for w in d['walls']if w['id']=='wall-atelier-front')
assert (wall['start']['x'],wall['start']['y'],wall['end']['x'],wall['end']['y'])==(D(0),D('10.8'),D('8.4'),D('10.8'))
p=(P/'ordinary-A0/ordinary-plan.svg').read_bytes();assert H(p)=='0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42';r=E.fromstring(p)
marks={e.get('data-opening-id'):e.get('data-opening-mark')for e in r.iter()if e.get('data-opening-mark')and e.get('data-opening-id')}
m=json.loads((P/'reference-manifest.json').read_bytes());assert H((P/'reference-manifest.json').read_bytes())=='c20205de303ba9c57043bfc4e67f6f53dc793e1aad5f607e0936928b8e3096c8'
assert marks=={x['openingId']:x['mark']for x in m['rows']}
assert len(marks)==4
pairs={'opening-atelier-right-glass':'atelier-glass-right','opening-atelier-entry':'atelier-entry-concept','opening-atelier-left-glass':'atelier-glass-left'}
rows=[];elements={x['id']:x for x in lay['elements']}
for o in d['openings']:
 if o['id']not in pairs:continue
 assert o['hostWallId']==wall['id'];e=elements[pairs[o['id']]];rect=e['rect']
 start=(a['x']-(o['offset']+o['width']/2))*1000;end=(a['x']-(o['offset']-o['width']/2))*1000
 bottom=(wall['baseOffset']+o['sillHeight'])*1000;top=bottom+o['height']*1000
 vals=[start,end,bottom,top];expected=[rect[x]for x in ('startStationMm','endStationMm','bottomFlMm','topFlMm')];assert vals==expected
 rows.append(dict(openingId=o['id'],mark=marks[o['id']],frontageElementId=e['id'],frontageMark='E'+str(lay['elements'].index(e)+1).zfill(2),nativeOpeningKind=o['kind'],stationStartMm=str(start),stationEndMm=str(end),bottomFlMm=str(bottom),topFlMm=str(top),exactNumericReference=True,physicalLink=False,ownershipConfirmed=False))
area=lambda points:abs(sum(p['x']*q['y']-q['x']*p['y']for p,q in zip(points,points[1:]+points[:1])))/2
assert area(c['vertices'])==D('90.72') and area(c['commonAreas'][0]['polygon'])==D('26.88')
assert c['heightLimits'][0]['maxFlM']is None and c['utilityHandoffs'][0]['location']is None and c['utilityHandoffs'][0]['capacity']is None
print(json.dumps(dict(terminal='TENANT_EXACT_SOURCE_STATION_CORRESPONDENCE_STATIC_ONLY',rawNativeSHA=H(raw),actualPrimarySHA=H(p),primaryScale=r.get('data-scale-denominator'),actualGenericReferenceSHA=H((P/'reference.svg').read_bytes()),actualReferenceManifestSHA=H((P/'reference-manifest.json').read_bytes()),projectId=proj['id'],tenantId=c['id'],levelId=c['levelId'],edgeId=edge['id'],edgeOwnerSource=edge['owner'],edgeEvidence=edge['evidence'],frontageId=lay['id'],wallName=wall['name'],numericEdgeWallCenterlineCoincident=True,wallOwnershipConfirmed=False,frontageWidthMm='8400',buildingFL0Mm=str(d['levels'][0]['elevation']*1000),commonZoneDepthMm='3200',leaseReferenceAreaM2='90.72',commonReferenceAreaM2='26.88',nominalHalfWallCrossesReferenceEdgeMm=str(wall['thickness']*500),frontageRows=rows,nonFrontageMark=marks['opening-atelier-stock'],signConceptNotOpening='atelier-sign-concept',heightLimitUnknown=True,powerLocationCapacityUnknown=True,sourceOnly=True,physicalAdmission=False,approval=False,jisCertification=False),ensure_ascii=False,indent=2))
