"""Read actual ZIP independently (stdlib), validate all native row IDs and full text, then actual Inkscape reference PNGs only."""
from pathlib import Path as P
import hashlib,json,zipfile,re,subprocess,sys
from lxml import etree as E
from PIL import Image
A=P('/tmp/hibiki-continuation-zip-1319-actual');S=P('/tmp/hibiki-continuation-zip-1319-private')
H=lambda b:hashlib.sha256(b).hexdigest();N={'s':'http://www.w3.org/2000/svg'}
r=json.loads((A/'receipt.json').read_bytes());assert r['terminal']=='HIBIKI_CONTINUATION_ZIP_RAW_ONLY_PENDING_INDEPENDENT'
hold='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）'
assert r['ordinaryA0Hold']==r['ordinaryA1Hold']==hold
assert (A/'A0-ordinary.dxf').read_bytes()==(A/'A1-ordinary.dxf').read_bytes()
for k,v in r['outputs'].items():b=(A/k).read_bytes();assert len(b)==v['bytes'] and H(b)==v['sha256'],k
native=(S/'assets/samples/fictional-projects/hibiki-original.floorplan.json').read_bytes();assert H(native)==r['nativeInputSHA']=='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd';d=json.loads(native)
canonical=(A/'source.canonical.json').read_bytes();assert H(canonical)==r['canonicalSHA']
members=['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg']
archive=(A/'continuation-reference.zip').read_bytes()
with zipfile.ZipFile(A/'continuation-reference.zip')as z:
 assert z.testzip()is None and z.namelist()==members
 for name in members:assert z.read(name)==(A/name).read_bytes()
m=json.loads((A/'manifest.json').read_bytes());assert m['primary']['file'] is None and m['primary']['state']=='ordinary-single-sheet-hold' and m['primary']['reason']==hold
assert m['packageContentsComplete'] is True and not m['primaryPlanRendered'] and not m['drawingSetComplete'] and not m['jisCertification'] and not m['physicalAdmission']
assert m['source']['documentSHA256']==H(canonical) and m['source']['projectId']==d['project']['id'] and m['source']['levelId']=='level_ground'
assert m['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':0}
cm=m['continuationSourceManifest'];rows=cm['rows'];assert len(rows)==16
assert [v['sourceId']for v in rows if v['role']=='zone-native']==[z['id']for z in d['zones']]
assert [v['sourceId']for v in rows if v['role']=='opening-native']==[o['id']for o in d['openings']]
assert len({v['rowId']for v in rows})==16
lookup={v['rowId']:v for v in rows};seen=[]
pages=[]
for f in m['continuationFiles']:
 path=f['path'];raw=(A/path).read_bytes();assert H(raw)==f['sha256'] and len(raw)==f['bytes'] and f['scale']=='NTS'
 t=E.fromstring(raw,E.XMLParser(resolve_entities=False,no_network=True))
 assert t.get('width')=='420mm' and t.get('height')=='297mm' and t.get('viewBox')=='0 0 1400 990'
 assert t.get('data-scale-label')=='NTS' and t.get('data-primary-plan-rendered')=='false' and t.get('data-drawing-set-complete')=='false' and t.get('data-source-document-sha256')==H(canonical)
 assert t.get('data-sheet-id')==f['sheetId'] and t.get('data-sheet-number')==f['sheetNumber']
 rowNodes=t.xpath('//s:g[@data-role="continuation-row"]',namespaces=N);assert [x.get('data-row-id')for x in rowNodes]==f['rowIds']
 for x in rowNodes:
  row=lookup[x.get('data-row-id')];assert row['sourceId']==x.get('data-source-id') and row['role']==x.get('data-source-role')
  groups={}
  for line in x.xpath('s:text[@data-role="continuation-row-line"]',namespaces=N):assert line.get('font-size')=='14';groups.setdefault(int(line.get('data-group-index')),[]).append(line.text or '')
  assert [''.join(v)for k,v in sorted(groups.items())]==row['sourceText']
  assert [v for k,v in sorted(groups.items())]==row['lines'];seen.append(row['rowId'])
 png=A/(f['sheetNumber']+'.png');assert not png.exists()
 log=A/(f['sheetNumber']+'-inkscape.log')
 with log.open('xb')as out:cp=subprocess.run(['inkscape',str(A/path),'--export-type=png','--export-filename='+str(png),'--export-width=1400','--export-height=990'],stdout=out,stderr=subprocess.STDOUT)
 assert cp.returncode==0
 with Image.open(png)as im:assert im.size==(1400,990)
 pages.append({'path':path,'svgSHA256':H(raw),'svgBytes':len(raw),'pngSHA256':H(png.read_bytes()),'pngBytes':png.stat().st_size,'pngSize':[1400,990],'rowCount':len(rowNodes),'scale':'NTS'})
assert seen==[r['rowId']for r in rows]
out={'terminal':'HIBIKI_CONTINUATION_ZIP_RAW_AND_RENDERED_REFERENCE_ONLY','archiveSHA256':H(archive),'archiveBytes':len(archive),'members':members,'crcExact':True,'allRawMembersExact':True,'sourceSHA256':H(canonical),'ordinaryA0A1HoldExact':True,'ordinaryDxfRawExact':True,'rowsExhaustiveExact':True,'nativeZones':9,'nativeOpenings':7,'pages':pages,'primaryPlanRendered':False,'drawingSetComplete':False,'visualReviewRequired':True,'jisCertification':False,'physicalAdmission':False,'publicExport':False}
with (A/'independent-render.json').open('x')as f:json.dump(out,f,ensure_ascii=False,indent=2);f.write('\n')
print(out['terminal'],[(p['path'],p['rowCount'])for p in pages])
