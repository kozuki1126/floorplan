from pathlib import Path as P
import json,hashlib,shutil
D=P('/tmp/floor-point-compact-touch1454-prereg');O=P('/tmp/floor-point-ime-boundary1450-requal');W=P('/workspace/scratch/ccdb7c42ce26/floor-point-ime-boundary1450-work'); B=W/'candidate-private'
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()}
def inv(r,sub):return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (r/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__'not in p.parts}
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
src=json.loads((D/'source-proof.json').read_text());base=fp(inv(B,'src'));assert base==src['baseSource']
old=json.loads((O/'plan.json').read_text());plan={**old,'lane':'compact','adoptedCommit':src['rootReportedAdoptedCommit'],'rootReportedTree':src['rootReportedTree'],'baseDir':str(B),'payload':str(D/'payload'),'baseSource':base,'candidateSource':src['candidateSource'],'baseViteSHA':meta(B/'vite.config.ts')['sha256'],'delta':src['sourceEntries'],'baseProofSHA':H((D/'source-proof.json').read_bytes())}
plan.pop('connectorProofSHA',None);plan['adoptedRemoteVerified']=True
plan['dependencyPins']={k:meta(B/k)['sha256']for k in set(old['dependencyPins'])|{'src/lib/floorPointImeBoundaryV1.ts','src/lib/floorPointImePrivateBuildV1.ts','src/styles.css'}}
plan['priorBuildDirs']={};plan['priorBuildFiles']={};plan['priorBuildSource']={}
for mode in list(old['priorBuildDirs'])+['ime','ime-extended']:
 r=json.loads((W/f'build-{mode}-independent.json').read_text());assert r['terminal']=='PASS_BUILD_BOUNDARY_ONLY' and r['source']==base
 out=W/f'dist-{mode}';plan['priorBuildDirs'][mode]=str(out);plan['priorBuildFiles'][mode]={p.relative_to(out).as_posix():meta(p)for p in out.rglob('*')if p.is_file()and not p.is_symlink()};plan['priorBuildSource'][mode]=base
raw=W/'raw-B';full=W/'raw-full';pins=json.loads((O/'raw-pins.json').read_text())
assert len(pins['raw'])==18 and all(meta(raw/k)==v for k,v in pins['raw'].items())
assert len(old['priorFullRawFiles'])==22 and all(meta(full/k)==v for k,v in old['priorFullRawFiles'].items())
pins.update(base=base,transformed=src['candidateSource'],priorCommit=src['rootReportedAdoptedCommit'],priorActualRawReceipt=meta(raw/'receipt.json'))
(D/'raw-pins.json').write_text(json.dumps(pins,indent=2)+'\n')
tf=W/'raw-full-stage';i=inv(tf,'src');tfSource=fp(i);assert tfSource==old['candidateFullTransformedSource']
add={k:[v['new']['bytes'],v['new']['sha256']]for k,v in src['sourceEntries'].items()if k.startswith('src/')}
plan.update(priorRawDir=str(raw),rawPins=str(D/'raw-pins.json'),rawPinsSHA=H((D/'raw-pins.json').read_bytes()),priorFullTransformed=str(tf),priorFullTransformedSource=tfSource,candidateFullTransformedSource=fp({**i,**add}),priorFullRawDir=str(full))
# Prior rejected modes preserved as explicit contracts.
(D/'plan.json').write_text(json.dumps(plan,indent=2)+'\n')
for k in ['raw-worker.test.ts','raw-worker-full.test.ts']:
 s=(O/k).read_text().replace("'VITE_FLOOR_POINT_IME_BOUNDARY_V1']", "'VITE_FLOOR_POINT_IME_BOUNDARY_V1','VITE_FLOOR_POINT_COMPACT_TOUCH_V1']")
 if k=='raw-worker-full.test.ts':s=s.replace('const source=[1454,process.env.PLACEMENT_IME_FULL_SOURCE_SHA!]','const source=[1458,process.env.PLACEMENT_IME_FULL_SOURCE_SHA!]').replace('FLOOR_IME_FULL_1450_RAW_','FLOOR_COMPACT_FULL_1454_RAW_')
 (D/k).write_text(s)
s=(O/'verify.py').read_text()
s=s.replace("KEYBOARD=['src/lib/floorPointImeBoundaryV1.ts','src/lib/floorPointImeBoundaryV1.test.ts','src/lib/floorPointImePrivateBuildV1.ts','src/lib/floorPointImePrivateBuildV1.test.ts','vite.config.ts']","KEYBOARD=['src/lib/floorPointCompactTouchV1.ts','src/lib/floorPointCompactTouchV1.test.ts','src/lib/floorPointCompactTouchPrivateBuildV1.ts','src/lib/floorPointCompactTouchPrivateBuildV1.test.tsx','vite.config.ts']")
s=s.replace("TARGET={'ime':[","TARGET={'ime':['src/lib/floorPointCompactTouchV1.test.ts','src/lib/floorPointCompactTouchPrivateBuildV1.test.tsx',")
s=s.replace("def env(overrides={}):","""FLAGS.update({
 'compact':{**FLAGS['ime'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-extended':{**FLAGS['ime-extended'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-alone':{'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-no-ime':{**FLAGS['keyboard'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-external-conflict':{**FLAGS['ime-external-conflict'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-full-conflict':{**FLAGS['ime-full-conflict'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
})
def env(overrides={}):""")
s=s.replace("self.lane=='ime'","self.lane=='compact'")
s=s.replace("self.m['baseSource']==[1450,'50e509e923ac322bb4627b0a6c4c3664676ac8f99027fe2d693bb6730736ff55'] and self.m['adoptedCommit']=='a759fd30aa5c9d5920451a1942e44d92f6dc851a' and self.m['rootReportedTree']=='af8bd97f53a4eee3ca9a902c9e134508e6fcc6a3'",f"self.m['baseSource']=={base!r} and self.m['adoptedCommit']=='{src['rootReportedAdoptedCommit']}' and self.m['rootReportedTree']=='{src['rootReportedTree']}'")
a=s.index("  proof=D/'connector-proof.json'");b=s.index("  assert fp(inv(self.B,'src'))",a)
s=s[:a]+"""  proof=D/'source-proof.json';assert sha(proof)==self.m['baseProofSHA']
  c=json.loads(proof.read_text());assert c['rootReportedAdoptedCommit']==self.m['adoptedCommit'] and c['rootReportedTree']==self.m['rootReportedTree'] and c['sourceEntries']==self.m['delta'] and c['candidateSource']==self.m['candidateSource']
"""+s[b:]
s=s.replace("self.P/'src/lib/floorPointImePrivateBuildV1.ts'","self.P/'src/lib/floorPointCompactTouchPrivateBuildV1.ts'")
a=s.index(' def target(self):');b=s.index(' def transformed(self):',a)
s=s[:a]+''' def target(self):
  new=TARGET['ime'][:2]
  for label,paths,mode,nfiles,ntests in [('new-target',new,'off',2,16),('target',TARGET['ime'],'off',10,61),('compact-mode-target',TARGET['ime'],'compact',10,61),('compact-extended-mode-target',[*TARGET['ime'][:6],'src/lib/floorPointExtendedNativeV2.test.tsx'],'compact-extended',7,35)]:
   self.run(label,['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*paths],mode=mode)
   raw=(self.W/(label+'.log')).read_text();assert re.search(r'Test Files\\s+'+str(nfiles)+r' passed \\('+str(nfiles)+r'\\)',raw)and re.search(r'Tests\\s+'+str(ntests)+r' passed \\('+str(ntests)+r'\\)',raw),'exact count HOLD '+label
  self.run('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
  self.run('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
'''+s[b:]
s=s.replace("for variant in ('ime','ime-extended')","for variant in ('compact','compact-extended')").replace("if variant=='ime-extended'","if variant=='compact-extended'")
s=s.replace("   a=inv(self.C,'src');b=inv(W,'src');assert", "   for file,key in [('src/components/Editor2DFloorPointPilot.tsx','EDITOR_EDITS'),('src/components/FloorPointPlacementPilotControls.tsx','CONTROLS_EDITS')]:transform(file,'src/lib/floorPointCompactTouchPrivateBuildV1.ts',key)\n   a=inv(self.C,'src');b=inv(W,'src');assert")
s=s.replace("v['imeTransformedSHA']","v['outputSHA']")
s=s.replace("'ime-full-conflict')","'ime-full-conflict','compact-alone','compact-no-ime','compact-external-conflict','compact-full-conflict')")
s=s.replace("('IME boundary' in log","('Compact touch' in log or 'IME boundary' in log").replace("(mode=='ime-full-conflict'","(mode in ('ime-full-conflict','compact-full-conflict')")
s=s.replace("assert mode in ('ime','ime-extended');prior=P(self.m['priorBuildDirs']['keyboard-extended'if mode=='ime-extended'else'keyboard'])","assert mode in ('compact','compact-extended');prior=P(self.m['priorBuildDirs']['ime-extended'if mode=='compact-extended'else'ime'])")
s=s.replace("'変換中・未配置' in (out/'index.html').read_text()","'中央候補なし・図面を選択' in (out/'index.html').read_text()")
s=s.replace("shutil.copytree(priorSource,W,symlinks=True)","shutil.copytree(priorSource,W,symlinks=True,ignore=shutil.ignore_patterns('private-raw-worker'))")
s=s.replace("FLOOR_IME_FULL_1450_RAW_B_PASS_ONLY","FLOOR_COMPACT_FULL_1454_RAW_B_PASS_ONLY")
(D/'verify.py').write_text(s)
compile(s,str(D/'verify.py'),'exec')
print('source plan only:',plan['candidateSource'],plan['candidateFullTransformedSource'],H((D/'plan.json').read_bytes()),H((D/'verify.py').read_bytes()),len(plan['priorBuildDirs']))
