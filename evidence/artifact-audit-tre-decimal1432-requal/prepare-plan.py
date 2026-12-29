from pathlib import Path as P
import json,hashlib
D=P('/tmp/artifact-audit-tre-decimal1432-requal');W=P('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work');A=W/'candidate-private';PLOAD=P('/tmp/artifact-audit-tre-decimal1427-source-v1')
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()}
def inv(r,sub):return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (r/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__'not in p.parts}
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
src=inv(A,'src');base=fp(src);scripts=fp(inv(A,'scripts'));assert base==[1432,'8c2f1eaf15480a978caa8a52c90c921da9570d9cb3f73508777895204b034e37']and scripts==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
delta={k:{'old':meta(A/k),'new':meta(PLOAD/k)}for k in ('src/lib/artifactAudit.ts','src/lib/artifactAudit.test.ts')}
assert delta['src/lib/artifactAudit.ts']['old']['sha256']=='25964f80d895b9151ef4d7eacd8c690f496addb9bb294ad8c0120641cdd52c72'and delta['src/lib/artifactAudit.test.ts']['old']['sha256']=='963fd4375f72461f1bc4753e9aba37b81b9f0c11e6ce176756e0cdae7bcdb3f3'
new={**src,**{k:[v['new']['bytes'],v['new']['sha256']]for k,v in delta.items()}};candidate=fp(new)
builds={};buildDirs={}
for name,sub in [('off','off'),('external','external-v1')]:
 receipt=json.loads((W/('build-'+sub+'.json')).read_text());assert receipt['terminal']=='EXTERNAL_BUILTIN_STATIC_PASS_ONLY' and receipt['actualExit']==0 and receipt['source']==base and receipt['scripts']==scripts;out=W/('dist-'+sub);files={p.relative_to(out).as_posix():meta(p)for p in out.rglob('*')if p.is_file()and not p.is_symlink()};assert {k:[v['bytes'],v['sha256']]for k,v in files.items()}==receipt['files'];builds[name]=files;buildDirs[name]=str(out)
raw=W/'raw-v3/raw-B';rr=json.loads((raw/'receipt.json').read_text());assert rr['terminal']=='EXTERNAL_BUILTIN_REBASED_RAW_B_PASS_ONLY'and rr['source']==[1432,'005ef574e9292f57ce92422e6db4fc4dc1dd43ee52d6515a446b5199f57029b4'] and rr['privateRawArchiveProduced'];rawFiles={p.relative_to(raw).as_posix():meta(p)for p in raw.rglob('*')if p.is_file()and p.name!='receipt.json'};assert len(rawFiles)==18
for case in rr['cases']:
 for k,v in case['filesHash'].items():assert rawFiles[case['case']+'/'+k]['sha256']==v['sha256']and rawFiles[case['case']+'/'+k]['bytes']==v['bytes']
assert rawFiles['private-continuation-reference.zip']['sha256']==rr['privateArchiveSHA']
pins={'base':base,'transformed':candidate,'raw':rawFiles,'priorCommit':'5868e801effd609a2bd20eb03750de00ead68b4a','priorActualRawReceipt':meta(raw/'receipt.json')}
(D/'raw-pins.json').write_text(json.dumps(pins,indent=2)+'\n')
cp=json.loads((D/'connector-proof.json').read_text())
plan={'lane':'artifact','adoptedCommit':cp['adoptedHead'],'rootReportedTree':cp['rootReportedTree'],'adoptedRemoteVerified':True,'connectorProofSHA':H((D/'connector-proof.json').read_bytes()),'baseDir':str(A),'payload':str(PLOAD),'baseSource':base,'candidateSource':candidate,'scripts':scripts,'baseViteSHA':meta(A/'vite.config.ts')['sha256'],'dependencyPins':{x:meta(A/x)['sha256']for x in ['src/components/ThreePreview.tsx','src/components/treWtNbNativeReference.test.ts','src/lib/externalBuiltinDeliveryV1.ts','src/lib/externalBuiltinDeliveryV1.test.ts','src/lib/dxfFixtureCoordinatePrecision.test.ts','src/lib/fixtureCsvPrecisionReference.test.ts','src/lib/floorPointPlacementIntentV1.test.ts','assets/samples/fictional-projects/atelier-facility.floorplan.json']},'delta':delta,'priorBuildDirs':buildDirs,'priorBuildFiles':builds,'priorRawDir':str(raw),'rawPins':str(D/'raw-pins.json'),'rawPinsSHA':H((D/'raw-pins.json').read_bytes()),'noAdoption':True}
(D/'plan.json').write_text(json.dumps(plan,indent=2)+'\n')
print('SOURCE_ONLY_PLAN',base,candidate,scripts,'builds',[(k,len(v))for k,v in builds.items()],'raw',len(rawFiles))
