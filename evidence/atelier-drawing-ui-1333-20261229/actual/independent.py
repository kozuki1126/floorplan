from pathlib import Path as P
import json,hashlib,re
D=P('/tmp/atelier-drawing-ui-1333-archive');T=P('/tmp');B='atelier-drawing-ui-1333-'
H=lambda b:hashlib.sha256(b).hexdigest()
S=T/(B+'private');OLD=T/'atelier-japanese-label-v1-actual';PR=T/'catalog-support-compact1319-native-raw-v2-A0';BASE=T/'atelier-drawing-chain-1327-dist-default-off'
read=lambda p:json.loads(p.read_bytes())
source=[1333,'af7fad9a1c91d27b8fdf519ec91331c8b9dd0e2d3ab72a57294e7860469bcd44'];base=[1327,'ac2eb0d36dba155b2d612796e79b199d9b83db8b4c27e01385b40cebf4c5f3e7']
paths=['yoru','atelier','hibiki'];keys=['ordinary-plan.svg','plan.dxf','native.json','fixtures.csv','zones.csv']
rawRows=[];rawArms={}
for arm in ('A0','B','A1'):
 root=T/(B+'raw-'+arm);r=read(root/'receipt.json');assert r['terminal']=='ATELIER_UI_NATIVE_RAW_'+arm+'_PASS_ONLY' and r['source']==(source if arm=='B' else base)
 assert all(r[k] is False for k in ['actualBrowser','realDownload','pdfActual','glbActual','zipActual','adoption'])
 assert r['privateActionSimulated']==(arm=='B')
 assert re.search(r'Test Files\s+1 passed \(1\)',(T/(B+'raw-'+arm+'.log')).read_text()) and re.search(r'Tests\s+1 passed \(1\)',(T/(B+'raw-'+arm+'.log')).read_text())
 actuals={}
 for case in paths:
  names=keys if case!='hibiki' else keys[1:]; a=next(v for v in r['cases']if v['case']==case);assert a['negativeNoSvg']==(case=='hibiki') and a['directHistoricalRawExact']
  assert set(p.name for p in (root/case).iterdir())==set(names)==set(a['filesHash'])
  for n in names:
   b=(root/case/n).read_bytes();assert b==(PR/case/n).read_bytes() and a['filesHash'][n]=={'bytes':len(b),'sha256':H(b)}
   actuals[case+'/'+n]=b
 assert len(actuals)==14;rawArms[arm]=actuals
assert rawArms['A0']==rawArms['B']==rawArms['A1']
for n,b in rawArms['B'].items():rawRows.append({'path':n,'bytes':len(b),'sha256':H(b),'all3AndHistoricalDirectByteExact':True})
ref=(T/(B+'raw-B')/'private-reference.svg').read_bytes()
assert ref==(OLD/'a0-reference.svg').read_bytes()==(OLD/'a1-reference.svg').read_bytes() and len(ref)==84412 and H(ref)=='3640ec989e3d82aa79739a3edc831e9009d3186091c91bd30609796cb5cacb15'
assert not (T/(B+'raw-A0')/'private-reference.svg').exists() and not (T/(B+'raw-A1')/'private-reference.svg').exists()
canonical=(OLD/'a0-canonical.json').read_bytes();assert canonical==(OLD/'a1-canonical.json').read_bytes() and H(canonical)=='e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4'
n=read(T/(B+'raw-B')/'atelier/native.json');c=json.loads(canonical)
assert n['updatedAt']=='2026-12-27T09:40:00.000Z' and c['updatedAt']=='1970-01-01T00:00:00.000Z'
assert {k:v for k,v in n.items() if k not in ('updatedAt','viewSettings')}=={k:v for k,v in c.items() if k not in ('updatedAt','viewSettings')}
native=S/'assets/samples/fictional-projects/atelier-facility.floorplan.json';assert H(native.read_bytes())=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'
validation=[]
for k,term in [('target','TARGET_PASS_ONLY'),('app-tsc','APP-TSC_PASS_ONLY'),('node-tsc','NODE-TSC_PASS_ONLY'),('transformed-tsc','TRANSFORMED_APP_TSC_PASS_ONLY'),('build-default-off','ATELIER_UI_DEFAULT_OFF_STATIC_EXACT_ONLY'),('build-private-on','ATELIER_UI_PRIVATE_ON_STATIC_BUILD_ONLY')]+[(f'build-conflict-{i}','ATELIER_UI_FLAG_CONFLICT_FAIL_CLOSED_ONLY')for i in range(5)]:
 r=read(T/(B+k+'.json'));log=(T/(B+k+'.log')).read_bytes();assert r['terminal']==term and r['source']==source and r['sourceExact'] and r['logSHA']==H(log)
 if 'conflict' in k:assert r['actualExit']!=0 and r['noDist'] and b'Private ATELIER drawing reference cannot be combined with another private UI pilot.' in log and not (T/(B+'dist-'+k.removeprefix('build-'))).exists()
 else:assert r['actualExit']==0
 if k=='target':assert r['expectedCounts']==[8,22] and r['exactCounts'] and re.search(rb'Test Files\s+8 passed \(8\)',log) and re.search(rb'Tests\s+22 passed \(22\)',log)
 if k=='transformed-tsc':assert r['appPanelInverseExact'] and r['transformedSource']==[1333,'68a77295031046d482a8e401d7b53f204ea3eb37aeb7adbb31d23cc863239830']
 validation.append({'gate':k,'terminal':term,'receiptSHA256':H((T/(B+k+'.json')).read_bytes()),'logSHA256':H(log)})
for mode in ('default-off','private-on'):
 root=T/(B+'dist-'+mode);r=read(T/(B+'build-'+mode+'.json'));files={p.relative_to(root).as_posix():p for p in root.rglob('*')if p.is_file()}
 assert len(files)==8 and set(files)==set(r['artifacts'])
 for name,p in files.items():
  b=p.read_bytes();assert r['artifacts'][name]==[len(b),H(b)]
  if mode=='default-off' or name!='index.html':assert b==(BASE/name).read_bytes()
  else:assert b!=(BASE/name).read_bytes()
 stage=r
test=(S/'src/lib/atelierDrawingReferenceSessionV1.test.ts').read_text()
# Test source inspection plus aggregate actual target receipt; not a separate runtime browser proof.
assert all(s in test for s in ['stale owner during consent','toHaveBeenCalledTimes(1)','state:\'busy\'','state:\'cancelled\'','inflight invalidation','read-only viewing may export','edit and view-settings changes disable','different.updatedAt','scopeAllowed:false'])
w=(T/(B+'runners')/'raw-worker-B.test.ts').read_text();assert all(s in w for s in ['confirmed-import','expect(consent).toBe(1)','expect(captured).toHaveLength(1)','expect(after).toEqual(files)','captureCanonicalDocument(d)).toEqual(before)'])
out={'terminal':'ATELIER_UI_1333_INDEPENDENT_NATIVE_RAW_BUILD_SCOPE_ONLY','source':source,'nativeRawInputSHA256':H(native.read_bytes()),'neutralCanonicalSHA256':H(canonical),'authenticRevision':n['updatedAt'],'nativeAndPinnedNeutralCanonicalAllFieldsExceptDocumentedTimeViewExact':True,'rawOrdinaryCases':3,'rawOrdinaryFilesPerArm':14,'crossArmAndHistoricalBytesExact':42,'ordinaryRawFiles':rawRows,'privateSvgBytes':len(ref),'privateSvgSHA256':H(ref),'privatePriorJapaneseA0A1BytesExact':True,'consentSaveStubOneEach':True,'ownerEpochLevelModeStaleDuplicateCancellationTestsIncludedIn22Passed':True,'validation':validation,'actualBuildFilesVerified':16,'defaultOff8Exact':True,'privateOn7NonIndexExact':True,'fiveConflictFailsClosed':True,'browserActual':False,'realDownload':False,'pdfGlbZipActual':False,'publicDeployment':False,'drawingCertification':False,'adoption':False}
(D/'independent.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'],out['crossArmAndHistoricalBytesExact'],out['privateSvgSHA256'])
