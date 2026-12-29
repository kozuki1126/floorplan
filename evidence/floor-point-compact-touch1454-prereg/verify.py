"""Root-only independent candidate verification; exact plan required after latest adopted source.
No automatic stage/run/rebase/import/resolution; no browser, renderer or ref mutation.
"""
import argparse,hashlib,json,os,pathlib,re,shutil,subprocess
P=pathlib.Path
D=P(__file__).resolve().parent
H=lambda b:hashlib.sha256(b).hexdigest()
def sha(p):return H(p.read_bytes())
def inv(r,sub):
 rows={}
 for p in (r/sub).rglob('*'):
  if p.is_file() and '__pycache__' not in p.parts:
   assert not p.is_symlink(),p;rows[p.relative_to(r).as_posix()]=[p.stat().st_size,sha(p)]
 return rows
def fp(rows):return [len(rows),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(rows.items())).encode())]
def blob(p):
 b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()}
KEYBOARD=['src/lib/floorPointCompactTouchV1.ts','src/lib/floorPointCompactTouchV1.test.ts','src/lib/floorPointCompactTouchPrivateBuildV1.ts','src/lib/floorPointCompactTouchPrivateBuildV1.test.tsx','vite.config.ts']
GLAZING=['src/lib/tenantFrontageGlazingCoordinationV1.ts','src/lib/tenantFrontageGlazingCoordinationV1.test.ts']
TARGET={'ime':['src/lib/floorPointCompactTouchV1.test.ts','src/lib/floorPointCompactTouchPrivateBuildV1.test.tsx','src/lib/floorPointImeBoundaryV1.test.ts','src/lib/floorPointImePrivateBuildV1.test.ts','src/lib/floorPointKeyboardAnchorV1.test.ts','src/lib/floorPointKeyboardAnchorPrivateBuildV1.test.ts','src/lib/floorPointPlacementIntentV1.test.ts','src/lib/floorPointNudgeIntentV1.test.tsx','src/lib/floorPointExtendedPrivateBuildV2.test.ts','src/AppFloorPointPilot.test.tsx']}
BASE_ROLES=['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']
FLAGS={
 'off':{},'floor':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1'},'extended':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2':'1'},
 'keyboard':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1'},
 'keyboard-extended':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1'},
 'keyboard-alone':{'VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1'},
 'keyboard-external-conflict':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1','VITE_BUILTIN_EXTERNAL_DELIVERY_V1':'1'},
 'external':{'VITE_BUILTIN_EXTERNAL_DELIVERY_V1':'1'},
 'catalog':{'VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE':'1'},'walkthrough':{'VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE':'1'},
 'opening':{'VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE':'1'},'generic-opening':{'VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE':'1'},
 'atelier':{'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE':'1'},'hibiki-v1':{'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE':'1'},
 'hibiki':{'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE':'1'},'hibiki-v3':{'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE':'1'},
 'v4':{'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE':'1'},'fos':{'VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1':'1'},
 'archive':{'VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1':'1'},'archive-v2':{'VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1':'1','VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2':'1'},
 'modifier':{'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE':'1','VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1':'1'},
 'full':{'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE':'1','VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1':'1','VITE_HIBIKI_FULL_NATIVE_PDF_V2':'1'},
 'ime':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1','VITE_FLOOR_POINT_IME_BOUNDARY_V1':'1'},
 'ime-extended':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2':'1','VITE_FLOOR_POINT_IME_BOUNDARY_V1':'1'},
 'ime-alone':{'VITE_FLOOR_POINT_IME_BOUNDARY_V1':'1'},
 'ime-floor-alone':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_IME_BOUNDARY_V1':'1'},
 'ime-external-conflict':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1','VITE_FLOOR_POINT_IME_BOUNDARY_V1':'1','VITE_BUILTIN_EXTERNAL_DELIVERY_V1':'1'},
 'ime-full-conflict':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1','VITE_FLOOR_POINT_IME_BOUNDARY_V1':'1','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE':'1','VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1':'1','VITE_HIBIKI_FULL_NATIVE_PDF_V2':'1'}
}
FLAGS.update({
 'compact':{**FLAGS['ime'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-extended':{**FLAGS['ime-extended'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-alone':{'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-no-ime':{**FLAGS['keyboard'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-external-conflict':{**FLAGS['ime-external-conflict'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
 'compact-full-conflict':{**FLAGS['ime-full-conflict'],'VITE_FLOOR_POINT_COMPACT_TOUCH_V1':'1'},
})
def env(overrides={}):return {**{k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k not in ('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST')},**overrides}
def mem(root):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);assert m>=4194304 and shutil.disk_usage(root).free>=400*1024**2,'RESOURCE_PRELAUNCH_HOLD';return m
def receipt(path,data):path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def direct(a,b):return a.read_bytes()==b.read_bytes()
def files(root):return {p.relative_to(root).as_posix():blob(p)for p in root.rglob('*')if p.is_file()and not p.is_symlink()}
class Gate:
 def __init__(self,plan,plan_sha,work):
  assert sha(plan)==plan_sha;self.m=json.loads(plan.read_text());self.W=work;self.B=P(self.m['baseDir']);self.P=P(self.m['payload']);self.C=work/'candidate-private';self.lane=self.m['lane'];assert self.lane=='compact'
  assert self.m['adoptedRemoteVerified']is True and re.fullmatch('[a-f0-9]{40}',self.m['adoptedCommit']) and self.m['adoptedCommit']!='24cb736050d70da34c441548c648854a08323d39'
  assert set(self.m['delta'])==set(KEYBOARD)
  assert self.m['scripts']==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
  assert self.m['baseSource']==[1454, 'f5539da9f43cefa0823fe4b8ae2f0a3213b54e74d769ce00b461ee134a7b3b8f'] and self.m['adoptedCommit']=='1d29da0c4cab5d6b90a945da536d12c1d3c279ec' and self.m['rootReportedTree']=='cb81cbcb051cfb29499bd1e03dae4f82133f86a7'
 def base(self):
  proof=D/'source-proof.json';assert sha(proof)==self.m['baseProofSHA']
  c=json.loads(proof.read_text());assert c['rootReportedAdoptedCommit']==self.m['adoptedCommit'] and c['rootReportedTree']==self.m['rootReportedTree'] and c['sourceEntries']==self.m['delta'] and c['candidateSource']==self.m['candidateSource']
  assert fp(inv(self.B,'src'))==self.m['baseSource'] and fp(inv(self.B,'scripts'))==self.m['scripts'] and sha(self.B/'vite.config.ts')==self.m['baseViteSHA']
  for k,x in self.m['delta'].items():
   if x['old'] is None:assert not (self.B/k).exists()
   else:assert blob(self.B/k)==x['old']
   assert not (self.P/k).is_symlink() and blob(self.P/k)==x['new']
  for k,h in self.m['dependencyPins'].items():assert sha(self.B/k)==h,k
  assert 'VITE_HIBIKI_FULL_NATIVE_PDF_V2' in (self.P/'src/lib/floorPointCompactTouchPrivateBuildV1.ts').read_text(),'full PDF conflict required'
  assert sha(self.B/'assets/samples/fictional-projects/atelier-facility.floorplan.json')=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'
 def candidate(self):
  self.base();a=inv(self.B,'src');c=inv(self.C,'src')
  assert {k for k in set(a)|set(c)if a.get(k)!=c.get(k)}=={k for k in self.m['delta']if k.startswith('src/')}
  assert fp(c)==self.m['candidateSource'] and inv(self.B,'scripts')==inv(self.C,'scripts')
  for k,x in self.m['delta'].items():assert blob(self.C/k)==x['new']
  if self.lane=='glazing':assert direct(self.B/'vite.config.ts',self.C/'vite.config.ts')
  for k in BASE_ROLES:assert direct(self.B/k,self.C/k)
  return fp(c)
 def stage(self):
  self.base();assert not self.W.exists();mem(self.W.parent);self.W.mkdir()
  shutil.copytree(self.B,self.C,symlinks=True)
  for k in self.m['delta']:
   p=self.C/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(self.P/k,p)
  si=self.candidate();receipt(self.W/'stage.json',{'terminal':'SOURCE_EXACT_STAGE_ONLY','source':si,'scripts':self.m['scripts'],'baseCommit':self.m['adoptedCommit'],'noAdoption':True})
 def run(self,name,cmd,cwd=None,mode='off',extra={},expected='0'):
  self.candidate();m=mem(self.W);log=self.W/(name+'.log');assert not log.exists()
  cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];argv=['taskset','-c',cpu,*cmd]
  with log.open('xb')as f:r=subprocess.run(argv,cwd=cwd or self.C,env=env({**FLAGS[mode],**extra}),stdout=f,stderr=subprocess.STDOUT,timeout=300)
  si=self.candidate();ok=(r.returncode==0 if expected=='0'else r.returncode!=0)
  receipt(self.W/(name+'.json'),{'terminal':'PASS_ONLY'if ok else'HOLD','source':si,'scripts':self.m['scripts'],'argv':argv,'actualExit':r.returncode,'MemAvailableKiB':m,'logSHA':sha(log),'browserActual':False,'noAdoption':True});assert ok
 def target_count(self,label,paths,mode,nfiles,ntests):
  self.run(label,['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*paths],mode=mode)
  raw=(self.W/(label+'.log')).read_text();assert re.search(r'Test Files\s+'+str(nfiles)+r' passed \('+str(nfiles)+r'\)',raw)and re.search(r'Tests\s+'+str(ntests)+r' passed \('+str(ntests)+r'\)',raw),'exact count HOLD '+label
 def initial(self):
  for label,mode in [('new-target','off'),('new-compact-mode-target','compact')]:self.target_count(label,TARGET['ime'][:2],mode,2,16)
 def target(self):
  for label in ('new-target','new-compact-mode-target'):
   r=json.loads((self.W/(label+'.json')).read_text());assert r['actualExit']==0 and r['source']==self.m['candidateSource'] and r['logSHA']==sha(self.W/(label+'.log'))
   raw=(self.W/(label+'.log')).read_text();assert re.search(r'Test Files\s+2 passed \(2\)',raw)and re.search(r'Tests\s+16 passed \(16\)',raw)
  for label,paths,mode,nfiles,ntests in [('target',TARGET['ime'],'off',10,61),('compact-mode-target',TARGET['ime'],'compact',10,61),('compact-extended-mode-target',[*TARGET['ime'][:6],'src/lib/floorPointExtendedNativeV2.test.tsx'],'compact-extended',7,35)]:
   self.target_count(label,paths,mode,nfiles,ntests)
  self.run('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
  self.run('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
 def transformed(self):
  assert self.lane=='compact';self.candidate()
  for variant in ('compact','compact-extended'):
   W=self.W/('typecheck-'+variant);assert not W.exists();mem(self.W);shutil.copytree(self.C,W,symlinks=True)
   changes=[]
   def transform(file,module,edits):
    p=W/file;s=p.read_bytes().decode();t=s
    text=(W/module).read_text();rows=json.loads(re.search(r'(?:export )?const '+edits+r'=(\[.*?\]) as const;',text,re.S)[1])
    for e in rows:assert t.count(e['before'])==1 and e['after']not in t;t=t.replace(e['before'],e['after'],1)
    back=t
    for e in reversed(rows):assert back.count(e['after'])==1;back=back.replace(e['after'],e['before'],1)
    assert back==s;p.write_bytes(t.encode());changes.append(file)
   for file,key in [('src/components/Editor2DFloorPointPilot.tsx','EDITOR_EDITS'),('src/components/FloorPointPlacementPilotControls.tsx','CONTROL_EDITS')]:transform(file,'src/lib/floorPointKeyboardAnchorPrivateBuildV1.ts',key)
   if variant=='compact-extended':
    transform('src/lib/floorPointPlacementIntentV1.ts','src/lib/floorPointExtendedPrivateBuildV2.ts','FLOOR_POINT_INTENT_EDITS_V2')
    transform('src/components/InspectorFloorPointPilot.tsx','src/lib/floorPointExtendedPrivateBuildV2.ts','FLOOR_POINT_INSPECTOR_EDITS_V2')
   for file,key in [('src/AppFloorPointPilot.tsx','APP_EDITS'),('src/components/Editor2DFloorPointPilot.tsx','EDITOR_EDITS'),('src/components/FloorPointPlacementPilotControls.tsx','CONTROL_EDITS')]:transform(file,'src/lib/floorPointImePrivateBuildV1.ts',key)
   for file,key in [('src/components/Editor2DFloorPointPilot.tsx','EDITOR_EDITS'),('src/components/FloorPointPlacementPilotControls.tsx','CONTROLS_EDITS')]:transform(file,'src/lib/floorPointCompactTouchPrivateBuildV1.ts',key)
   a=inv(self.C,'src');b=inv(W,'src');assert {k for k in a if a[k]!=b[k]}==set(changes)
   expected=json.loads((D/'transform-proof.json').read_text());assert all(sha(W/k)==v['outputSHA']for k,v in expected.items()if k.startswith('src/'))
   self.run('typecheck-'+variant,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'],cwd=W)
   assert inv(W,'src')==b
 def build(self,mode):
  assert mode in FLAGS
  out=self.W/('dist-'+mode);assert not out.exists()
  reject=mode in ('keyboard-alone','keyboard-external-conflict','ime-alone','ime-floor-alone','ime-external-conflict','ime-full-conflict','compact-alone','compact-no-ime','compact-external-conflict','compact-full-conflict')
  self.run('build-'+mode,['./node_modules/.bin/vite','build','--outDir',str(out)],mode=mode,expected='nonzero'if reject else'0')
  if reject:
   log=(self.W/('build-'+mode+'.log')).read_text();assert not out.exists() and ('Compact touch' in log or 'IME boundary' in log or 'Keyboard anchor' in log or 'External builtin delivery V1 cannot combine with another pilot.' in log or (mode in ('ime-full-conflict','compact-full-conflict')and ('cannot be combined with another private' in log or 'cannot combine with another private' in log)))
  elif mode in self.m['priorBuildDirs']:
   prior=P(self.m['priorBuildDirs'][mode]);expected=self.m['priorBuildFiles'][mode];assert files(prior)==expected and files(out)==expected and all(direct(prior/k,out/k)for k in expected)
  else:
   assert mode in ('compact','compact-extended');prior=P(self.m['priorBuildDirs']['ime-extended'if mode=='compact-extended'else'ime']);before=files(prior);after=files(out);assert set(before)==set(after)and all(direct(prior/k,out/k)for k in before if k!='index.html')and not direct(prior/'index.html',out/'index.html')
   assert '中央候補なし・図面を選択' in (out/'index.html').read_text()
  receipt(self.W/('build-'+mode+'-independent.json'),{'terminal':'PASS_BUILD_BOUNDARY_ONLY','mode':mode,'source':self.candidate(),'noBrowserClaim':True,'allPriorByteExact':not reject and mode in self.m['priorBuildDirs'],'priorModeSource':self.m['priorBuildSource'].get(mode)})
 def raw(self,arm):
  self.candidate();assert arm in ('A0','B','A1');W=self.W/('raw-stage-'+arm);out=self.W/('raw-'+arm);assert not W.exists()and not out.exists();mem(self.W);S=self.C if arm=='B'else self.B;shutil.copytree(S,W,symlinks=True);extra=W/'private-raw-worker';extra.mkdir();shutil.copy2(D/'raw-worker.test.ts',extra/'actual.test.ts')
  pin=P(self.m['rawPins']);assert sha(pin)==self.m['rawPinsSHA'];q=json.loads(pin.read_text());assert q['base']==self.m['baseSource']and q['transformed']==self.m['candidateSource'] and len(q['raw'])==18
  self.run('raw-'+arm,['./node_modules/.bin/vitest','run','private-raw-worker/actual.test.ts','--maxWorkers=1'],cwd=W,extra={'HIBIKI_CONTINUATION_PRIVATE_RAW_ARM':arm,'PLACEMENT_TENANT_RAW_OUT':str(out),'PLACEMENT_TENANT_RAW_PIN_FILE':str(pin)})
  assert inv(S,'src')==inv(W,'src')and inv(S,'scripts')==inv(W,'scripts')
  r=json.loads((out/'receipt.json').read_text());assert r['terminal']=='PLACEMENT_TENANT_ISOLATED_RAW_'+arm+'_PASS_ONLY'
  prior=P(self.m['priorRawDir']);assert all(blob(prior/k)['sha256']==v['sha256']and blob(prior/k)['bytes']==v['bytes']and direct(prior/k,out/k)for k,v in q['raw'].items())
  receipt(self.W/('raw-'+arm+'-independent.json'),{'terminal':'PASS_RAW18_DIRECT_EXACT_ONLY','arm':arm,'source':self.candidate(),'raw18DirectExact':True,'ordinary17':True,'privateContinuationExisting1':True,'hibikiNegativeNoSvg':True})
 def full_raw(self):
  self.candidate();W=self.W/'raw-full-stage';out=self.W/'raw-full';assert not W.exists()and not out.exists();mem(self.W)
  priorSource=P(self.m['priorFullTransformed']);a,ai=inv(priorSource,'src'),fp(inv(priorSource,'src'));assert ai==self.m['priorFullTransformedSource']
  shutil.copytree(priorSource,W,symlinks=True,ignore=shutil.ignore_patterns('private-raw-worker'))
  for k in self.m['delta']:
   p=W/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(self.P/k,p)
  b=inv(W,'src');assert fp(b)==self.m['candidateFullTransformedSource']and all(b[k]==v for k,v in a.items())and set(b)-set(a)=={k for k in self.m['delta']if k.startswith('src/')}
  extra=W/'private-raw-worker';extra.mkdir();shutil.copy2(D/'raw-worker-full.test.ts',extra/'actual.test.ts')
  self.run('raw-full',['./node_modules/.bin/vitest','run','private-raw-worker/actual.test.ts','--maxWorkers=1'],cwd=W,extra={'HIBIKI_CONTINUATION_PRIVATE_RAW_ARM':'B','PLACEMENT_TENANT_RAW_OUT':str(out),'PLACEMENT_IME_FULL_SOURCE_SHA':self.m['candidateFullTransformedSource'][1]})
  assert inv(W,'src')==b
  q=json.loads((out/'receipt.json').read_text());assert q['terminal']=='FLOOR_COMPACT_FULL_1454_RAW_B_PASS_ONLY'
  prior=P(self.m['priorFullRawDir']);pins=self.m['priorFullRawFiles'];assert len(pins)==22
  actual={p.relative_to(out).as_posix()for p in out.rglob('*')if p.is_file()and p.name!='receipt.json'};assert actual==set(pins)
  assert all(blob(prior/k)==v and direct(prior/k,out/k)for k,v in pins.items())
  receipt(self.W/'raw-full-independent.json',{'terminal':'PASS_FULL22_DIRECT_EXACT_ONLY','source':self.candidate(),'transformedSource':self.m['candidateFullTransformedSource'],'fullPrivateNativePdfArchiveExact':True,'all22DirectExact':True})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--plan',type=P,required=True);p.add_argument('--expected-plan-sha',required=True);p.add_argument('--work',type=P,required=True);p.add_argument('--root-authorized',action='store_true');p.add_argument('mode',choices=['preflight','stage','initial','target','transformed','build','raw','full_raw']);p.add_argument('--variant')
 a=p.parse_args();g=Gate(a.plan,a.expected_plan_sha,a.work)
 if a.mode=='preflight':g.base();print('PASS_BASE_PREFLIGHT_ONLY')
 else:
  assert a.root_authorized,'ROOT_AUTHORIZATION_REQUIRED'
  if a.mode in ('build','raw'):getattr(g,a.mode)(a.variant)
  else:getattr(g,a.mode)()
