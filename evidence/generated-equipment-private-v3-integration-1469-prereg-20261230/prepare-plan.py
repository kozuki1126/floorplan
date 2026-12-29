"""Read current exact compact1458 source and freeze isolated candidate plan. No stage/run."""
from pathlib import Path
import hashlib,json,re
D=Path(__file__).parent;B=Path('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work/candidate-private');W=B.parent
H=lambda b:hashlib.sha256(b).hexdigest()
def blob(p):b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def inv(r,sub):
 d={}
 for p in (r/sub).rglob('*'):
  if p.is_file()and '__pycache__'not in p.parts:
   assert not p.is_symlink();b=p.read_bytes();d[p.relative_to(r).as_posix()]=[len(b),H(b)]
 return d
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
s=inv(B,'src');scripts=fp(inv(B,'scripts'));assert fp(s)==[1458,'8f5a7a07bc2c4026b908744c3b9306d71822c6b241717ee5edface897f9511d2']and scripts==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
P=D/'payload';delta={};candidate=dict(s)
for x in sorted(P.rglob('*')):
 if not x.is_file():continue
 k=x.relative_to(P).as_posix();v=blob(x);old=blob(B/k)if(B/k).exists()else None
 assert (old is None and k.startswith('src/'))or(k=='vite.config.ts'and old is not None)
 delta[k]={'old':old,'new':v}
 if k.startswith('src/'):candidate[k]=[v['bytes'],v['sha256']]
assert len(delta)==12
def files(root):return{p.relative_to(root).as_posix():blob(p)for p in root.rglob('*')if p.is_file()and not p.is_symlink()}
modes=('off','archive','archive-v2','compact','compact-extended')
prior={k:files(W/('dist-'+k))for k in modes};assert len(prior['off'])==8 and len(prior['archive-v2'])==12
rawPrior=W/'raw-B';raw=files(rawPrior);raw.pop('receipt.json');assert len(raw)==18
pin={'base':fp(s),'transformed':fp(candidate),'raw':raw,'priorCommit':'compact1458-adopted'}
(D/'raw-pins.json').write_text(json.dumps(pin,indent=2)+'\n')
# Build-transformed App source preview from exact V1 edits plus exact V2/V3 replacements.
app=(B/'src/App.tsx').read_bytes();assert H(app)=='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601';text=app.decode()
v1=(B/'src/lib/archiveGeneratedPrivateBuildTransformV1.ts').read_text();edits=json.loads(re.search(r'ARCHIVE_GENERATED_PRIVATE_APP_EDITS_V1=(\[.*?\]) as const;',v1,re.S)[1])
t=text
for e in edits:assert t.count(e['before'])==1 and e['after']not in t;t=t.replace(e['before'],e['after'])
for i in (1,2):
 a=f"import {{ArchiveGeneratedReferencePanelV{i}}} from './components/ArchiveGeneratedReferencePanelV{i}';";b=f"import {{ArchiveGeneratedReferencePanelV{i+1}}} from './components/ArchiveGeneratedReferencePanelV{i+1}';"
 c=f'<ArchiveGeneratedReferencePanelV{i} scope={{archivePrivateReferenceScope}} readScope={{readArchivePrivateReferenceScope}}/>';d=f'<ArchiveGeneratedReferencePanelV{i+1} scope={{archivePrivateReferenceScope}} readScope={{readArchivePrivateReferenceScope}}/>'
 assert t.count(a)==t.count(c)==1;t=t.replace(a,b).replace(c,d)
(D/'transformed-App-v3.tsx').write_bytes(t.encode());transformed=dict(candidate);transformed['src/App.tsx']=[len(t.encode()),H(t.encode())]
transports=[
 {'id':'archive-bl065-opticon-m10-usb-wht-v001','path':'evidence/opticon-m10-usb-wht-ledger-candidate-20261230/opticon-m10-usb-wht-reference.zip','local':'/tmp/opticon-m10-ledger-candidate/postcommit-transport.zip','bytes':84070,'sha256':'bafdc344ef6223b2e9fc768ba58e453f30c2deb687df80ac2c36e338e25212ed','git':'1da2320d16be9b70bd8ea289b93da121756e2b13'},
 {'id':'archive-bl066-maruzen-mbk-4m-04184-v002','path':'evidence/maruzen-mbk-4m-04184-ledger-candidate-20261230/maruzen-mbk-4m-04184-reference.zip','local':'/tmp/mbk4m-ledger-candidate/postcommit-transport.zip','bytes':255904,'sha256':'7d2dde04cf3eda06b55a10d9b0dd377a59ba7673cea39a9e58c72e3127a3159e','git':'4c95ba60be129d45d384a8ab52fe9cb1b41774dd'}]
for t in transports:assert blob(Path(t['local']))=={k:t[k]for k in ('bytes','sha256','git')}
plan={'status':'SOURCE_ONLY_DORMANT_V3_INTEGRATION_PREREG','baseDir':str(B),'baseSource':fp(s),'baseScripts':scripts,'candidateSource':fp(candidate),'transformedAppSource':fp(transformed),'baseVite':blob(B/'vite.config.ts'),'baseApp':blob(B/'src/App.tsx'),'transformedApp':blob(D/'transformed-App-v3.tsx'),'delta':delta,'transports':transports,'priorBuildOutputs':prior,'priorBuildDirs':{k:str(W/('dist-'+k))for k in modes},'rawPriorDir':str(rawPrior),'rawPinsSHA':blob(D/'raw-pins.json')['sha256'],'rawWorkerSHA':blob(D/'raw-worker.test.ts')['sha256'],'noBrowserClaim':True,'rootAuthorizationRequired':True}
(D/'plan.json').write_text(json.dumps(plan,indent=2)+'\n')
print(json.dumps({'status':plan['status'],'baseSource':fp(s),'candidateSource':fp(candidate),'delta':len(delta),'transformedAppSource':fp(transformed),'planSHA':blob(D/'plan.json')['sha256'],'priorModes':list(prior),'raw18Pinned':True},indent=2))
