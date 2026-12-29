from pathlib import Path as P
import hashlib,json,zipfile,zlib
H=lambda b:hashlib.sha256(b).hexdigest()
W=P('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work');out=W/'independent-raw.json';assert not out.exists()
arms={a:W/('raw-'+a)for a in ('A0','B','A1')};r={a:json.loads((p/'receipt.json').read_bytes())for a,p in arms.items()}
for a,v in r.items():assert v['terminal']=='HIBIKI_FULL_NATIVE_PDF_V2_1450_RAW_'+a+'_PASS_ONLY'and len(v['cases'])==3 and not v['actualBrowser']and not v['realDownload']
base=P('/workspace/scratch/ccdb7c42ce26/hibiki-linked-primary-reference-v4-floor1401-work/raw-B');latest=P('/workspace/scratch/ccdb7c42ce26/floor-point-anchor-keyboard1432-work/raw-B');n=0
for case in ('yoru','atelier','hibiki'):
 paths=['plan.dxf','native.json','fixtures.csv','zones.csv','specification.csv']+([]if case=='hibiki'else['ordinary-plan.svg'])
 for name in paths:
  p={a:(d/case/name).read_bytes()for a,d in arms.items()};assert p['A0']==p['B']==p['A1']==(base/case/name).read_bytes()==(latest/case/name).read_bytes();n+=1
 assert all((d/case/'ordinary-plan.svg').exists()==(case!='hibiki')for d in arms.values())
assert n==17 and r['B']['privateNativePdfActionSimulated']and r['B']['privateRevisedActionSimulated']and r['B']['privateLinkedActionSimulated']
assert r['B']['privateFullNativePdfActionSimulated']and r['B']['fullNativePdfCancelledBeforeFetch']and r['B']['fullNativePdfAcceptedFetchedOnce']
oldV1=P('/workspace/scratch/ccdb7c42ce26/hibiki-v4-native-continuation-pdf-modifier-archive1427-work/raw-B/private-v4-native-continuation-pdf-package.zip')
assert (arms['B']/'private-v4-native-continuation-pdf-package.zip').read_bytes()==oldV1.read_bytes()
full=arms['B']/'private-full-native-pdf-v2-package.zip';fullprior=P('/tmp/hibiki-native-full-pdf-v2-prediction/predicted.zip');assert full.read_bytes()==fullprior.read_bytes()and H(full.read_bytes())=='5fd54d04617f15ba1da0320ec5b6dc4de0a015114bed3d3e94e68bc320fec630'
assert not any((arms[a]/'private-full-native-pdf-v2-package.zip').exists()for a in ('A0','A1'))
with zipfile.ZipFile(full)as z,zipfile.ZipFile(oldV1)as old:
 assert z.testzip()is None and len(z.namelist())==9
 for name in old.namelist():
  if name not in ('README.txt','manifest.json'):assert z.read(name)==old.read(name)
 primary=P('/tmp/a3-primary-native-pdf-v1-1433-v3-actual/FP-01-native-trial.pdf');assert z.read('sheets/FP-01_A3-native-vector-trial.pdf')==primary.read_bytes()
 m=json.loads(z.read('manifest.json'));v=json.loads(old.read('manifest.json'))
 assert all(m[k]==v[k]for k in v if k not in ('profile','referencePackage'))
 q=m['referencePackage'];p=v['referencePackage'];assert all(q[k]==p[k]for k in p if k not in ('primaryNativePdf','wholePrimaryPlanNativeImplemented'))
 assert q['primaryNativePdf']is True and q['wholePrimaryPlanNativeImplemented']is True and q['wholePrimaryReferenceApproved']is False and q['physicalPrintTested']is False and q['nativePrimaryPdf']['scale']=='1:100'and q['nativePrimaryPdf']['imageOps']==0 and q['nativePrimaryPdf']['pdfSHA256']==H(primary.read_bytes())and len(q['nativeContinuationPdfs'])==2
 assert not any(m[k]for k in ('drawingSetComplete','publicExport','jisCertification','physicalAdmission'))
 fullMembers={i.filename:{'bytes':i.file_size,'sha256':H(z.read(i)),'crc32':f'{i.CRC:08x}'}for i in z.infolist()};assert all(zlib.crc32(z.read(i))==i.CRC for i in z.infolist())
archives={}
for name,prior,sha,members in [
 ('private-v4-native-continuation-pdf-package.zip',P('/tmp/hibiki-v4-native-continuation-pdf-modifier-prediction/predicted.zip'),'a82789ed5a067ea51e4aa25588fcbeda0324084e5a928cf96065ed2bc41a26d8',8),
 ('private-linked-primary-reference-v4.zip',base/'private-linked-primary-reference-v4.zip','2010d485702431db18f1bedbd1bd6eff8dc7d4a1ed61e73a676cab279efe30f3',5),
 ('private-linked-primary-reference.zip',base/'private-linked-primary-reference.zip','c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f',5),
 ('private-continuation-reference.zip',base/'private-continuation-reference.zip','555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef',4)]:
 if name!='private-continuation-reference.zip':assert not any((arms[a]/name).exists()for a in ('A0','A1'))
 else:assert all((arms[a]/name).read_bytes()==prior.read_bytes()==(latest/name).read_bytes()for a in arms)
 p=arms['B']/name;b=p.read_bytes();assert b==prior.read_bytes()and H(b)==sha
 with zipfile.ZipFile(p)as z:
  assert z.testzip()is None and len(z.infolist())==members
  got={i.filename:{'bytes':i.file_size,'sha256':H(z.read(i)),'crc32':f'{i.CRC:08x}'}for i in z.infolist()};assert all(zlib.crc32(z.read(i))==i.CRC for i in z.infolist())
 archives[name]={'bytes':len(b),'sha256':sha,'members':got}
actual=P('/workspace/scratch/ccdb7c42ce26/a3-native-vector-reference-v1-1403-s73-v2-work/raw-B/native-vector-reference')
with zipfile.ZipFile(arms['B']/'private-v4-native-continuation-pdf-package.zip')as new,zipfile.ZipFile(arms['B']/'private-linked-primary-reference-v4.zip')as old:
 for name in ('sheets/FP-01.svg','sheets/FP-01-Z01.svg','sheets/FP-01-O01.svg'):assert new.read(name)==old.read(name)
 for sheet in ('FP-01-Z01','FP-01-O01'):
  n=sheet+'_A3-native-vector-reference.pdf';assert new.read('sheets/'+n)==(actual/n).read_bytes()
 assert H(new.read('FONT-LICENSE.txt'))=='21ab11429ef1a3d58653fced1cf687ad2837935cb4fd644e77126c27e33142fa'
 m=json.loads(new.read('manifest.json'));p=json.loads(old.read('manifest.json'))
 assert m['source']==p['source']and m['sourceObservation']==p['sourceObservation']and m['continuation']==p['continuation']and m['primary']==p['primary']and m['sourceRowCount']==16
 q=m['referencePackage'];assert q['primaryNativePdf']is False and q['continuationNativePdf']is True and q['physicalPrintTested']is False and q['wholePrimaryPlanNativeImplemented']is False and len(q['nativeContinuationPdfs'])==2
 assert all(x['scale']=='NTS'and x['imageOps']==0 and x['embeddedFontCount']==2 for x in q['nativeContinuationPdfs'])
 assert m['referencePageSetComplete']and m['primaryReferenceRendered']and not any(m[k]for k in ('drawingSetComplete','publicExport','jisCertification','physicalAdmission'))
with out.open('x')as f:json.dump({'terminal':'HIBIKI_FULL_NATIVE_PDF_V2_1450_ACTUAL_RAW_SCOPE_ONLY','ordinary17EachDirectExact':True,'inheritedV2AllArmsDirectExact':True,'historicalV3V4DirectExact':True,'newPackageActualMatchesIndependentPrediction':True,'newFullV2ActualMatchesIndependentPrediction':True,'newFullV2Members':fullMembers,'newFullV2PrimaryNativePdfTrue':True,'newFullV2ReferenceNotApproved':True,'oldV1DirectExact':True,'threeSvgPagesExactHistoricalV4':True,'twoNativeNtsPdfExactActual1403':True,'oflLicenseExact':True,'historicalV1PrimaryNativePdf':False,'primaryNativePdf':True,'ordinaryDenseHoldPreserved':True,'actualFontLoaderSimulatedOnceAfterConsent':True,'privateArchiveFiles':archives,'actualBrowser':False,'realDownload':False,'adoption':False,'jisCertification':False},f,ensure_ascii=False,indent=2);f.write('\n')
