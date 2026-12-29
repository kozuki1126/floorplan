from pathlib import Path as P
import json,hashlib
D=P('/tmp/floor-point-ime-boundary1450-requal');W=P('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work');A=W/'candidate-private';PLOAD=D/'payload'
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()}
def inv(r,sub):return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (r/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__'not in p.parts}
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
src=inv(A,'src');base=fp(src);scripts=fp(inv(A,'scripts'));assert base==[1450,'50e509e923ac322bb4627b0a6c4c3664676ac8f99027fe2d693bb6730736ff55']and scripts==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
delta={}
for p in sorted((PLOAD/'src/lib').glob('*.ts')):
 k=p.relative_to(PLOAD).as_posix();assert not (A/k).exists();delta[k]={'old':None,'new':meta(p)}
assert len(delta)==4;delta['vite.config.ts']={'old':meta(A/'vite.config.ts'),'new':meta(PLOAD/'vite.config.ts')}
assert delta['vite.config.ts']['old']['git']=='7c6fda5e1515d7f119fbb9517a8bdaa90796d087'
add={k:[v['new']['bytes'],v['new']['sha256']]for k,v in delta.items()if k.startswith('src/')};candidate=fp({**src,**add});assert candidate[0]==1454
builds={};buildDirs={};buildSources={}
for name,sub in [('off','off'),('external','external-v1'),('floor','floor'),('extended','extended-v2'),('catalog','catalog'),('walkthrough','walkthrough'),('opening','opening'),('generic-opening','generic-opening'),('atelier','atelier'),('hibiki-v1','hibiki-v1'),('hibiki','hibiki'),('hibiki-v3','hibiki-v3'),('v4','v4'),('fos','fos'),('archive','archive'),('archive-v2','archive-v2'),('modifier','modifier'),('keyboard','keyboard'),('keyboard-extended','keyboard-extended'),('full','full')]:
 rr=json.loads((W/('evidence-build-'+sub+'.json')).read_text());assert rr['terminal'].endswith('_STATIC_PASS_ONLY') and rr['actualExit']==0 and rr['source']==base
 out=W/('dist-'+sub);actual={p.relative_to(out).as_posix():meta(p)for p in out.rglob('*')if p.is_file()and not p.is_symlink()};assert {k:[v['bytes'],v['sha256']]for k,v in actual.items()}==rr['artifacts']
 builds[name]=actual;buildDirs[name]=str(out);buildSources[name]=base
raw=W/'raw-A0';rr=json.loads((raw/'receipt.json').read_text());assert rr['terminal']=='HIBIKI_FULL_NATIVE_PDF_V2_1450_RAW_A0_PASS_ONLY'
rawFiles={p.relative_to(raw).as_posix():meta(p)for p in raw.rglob('*')if p.is_file()and p.name!='receipt.json'};assert len(rawFiles)==18
full=W/'raw-B';fr=json.loads((full/'receipt.json').read_text());assert fr['terminal']=='HIBIKI_FULL_NATIVE_PDF_V2_1450_RAW_B_PASS_ONLY'and fr['privateFullNativePdfActionSimulated'] and fr['fullNativePdfAcceptedFetchedOnce']and fr['fullNativePdfCancelledBeforeFetch']
fullFiles={p.relative_to(full).as_posix():meta(p)for p in full.rglob('*')if p.is_file()and p.name!='receipt.json'};assert len(fullFiles)==22 and all(fullFiles[k]==v for k,v in rawFiles.items())
for k,v in rawFiles.items():assert (raw/k).read_bytes()==(full/k).read_bytes()==(W/'raw-A1'/k).read_bytes()
tf=W/'transformed-typecheck';tfInv=inv(tf,'src');tfSrc=fp(tfInv);assert tfSrc==fr['source']==[1450,'00f1c041a6f113d4db8e0553f9eee806057061a426d5628bad4f55b4d2984236'];tfNew=fp({**tfInv,**add})
pins={'base':base,'transformed':candidate,'raw':rawFiles,'priorCommit':'a759fd30aa5c9d5920451a1942e44d92f6dc851a','priorActualRawReceipt':meta(raw/'receipt.json')}
(D/'raw-pins.json').write_text(json.dumps(pins,indent=2)+'\n');cp=json.loads((D/'connector-proof.json').read_text())
plan={'lane':'ime','adoptedCommit':cp['adoptedCommit'],'rootReportedTree':cp['rootReportedTree'],'adoptedRemoteVerified':True,'connectorProofSHA':H((D/'connector-proof.json').read_bytes()),'baseDir':str(A),'payload':str(PLOAD),'baseSource':base,'candidateSource':candidate,'scripts':scripts,'baseViteSHA':meta(A/'vite.config.ts')['sha256'],'dependencyPins':{x:meta(A/x)['sha256']for x in ['src/components/Editor2DFloorPointPilot.tsx','src/components/FloorPointPlacementPilotControls.tsx','src/AppFloorPointPilot.tsx','src/components/InspectorFloorPointPilot.tsx','src/lib/floorPointPlacementIntentV1.ts','src/lib/floorPointNudgeIntentV1.ts','src/lib/floorPointExtendedPrivateBuildV2.ts','src/lib/floorPointKeyboardAnchorPrivateBuildV1.ts','src/lib/floorPointKeyboardAnchorV1.ts','src/lib/hibikiFullNativePdfPrivateBuildV2.ts','src/lib/artifactAudit.ts','assets/samples/fictional-projects/atelier-facility.floorplan.json']},'delta':delta,'priorBuildDirs':buildDirs,'priorBuildFiles':builds,'priorBuildSource':buildSources,'priorRawDir':str(raw),'rawPins':str(D/'raw-pins.json'),'rawPinsSHA':H((D/'raw-pins.json').read_bytes()),'priorFullTransformed':str(tf),'priorFullTransformedSource':tfSrc,'candidateFullTransformedSource':tfNew,'priorFullRawDir':str(full),'priorFullRawFiles':fullFiles,'noAdoption':True}
(D/'plan.json').write_text(json.dumps(plan,indent=2)+'\n');print('SOURCE_ONLY_PLAN',base,candidate,scripts,'buildModes',len(builds),'raw',len(rawFiles),'fullRaw',len(fullFiles),'fullTf',tfNew)
