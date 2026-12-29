"""Offline independent verification of already fetched exact commit content."""
import base64,csv,hashlib,io,json,tarfile,zipfile
from pathlib import Path
D=Path(__file__).parent;O=D/'postcommit-original'
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
parts=sorted(O.glob('actual.*.b64'));assert len(parts)==6
raw64=[p.read_text().strip()for p in parts]
original=base64.b64decode(''.join(raw64),validate=True)
assert len(original)==408804 and sha(original)=='c0e2fd3fd57d201bf2b4b04afaa28897940110a67484845d578efea86c6b3379'
manifest=json.loads((O/'actual-manifest.json').read_text());receipt=json.loads((O/'actual-archive-receipt.json').read_text())
assert manifest['archiveSHA256']==receipt['archiveSHA256']==sha(original) and receipt['archiveBytes']==len(original) and len(receipt['members'])==20
manifestbytes=(O/'actual-manifest.json').read_bytes();assert git(manifestbytes)=='bba282b397b3d0fb6ddd4db93f9a7714dea665b3'
assert git((O/'actual-archive-receipt.json').read_bytes())=='4f3153e28df6215aaedcdcc11d20fb6b974c1239'
pins=['7ca91f245fa93a42aecf1c4907fb7a1e7a13c85e','5f72c689056812939c60b8a6e4811c8de0130b76','360d58f6144f1ad6a0eeb59f9dc1e2f51099e216','92663ce7df2809503525a364ded8e700ab7fa13f','910e10a67fa0ccb46a875a3423eff4bee834ae08','6e7adf6c2727f30979e3f1516f34bcb7db54501e']
assert all(git(c.encode())==oid for c,oid in zip(raw64,pins))
ASSET='opticon-m10-usb-wht-upright-off-reference-UNADOPTED'
expected={'raw.json':'actual-run/raw-receipt.json',**{l+'.glb':'actual-NEW/'+ASSET+'-'+l+'.glb'for l in ('near','mid','far')}}
with tarfile.open(fileobj=io.BytesIO(original),mode='r:xz')as t:
 assert t.getnames()==[r['path']for r in receipt['members']]
 for m in receipt['members']:
  b=t.extractfile(m['path']).read();assert len(b)==m['bytes']and sha(b)==m['sha256']
 expectedBytes={k:t.extractfile(v).read()for k,v in expected.items()}
 image=t.extractfile('actual-run/render/actual-studio.png').read();assert sha(image)==manifest['actualPNG']
transport=(D/'postcommit-transport.zip').read_bytes();assert len(transport)==84070 and sha(transport)=='bafdc344ef6223b2e9fc768ba58e453f30c2deb687df80ac2c36e338e25212ed'and git(transport)=='1da2320d16be9b70bd8ea289b93da121756e2b13'
with zipfile.ZipFile(io.BytesIO(transport))as z:
 assert z.testzip()is None and z.namelist()==list(expected)
 assert all(z.read(k)==v for k,v in expectedBytes.items())
 raw=json.loads(z.read('raw.json'));members={k:{'bytes':len(v),'sha256':sha(v),'exactOriginalMember':expected[k]}for k,v in expectedBytes.items()}
 assert raw['status']=='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY'
 for l,q in zip(('near','mid','far'),raw['rows']):
  assert q['lod']==l and q['sha256']==members[l+'.glb']['sha256']and q['bytes']==members[l+'.glb']['bytes'] and q['draws']==5 and len(q['rays'])==18 and q['nativeAdmission']is False and q['visualAdmission']is False
assert members['raw.json']['sha256']=='f19cca4bb263d73f1f26b999c82b446b51ee37ee66978d2219e4dce0b4959be6'
old=(Path('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work/candidate-private/assets/catalog/business-asset-backlog.csv')).read_bytes()
new=(D/'postcommit-backlog.csv').read_bytes()
assert len(old)==85834 and git(old)=='8125e75a7b531249496ef8ba5963c61a0ebf7596' and len(new)==87883 and sha(new)=='686ca35e46b6a75904e442d55f4010ce561d4e205610f13c00540fe65f969a26' and git(new)=='0a94eacb3432379e2bdea57e138d49d84a474011' and new.startswith(old)
a=list(csv.DictReader(io.StringIO(old.decode('utf-8',errors='strict'))));b=list(csv.DictReader(io.StringIO(new.decode('utf-8',errors='strict'))));assert len(a)==64 and len(b)==65 and b[:-1]==a
r=b[-1];assert r['backlog_id']=='BL-065' and r['candidate_model']=='M-10-USB-WHT' and r['model_status']=='blender_candidate_visual_hold' and r['integration_status']=='raw_candidate_visual_hold_not_integrated' and r['candidate_archive']=='evidence/opticon-m10-usb-wht-ledger-candidate-20261230/opticon-m10-usb-wht-reference.zip' and r['candidate_sha256']==sha(transport)
assert [r[k]for k in ['nominal_width_mm','nominal_depth_mm','nominal_height_mm']]==['76','70','139.5']and r['catalog_reference_price_ex_tax_yen']==r['catalog_price_observed_jst']==''
assert next(t for t in a if t['backlog_id']=='BL-029')==next(t for t in b if t['backlog_id']=='BL-029')
print(json.dumps({'status':'PASS_POSTCOMMIT_BACKLOG_REFERENCE_ONLY_AND_TRANSPORT_ORIGINAL_EXACT','commit':'e6faf515763d412905a77bd86674655a2a390835','treeRootReported':'a59c3ef3ec3f1382ddbc2ca956ab6d78859c9527','sourceArchive':{'bytes':len(original),'sha256':sha(original),'all20MembersExact':True,'sixChunkGitOidsExact':True,'imageSHA256':sha(image)},'transport':{'bytes':len(transport),'sha256':sha(transport),'gitBlob':git(transport),'members':members,'zipCRC32AllPass':True,'exactOriginalBytes':True},'backlog':{'oldBytes':len(old),'newBytes':len(new),'oldRows':len(a),'newRows':len(b),'oldExactBytePrefix':True,'oldAllRowsAndPathsExact':True,'BL029ParentUnchanged':True,'newGitBlob':git(new),'newSHA256':sha(new),'addedID':'BL-065','priceAmountBlank':True},'normalRegistryChange':False,'normalBuildActualAfterAppend':False,'nativeAdmission':False,'opticalAdmission':False,'actualPlacement':None,'actualFit':None,'wholeVisual':'HOLD'},indent=2))
