from pathlib import Path as P
import json,hashlib
D=P('/tmp/floor-point-anchor-keyboard1432-requal');W=P('/workspace/scratch/ccdb7c42ce26/artifact-audit-tre-decimal1432-work');E=P('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work');A=W/'candidate-private';PLOAD=D/'payload'
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()}
def inv(r,sub):return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (r/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__'not in p.parts}
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
src=inv(A,'src');base=fp(src);scripts=fp(inv(A,'scripts'));assert base==[1432,'4cc0d930c1b3c88675d7af20bd6e5ac47f23ba72e98e559e692e206fe66d7fa1']and scripts==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
delta={}
for p in sorted((PLOAD/'src/lib').glob('*.ts')):
 k=p.relative_to(PLOAD).as_posix();assert not (A/k).exists();delta[k]={'old':None,'new':meta(p)}
assert len(delta)==4;delta['vite.config.ts']={'old':meta(A/'vite.config.ts'),'new':meta(PLOAD/'vite.config.ts')}
assert delta['vite.config.ts']['old']['git']=='8f8b37081d4f503b56834e817c68131988346948'
add={k:[v['new']['bytes'],v['new']['sha256']]for k,v in delta.items()if k.startswith('src/')};candidate=fp({**src,**add});assert candidate[0]==1436
builds={};buildDirs={};buildSources={}
for name,sub in [('off','off'),('external','external'),('floor','floor'),('extended','extended-v2'),('catalog','catalog'),('walkthrough','walkthrough'),('opening','opening'),('generic-opening','generic-opening'),('atelier','atelier'),('hibiki-v1','hibiki-v1'),('hibiki','hibiki'),('hibiki-v3','hibiki-v3'),('v4','v4'),('fos','fos'),('archive','archive'),('archive-v2','archive-v2'),('modifier','modifier')]:
 if name in ('off','external'):
  r=json.loads((W/('build-'+sub+'-independent.json')).read_text());assert r['terminal']=='PASS_BUILD_BOUNDARY_ONLY' and r['allPriorByteExact']and r['source']==base;out=W/('dist-'+sub);source=base;prior=E/('dist-external-v1'if name=='external'else'dist-off')
  rr=json.loads((E/('build-external-v1.json'if name=='external'else'build-off.json')).read_text());assert rr['terminal']=='EXTERNAL_BUILTIN_STATIC_PASS_ONLY' and rr['actualExit']==0
  actual={p.relative_to(out).as_posix():meta(p)for p in out.rglob('*')if p.is_file()and not p.is_symlink()};assert {k:[v['bytes'],v['sha256']]for k,v in actual.items()}==rr['files']and all((out/k).read_bytes()==(prior/k).read_bytes()for k in actual)
 else:
  rr=json.loads((E/('build-'+sub+'.json')).read_text());assert rr['terminal']=='EXTERNAL_BUILTIN_STATIC_PASS_ONLY' and rr['actualExit']==0 and rr['source']==[1432,'8c2f1eaf15480a978caa8a52c90c921da9570d9cb3f73508777895204b034e37'] and rr['scripts']==scripts
  out=E/('dist-'+sub);source=rr['source'];actual={p.relative_to(out).as_posix():meta(p)for p in out.rglob('*')if p.is_file()and not p.is_symlink()};assert {k:[v['bytes'],v['sha256']]for k,v in actual.items()}==rr['files']
 builds[name]=actual;buildDirs[name]=str(out);buildSources[name]=source
raw=W/'raw-B';rr=json.loads((raw/'receipt.json').read_text());rri=json.loads((W/'raw-B-independent.json').read_text());assert rr['terminal']=='PLACEMENT_TENANT_ISOLATED_RAW_B_PASS_ONLY' and rr['source']==base and rri['terminal']=='PASS_RAW18_DIRECT_EXACT_ONLY'and rri['raw18DirectExact']
rawFiles={p.relative_to(raw).as_posix():meta(p)for p in raw.rglob('*')if p.is_file()and p.name!='receipt.json'};assert len(rawFiles)==18
prior=P('/tmp/artifact-audit-tre-decimal1432-requal/raw-pins.json');pp=json.loads(prior.read_text());assert rawFiles==pp['raw']
pins={'base':base,'transformed':candidate,'raw':rawFiles,'priorCommit':'eb9127da108018121fe29c77e3e0599cb3a365a4','priorActualRawReceipt':meta(raw/'receipt.json')}
(D/'raw-pins.json').write_text(json.dumps(pins,indent=2)+'\n');cp=json.loads((D/'connector-proof.json').read_text())
plan={'lane':'keyboard','adoptedCommit':cp['adoptedCommit'],'rootReportedTree':cp['rootReportedTree'],'adoptedRemoteVerified':True,'connectorProofSHA':H((D/'connector-proof.json').read_bytes()),'baseDir':str(A),'payload':str(PLOAD),'baseSource':base,'candidateSource':candidate,'scripts':scripts,'baseViteSHA':meta(A/'vite.config.ts')['sha256'],'dependencyPins':{x:meta(A/x)['sha256']for x in ['src/components/Editor2DFloorPointPilot.tsx','src/components/FloorPointPlacementPilotControls.tsx','src/AppFloorPointPilot.tsx','src/components/InspectorFloorPointPilot.tsx','src/lib/floorPointPlacementIntentV1.ts','src/lib/floorPointNudgeIntentV1.ts','src/lib/floorPointExtendedPrivateBuildV2.ts','src/lib/artifactAudit.ts','src/lib/artifactAudit.test.ts','assets/samples/fictional-projects/atelier-facility.floorplan.json']},'delta':delta,'priorBuildDirs':buildDirs,'priorBuildFiles':builds,'priorBuildSource':buildSources,'priorRawDir':str(raw),'rawPins':str(D/'raw-pins.json'),'rawPinsSHA':H((D/'raw-pins.json').read_bytes()),'noAdoption':True}
(D/'plan.json').write_text(json.dumps(plan,indent=2)+'\n');print('SOURCE_ONLY_PLAN',base,candidate,scripts,'buildModes',len(builds),'raw',len(rawFiles))
