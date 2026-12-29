"""Read-only actual historical archive, current native planning and source registry audit."""
from pathlib import Path
import json,hashlib,tarfile,io,gzip,csv,zipfile,re
D=Path(__file__).resolve().parent
R=Path('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work/candidate-private')
sha=lambda b:hashlib.sha256(b).hexdigest()
def pathsha(p):return sha(p.read_bytes())
base=R/'docs/audit-evidence'
archives={}
for tag in ['actual','frame-v2-actual']:
 q=base/('2026-12-29-BL045-SEED180S-'+tag);m=json.loads((q/'manifest.json').read_text());parts=[]
 for part in m['parts']:
  b=(q/part['file']).read_bytes();assert len(b)==part['bytes']and sha(b)==part['sha256'];parts.append(b)
 b=b''.join(parts);assert sha(b)==m['compressedSha256'] and len(b)==m['compressedBytes']
 t=gzip.decompress(b);assert sha(t)==m['tarSha256']and len(t)==m['tarBytes'];raw={};receipts={}
 with tarfile.open(fileobj=io.BytesIO(t),mode='r:')as z:
  for f in m['members']:
   b=z.extractfile(f['archiveMember']).read();assert len(b)==f['bytes']and sha(b)==f['sha256']
   if f['archiveMember'].endswith('.glb'):raw[f['archiveMember'].split('/')[-1]]={'bytes':len(b),'sha256':sha(b)}
   if f['archiveMember'].endswith(('raw-verification.json','generation.json','compare-frame-v2.json')):receipts[f['archiveMember'].split('/')[-1]]=json.loads(b)
 archives[tag]={'manifestSHA256':pathsha(q/'manifest.json'),'compressedSHA256':m['compressedSha256'],'membersChecked':len(m['members']),'raw':raw,'rawReceiptStatus':receipts.get('raw-verification.json',{}).get('terminal',receipts.get('raw-verification.json',{}).get('status')),'generation':receipts.get('generation.json'),'aliases':m.get('aliases'),'historicalVisual':m.get('visualReview')}
assert len(archives['actual']['raw'])==3 and len(archives['frame-v2-actual']['raw'])==2
ledger=R/'assets/catalog/asset-ledger.csv';backlog=R/'assets/catalog/business-asset-backlog.csv'
L=list(csv.DictReader(ledger.open()));B=list(csv.DictReader(backlog.open()));assert len(L)==157 and len(B)==64
for term in ('WTB-1232','SEED-180S'):
 assert not any(term.lower()in r['preset_model'].lower() or term.lower()in r['preset_id'].lower()for r in L)
assert next(q for q in B if q['backlog_id']=='BL-045')['candidate_model']=='TST-120K-1'
source_hits=[];source_checked=0
for p in (R/'src/data').rglob('*'):
 if p.is_file() and p.suffix in ('.ts','.tsx','.json'):
  source_checked+=1
  if re.search(r'wtb[-_ ]?1232|seed[-_ ]?180s',p.read_text(),re.I):source_hits.append(str(p.relative_to(R)))
assert not source_hits
zip_hits=[];zip_checked=0
for p in (R/'assets/pilots').glob('*.zip'):
 try:
  with zipfile.ZipFile(p)as z:
   zip_checked+=1
   for n in z.namelist():
    if re.search(r'wtb[-_ ]?1232',n,re.I):zip_hits.append([p.name,n])
 except zipfile.BadZipFile:continue
assert not zip_hits
P=R/'evidence/fictional-bakery-foodretail-20261227/food-retail.project.json';assert pathsha(P)=='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'
native=json.loads(P.read_text());assert len(native['fixtures'])==28
p=D/'old-plans.json';assert pathsha(p)=='49aa1d696dccf34d2e49cc11db0f589f3eac3e823ba2412a4d1c246ef4a2b77b'
plan=json.loads(p.read_text())['plans']['retail'];routes={r[0]:r for r in plan['routes']}
assert routes['wood-replenish'][2:]==[[250,6100,1100,5100],1000]and routes['west-shop'][2:]==[[2050,6100,1200,5100],1200]
def rect(f):
 assert f['rotation']%90==0
 x=round((f['x']+f['width']/2)*1000);y=round((f['y']+f['depth']/2)*1000);w=round(f['width']*1000);d=round(f['depth']*1000)
 if f['rotation']%180==90:w,d=d,w
 return [x-w/2,y-d/2,w,d]
def ov(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
wood=[f for f in native['fixtures']if f['model']=='NKB-120'];assert len(wood)==3
other=[f for f in native['fixtures']if f not in wood]
yseq=[6200,7420,8640,9860];trials=[]
for y in yseq:
 a=[1400,y,600,1200];hits={f['id']:ov(a,rect(f))for f in other if ov(a,rect(f))}
 ro={k:ov(a,v[2])for k,v in routes.items()if ov(a,v[2])}
 oldhits={f['id']:ov(a,rect(f))for f in wood if ov(a,rect(f))}
 assert not hits and not ro
 trials.append({'rectMm':a,'otherFixtureOverlapMm2':hits,'routeOverlapMm2':ro,'oldNKBOverlapMm2':oldhits})
for i,a in enumerate(trials):
 for b in trials[i+1:]:assert ov(a['rectMm'],b['rectMm'])==0
print(json.dumps({'status':'SOURCE_ARCHIVE_DEDUP_AND_NOMINAL_LAYOUT_ARITHMETIC_ONLY','seedArchives':archives,'registry':{'ledgerRows':len(L),'ledgerSHA':pathsha(ledger),'backlogRows':len(B),'backlogSHA':pathsha(backlog),'sourceFilesChecked':source_checked,'exactRegistryHits':source_hits,'pilotZipListsChecked':zip_checked,'WTBActualMemberHits':zip_hits},'nativeSHA':pathsha(P),'plansSHA':pathsha(p),'nativeFixtures':28,'sourceOldNKBCount':3,'stripDepthMm':700,'seedDeficitMm':80,'wtbNominalDepthResidualMm':100,'fourUnitsWidthWith20mmSpacing':4860,'lengthResidualMm':240,'routeMarginsLeftRightMm':[50,50],'trials':trials,'noNativeMutation':True,'physicalAdmission':False,'quantityConfirmed':False,'nativeAdmission':False},ensure_ascii=False,indent=2))
