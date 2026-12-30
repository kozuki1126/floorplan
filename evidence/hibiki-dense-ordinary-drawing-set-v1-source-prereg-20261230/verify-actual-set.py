"""Future independent XML/ZIP check. Not executed against actual set yet."""
import hashlib,json,sys,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
raw=Path(sys.argv[1]).read_bytes(); source_hash=sys.argv[2]; mode=sys.argv[3]
assert hashlib.sha256(raw).hexdigest()==source_hash
document=json.loads(raw); archive=Path(sys.argv[4]); prefix=Path(sys.argv[5]).read_bytes()
assert mode in ('jis','fit')
H=lambda b:hashlib.sha256(b).hexdigest()
n=lambda x:x.tag.rsplit('}',1)[-1]
texts=lambda e:''.join(e.itertext())
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 m=json.loads(z.read('manifest.json'))
 assert m['source']['documentSHA256']==source_hash and m['mode']==mode
 assert m['primary']['commonPrefixSHA256']==H(prefix)
 assert m['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':0}
 assert m['visualAdmission'] is False and m['jisCertification'] is False and m['nativeMutation'] is False and m['normalExportReplacement'] is False
 index=m['pageIndex']; assert z.namelist()==['README.txt','manifest.json']+[p['path'] for p in index]
 assert [p['page'] for p in index]==list(range(1,len(index)+1))
 assert len({p['number'] for p in index})==len(index)
 assert [p['sourceId'] for p in m['rows']]==[q['id'] for q in document['zones']+document['openings']]
 assert [p['source']['name'] for p in m['rows']]==[q['name'] for q in document['zones']+document['openings']]
 assert [r for p in index for r in p['rowIds']]==[r['rowId'] for r in m['rows']]
 xml_ids=[]
 for k,p in enumerate(index):
  b=z.read(p['path']); assert H(b)==p['sha256'] and len(b)==p['bytes']; root=ET.fromstring(b)
  assert root.attrib['width']=='420mm' and root.attrib['height']=='297mm'
  if k==0:
   assert p['number']=='FP-01' and p['scale']==('1:100' if mode=='jis' else 'NTS')
   assert b.startswith(prefix+b'\n')
   elems=list(root.iter()); assert any(e.attrib.get('data-role')=='phase-legend' for e in elems)
   assert any('施工・申請用途不可' in texts(e) for e in elems if n(e)=='text')
   idx=[e for e in elems if e.attrib.get('data-role')=='dense-set-page-links'];assert len(idx)==1
   links=json.loads(texts(idx[0]));assert links['sourceSHA256']==source_hash and [x['sheetNumber'] for x in links['pages']]==[q['number'] for q in index[1:]]
   assert links['missingPlanLabels']==[r['number'] for r in m['missingPlanLabels']]
  else:
   assert root.attrib['data-primary-page-required']=='true' and root.attrib['data-primary-drawing-number']=='FP-01' and p['scale']=='NTS'
   assert root.attrib['data-source-document-sha256']==source_hash
   rows=[e for e in root.iter() if e.attrib.get('data-role')=='continuation-row']
   assert [r.attrib['data-row-id'] for r in rows]==p['rowIds']
   for r in rows:
    rowid=r.attrib['data-row-id'];xml_ids.append(rowid);mr=next(v for v in m['rows'] if v['rowId']==rowid)
    assert mr['sourceId']==r.attrib['data-source-id']
    cells=[e for e in r if e.attrib.get('data-role')=='table-cell']
    assert len(cells)==len(mr['displayCells'])
    for i,cell in enumerate(cells):
     value=cell.attrib['data-value']
     assert value==mr['displayCells'][i]['value']==''.join(texts(t) for t in cell if t.attrib.get('data-role')=='table-cell-line')
     assert all(t.attrib['font-size']=='14' for t in cell if t.attrib.get('data-role')=='table-cell-line')
    if mr['role']=='opening-native':
     assert cells[1].attrib['data-value']==mr['primaryRow']['mark']+' '+mr['source']['name']
    elif not mr['primaryRow']['labelPresent']:
     assert '平面札なし・原点' in cells[1].attrib['data-value']
 assert xml_ids==[r['rowId'] for r in m['rows']]
 print(json.dumps({'actualZipSha256':H(archive.read_bytes()),'sourceSha256':source_hash,'pages':len(index),'rows':len(xml_ids),'mode':mode,'xmlReadback':True,'visualAdmission':False},ensure_ascii=False))
