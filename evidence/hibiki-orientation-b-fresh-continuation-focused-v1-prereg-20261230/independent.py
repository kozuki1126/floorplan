from pathlib import Path as P
import hashlib, json, zipfile, xml.etree.ElementTree as ET, sys
W=P(sys.argv[1])
def h(b):return hashlib.sha256(b).hexdigest()
old='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'
new='e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f'
revision='2026-12-27T09:00:00.000Z'
ordinary='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）'
A=(W/'source-a0.json').read_bytes(); B=(W/'source-b.json').read_bytes(); A1=(W/'source-a1.json').read_bytes()
assert h(A)==h(A1)==old and A==A1 and h(B)==new
a=json.loads(A);b=json.loads(B);assert b['updatedAt']==a['updatedAt']==revision and len(b['fixtures'])==28 and len(b['zones'])==9 and len(b['openings'])==7
assert b['fixtures'][19]['rotation']==270 and a['fixtures'][19]['rotation']==90 and b['fixtures'][19]['id']=='fixture-fictional-mini-super-hibiki-20261227-freezer-shop'
inverse=json.loads(B);inverse['fixtures'][19]['rotation']=90;assert inverse==a
receipt=json.loads((W/'qualification-receipt.json').read_bytes());scope=json.loads((W/'scope-negatives.json').read_bytes()); Z=(W/'fresh-B.zip').read_bytes()
assert receipt['archiveSHA256']==h(Z) and receipt['archiveBytes']==len(Z) and receipt['sourceRawSHA256']==receipt['sourceCanonicalSHA256']==new
assert receipt['baselineInverseCanonicalSHA256']==old and receipt['sourceRevision']==revision and receipt['ordinaryPrimaryHold']==ordinary and receipt['rowCounts']==[9,7] and receipt['repeatGeneratedByteExact'] and receipt['previousH1ArchiveNotUsed']
assert all(scope[k] is True for k in ('exactBEligibility','oldSourceDenied','disabledNoSave','sameTickDuplicateBusy','staleOwnerNoSave','staleEpochNoSave','changedLiveNoSave','cancelNoSave','invalidateNoSave'))
flags=['primaryPlanRendered','drawingSetComplete','publicExport','physicalAdmission','jisCertification']
assert all(receipt[k] is False for k in flags)
with zipfile.ZipFile(W/'fresh-B.zip') as z:
 names=['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg']; assert z.namelist()==names and z.testzip() is None
 proofs=[]
 for name in names:
  d=z.read(name);i=z.getinfo(name);proofs.append({'path':name,'bytes':len(d),'sha256':h(d),'crc32':format(i.CRC,'08x')})
 assert proofs==receipt['memberProofs']
 m=json.loads(z.read('manifest.json'));assert m['source']=={'projectId':b['project']['id'],'levelId':'level_ground','revision':revision,'documentSHA256':new}
 assert m['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':0}
 assert m['primary']['file'] is None and m['primary']['reason']==ordinary and m['primary']['state']=='ordinary-single-sheet-hold'
 assert all(m[k] is False for k in flags)
 sm=m['continuationSourceManifest'];assert sm['source']==m['source'];rows=sm['rows'];ids=[r['rowId'] for r in rows];assert len(rows)==len(set(ids))==16
 assert [r['sourceId'] for r in rows if r['role']=='zone-native']==[q['id'] for q in b['zones']]
 assert [r['sourceId'] for r in rows if r['role']=='opening-native']==[q['id'] for q in b['openings']]
 assert [r['source']['name'] for r in rows if r['role']=='zone-native']==[q['name'] for q in b['zones']]
 assert [r['source']['name'] for r in rows if r['role']=='opening-native']==[q['name'] for q in b['openings']]
 seen=[];sheets=[];ns='{http://www.w3.org/2000/svg}'
 for name,pin,expected_count in zip(names[2:],m['continuationFiles'],[9,7],strict=True):
  raw=z.read(name); assert old.encode() not in raw and pin['path']==name and pin['sha256']==h(raw) and pin['bytes']==len(raw) and pin['scale']=='NTS'
  root=ET.fromstring(raw); assert root.tag==ns+'svg' and root.get('width')=='420mm' and root.get('height')=='297mm' and root.get('viewBox')=='0 0 1400 990'
  assert root.get('data-source-document-sha256')==new and root.get('data-document-revision')==revision and root.get('data-primary-plan-rendered')=='false' and root.get('data-drawing-set-complete')=='false' and root.get('data-scale-label')=='NTS' and root.get('data-drafting-certification')=='none'
  nodes=[x for x in root.iter() if x.get('data-role')=='continuation-row'];page_ids=[x.get('data-row-id') for x in nodes]; assert len(nodes)==expected_count and page_ids==pin['rowIds']
  y=194
  for node,rid in zip(nodes,page_ids,strict=True):
   row=next(r for r in rows if r['rowId']==rid);assert node.get('data-source-id')==row['sourceId'] and node.get('data-source-role')==row['role']
   yy=float(node.get('data-y'));height=float(node.get('data-height'));assert yy==y and height>=60 and yy+height<=824;y=yy+height
   cells=[v for v in node.iter() if v.get('data-role')=='table-cell'];assert len(cells)==len(row['displayCells'])
   for cell,expected in zip(cells,row['displayCells'],strict=True):
    text=[v.text or '' for v in cell.iter() if v.get('data-role')=='table-cell-line']
    assert text==expected['lines'] and ''.join(text)==cell.get('data-value')==expected['value']
   if row['role']=='zone-native':assert row['displayCells'][1]['value']==row['source']['name'] # B generic names, no borrowed old-source-only localization
  seen+=page_ids;sheets.append({'path':name,'rows':len(nodes),'sourceSHA256':new,'fitModelBottomSVG':y,'sha256':h(raw)})
 assert seen==ids
out={'terminal':'INDEPENDENT_ACTUAL_B_TABLES_NATIVE_SCOPE_ONLY','A0A1BytesExact':True,'singleNativeRotationInverse':True,'sourceB':new,'sourceRevision':revision,'ordinaryHold':ordinary,'actualZipSHA256':h(Z),'actualZipBytes':len(Z),'memberProofs':proofs,'sheets':sheets,'actualRoster':names,'staleOwnerAndSourceNegatives':True,'rasterActual':False,'primaryPlanRendered':False,'drawingSetComplete':False,'physicalAdmission':False,'publicExport':False,'jisCertification':False}
with(W/'independent.json').open('x') as f:f.write(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(out['terminal'])
