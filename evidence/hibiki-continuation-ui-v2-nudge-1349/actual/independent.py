from pathlib import Path as P
import json,hashlib,re
D=P('/tmp/hibiki-continuation-ui-v2-nudge-1349-archive');T=P('/tmp');B='hibiki-continuation-ui-v2-nudge-1349-'
H=lambda b:hashlib.sha256(b).hexdigest()
S=T/(B+'private');OLD=T/'hibiki-zip-v2-compact-1341-actual';PR=T/'catalog-support-compact1319-native-raw-v2-A0';BASE=T/'floor-point-nudge1343-dist-off'
read=lambda p:json.loads(p.read_bytes())
source=[1349,'bd1642a479598b93e63b049448d8f24bc1074ed19765672bb86a40c6d37b32cd'];base=[1343,'e7a6a73353749f239ee17a3200c39fa7a97445e4f91597219e979d8933d4b9d0']
paths=['yoru','atelier','hibiki'];keys=['ordinary-plan.svg','plan.dxf','native.json','fixtures.csv','zones.csv']
rawRows=[];rawArms={}
for arm in ('A0','B','A1'):
 root=T/(B+'raw-'+arm);r=read(root/'receipt.json');assert r['terminal']=='HIBIKI_CONTINUATION_UI_NATIVE_RAW_'+arm+'_PASS_ONLY' and r['source']==(source if arm=='B' else base)
 assert all(r[k] is False for k in ['actualBrowser','realDownload','pdfActual','glbActual','zipActual','adoption'])
 assert r['privateActionSimulated']==(arm=='B')
 assert re.search(r'Test Files\s+1 passed \(1\)',(T/(B+'raw-'+arm+'.log')).read_text()) and re.search(r'Tests\s+1 passed \(1\)',(T/(B+'raw-'+arm+'.log')).read_text())
 actuals={}
 for case in paths:
  names=keys if case!='hibiki' else keys[1:]; a=next(v for v in r['cases']if v['case']==case);assert a['negativeNoSvg']==(case=='hibiki') and a['directHistoricalRawExact']
  assert set(p.name for p in (root/case).iterdir())==set(names)==set(a['filesHash'])
  for n in names:
   b=(root/case/n).read_bytes();assert b==(PR/case/n).read_bytes()==(T/'catalog-support-compact-frozen1337-raw-B'/case/n).read_bytes() and a['filesHash'][n]=={'bytes':len(b),'sha256':H(b)}
   actuals[case+'/'+n]=b
 assert len(actuals)==14;rawArms[arm]=actuals
assert rawArms['A0']==rawArms['B']==rawArms['A1']
for n,b in rawArms['B'].items():rawRows.append({'path':n,'bytes':len(b),'sha256':H(b),'all3AndHistoricalDirectByteExact':True})
ref=(T/(B+'raw-B')/'private-continuation-reference.zip').read_bytes()
assert ref==(OLD/'continuation-full-width-v2.zip').read_bytes() and len(ref)==89453 and H(ref)=='555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef'
assert not (T/(B+'raw-A0')/'private-continuation-reference.zip').exists() and not (T/(B+'raw-A1')/'private-continuation-reference.zip').exists()
canonical=(OLD/'source.canonical.json').read_bytes();assert H(canonical)=='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'
n=read(T/(B+'raw-B')/'hibiki/native.json');c=json.loads(canonical)
assert n==c and n['updatedAt']=='2026-12-27T09:00:00.000Z'
native=S/'assets/samples/fictional-projects/hibiki-original.floorplan.json';assert H(native.read_bytes())=='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'
import zipfile,io,zlib
prior=read(OLD/'independent-zip.json')
with zipfile.ZipFile(io.BytesIO(ref))as z:
 assert z.testzip()is None and z.namelist()==[m['path']for m in prior['memberProofs']]
 for m in prior['memberProofs']:
  b=z.read(m['path']);assert b==(OLD/m['path']).read_bytes() and len(b)==m['bytes'] and H(b)==m['sha256'] and f'{zlib.crc32(b)&0xffffffff:08x}'==m['crc32']
validation=[]
for k,term in [('target','TARGET_PASS_ONLY'),('app-tsc','APP-TSC_PASS_ONLY'),('node-tsc','NODE-TSC_PASS_ONLY'),('transformed-tsc','TRANSFORMED_APP_TSC_PASS_ONLY')]+[(f'build-{mode}',f'HIBIKI_CONTINUATION_UI_V2_NUDGE_1349_{mode.upper()}_STATIC_PASS_ONLY')for mode in ('off','floor','atelier','hibiki')]+[(f'build-conflict-{i}',f'HIBIKI_CONTINUATION_UI_V2_NUDGE_1349_CONFLICT-{i}_STATIC_PASS_ONLY')for i in range(7)]:
 r=read(T/(B+k+'.json'));log=(T/(B+k+'.log')).read_bytes();assert r['terminal']==term and r['source']==source and r['sourceExact'] and r['logSHA']==H(log)
 if 'conflict' in k:assert r['actualExit']!=0 and r['noDist'] and b'Private full-width continuation-table ZIP cannot be combined with another private UI pilot.' in log and not (T/(B+'dist-'+k.removeprefix('build-'))).exists()
 else:assert r['actualExit']==0
 if k=='target':assert r['expectedCounts']==[9,34] and r['exactCounts'] and re.search(rb'Test Files\s+9 passed \(9\)',log) and re.search(rb'Tests\s+34 passed \(34\)',log)
 if k=='transformed-tsc':assert r['appPanelInverseExact'] and r['transformedSource']==[1349,'ca315b1f7ad094ae6cef8699c494b27ee6209e813f5b86e5bd949b0819cdbfe6']
 validation.append({'gate':k,'terminal':term,'receiptSHA256':H((T/(B+k+'.json')).read_bytes()),'logSHA256':H(log)})
for mode in ('off','floor','atelier','hibiki'):
 root=T/(B+'dist-'+mode);r=read(T/(B+'build-'+mode+'.json'));files={p.relative_to(root).as_posix():p for p in root.rglob('*')if p.is_file()};baseline=T/('floor-point-nudge1343-dist-'+(mode if mode!='hibiki'else'off'))
 assert len(files)==8 and set(files)==set(r['artifacts'])
 for name,p in files.items():
  b=p.read_bytes();assert r['artifacts'][name]==[len(b),H(b)]
  if mode!='hibiki' or name!='index.html':assert b==(baseline/name).read_bytes()
  else:assert b!=(baseline/name).read_bytes()
test=(S/'src/lib/hibikiContinuationReferenceSessionV2.test.ts').read_text()
# Test source inspection plus aggregate actual target receipt; not a separate runtime browser proof.
assert all(s in test for s in ['stale owner during consent','toHaveBeenCalledTimes(1)','state:\'busy\'','state:\'cancelled\'','inflight invalidation','read-only viewing may export','edit and view-settings changes disable','different.updatedAt','scopeAllowed:false'])
w=(T/(B+'runners')/'raw-worker-B.test.ts').read_text();assert all(s in w for s in ['confirmed-import','expect(consent).toBe(1)','expect(captured).toHaveLength(1)','expect(after).toEqual(files)','captureCanonicalDocument(d)).toEqual(before)'])
out={'terminal':'HIBIKI_CONTINUATION_UI_V2_NUDGE_1349_INDEPENDENT_NATIVE_RAW_BUILD_SCOPE_ONLY','source':source,'nativeRawInputSHA256':H(native.read_bytes()),'sourceCanonicalSHA256':H(canonical),'authenticRevision':n['updatedAt'],'nativeAndPinnedCanonicalDirectExact':True,'rawOrdinaryCases':3,'rawOrdinaryFilesPerArm':14,'crossArmAndHistoricalBytesExact':42,'ordinaryRawFiles':rawRows,'privateZipBytes':len(ref),'privateZipSHA256':H(ref),'privatePriorActualZipBytesExact':True,'fourMemberRawCRCAndHashExact':True,'consentSaveStubOneEach':True,'ownerEpochLevelModeStaleDuplicateCancellationTestsIncludedIn34Passed':True,'validation':validation,'actualBuildFilesVerified':32,'offFloorAtelier24Exact':True,'hibikiNonIndex7Exact':True,'sevenConflictFailsClosed':True,'browserActual':False,'realDownload':False,'normalPdfGlbZipActual':False,'publicDeployment':False,'drawingCertification':False,'adoption':False}
(D/'independent.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'],out['crossArmAndHistoricalBytesExact'],out['privateZipSHA256'])
