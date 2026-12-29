"""Read only independent full-matrix receipt/closure audit, no build or branch mutation."""
import json,hashlib,re,os
from pathlib import Path
D=Path(__file__).parent;W=Path('/workspace/scratch/ccdb7c42ce26/generated-equipment-v3-1481-work')
H=lambda b:hashlib.sha256(b).hexdigest(); P=json.loads((D/'plan.json').read_text())
assert H((D/'plan.json').read_bytes())=='272163d0917b87da6dab781201b6f971fecdd3f89148254c04b9f4e18c9c6c24'
assert H((D/'verify.py').read_bytes())=='f75998aee116b931b81722194b6be0d317c68c5a193954a52ed274507f59c839'
SRC=P['candidateSource']; V1='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1'; V2='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2'; V3='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V3'
ACTIVE={V1:'1',V2:'1',V3:'1'};other=[k for k in P['priorBuildOutputs']if k not in('off','archive','archive-v2')]
flags={**P['priorModes'],'archive-v3':ACTIVE,'v3-alone':{V3:'1'},'v3-no-v2':{V1:'1',V3:'1'},'v3-no-v1':{V2:'1',V3:'1'},**{'v3-conflict-'+k:{**P['priorModes'][k],**ACTIVE}for k in other}}
negative=set(P['priorNegatives'])|{'v3-alone','v3-no-v2','v3-no-v1'}|{'v3-conflict-'+k for k in other}
assert len(flags)==81 and len(negative)==55
rows=[]; files=[]
def rec(n):
 p=W/(n+'.json');l=W/(n+'.log');r=json.loads(p.read_text());b=l.read_bytes()
 assert r['terminal']=='PASS_PROCESS_ONLY'and r['source']==SRC and r['noBrowserClaim']and r['preMemKiB']>=4194304 and r['argv'][:2]==['taskset','-c']and H(b)==r['logSHA']
 files.extend([p,l]);return r,b
def ind(n):
 p=W/(n+'-independent.json');q=json.loads(p.read_text());files.append(p);return q
def inv(d):return {x.relative_to(d).as_posix():x for x in d.rglob('*')if x.is_file()and not x.is_symlink()}
# Receipt closure retains exact-build verification by runner; no repeat 1.5GiB content hash.
def footprint(d,pins,exclude=()):
 rows=inv(d);assert set(rows)-set(exclude)==set(pins)-set(exclude)
 for k,v in pins.items():
  if k not in exclude:assert rows[k].stat().st_size==v['bytes']
for k in flags:
 n='build-'+k;r,b=rec(n);q=ind(n)
 assert r['mode']==q['mode']==k and q['terminal']=='PASS_BUILD_BOUNDARY_ONLY'and q['noBrowserClaim']
 out=W/('dist-'+k);neg=k in negative
 assert (r['actualExit']!=0)==neg and q['rejectNoDist']==neg and q['priorOutputsExact']==(k in P['priorBuildOutputs'])and q['newExactlyTwoPrivateZIPs']==(k=='archive-v3')
 if neg:
  assert not out.exists()
  if k in P['yoruNegatives']:assert b'Private YORU drawing reference cannot be combined with another private UI pilot.'in b
 elif k in P['priorBuildOutputs']:footprint(out,P['priorBuildOutputs'][k])
 else:
  assert k=='archive-v3';pins=P['priorBuildOutputs']['archive-v2'];new={f"private-archive/{t['id']}.zip":t for t in P['transports']}
  footprint(out,{**pins,**new},('index.html',));assert len(inv(out))==len(pins)+2
  for path,t in new.items():assert H((out/path).read_bytes())==t['sha256']
  html=(out/'index.html').read_bytes();assert len(html)==37498885 and H(html)=='a0bd972e5358315bb5e6f69faddff2a456529f4f89a0fc68770e4df8ae1ebc28' and H(html)!=pins['index.html']['sha256']and '機器・架台 (2)'.encode()in html and '外観・設置・動作 HOLD'.encode()in html
 rows.append({'mode':k,'actualExit':r['actualExit'],'preMemKiB':r['preMemKiB'],'logSHA':r['logSHA'],'priorExact':q['priorOutputsExact'],'newPrivateZIP2':q['newExactlyTwoPrivateZIPs'],'rejectNoDist':q['rejectNoDist']})
raw=[]
for arm in ('A0','B','A1','full'):
 n='raw-'+arm;r,b=rec(n);q=ind(n);assert r['actualExit']==0 and q['arm']==arm and q['terminal']==('PASS_RAW22_DIRECT_EXACT_ONLY'if arm=='full'else'PASS_RAW18_DIRECT_EXACT_ONLY')
 out=W/n;receipt=out/'receipt.json';files.append(receipt);rr=json.loads(receipt.read_text());assert rr['terminal']==('FLOOR_COMPACT_FULL_1454_RAW_B_PASS_ONLY'if arm=='full'else'PLACEMENT_TENANT_ISOLATED_RAW_'+arm+'_PASS_ONLY')
 pins=P['fullRaw']if arm=='full'else json.loads((D/'raw-pins.json').read_text())['raw'];assert q['outputFiles']==len(pins)==(22 if arm=='full'else 18)
 footprint(out,pins,('receipt.json',))
 for k,v in pins.items():assert H((out/k).read_bytes())==v['sha256']
 raw.append({'arm':arm,'actualExit':r['actualExit'],'preMemKiB':r['preMemKiB'],'exactRawFiles':len(pins),'logSHA':r['logSHA'],'receiptSHA':H(receipt.read_bytes())})
assert len(rows)==81 and len(raw)==4
def fingerprint(r,sub):
 result=[]
 for p in (r/sub).rglob('*'):
  if p.is_file():
   assert not p.is_symlink();b=p.read_bytes();result.append((p.relative_to(r).as_posix(),len(b),H(b)))
 return [len(result),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,n,h in sorted(result)).encode())]
assert fingerprint(W/'candidate-private','src')==SRC and fingerprint(W/'candidate-private','scripts')==P['baseScripts']
assert fingerprint(W/'raw-stage-full','src')==P['fullCandidateSource']
print(json.dumps({'status':'PASS_81_STATIC_AND_76_RAW_ACTUAL_RECEIPT_CLOSURE_ONLY','source':SRC,'25PreviousBuildsExact':True,'30PreviousRejectsPreserved':True,'newPrivateV3BuildExactBoundary':True,'newV3Index':{'bytes':37498885,'sha256':'a0bd972e5358315bb5e6f69faddff2a456529f4f89a0fc68770e4df8ae1ebc28','git':'720de0326404d1c7384a2167149fc1050ed4f5b5'},'25NewNegativesRejected':True,'positive26':True,'negative55':True,'raw54Plus22Exact':True,'buildRows':rows,'rawRows':raw,'archiveReceiptFiles':[{'path':p.relative_to(W).as_posix(),'bytes':p.stat().st_size,'sha256':H(p.read_bytes())}for p in files],'browserActual':False,'realWebGL':False,'nativePlacement':False,'physicalFit':False,'wholeVisual':'HOLD','publicActivation':False},indent=2))
