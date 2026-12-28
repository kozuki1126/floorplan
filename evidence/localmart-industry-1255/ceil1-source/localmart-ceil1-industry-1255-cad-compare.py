#!/usr/bin/env python3
"""Independent native ceiling DXF model-space and SVG source-overlay check. No visual/raster or JIS certification."""
import pathlib,sys,json,hashlib,collections,xml.etree.ElementTree as E
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
p=P(sys.argv[1]);r=json.loads((p/'receipt.json').read_bytes());need(r['terminal']=='LOCALMART_1255_CEIL1_NATIVE_CAD_A0_B_A1_CAPTURE_INDEPENDENT_DXF_SVG_PENDING','actual CAD terminal')
names=['plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json']
for name in names:need((p/'A0'/name).read_bytes()==(p/'A1'/name).read_bytes(),'A0/A1 exact '+name)
for name in ['fixtures.csv','zones.csv']:need((p/'A0'/name).read_bytes()==(p/'B'/name).read_bytes(),'non-target schedule exact '+name)
for a in r['arms']:
 for name,q in a['outputs'].items():
  b=(p/a['arm']/name).read_bytes();need(H(b)==q['sha256']and len(b)==q['bytes'],'actual output digest')
def records(path):
 lines=path.read_text().splitlines();need(len(lines)%2==0,'DXF group pairs')
 pairs=[(int(lines[i]),lines[i+1])for i in range(0,len(lines),2)]
 start=pairs.index((2,'ENTITIES'))+1;end=pairs.index((0,'ENDSEC'),start)
 entities=[]
 for a in pairs[start:end]:
  if a[0]==0:entities.append([a])
  else:need(bool(entities),'entity group mismatch');entities[-1].append(a)
 return pairs[:start],entities,pairs[end:]
def one(e,k):
 x=[v for c,v in e if c==k];need(len(x)==1,'single group '+str(k));return x[0]
a0,ae,a1=records(p/'A0/plan.dxf');b0,be,b1=records(p/'B/plan.dxf')
need(a0==b0 and a1==b1,'DXF table/header/footer exact')
ce=[e for e in be if (8,'CEILING')in e];labels=[e for e in be if e[0]==(0,'TEXT')and any(c==1 and v.startswith('CEILING_1 ') for c,v in e)]
need(len(ce)==4 and len(labels)==1,'exact four ceiling edge entities plus one label')
need(all(e[0]==(0,'LINE')for e in ce),'ceiling edge line type')
edges={tuple(sorted(((float(one(e,10)),float(one(e,20))),(float(one(e,11)),float(one(e,21))))))for e in ce}
corners=[(0.,9.6),(10.8,9.6),(10.8,0.),(0.,0.)]
need(edges=={tuple(sorted((corners[i],corners[(i+1)%4])))for i in range(4)},'exact 10.8×9.6m CAD modelspace edges')
need('FL+2.64m'in one(labels[0],1),'exact ceiling level label')
need([e for e in be if e not in ce and e not in labels]==ae,'all other DXF entity geometry/metadata exact; no normalization')
xa=E.parse(p/'A0/plan.svg').getroot();xb=E.parse(p/'B/plan.svg').getroot()
cg=[e for e in xb.iter()if e.attrib.get('data-ceiling-id')=='ceiling-mart-fitout-reference-ceil1'];need(len(cg)==1 and cg[0].attrib.get('data-ceiling-mark')=='C01','exact new SVG source overlay identity')
need(not any('data-ceiling-id'in e.attrib for e in xa.iter()),'A no authored ceiling overlay')
def pts(e):return [tuple(map(float,q.split(',')))for q in e.attrib['points'].split()]
v=pts(cg[0]);need(len(v)==4,'ceiling quadrilateral')
def frows(x):return {e.attrib['data-fixture-id']:e for e in x.iter()if 'data-fixture-id'in e.attrib}
fa,fb=frows(xa),frows(xb);need(len(fa)==len(fb)==21 and fa.keys()==fb.keys(),'SVG all21 exact fixture owners')
for k,a in fa.items():
 b=fb[k];need({q:v for q,v in a.attrib.items()if q!='points'}=={q:v for q,v in b.attrib.items()if q!='points'},'all fixture source metadata exact '+k)
# Use source 1:1 DXF for exact physical geometry; SVG vector geometry may shift by whole-page layout but cannot scale/rotate individual fixture polygons.
for k in fa:
 a=pts(fa[k]);b=pts(fb[k]);need(len(a)==len(b),'fixture polygon topology')
 need(all(abs((x[0]-a[0][0])-(y[0]-b[0][0]))<1e-7 and abs((x[1]-a[0][1])-(y[1]-b[0][1]))<1e-7 for x,y in zip(a,b)),'unchanged SVG relative fixture polygon '+k)
translations={(round(pts(fb[k])[0][0]-pts(fa[k])[0][0],7),round(pts(fb[k])[0][1]-pts(fa[k])[0][1],7))for k in fa};need(len(translations)==1,'SVG all fixture polygons common page translation only')
sw=max(x for x,y in v)-min(x for x,y in v);sh=max(y for x,y in v)-min(y for x,y in v);need(abs(sw/sh-10.8/9.6)<1e-8,'SVG ceiling ratio exact')
need('FL+2.64m'in ''.join(cg[0].itertext()) and 't=60mm'in ''.join(xb.itertext()),'SVG exact authored FL/thickness')
print(json.dumps({'terminal':'LOCALMART_1255_CEIL1_CAD_SOURCE_OVERLAY_EXACT_PASS_ONLY','scope':'CAD modelspace and source SVG overlay only; no JIS/raster/actual engineering certification','A0A1AllFiveByteExact':True,'BFixturesZonesExact':True,'DXFAllOtherEntitiesExact':True,'DXFCeilingLines':4,'DXFCeilingLabel':one(labels[0],1),'SVGFixtureSourceMetadataExact21':True,'SVGFixtureCommonPageTranslation':list(translations),'SVGCeilingRole':'C01','ceilingBoundsM':[0,0,10.8,9.6],'FLmm':[2640,2700],'finishCostUnverified':True},ensure_ascii=False,indent=2))
