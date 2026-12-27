"""Independent CAD source XFX reference audit; ordinary old non-target exact."""
import pathlib,sys,hashlib,json,csv,math,xml.etree.ElementTree as ET,ezdxf,re
A,B,P,O=map(pathlib.Path,sys.argv[1:]);d=json.loads(P.read_text());H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
new={f['id']:f for f in d['fixtures']if f['assetPresetId']=='panasonic-xfx450denle9'};assert len(new)==12
def rows(q,k):
 with (q/('before.'+k)).open(encoding='utf-8-sig',newline='')as f:return list(csv.DictReader(f))
for k in ['fixtures.csv','specifications.csv']:
 a=rows(A,k);b=rows(B,k);assert len(a)==17 and len(b)==29 and [x for x in b if x['什器ID']not in new]==a
 n=[x for x in b if x['什器ID']in new];assert {x['什器ID']for x in n}==set(new)
 if k=='fixtures.csv':
  assert all(x['FL下端参考(mm)']=='2890' and x['型番']=='XFX450DEN LE9' for x in n)
 else:assert all(x['登録製品ID']=='panasonic-xfx450denle9' and x['寸法比較']=='match' for x in n)
assert H(A/'before.zones.csv')==H(B/'before.zones.csv')
a=ET.parse(A/'before.svg').getroot();b=ET.parse(B/'before.svg').getroot();assert a.attrib==b.attrib
def fx(rt):return {o.attrib['data-fixture-id']:o.attrib for o in rt.iter() if 'data-fixture-id'in o.attrib and o.tag.endswith('polygon')}
a0,b0=fx(a),fx(b);assert len(a0)==17 and len(b0)==29 and {k:v for k,v in b0.items()if k not in new}==a0
for k in new:
 z=b0[k];assert z['data-projection-purpose']=='ceiling-light' and z['data-ceiling-host-status']=='valid' and z['data-reference-fl-base-mm']=='2890' and z['stroke-dasharray']=='5 3'
def evidence(rt,attr):return [ET.tostring(x)for x in rt.iter()if attr in x.attrib]
for attr in ['data-opening-id','data-ceiling-id','data-ceiling-schedule-row']:assert evidence(a,attr)==evidence(b,attr)
cover=[z for z in b.iter()if z.attrib.get('data-role')=='fixture-xfx-cover-reference'];assert len(cover)==12 and not any(n.attrib.get('data-role')=='fixture-xfx-cover-reference'for n in a.iter())
s=float(b.attrib['data-scale-svg-units-per-meter'])
for x in cover:
 assert x.attrib['data-reference-kind']=='independent-static-approximation' and abs(float(x.attrib['width'])/s*1000-1210)<.01 and abs(float(x.attrib['height'])/s*1000-76)<.01
def normal(e):
 vals={k:v for k,v in e.dxf.all_existing_dxf_attribs().items()if k not in ('handle','owner')};tags=[(t.code,t.value)for t in e.get_xdata('FLOORPLAN')]if e.has_xdata('FLOORPLAN')else []
 return e.dxftype(),vals,tags
x=list(ezdxf.readfile(A/'before.dxf').modelspace());y=list(ezdxf.readfile(B/'before.dxf').modelspace());layer='FIXTURE_CEILING_PROJECTION';assert not any(e.dxf.layer==layer for e in x);lights=[e for e in y if e.dxf.layer==layer];assert len(lights)==48 and all(e.dxftype()=='LINE'for e in lights)
assert [normal(e)for e in x]==[normal(e)for e in y if e.dxf.layer!=layer]
seen={}
for i,e in enumerate(lights):
 if not e.has_xdata('FLOORPLAN'):continue
 tags=[t.value for t in e.get_xdata('FLOORPLAN')if t.code==1000];parts=[re.fullmatch(r'FIXTURE_ID UTF8HEX (\d+)/(\d+) (.*)',v)for v in tags if v.startswith('FIXTURE_ID UTF8HEX ')]
 if not parts:continue
 assert all(parts) and len(parts)==int(parts[0].group(2));k=bytes.fromhex(''.join(z.group(3)for z in parts)).decode();assert k in new and k not in seen
 assert {'PROJECTION_PURPOSE=CEILING_LIGHT','CEILING_HOST_STATUS=VALID','FL_BASE_MM=2890'}.issubset(tags)
 v=new[k];es=lights[i:i+4];assert len(es)==4;pts={tuple(round(q,6)for q in t.dxf.get(z))for t in es for z in ('start','end')};exp={(round(xx,6),round(12.8-yy,6),0)for xx in (v['x'],v['x']+v['width'])for yy in (v['y'],v['y']+v['depth'])};assert pts==exp;seen[k]=sorted(pts)
assert set(seen)==set(new)
O.write_text(json.dumps({'terminal':'MUGI_XFX12_CAD_SOURCE_REFERENCE_PASS','newFixtureIds':sorted(new),'xfxCadLineCount':48,'oldDxfEntitiesExact':True,'oldSvgFixturePolygonAttrsExact':True,'oldSvgOpeningCeilingExact':True,'oldFixtureSpecCsvRowsExact':True,'zoneCsvBytesExact':True,'projectionFLmm':2890,'dxfCorners':seen,'scope':'source drawing reference, no installation or compliance'},ensure_ascii=False,indent=2)+'\n')
