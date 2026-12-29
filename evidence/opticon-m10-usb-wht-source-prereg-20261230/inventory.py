from pathlib import Path
import csv,re,zipfile,hashlib,json
D=Path(__file__).resolve().parent
R=Path('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work/candidate-private')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
L=R/'assets/catalog/asset-ledger.csv';B=R/'assets/catalog/business-asset-backlog.csv';l=list(csv.DictReader(L.open()));b=list(csv.DictReader(B.open()));assert len(l)==157 and len(b)==64
pattern=re.compile(r'opticon|オプトエレクトロニクス|m[-_ ]?10[-_ ]?(?:usb|wht)',re.I)
assert not any(pattern.search(r['preset_id']+' '+r['preset_model']+' '+r['preset_manufacturer'])for r in l)
s=[];nc=0
for p in (R/'src/data').rglob('*'):
 if p.is_file() and p.suffix in ('.ts','.tsx','.json'):
  nc+=1
  if pattern.search(p.read_text()):s.append(str(p.relative_to(R)))
assert not s
z=[];n=0
for p in (R/'assets/pilots').glob('*.zip'):
 try:
  with zipfile.ZipFile(p)as a:
   n+=1
   for f in a.namelist():
    if pattern.search(f):z.append([p.name,f])
 except zipfile.BadZipFile:continue
assert not z
native={}
for name,p in [('SHIORI',D/'shiori-source.json'),('HIBIKI',R/'assets/samples/fictional-projects/hibiki-original.floorplan.json'),('LOCAL MART',R/'assets/samples/fictional-projects/localmart-original.floorplan.json')]:
 a=json.loads(p.read_text());fs=a['fixtures'];native[name]={'sha':sha(p),'fixtures':len(fs),'scannerExact':sum(bool(pattern.search(f.get('model','')+' '+f.get('name','')))for f in fs),'checkout':[{'id':f['id'],'model':f.get('model'),'poseMm':[round(f['x']*1000),round(f['y']*1000),round(f['width']*1000),round(f['depth']*1000),round(f.get('height',0)*1000),f.get('rotation')]}for f in fs if f['id'].endswith(('-checkout','-cash-1','-cash-2','-pos'))]}
assert native['SHIORI']['sha']=='19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc' and native['HIBIKI']['sha']=='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'and native['LOCAL MART']['sha']=='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'
assert len(native['SHIORI']['checkout'])==1 and len(native['HIBIKI']['checkout'])==2 and native['LOCAL MART']['checkout'][0]['model']=='WebSpeezaSL-S'
prior=D/'shiori-prior-host-receipt.json';q=json.loads(prior.read_text());assert q['sourcePlaneAlignedLocalBoundsMm']==[-600,100,600,300]and q['referenceBaseFlMm']==1100 and len(q['nineActualHostPlaneProbes'])==9
# The old SCD probes apply only to those regular sample points, not this new footprint.
smallTop={'boundsMm':q['sourcePlaneAlignedLocalBoundsMm'],'nominalDepthMm':200,'scannerNominalWDH':[76,70,139.5],'depthResidualMm':130,'widthResidualMm':1124,'ifCenteredVerticalReferenceFLMm':1239.5,'actualScannerSupportProbesExecuted':False,'priorSCDDifferentCandidateActual9Probes':True,'actualPlacement':None,'physicalFit':None,'coexistenceNotVerified':True}
print(json.dumps({'status':'SOURCE_GAP_AND_SKU_DEDUP_REFERENCE_ONLY','ledgerRows':len(l),'ledgerSHA':sha(L),'backlogRows':len(b),'backlogSHA':sha(B),'sourceDataFilesChecked':nc,'sourceHits':s,'pilotZipListsChecked':n,'pilotMemberHits':z,'sourceNative':native,'SHIORISmallTopArithmetic':smallTop,'SHIORIPriorReceiptSHA':sha(prior),'gap':'BL029 SHIORI/LOCAL MART separate peripheral requirement unspecified; standalone scanner optional, HIBIKI integrated scanning may be present in future','nativeMutation':False,'physicalAdmission':False,'nativeAdmission':False},ensure_ascii=False,indent=2))
