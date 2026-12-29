"""Read fetched committed bytes and compare exact archived MBK-4M original v2 only."""
import hashlib,io,zipfile,json,csv,base64
from pathlib import Path
D=Path(__file__).parent;R=Path('/tmp/mbk4m-ref')
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
original=(R/'MBK4M-04184-v1-HOLD-v2-reference-exact.zip').read_bytes()
assert len(original)==693046 and sha(original)=='a65fc37c472188cd819581101079b3ce3abb9026f3f1b37719e2d12235969203'
proof=json.loads((D/'existing-raw-branch-proof.json').read_text());pmap={r['path'].split('/')[-1]:r['oid']for r in proof['entries']};parts=sorted(R.glob('MBK4M-04184-v1-HOLD-v2-reference-exact.zip.b64.part-*'));assert len(parts)==10 and all(git(p.read_bytes())==pmap[p.name]for p in parts)
assert base64.b64decode(''.join(p.read_text()for p in parts),validate=True)==original
transport=(D/'postcommit-transport.zip').read_bytes();assert len(transport)==255904 and sha(transport)=='7d2dde04cf3eda06b55a10d9b0dd377a59ba7673cea39a9e58c72e3127a3159e'and git(transport)=='4c95ba60be129d45d384a8ab52fe9cb1b41774dd'
asset='maruzen-mbk-4m-04184-empty-stand-reference-UNADOPTED'
expected={'raw.json':'raw-v2-receipt.json',**{l+'.glb':'v2/'+asset+'-'+l+'.glb'for l in ('near','mid','far')}}
with zipfile.ZipFile(io.BytesIO(original))as s,zipfile.ZipFile(io.BytesIO(transport))as z:
 assert s.testzip()is None and z.testzip()is None and z.namelist()==list(expected)
 members={}
 for k,p in expected.items():
  b=z.read(k);assert b==s.read(p);members[k]={'sha256':sha(b),'bytes':len(b),'exactSourceMember':p}
 q=json.loads(z.read('raw.json'));assert q['terminal']=='PASS_MBK4M_04184_RAW_REFERENCE_ONLY_NOT_ADOPTED'
 for lod,row in zip(('near','mid','far'),q['rows']):
  assert row['lod']==lod and row['sha256']==members[lod+'.glb']['sha256']and row['bytes']==members[lod+'.glb']['bytes']and row['draws']==5 and len(row['checks'])==13 and all(row['checks'].values())
 assert [r['triangles']for r in q['rows']]==[1508,932,740]
assert members['raw.json']['sha256']=='1178929cfa1ed05e01050faf61b8aed8f9f80672b36f161a4d6dd4010458e735'
old=(D/'branch-backlog.csv').read_bytes();new=(D/'postcommit-backlog.csv').read_bytes()
assert len(old)==87883 and git(old)=='0a94eacb3432379e2bdea57e138d49d84a474011' and len(new)==90158 and git(new)=='95dbe370f397c7d55d13f450fff1b07b09a387ef' and sha(new)=='fe73d911612afb0b340eed38a69ce71fff875c31be967ff1e229d06282b876f5'and new.startswith(old)
a=list(csv.DictReader(io.StringIO(old.decode('utf-8',errors='strict'))));b=list(csv.DictReader(io.StringIO(new.decode('utf-8',errors='strict'))));assert len(a)==65 and len(b)==66 and b[:-1]==a
for id in ['BL-051','BL-065','BL-024']:assert next(q for q in a if q['backlog_id']==id)==next(q for q in b if q['backlog_id']==id)
r=b[-1];assert r['backlog_id']=='BL-066'and r['candidate_model']=='MBK-4M'and r['model_status']=='blender_candidate_visual_hold'and r['integration_status']=='raw_candidate_visual_hold_not_integrated'and r['candidate_sha256']==sha(transport)and r['candidate_archive']=='evidence/maruzen-mbk-4m-04184-ledger-candidate-20261230/maruzen-mbk-4m-04184-reference.zip'
assert r['catalog_reference_price_ex_tax_yen']==r['catalog_price_observed_jst']==''
pair=json.loads((Path('/tmp/mugi-pair-envelope')/'receipt.json').read_text());assert pair['terminal']=='PASS_SOURCE_NOMINAL_PAIR_DIMENSION_NEGATIVE_PROXY_TEST_ONLY_MOUNTING_HOLD'and pair['catalogPairNominalMm']==[700,700,1380]
connected=json.loads((D/'postcommit-connected-receipt.json').read_text());assert connected['status']=='PASS_EXACT_POSTCOMMIT_DOC_LEDGER_ONLY'and len(connected['changedPaths'])==18 and all(q['exact']for q in connected['unchangedRegistryAndNative'])
print(json.dumps({'status':'PASS_POSTCOMMIT_EXISTING_MBK4M_GENERATED_UNREGISTERED_LEDGER_AND_TRANSPORT_EXACT','commit':'6c8896aa1e1ec53151b9e0dabe5668a0c41c7991','treeRootReported':'5f0b5a33d935b3195574d7eb77fe9d0720f4f72e','originalArchive':{'bytes':len(original),'sha256':sha(original),'all10ChunkOidsExactToPriorBranch':True,'crc32AllPass':True},'transport':{'bytes':len(transport),'sha256':sha(transport),'gitBlob':git(transport),'members':members,'exactOriginalV2Bytes':True,'crc32AllPass':True},'backlog':{'oldBytes':len(old),'newBytes':len(new),'oldRows':len(a),'newRows':len(b),'oldBytePrefixExact':True,'BL024BL051BL065Exact':True,'allOldRowsPathsPricesExact':True,'newID':'BL-066','newPriceBlank':True,'newGitBlob':git(new),'newSHA256':sha(new)},'sourceNominalPairH1380VsStandaloneSum1430':True,'sourceMountingDatumUnresolved':True,'normalRegistryChange':False,'MugiNativeExactUnchanged':True,'newModelGeneration':False,'nativeAdmission':False,'actualPlacement':None,'physicalSupport':False,'actualFit':None,'wholeVisual':'HOLD'},indent=2))
