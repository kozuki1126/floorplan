"""Independent source ceiling CAD geometry and old non-target DXF entity invariant."""
import pathlib,sys,json,xml.etree.ElementTree as ET,math,ezdxf,hashlib
A,B,O=map(pathlib.Path,sys.argv[1:]);cid='ceiling-fictional-bakery-mugi-reference-v1';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for k in ['fixtures.csv','zones.csv','specifications.csv']:assert H(A/('before.'+k))==H(B/('before.'+k)),('non-target source CSV',k)
a=ET.parse(A/'before.svg').getroot();b=ET.parse(B/'before.svg').getroot();assert not any(n.attrib.get('data-ceiling-id')for n in a.iter());ceil=[n for n in b.iter()if n.attrib.get('data-ceiling-id')==cid];assert len(ceil)==1 and ceil[0].tag.endswith('polygon')
s=float(b.attrib['data-scale-svg-units-per-meter']);pts=[tuple(float(x)for x in p.split(','))for p in ceil[0].attrib['points'].split()];assert len(pts)==4;dims=[(max(p[i]for p in pts)-min(p[i]for p in pts))/s for i in (0,1)];assert all(abs(a-b)<1e-5 for a,b in zip(dims,[9.6,12.8]));assert ceil[0].attrib['data-ceiling-mark']=='C01' and 'FL+2.94m' in ''.join(ceil[0].itertext())
row=[n for n in b.iter()if n.attrib.get('data-ceiling-schedule-row')=='C01'];assert len(row)==1 and '2.94' in row[0].attrib['data-source-text']
def normal(e):
 vals={k:v for k,v in e.dxf.all_existing_dxf_attribs().items()if k not in ('handle','owner')};x=[(t.code,t.value)for t in e.get_xdata('FLOORPLAN')]if e.has_xdata('FLOORPLAN')else []
 return (e.dxftype(),vals,x)
x=ezdxf.readfile(A/'before.dxf');y=ezdxf.readfile(B/'before.dxf');assert x.dxfversion==y.dxfversion=='AC1009';xe=list(x.modelspace());ye=list(y.modelspace());assert not any(e.dxf.layer=='CEILING' for e in xe)
ce=[e for e in ye if e.dxf.layer=='CEILING'];labels=[e for e in ye if e.dxftype()=='TEXT' and e.dxf.text.startswith('CEILING_1')];assert len(ce)==4 and all(e.dxftype()=='LINE'for e in ce)and len(labels)==1 and 'FL+2.94m'in labels[0].dxf.text
corners={tuple(round(v,6)for v in e.dxf.get(t))for e in ce for t in ['start','end']};assert corners=={(a,b,0.)for a in [0.,9.6]for b in [0.,12.8]}
assert [normal(e)for e in xe]==[normal(e)for e in ye if e not in ce+labels],'non-target actual DXF modelspace entity changed'
O.write_text(json.dumps({'terminal':'MUGI_CEILING_CAD_SOURCE_REFERENCE_PASS','svgDimsM':dims,'svgCeilingMark':'C01','svgSchedule':row[0].attrib['data-source-text'],'dxfCeilingCornersM':sorted(corners),'dxfAddedCeilingLineCount':4,'dxfAddedCeilingTextCount':1,'otherDxfEntitiesExact':True,'sourceFixtureZoneSpecCsvExact':True,'scope':'ordinary CAD source reference, no JIS/installation/MEP approval'},ensure_ascii=False,indent=2)+'\n')
