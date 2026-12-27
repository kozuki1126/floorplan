import pathlib,sys,json,hashlib,csv,math,re,xml.etree.ElementTree as ET
import ezdxf
P,A,B,O=map(pathlib.Path,sys.argv[1:]);d=json.loads(P.read_text());H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for k in ['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv']:
 assert len({H(p/(tag+'.'+k))for p in (A,B)for tag in ['before','after']})==1
fx={f['id']:f for f in d['fixtures']};ops={o['id']:o for o in d['openings']}
def csvrows(k):
 with (A/('before.'+k)).open(encoding='utf-8-sig',newline='')as f:return list(csv.DictReader(f))
rows=csvrows('fixtures.csv');assert len(rows)==len(fx)
for row in rows:
 f=fx[row['什器ID']];assert [round(float(row[k])*1000)for k in ('X(m)','Y(m)')]==[round(f[k]*1000)for k in ('x','y')]
 assert [float(row[k])for k in ('幅(mm)','奥行(mm)','高さ(mm)','回転(度)')]==[round(f[k]*1000,3)for k in ('width','depth','height')]+[f['rotation']]
spec=csvrows('specifications.csv');assert len(spec)==len(fx) and all(row['寸法比較']=='match' for row in spec)
assert len(csvrows('zones.csv'))==7
root=ET.parse(A/'before.svg').getroot();assert root.attrib['width']=='420mm' and root.attrib['height']=='297mm'
scale=float(root.attrib['data-scale-svg-units-per-meter']);assert root.attrib['data-scale-denominator']=='100'
polys={n.attrib['data-fixture-id']:n.attrib for n in root.iter()if 'data-fixture-id'in n.attrib and n.tag.endswith('polygon')};assert set(polys)==set(fx)
for id,f in fx.items():
 e=polys[id];assert [float(e[k])for k in ['data-registered-width-mm','data-registered-depth-mm','data-plan-x-min-mm','data-plan-y-min-mm','data-plan-x-width-mm','data-plan-y-width-mm']]==[round(f[k]*1000,3)for k in ('width','depth','x','y','width','depth')]
g={n.attrib['data-opening-id']:n for n in root.iter()if 'data-opening-id'in n.attrib};assert set(g)==set(ops)
openingWidths={}
for id,o in ops.items():
 n=g[id];j=[v for v in n.iter()if v.attrib.get('data-role')=='opening-jamb'];assert len(j)==2
 points=[[(float(v.attrib['x1'])+float(v.attrib['x2']))/2,(float(v.attrib['y1'])+float(v.attrib['y2']))/2]for v in j]
 width=math.dist(*points)/scale*1000;assert abs(width-o['width']*1000)<.01
 openingWidths[id]=width
doc=ezdxf.readfile(A/'before.dxf');assert doc.dxfversion=='AC1009';ents=list(doc.modelspace());seen={}
for idx,e in enumerate(ents):
 if e.dxftype()!='LINE' or e.dxf.layer not in ('FIXTURE','FIXTURE_CEILING_PROJECTION') or not e.has_xdata('FLOORPLAN'):continue
 tags=[x.value for x in e.get_xdata('FLOORPLAN')if x.code==1000]
 parts=[re.fullmatch(r'FIXTURE_ID UTF8HEX (\d+)/(\d+) (.*)',v)for v in tags if v.startswith('FIXTURE_ID UTF8HEX ')]
 if not parts:continue
 assert all(parts);assert len(parts)==int(parts[0].group(2)) and [int(x.group(1))for x in parts]==list(range(1,len(parts)+1))
 k=bytes.fromhex(''.join(x.group(3)for x in parts)).decode();assert k not in seen;f=fx[k]
 lines=ents[idx:idx+4];assert len(lines)==4 and all(q.dxftype()=='LINE'and q.dxf.layer==e.dxf.layer for q in lines)
 corners={tuple(round(v,6)for v in q.dxf.get(t))for q in lines for t in ['start','end']}
 expected={(round(x,6),round(12.8-y,6),0.)for x in [f['x'],f['x']+f['width']]for y in [f['y'],f['y']+f['depth']]};assert corners==expected
 seen[k]=sorted(corners)
assert set(seen)==set(fx)
result={'terminal':'MUGI_PUBLIC_CAD_EXACT_SOURCE_FIXTURE_OPENING_REFERENCE_PASS','fixtureCount':len(fx),'svgOpeningCount':6,'A3ScaleDenominator':100,'sourceSvgOpeningWidthMm':openingWidths,'independentDxfMeterFixtureCorners':seen,'allSixPublicExportsRawRepeat':True,'scope':'SVG A3 source mm and jamb widths, DXF R12 meter fixture outlines, CSV source identity/dims; no formal JIS or construction certification'}
O.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(result['terminal'])
