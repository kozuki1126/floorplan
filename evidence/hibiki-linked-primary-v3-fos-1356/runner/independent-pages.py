"""Independent stdlib ZIP, complete FP-01 + two linked complete SVGs, actual raster/glyph bounds. No ordinary/JIS certification."""
from pathlib import Path as P
from lxml import etree as E
from PIL import Image
import numpy as np,hashlib,json,math,subprocess,csv,io,zipfile,zlib
A=P('/tmp/hibiki-linked-primary-v3-fos-1356-actual');O=P('/tmp/dense-primary-observer-v1-1350-actual');M=P('/tmp/hibiki-zone6-boundary-mark-v1-direct-1352-actual');V=P('/tmp/hibiki-continuation-table-v2-actual')
H=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_bytes());N={'s':'http://www.w3.org/2000/svg'}
r=read(A/'receipt.json');m=read(A/'manifest.json');d=read(A/'source.canonical.json');obs=read(A/'observation.json')
assert r['terminal']=='HIBIKI_LINKED_PRIMARY_REFERENCE_V3_RAW_PENDING_INDEPENDENT' and r['primaryReferenceRendered'] and r['referencePageSetComplete']
assert not any(r[k]for k in ['drawingSetComplete','jisCertification','physicalAdmission','publicExport'])
for k,v in r['outputs'].items():b=(A/k).read_bytes();assert v=={'bytes':len(b),'sha256':H(b)}
assert (A/'source.canonical.json').read_bytes()==(O/'source.canonical.json').read_bytes()==(V/'source.canonical.json').read_bytes()
assert (A/'A0-ordinary.dxf').read_bytes()==(A/'A1-ordinary.dxf').read_bytes()==(O/'A0-ordinary.dxf').read_bytes()
a0=(A/'original-prefix.fragment.txt').read_bytes();fixed=(A/'corrected-prefix.fragment.txt').read_bytes()
assert a0==(O/'primary-common-prefix.fragment.txt').read_bytes() and fixed==(M/'b.fragment.txt').read_bytes() and fixed.startswith(a0+b'\n')
zipPath=A/'linked-primary-reference-v3.zip';assert zipPath.read_bytes()==(P('/tmp/hibiki-linked-primary-v3-1352-actual')/'linked-primary-reference-v3.zip').read_bytes();assert H(zipPath.read_bytes())==r['archiveSHA']
members=['README.txt','manifest.json','sheets/FP-01.svg','sheets/FP-01-Z01.svg','sheets/FP-01-O01.svg'];proofs=[]
with zipfile.ZipFile(zipPath)as z:
 assert z.namelist()==members and z.testzip()is None
 for n in members:
  b=z.read(n);i=z.getinfo(n);assert b==(A/n).read_bytes() and i.compress_type==zipfile.ZIP_STORED and not i.is_dir()
  crc=f'{zlib.crc32(b)&0xffffffff:08x}';assert i.CRC==int(crc,16);proofs.append({'path':n,'bytes':len(b),'sha256':H(b),'crc32':crc})
assert proofs==r['memberProofs']
assert m['source']['documentSHA256']==H((A/'source.canonical.json').read_bytes()) and m['sourceRowCount']==16 and m['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':0}
assert m['referencePageSetComplete'] and m['primaryReferenceRendered'] and not any(m[k]for k in ['drawingSetComplete','jisCertification','physicalAdmission','publicExport'])
assert m['ordinaryPrimaryHold']==r['ordinaryPrimaryHold']=='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）'
raw=(A/members[2]).read_bytes();assert raw.startswith(fixed+b'\n') and raw.endswith(b'</svg>')
primary=E.fromstring(raw,E.XMLParser(resolve_entities=False,no_network=True))
assert primary.get('width')=='420mm' and primary.get('height')=='297mm' and primary.get('viewBox')=='0 0 1400 990'
assert primary.get('data-drawing-number')==m['primary']['sheetNumber']=='FP-01' and primary.get('data-drawing-identity')==m['primary']['sheetId']==obs['drawingIdentity']
assert primary.get('data-scale-label')==m['primary']['scale']=='1:100' and float(primary.get('data-physical-mm-per-meter'))==10 and abs(float(primary.get('data-scale-svg-units-per-meter'))-33.333333333333336)<1e-6
assert m['primary']['bytes']==len(raw) and m['primary']['sha256']==H(raw)
zoneMarks=primary.xpath('//s:g[@data-zone-label]',namespaces=N);assert [int(x.get('data-zone-label'))for x in zoneMarks]==[1,2,3,4,5,7,8,9,6]
assert zoneMarks[-1].get('data-source-zone-id')==d['zones'][5]['id']
openingMarks=primary.xpath('//s:g[@data-opening-id and @data-opening-mark]',namespaces=N);tags=primary.xpath('//s:g[@data-role="opening-tag"]',namespaces=N)
assert [x.get('data-opening-id')for x in openingMarks]==[o['id']for o in d['openings']]
marks=[x.get('data-opening-mark')for x in openingMarks];assert marks==[x.get('data-opening-tag')for x in tags]==['D01','D02','W01','W02','D03','P01','P02']
assert len(primary.xpath('//s:polygon[@data-fixture-id]',namespaces=N))==28 and set(x.get('data-fixture-id')for x in primary.xpath('//s:polygon[@data-fixture-id]',namespaces=N))==set(x['id']for x in d['fixtures'])
assert set(x.get('data-wall-id')for x in primary.xpath('//s:polygon[@data-wall-id]',namespaces=N))==set(x['id']for x in d['walls'])
for role,key in [('frontage-dimension','frontage'),('depth-dimension','depth')]:
 x=primary.xpath(f'//s:text[@data-role="{role}"]',namespaces=N);assert len(x)==1 and int(x[0].get('data-dimension-value-mm'))==round(d['project'][key]*1000)
bar=primary.xpath('//s:rect[@data-role="scale-bar-segment"]',namespaces=N);assert abs(sum(float(x.get('width'))for x in bar)-5*obs['scale']['svgUnitsPerMeter'])<1e-7
phase=primary.xpath('//s:g[@data-role="phase-legend"]/s:text',namespaces=N);assert [x.text for x in phase]==['新設','既存','撤去']
index=primary.xpath('//s:g[@data-role="linked-continuation-sheet-index"]',namespaces=N);assert len(index)==1 and index[0].get('data-reference-page-count')=='3'
indexMeta=json.loads(index[0].xpath('s:metadata[@data-role="linked-continuation-page-index"]',namespaces=N)[0].text)
assert indexMeta['pages']==m['primary']['continuationRefs'] and indexMeta['primaryDrawingNumber']=='FP-01'
indexText=[x.text for x in primary.xpath('//s:text[@data-role="linked-index-line"]',namespaces=N)]
assert 'FP-01-Z01　ゾーン表' in indexText and 'FP-01-O01　開口・建具表'in indexText and '壁 新71.2m / 既0.0m / 撤0.0m'in indexText and '垂直動線なし｜天井なし'in indexText
assert not primary.xpath('//*[@data-opening-schedule-row]',namespaces=N)
title=primary.xpath('//s:text[@data-role="title-block-drawing-contract"]',namespaces=N);assert len(title)==1 and '図番 FP-01' in ''.join(title[0].itertext()) and '尺度 1:100'in ''.join(title[0].itertext())
assert '初期検討用図面（施工・申請用途不可）' in raw.decode()
old=read(V/'manifest.json');rows=[x for p in m['continuation']for x in p['rows']]
assert [{k:x[k]for k in ('rowId','sourceId','source','sourceText')}for x in rows]==[{k:x[k]for k in ('rowId','sourceId','source','sourceText')}for x in old['rows']]
assert [x['mark']for x in rows[:9]]==[str(i)for i in range(1,10)] and [x['mark']for x in rows[9:]]==marks
# Raster native pages, then add diagnostic text IDs only and require decoded exact.
def render(name,xml):
 svg=A/(name+'.qa.svg');png=A/(name+'.png');svg.write_bytes(xml)
 with (A/(name+'-inkscape.log')).open('xb')as log:
  cp=subprocess.run(['inkscape',str(svg),'--export-type=png','--export-filename='+str(png),'--export-width=1400','--export-height=990'],stdout=log,stderr=subprocess.STDOUT)
 assert cp.returncode==0
 with Image.open(png)as im:assert im.size==(1400,990);return np.array(im.convert('RGB'))
def box(q):
 sx=(420/25.4*96)/1400;sy=(297/25.4*96)/990;x,y,w,h=q;return (x/sx,y/sy,(x+w)/sx,(y+h)/sy)
def gap(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def query(c,name,glyphs):
 xml=E.tostring(c,encoding='UTF-8');qimg=render(name+'-query',xml);vals=subprocess.check_output(['inkscape',str(A/(name+'-query.qa.svg')),'--query-all'])
 (A/(name+'-query.csv')).write_bytes(vals)
 q={v[0]:box(list(map(float,v[1:])))for v in csv.reader(io.StringIO(vals.decode()))if len(v)==5}
 assert all(k in q for k in glyphs);return qimg,q
images=[]
# Complete primary: index and title glyphs independently bounded, phase/scale text retained.
im=render('FP-01',raw);tree=E.fromstring(raw);glyphs={};indexIDs=[];titleIDs=[]
def mark(node,rect,group):
 k='audit-glyph-'+str(len(glyphs));assert node.get('id')is None;node.set('id',k);glyphs[k]=rect;group.append(k)
for node in tree.xpath('//s:text[@data-role="linked-index-line"]',namespaces=N):
 mark(node,(854,70,1330,702),indexIDs)
tb=tree.xpath('//s:rect[@data-role="title-block"]',namespaces=N)[0];tx=float(tb.get('x'));ty=float(tb.get('y'));tw=float(tb.get('width'));th=float(tb.get('height'))
for node in tree.xpath('//s:text[@y]',namespaces=N):
 if node.get('id')is None and float(node.get('y'))>=ty and node.get('transform')is None:
  mark(node,(tx,ty,tx+tw,ty+th),titleIDs)
assert len(indexIDs)==14 and len(titleIDs)>=6
qi,q=query(tree,'FP-01',glyphs);assert np.array_equal(im,qi)
def margin(v,b):return min(v[0]-b[0],v[1]-b[1],b[2]-v[2],b[3]-v[3])
mi=min(margin(q[k],glyphs[k])for k in indexIDs);mt=min(margin(q[k],glyphs[k])for k in titleIDs)
assert mi>=3 and mt>=1,(mi,mt)
indexGap=min(gap(q[a],q[b])for i,a in enumerate(indexIDs)for b in indexIDs[i+1:]);assert indexGap>=2,indexGap
# Preserve actual corrected crop exactly: full primary added only outside prior crop.
oldRoot=b'width="420mm" height="297mm" viewBox="0 0 1400 990"';newRoot=b'width="940px" height="600px" viewBox="425 500 235 150"';assert raw.count(oldRoot)==1
crop=A/'FP-01-verified-marker-crop.svg';crop.write_bytes(raw.replace(oldRoot,newRoot,1));cropPng=A/'FP-01-verified-marker-crop.png'
with (A/'FP-01-verified-marker-crop-inkscape.log').open('xb')as log:
 cp=subprocess.run(['inkscape',str(crop),'--export-type=png','--export-filename='+str(cropPng),'--export-width=940','--export-height=600'],stdout=log,stderr=subprocess.STDOUT)
assert cp.returncode==0
with Image.open(cropPng)as x,Image.open(M/'b.crop.png')as y:assert np.array_equal(np.array(x.convert('RGB')),np.array(y.convert('RGB')))
images.append({'sheet':'FP-01','pngSHA256':H((A/'FP-01.png').read_bytes()),'size':[1400,990],'indexGlyphMargin':mi,'titleGlyphMargin':mt,'indexTextMinGap':indexGap,'priorMarkerCropDecodedExact':True})
for p in m['continuation']:
 raw=(A/'sheets'/p['filename']).read_bytes();assert len(raw)==p['bytes'] and H(raw)==p['sha256']
 t=E.fromstring(raw);assert t.get('data-sheet-number')==p['sheetNumber'] and t.get('data-primary-drawing-number')=='FP-01' and t.get('data-primary-drawing-identity')==obs['drawingIdentity'] and t.get('data-scale-label')=='NTS'
 assert t.get('data-source-document-sha256')==m['source']['documentSHA256']
 nodes=t.xpath('//s:g[@data-role="continuation-row"]',namespaces=N);assert [x.get('data-row-id')for x in nodes]==p['rowIds'] and [x.get('data-primary-mark')for x in nodes]==[r['mark']for r in p['rows']]
 cs=p['columns'];assert sum(c['width']for c in cs)==1260 and [x.text for x in t.xpath('//s:text[@data-role="column-header"]',namespaces=N)]==[c['label']for c in cs]
 glyphs={};ids=[]
 for i,x in enumerate(t.xpath('//s:text[@data-role="column-header"]',namespaces=N)):
  xx=70+sum(c['width']for c in cs[:i]);mark(x,(xx,154,xx+cs[i]['width'],194),ids)
 y=194
 for n,r0 in zip(nodes,p['rows']):
  assert n.get('data-source-id')==r0['sourceId'] and r0['y']==y
  cells=n.xpath('s:g[@data-role="table-cell"]',namespaces=N);assert len(cells)==len(cs);xx=70
  for i,(c,cn)in enumerate(zip(cs,cells)):
   assert cn.get('data-value')==r0['values'][i]
   lines=cn.xpath('s:text[@data-role="table-cell-line"]',namespaces=N);assert [x.text for x in lines]==r0['lines'][i] and ''.join(r0['lines'][i])==r0['values'][i]
   for x in lines:mark(x,(xx,y,xx+c['width'],y+r0['height']),ids)
   xx+=c['width']
  y+=r0['height'];assert y<=824
 name=p['sheetNumber'];im=render(name,raw);qi,q=query(t,name,glyphs);assert np.array_equal(im,qi)
 mg=min(margin(q[k],glyphs[k])for k in ids);assert mg>=3,(name,mg)
 images.append({'sheet':name,'pngSHA256':H((A/(name+'.png')).read_bytes()),'size':[1400,990],'actualCellGlyphMargin':mg,'rowCount':len(nodes),'actualGlyphCount':len(ids)})
out={'terminal':'HIBIKI_LINKED_PRIMARY_REFERENCE_V3_COMPLETE_3_PAGE_SCOPE_ONLY','archiveBytes':zipPath.stat().st_size,'archiveSHA256':H(zipPath.read_bytes()),'memberProofs':proofs,'primaryReferenceRendered':True,'referencePageSetComplete':True,'priorV3ZipRawExact':True,'ordinaryPrimaryHold':True,'sourceCommonGeometryAndVerifiedMarkerRawExact':True,'sourceRowsAndActualMarksExact':True,'primaryPhaseAndTitlePresent':True,'nativeZones':9,'nativeOpenings':7,'nativeFixtures':28,'pages':images,'drawingSetComplete':False,'publicExport':False,'physicalAdmission':False,'jisCertification':False,'wholeVisualReviewRequired':True}
with (A/'independent-pages.json').open('x')as f:json.dump(out,f,ensure_ascii=False,indent=2);f.write('\n')
print(out['terminal'],out['archiveBytes'],images)
