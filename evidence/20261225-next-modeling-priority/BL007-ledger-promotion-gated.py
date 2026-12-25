#!/usr/bin/env python3
"""BL007 candidate ledger promotion. Dry-run unless --apply, fails closed on changed preimages or incomplete proof."""
import argparse, csv, hashlib, io, json, re
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('isolated_root',type=Path)
p.add_argument('--full-log',type=Path,required=True)
p.add_argument('--full-exit-code',type=int,required=True)
p.add_argument('--mixed-receipt',type=Path,required=True)
p.add_argument('--apply',action='store_true')
a=p.parse_args()
EXPECTED_BUILD='7fa0259afcf6a274599e29173d973a1e5d04e739d380b50234d2567d527e32a4'
ID='storeexpress-61-830-2-1-white-cutaway-h900-reference'
NEAR='5b91d0c30f763b310abb7e4ac5f8f79f28bf9b40ee2dd98e62f7c26e2e6eb15a'
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
assert a.full_exit_code==0,'full test nonzero exit'
rawfull=a.full_log.read_bytes();full=re.sub(r'\x1b\[[0-?]*[ -/]*[@-~]','',rawfull.decode('utf-8',errors='strict'))
assert re.search(r'Documentation links: \d+ indexes checked, 0 broken\.',full),'doc links not confirmed'
m1=re.findall(r'^\s*Test Files\s+(\d+)\s+passed\s+\((\d+)\)\s*$',full,re.M)
m2=re.findall(r'^\s*Tests\s+(\d+)\s+passed\s+\((\d+)\)\s*$',full,re.M)
assert len(m1)==len(m2)==1 and m1[0][0]==m1[0][1] and m2[0][0]==m2[0][1] and int(m1[0][0])>0 and int(m2[0][0])>0,'complete full PASS summary absent'
assert not re.search(r'\b(?:FAIL|Failed Tests|Unhandled Errors)\b',full),'full failures present'
dist=a.isolated_root/'dist/index.html';assert sha(dist.read_bytes())==EXPECTED_BUILD,'dist build hash mismatch'
rb=a.mixed_receipt.read_bytes();d=json.loads(rb)
assert d.get('buildSha256')==EXPECTED_BUILD and d.get('mode')=='mixed','same-build mixed receipt required'
assert d.get('errors')==[] and d.get('cdpExceptions')==[],'browser errors'
for k in ('strictSoftwareExpectedNative','targetEligibleNative','exactNearMetadata','documentByteInvariant','sourceBusinessSampleByteInvariant'):assert d.get(k) is True,k
b=d['expectedFarBudget'];assert b['fixtureCount']==17 and b['models']==11 and len(d['expectedBudgetSkippedIds'])==6
ds=d['overviewDataset']
for k,v in {'webglRendererClass':'software','qualityBuildStage':'rendered','candidateProgramValidation':'pass','fastBuiltinReadyCount':'11','fastBuiltinFailedCount':'0','fastBuiltinBudgetSkippedCount':'6','fastBuiltinProofWebglError':'0','fastBuiltinProofContextLost':'false'}.items():assert str(ds.get(k)).lower()==v,(k,ds.get(k),v)
assert d['frontGuardCheck']['status']=='occluded' and d['frontGuardCheck']['preservedEye'] is True,'front occlusion guard not proved'
near=[r for r in d['nativeNearExports'] if r.get('importedAssetVerifiedPresetId')==ID]
assert len(near)==1 and near[0]['importedAssetVerifiedSha256']==NEAR and near[0]['importedAssetRenderedTriangleCount']==3624 and near[0]['importedAssetUniformScaleMicrounits']==1000000,'actual exact Near missing'
assert near[0]['importedAssetFittedSizeMm']=={'width':1200,'depth':600,'height':900}
assert near[0]['importedAssetStaffLeftHighTopElevationMm']==900 and near[0]['importedAssetStaffRightLowTopElevationMm']==750 and near[0]['importedAssetTopStepMm']==150
files=int(m1[0][0]);tests=int(m2[0][0])
proof=f'Final clean build {EXPECTED_BUILD}; full {files}files/{tests}tests PASS (log SHA256 {sha(rawfull)}); final same-build mixed17 software strict11native/6budget proxy PASS, front occlusion guard retained and native Near exact (receipt SHA256 {sha(rb)}).'
baseline={
 'assets/catalog/business-asset-backlog.csv':('adfbfc7cd350ee3e18a2a6e1a834a46cf3644e7be7f0e215a1d6fc17a0cc3c37','BL-007',21,56),
 'assets/catalog/asset-ledger.csv':('46250d285226d80718061e05299e97dc2d6620836f301fa2cbde972219a39197',ID,17,155)}
changes={}
def row(v):
 s=io.StringIO(newline='');csv.writer(s,lineterminator='\r\n').writerow(v);return s.getvalue().encode('utf-8')
for path,(pre,key,ncol,nrows) in baseline.items():
 target=a.isolated_root/path;old=target.read_bytes()
 assert sha(old)==pre,(path,'candidate preimage mismatch')
 lines=old.splitlines(keepends=True);header=list(csv.reader([lines[0].decode()]))[0]
 ids=[i for i,line in enumerate(lines) if line.startswith((key+',').encode())];assert len(ids)==1
 i=ids[0];prior=list(csv.reader([lines[i].decode()]))[0];v=prior.copy()
 if ncol==21:
  assert prior[12]=='blender_candidate' and prior[20]=='development_candidate_actual_verified_full_pending'
  v[12]='integrated_development'
  pending='全体full回帰/最終採用未確定。';assert v[14].count(pending)==1
  v[14]=v[14].replace(pending,f'全体{files}file/{tests}test PASS、final同build混在17 software strict11native/6予算proxy・Near exact・正面遮蔽guard維持。開発限定/本番未公開。')
  v[20]='native_export_and_mixed_fast_verified_front_occluded'
  allowed={'model_status','integration_status','next_gate'}
 else:
  assert prior[16]=='development-only candidate / no production deployment / full regression pending'
  pending='Full regression/adoption pending; exact references only.';assert v[12].count(pending)==1
  v[12]=v[12].replace(pending,proof+' Exact references only; development-only, no production deployment.')
  v[16]='development-only / no production deployment'
  allowed={'app_and_export_evidence','release'}
 actual={header[j] for j,(x,y) in enumerate(zip(prior,v)) if x!=y}
 assert actual==allowed and len(v)==ncol
 lines[i]=row(v);new=b''.join(lines)
 assert len(list(csv.reader(new.decode().splitlines())))==nrows+1
 assert all(a==b for j,(a,b) in enumerate(zip(old.splitlines(keepends=True),new.splitlines(keepends=True))) if j!=i)
 assert 'pending' not in v[16 if ncol==17 else 20] and ('全体full回帰/最終採用未確定' not in v[14] if ncol==21 else 'Full regression/adoption pending' not in v[12])
 changes[path]=(target,old,new,{'preSha256':sha(old),'postSha256':sha(new),'preGitBlob':git(old),'postGitBlob':git(new),'rows':nrows,'columns':ncol,'otherRawRowsByteExact':True,'changedFields':sorted(actual),'changedRowBefore':prior,'changedRowAfter':v})
receipt={'status':'ready-to-apply' if not a.apply else 'applied-after-proofs','buildSha256':EXPECTED_BUILD,'fullPass':{'testFiles':files,'tests':tests,'logSha256':sha(rawfull),'exitCode':a.full_exit_code},'mixedPass':{'receiptSha256':sha(rb),'nativeCount':11,'budgetProxyCount':6,'nearSha256':NEAR,'frontGuard':'occluded-preserved-eye'},'paths':{k:x[3] for k,x in changes.items()},'scope':'BL007 existing backlog row and new ledger row classification only; existing old154+55 rows exact. Proof is software and static; no native hardware, construction or JIS certification. Residual600 unplaced retained.'}
if a.apply:
 for path,(target,old,new,_) in changes.items(): assert target.read_bytes()==old,(path,'changed since verification')
 for path,(target,old,new,_) in changes.items():target.write_bytes(new)
 for path,(target,old,new,_) in changes.items():assert target.read_bytes()==new
print(json.dumps(receipt,ensure_ascii=False,indent=2))
