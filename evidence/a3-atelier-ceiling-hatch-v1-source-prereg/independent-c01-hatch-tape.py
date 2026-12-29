"""Independent exact SVG+canonical audit of typed C01 tape, not PDF output."""
from pathlib import Path as P
from lxml import etree as E
import json,hashlib,sys,math
D=P(sys.argv[1]);O=D/'independent-c01-hatch-tape.json';assert not O.exists();H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
s=D/'source-FP-01.svg';c=D/'source-native.json';t=D/'actual-c01-hatch-tape.json'
assert H(s)=='0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42' and H(c)=='e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc'
r=E.fromstring(s.read_bytes());q=json.loads(t.read_bytes());nd=json.loads(c.read_bytes());assert q['ok']and not q['nativePdfProduced']and not q['fullDrawingTapeProduced']
tag=lambda e:E.QName(e).localname
leaves=[e for e in r.iter()if tag(e) in ('rect','line','path','polygon','circle','ellipse','text') and not any(tag(a)=='defs'for a in e.iterancestors())]
poly=leaves[29];assert poly is r[15][0]and poly.get('data-ceiling-id')==q['sourceCeilingId']==nd['ceilings'][0]['id'] and poly.get('data-ceiling-mark')==q['sourceCeilingMark']=='C01'
assert q['sourcePath']=='15/0' and q['patternSourcePath']=='3/2' and q['sourcePaintLeafIndex']==29 and q['sourceOtherLeavesUnchanged']==320
p=r[3][2];assert p.get('id')=='plan-ceiling-hatch' and p.get('patternUnits')=='userSpaceOnUse';line,dot=p
xy=[list(map(float,x.split(',')))for x in poly.get('points').split()];assert xy==q['sourcePolygon']
bounds=[min(z[0]for z in xy),min(z[1]for z in xy),max(z[0]for z in xy),max(z[1]for z in xy)];assert bounds==q['sourceBoundsSvg']
w=q['sourcePattern'];assert w['originSvg']==[0,0] and w['tileSvg']==[float(p.get('width')),float(p.get('height'))]==[14,14] and w['tileMm']==[4.2,4.2]
assert w['patternUnits']=='userSpaceOnUse' and w['patternContentUnits']=='userSpaceOnUse' and w['tileOverflow']=='hidden' and w['clipEachTile'] and w['clipWholePolygon']
assert w['sourceLinePath']==line.get('d') and w['lineAlpha']==float(line.get('stroke-opacity')) and w['lineWidthSvg']==float(line.get('stroke-width')) and w['lineRgb']==[82,107,121]
tokens=line.get('d').split();subpaths=[]
while tokens:
 assert tokens.pop(0)=='M';a=[float(tokens.pop(0)),float(tokens.pop(0))];assert tokens.pop(0)=='L';b=[float(tokens.pop(0)),float(tokens.pop(0))];subpaths.append([a,b])
assert subpaths==w['lineSubpaths']
assert w['circleCenterSvg']==[float(dot.get('cx')),float(dot.get('cy'))]and w['circleRadiusSvg']==float(dot.get('r')) and w['circleFillAlpha']==float(dot.get('fill-opacity'))
g=poly.getparent();assert w['outlineAlpha']==float(g.get('stroke-opacity'))and w['outlineWidthSvg']==float(g.get('stroke-width'))and w['outlineDashSvg']==list(map(float,g.get('stroke-dasharray').split()))and w['outlineJoin']==g.get('stroke-linejoin')
tiles=[]
for iy in range(math.floor(bounds[1]/14),math.ceil(bounds[3]/14)):
 for ix in range(math.floor(bounds[0]/14),math.ceil(bounds[2]/14)):
  x,y=ix*14,iy*14;tiles.append({'ix':ix,'iy':iy,'originSvg':[x,y],'clipSvg':[x,y,x+14,y+14]})
assert tiles==w['tiles'] and len(tiles)==567 and sum(z['iy']==15 for z in tiles)==21
assert q['sourceDesignMm']==[nd['ceilings'][0]['width']*1000,nd['ceilings'][0]['depth']*1000,nd['ceilings'][0]['elevation']*1000,nd['ceilings'][0]['thickness']*1000]
assert q['sourceTitle']==''.join(poly[0].itertext())and q['fontCoverage218']and q['nativeZoneCount']==7 and q['visiblePlanZoneMarks']==['1','2','3','4','5','7'] and q['inheritedMissingZone6Mark']
m={'terminal':'ATELIER_C01_EXACT_HATCH_TAPE_SOURCE_SCOPE_ONLY','sourceSvgSHA256':H(s),'canonicalSHA256':H(c),'tapeSHA256':H(t),'tiles':567,'sourceEdgeRow15Tiles':21,'nominalTiles':546,'lineSubpathsPerTile':3,'circlePerTile':1,'exactSourcePatternAndOuterOutline':True,'sourceLeafIndex':29,'otherLeavesUnchanged':320,'nativePdfProduced':False,'fullDrawingTapeProduced':False,'jisCertification':False}
O.write_text(json.dumps(m,indent=2)+'\n');print(m['terminal'])
