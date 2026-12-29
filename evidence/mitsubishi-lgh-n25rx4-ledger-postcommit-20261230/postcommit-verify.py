"""Post-commit exact binary, source archive and ledger verification; no runtime mutation."""
import hashlib,tarfile,zipfile,io,base64,json,csv
from pathlib import Path
D=Path(__file__).parent;R=Path('/tmp/mitsubishi-lgh-n25rx4-source')
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
p=json.loads((D/'existing-archive-head-proof.json').read_text())
parts=sorted((R/'actual-git-chunks').glob('actual.*.b64'));pmap={q['path'].split('/')[-1]:q['oid']for q in p['rows']}
assert len(parts)==6 and all(git(v.read_bytes())==pmap[v.name]for v in parts)
archive=base64.b64decode(''.join(v.read_text()for v in parts),validate=True)
assert len(archive)==380964 and sha(archive)=='11067fa36501133fdb75a2e997d1191389e91db90a32d16669368de2716880f0'and archive==(R/'actual-exact.tar.xz').read_bytes()
receipt=json.loads((R/'actual-archive-receipt.json').read_text())
assert git((R/'actual-archive-receipt.json').read_bytes())==pmap['actual-archive-receipt.json']
assert git((R/'actual-manifest.json').read_bytes())==pmap['actual-manifest.json']
transport=(D/'postcommit-transport.zip').read_bytes();assert len(transport)==119711 and sha(transport)=='268bee4354296630980f0216839ed18ae5d3a0e849cfaddc2bbeb294ae6543f2'and git(transport)=='b3a284e1352a9197bf54a305e49b3177d0db2aac'
asset='mitsubishi-lgh-n25rx4-closed-layout-reference-UNADOPTED'
expected={'raw.json':'actual-run/raw-receipt.json',**{l+'.glb':'actual-NEW/'+asset+'-'+l+'.glb'for l in ('near','mid','far')}}
with tarfile.open(fileobj=io.BytesIO(archive),mode='r:xz')as t,zipfile.ZipFile(io.BytesIO(transport))as z:
 assert len(receipt['members'])==20 and t.getnames()==[q['path']for q in receipt['members']]
 for q in receipt['members']:
  b=t.extractfile(q['path']).read();assert len(b)==q['bytes']and sha(b)==q['sha256']
 assert z.testzip()is None and z.namelist()==list(expected)
 members={}
 for k,path in expected.items():
  b=z.read(k);assert b==t.extractfile(path).read();members[k]={'sha256':sha(b),'bytes':len(b),'exactSourceMember':path}
 q=json.loads(z.read('raw.json'));assert q['status']=='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY'
 for lod,r in zip(('near','mid','far'),q['rows']):
  assert r['lod']==lod and r['sha256']==members[lod+'.glb']['sha256']and r['bytes']==members[lod+'.glb']['bytes']and r['draws']==5 and len(r['rays'])==23 and r['sourceTriangleWindingExactAt0p001Mm'] and r['noExternalResources'] and not r['nativeAdmission'] and not r['visualAdmission']
 assert [sum(r['triangles'].values())for r in q['rows']]==[888,632,376]
old=(D/'branch-backlog.csv').read_bytes();new=(D/'postcommit-backlog.csv').read_bytes()
assert len(old)==90158 and git(old)=='95dbe370f397c7d55d13f450fff1b07b09a387ef'and len(new)==92544 and git(new)=='71e9fd462bc4ed0cf3b266a5631ae721aea79741'and sha(new)=='050c29335fcffb2006e4011b91a12771d7fd74f7f70c2612dc3e18ec7adc11b3' and new.startswith(old)
a=list(csv.DictReader(io.StringIO(old.decode('utf-8',errors='strict'))));b=list(csv.DictReader(io.StringIO(new.decode('utf-8',errors='strict'))));assert len(a)==66 and len(b)==67 and b[:-1]==a
for id in ['BL-026','BL-052','BL-065','BL-066']:assert next(q for q in a if q['backlog_id']==id)==next(q for q in b if q['backlog_id']==id)
r=b[-1];assert r['backlog_id']=='BL-067'and r['candidate_model']=='LGH-N25RX4'and r['model_status']=='blender_candidate_visual_hold'and r['integration_status']=='raw_candidate_visual_hold_not_integrated'and r['candidate_sha256']==sha(transport)and r['candidate_archive']=='evidence/mitsubishi-lgh-n25rx4-ledger-candidate-20261230/mitsubishi-lgh-n25rx4-reference.zip'
assert r['catalog_reference_price_ex_tax_yen']==r['catalog_price_observed_jst']==''
connected=json.loads((D/'postcommit-connected-receipt.json').read_text())
assert connected['status']=='PASS_EXACT_POSTCOMMIT_DOC_LEDGER_ONLY'and len(connected['changedPaths'])==18 and all(q['exact']for q in connected['unchangedRegistry'])
assert all(q['path'].startswith('evidence/')or q['path']=='assets/catalog/business-asset-backlog.csv'for q in connected['changedPaths'])
print(json.dumps({'status':'PASS_POSTCOMMIT_EXISTING_LGH_GENERATED_UNREGISTERED_LEDGER_AND_TRANSPORT_EXACT','commit':connected['commit'],'treeRootReported':'65df5e636137d52642d2d58df32e5ee51e15efce','originalArchive':{'bytes':len(archive),'sha256':sha(archive),'all6ChunkOidsExactToPriorBranch':True,'all20MembersExact':True},'transport':{'bytes':len(transport),'sha256':sha(transport),'gitBlob':git(transport),'members':members,'crc32AllPass':True,'exactOriginalRawAnd3LOD':True,'actualRawRays':69},'backlog':{'oldBytes':len(old),'newBytes':len(new),'oldRows':len(a),'newRows':len(b),'oldBytePrefixExact':True,'BL026BL052BL065BL066Exact':True,'allOldRowsPathsPricesExact':True,'newID':'BL-067','newPriceBlank':True,'newGitBlob':git(new),'newSHA256':sha(new)},'normalRegistryChange':False,'ordinaryRuntimeSourceChange':False,'newModelGeneration':False,'nativeAdmission':False,'actualPlacement':None,'physicalSupport':False,'actualFit':None,'airflowVerified':False,'kitchenHoodReplacement':False,'wholeVisual':'HOLD'},indent=2))
