"""Audit native manifest fields, cells, original V1 exact, actual text bboxes via nonvisual ID diagnostic, PNGs from original raw SVG."""
from pathlib import Path as P
import hashlib,json,subprocess,csv,io
from lxml import etree as E
from PIL import Image,ImageChops
A=P('/tmp/hibiki-continuation-table-v2-actual');OLD=P('/tmp/hibiki-continuation-zip-1319-actual')
H=lambda b:hashlib.sha256(b).hexdigest();N={'s':'http://www.w3.org/2000/svg'}
r=json.loads((A/'receipt.json').read_bytes());assert r['terminal']=='HIBIKI_FULL_WIDTH_TABLE_REFERENCE_RAW_PENDING_INDEPENDENT'
for k,v in r['outputs'].items():
 b=(A/k).read_bytes();assert [len(b),H(b)]==[v['bytes'],v['sha256']]
assert (A/'A0-ordinary.dxf').read_bytes()==(A/'A1-ordinary.dxf').read_bytes()==(OLD/'A0-ordinary.dxf').read_bytes()
assert (A/'source.canonical.json').read_bytes()==(OLD/'source.canonical.json').read_bytes()
m=json.loads((A/'manifest.json').read_bytes());old=json.loads((OLD/'manifest.json').read_bytes())['continuationSourceManifest']
assert m['source']==old['source'] and m['counts']==old['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':0}
keys=['rowId','sourceId','role','sourceText','source']
assert [[x[k]for k in keys]for x in m['rows']]==[[x[k]for k in keys]for x in old['rows']]
assert m['primary']['file'] is None and not any(m[k]for k in ['primaryPlanRendered','drawingSetComplete','physicalAdmission','jisCertification'])
assert [s['filename']for s in m['sheets']]==['A-01-Z01.svg','A-01-O01.svg']
res=[]
for f in m['sheets']:
 path=A/'sheets'/f['filename'];raw=path.read_bytes();assert H(raw)==f['sha256'] and len(raw)==f['bytes']
 assert (A/('A0-'+f['filename'])).read_bytes()==(OLD/'sheets'/f['filename']).read_bytes()
 t=E.fromstring(raw,E.XMLParser(resolve_entities=False,no_network=True))
 assert t.get('width')=='420mm' and t.get('height')=='297mm' and t.get('viewBox')=='0 0 1400 990' and t.get('data-scale-label')=='NTS'
 cols=m['columns'][f['kind']];assert sum(c['width']for c in cols)==1260
 assert [x.text for x in t.xpath('//s:text[@data-role="column-header"]',namespaces=N)]==[c['label']for c in cols]
 rows=[v for v in m['rows']if v['sheetId']==f['sheetId']]
 nodes=t.xpath('//s:g[@data-role="continuation-row"]',namespaces=N);assert [x.get('data-row-id')for x in nodes]==f['rowIds']==[v['rowId']for v in rows]
 # Nonvisual diagnostic IDs only. Require its independently rasterized pixels equal raw original.
 glyphs={}
 def mark(node,box):
  k='audit-glyph-'+str(len(glyphs));assert node.get('id')is None;node.set('id',k);glyphs[k]=box
 for i,header in enumerate(t.xpath('//s:text[@data-role="column-header"]',namespaces=N)):
  x=70+sum(c['width']for c in cols[:i]);mark(header,(x,154,x+cols[i]['width'],194))
 y=194
 for row,node in zip(rows,nodes):
  assert row['y']==y and int(node.get('data-y'))==y and row['height']==int(node.get('data-height'))
  assert row['sourceId']==node.get('data-source-id')and row['role']==node.get('data-source-role')
  y+=row['height'];assert y<=824
  cellnodes=node.xpath('s:g[@data-role="table-cell"]',namespaces=N);assert len(cellnodes)==len(cols)
  x=70
  for i,(c,cell,cn) in enumerate(zip(cols,row['displayCells'],cellnodes)):
   assert int(cn.get('data-x'))==x and int(cn.get('data-width'))==c['width'] and int(cn.get('data-column'))==i
   assert cn.get('data-value')==cell['value']
   lines=cn.xpath('s:text[@data-role="table-cell-line"]',namespaces=N)
   assert [line.text or ''for line in lines]==cell['lines'] and ''.join(cell['lines'])==cell['value']
   for line in lines:
    assert line.get('font-size')=='14';mark(line,(x,row['y'],x+c['width'],y))
   x+=c['width']
 diagnostic=A/(f['sheetNumber']+'-query.svg');diagnostic.write_bytes(E.tostring(t,encoding='UTF-8'))
 png=A/(f['sheetNumber']+'.png');dpng=A/(f['sheetNumber']+'-query.png')
 for src,dst in [(path,png),(diagnostic,dpng)]:
  assert not dst.exists()
  with (A/(dst.stem+'-inkscape.log')).open('xb')as o:
   ret=subprocess.run(['inkscape',str(src),'--export-type=png','--export-filename='+str(dst),'--export-width=1400','--export-height=990'],stdout=o,stderr=subprocess.STDOUT)
  assert ret.returncode==0
 with Image.open(png)as p,Image.open(dpng)as q:
  assert p.size==q.size==(1400,990) and ImageChops.difference(p.convert('RGB'),q.convert('RGB')).getbbox()is None
 query=subprocess.check_output(['inkscape',str(diagnostic),'--query-all']);(A/(f['sheetNumber']+'-query.csv')).write_bytes(query)
 queried={v[0]:list(map(float,v[1:]))for v in csv.reader(io.StringIO(query.decode())) if len(v)==5}
 margins=[]
 # Inkscape reports CSS pixels at native physical size; normalize to viewBox.
 sx=(420/25.4*96)/1400;sy=(297/25.4*96)/990
 for key,(x0,y0,x1,y1) in glyphs.items():
  assert key in queried,key
  x,y,w,h=queried[key];x/=sx;w/=sx;y/=sy;h/=sy
  margin=min(x-x0,y-y0,x1-x-w,y1-y-h);margins.append(margin)
  assert margin>=3.0,(f['filename'],key,margin)
 res.append({'filename':f['filename'],'rowCount':len(rows),'tableWidth':1260,'minActualGlyphMarginSvgUnits':min(margins),'actualGlyphCount':len(margins),'queryDiagnosticPixelExact':True,'svgSHA256':H(raw),'pngSHA256':H(png.read_bytes()),'pngSize':[1400,990]})
 print(res[-1])
with (A/'independent-render.json').open('x')as f:
 json.dump({'terminal':'HIBIKI_FULL_WIDTH_TABLE_REFERENCE_RAW_RASTER_GLYPH_ONLY','pages':res,'ordinaryA0A1HoldExact':True,'legacyRawSvgsExact':True,'ordinaryDxfRawExact':True,'sourceRowsExhaustiveExact':True,'primaryPlanRendered':False,'drawingSetComplete':False,'physicalAdmission':False,'jisCertification':False,'visualReviewRequired':True},f,ensure_ascii=False,indent=2);f.write('\n')
