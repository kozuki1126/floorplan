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
KEYBOARD=[]
GLAZING=['src/lib/artifactAudit.ts','src/lib/artifactAudit.test.ts']
TARGET={'artifact':['src/lib/artifactAudit.test.ts','src/components/treWtNbNativeReference.test.ts','src/lib/externalBuiltinDeliveryV1.test.ts','src/lib/dxfFixtureCoordinatePrecision.test.ts','src/lib/fixtureCsvPrecisionReference.test.ts','src/lib/floorPointPlacementIntentV1.test.ts']}
BASE_ROLES=['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']
FLAGS={
 'off':{},'floor':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1'},'extended':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2':'1'},
 'keyboard':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1'},
 'keyboard-extended':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1'},
 'keyboard-alone':{'VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1'},
 'keyboard-external-conflict':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1':'1','VITE_BUILTIN_EXTERNAL_DELIVERY_V1':'1'},
 'external':{'VITE_BUILTIN_EXTERNAL_DELIVERY_V1':'1'}
}
def env(overrides={}):return {**{k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k not in ('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST')},**overrides}
def mem(root):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);assert m>=4194304 and shutil.disk_usage(root).free>=400*1024**2,'RESOURCE_PRELAUNCH_HOLD';return m
def receipt(path,data):path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def direct(a,b):return a.read_bytes()==b.read_bytes()
def files(root):return {p.relative_to(root).as_posix():blob(p)for p in root.rglob('*')if p.is_file()and not p.is_symlink()}
class Gate:
 def __init__(self,plan,plan_sha,work):
  assert sha(plan)==plan_sha;self.m=json.loads(plan.read_text());self.W=work;self.B=P(self.m['baseDir']);self.P=P(self.m['payload']);self.C=work/'candidate-private';self.lane=self.m['lane'];assert self.lane=='artifact'
  assert self.m['adoptedRemoteVerified']is True and re.fullmatch('[a-f0-9]{40}',self.m['adoptedCommit']) and self.m['adoptedCommit']!='24cb736050d70da34c441548c648854a08323d39'
  assert set(self.m['delta'])==set(KEYBOARD if self.lane=='keyboard' else GLAZING)
  assert self.m['scripts']==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
  assert self.m['baseSource']==[1432,'8c2f1eaf15480a978caa8a52c90c921da9570d9cb3f73508777895204b034e37'] and self.m['adoptedCommit']=='5868e801effd609a2bd20eb03750de00ead68b4a' and self.m['rootReportedTree']=='c6b9da827ed07b07f6f867faa3b64853fd8f6799'
 def base(self):
  proof=D/'connector-proof.json';assert sha(proof)==self.m['connectorProofSHA']=='3700eea695244f490c49057fb3d3334d047b221fa77566a1527226e49a098439'
  c=json.loads(proof.read_text());assert c['adoptedHead']==self.m['adoptedCommit'] and c['rootReportedTree']==self.m['rootReportedTree'] and c['compare']['complete']is False and len(c['readback'])==8
  for row in c['readback']:
   v=blob(self.B/row['path']);assert row['exact']and v['bytes']==row['bytes']and v['sha256']==row['sha256']and v['git']==row['git']==row['connectorBlob']
  assert fp(inv(self.B,'src'))==self.m['baseSource'] and fp(inv(self.B,'scripts'))==self.m['scripts'] and sha(self.B/'vite.config.ts')==self.m['baseViteSHA']
  for k,x in self.m['delta'].items():
   if x['old'] is None:assert not (self.B/k).exists()
   else:assert blob(self.B/k)==x['old']
   assert not (self.P/k).is_symlink() and blob(self.P/k)==x['new']
  for k,h in self.m['dependencyPins'].items():assert sha(self.B/k)==h,k
  if self.lane=='keyboard':
   assert 'VITE_BUILTIN_EXTERNAL_DELIVERY_V1' in (self.P/'src/lib/floorPointKeyboardAnchorPrivateBuildV1.ts').read_text(),'external conflict rebase required'
  assert sha(self.B/'assets/samples/fictional-projects/atelier-facility.floorplan.json')=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'
 def candidate(self):
  self.base();a=inv(self.B,'src');c=inv(self.C,'src')
  assert {k for k in set(a)|set(c)if a.get(k)!=c.get(k)}=={k for k in self.m['delta']if k.startswith('src/')}
  assert fp(c)==self.m['candidateSource'] and inv(self.B,'scripts')==inv(self.C,'scripts')
  for k,x in self.m['delta'].items():assert blob(self.C/k)==x['new']
  assert direct(self.B/'vite.config.ts',self.C/'vite.config.ts')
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
 def target(self):
  new=TARGET[self.lane][:2 if self.lane=='keyboard' else 1]
  self.run('new-target',['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*new])
  raw=(self.W/'new-target.log').read_text();n=14;f=len(new)
  assert re.search(rf'Test Files\s+{f} passed \({f}\)',raw) and re.search(rf'Tests\s+{n} passed \({n}\)',raw),'new exact count HOLD'
  self.run('target',['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET[self.lane]])
  raw=(self.W/'target.log').read_text();f=len(TARGET[self.lane]);assert re.search(rf'Test Files\s+{f} passed \({f}\)',raw) and 'failed' not in raw and 'skipped' not in raw,'target scope HOLD'
  self.run('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
  self.run('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
  self.actual_reaudit()
 def actual_reaudit(self):
  self.candidate();out=self.W/'actual-reaudit.json';assert not out.exists()
  self.run('actual-reaudit',['node','--experimental-strip-types',str(D/'portable-reaudit.mjs'),str(self.B/'src/lib/artifactAudit.ts'),str(self.C/'src/lib/artifactAudit.ts'),str(self.P/'original/diagnostic-only-candidate.glb'),str(self.P/'original/diagnostic-only-audit.json'),str(out)])
  r=json.loads(out.read_text());assert r['terminal']=='PASS_ACTUAL_TRE90_DECIMAL_REFERENCE_SCHEMA_ONLY' and r['originalExactHistoricalHold'] and r['unchangedSemanticDigest'] and r['candidateAudit']['ok'] and r['candidateAudit']['details']['sourceReferenceDecimalMillimetreValueCount']==5
 def build(self,mode):
  assert mode in (('off','external','floor','extended','keyboard','keyboard-extended','keyboard-alone','keyboard-external-conflict')if self.lane=='keyboard'else('off','external'))
  out=self.W/('dist-'+mode);assert not out.exists()
  reject=mode in ('keyboard-alone','keyboard-external-conflict')
  self.run('build-'+mode,['./node_modules/.bin/vite','build','--outDir',str(out)],mode=mode,expected='nonzero'if reject else'0')
  if reject:
   log=(self.W/('build-'+mode+'.log')).read_text();assert not out.exists() and ('Keyboard anchor' in log or (mode=='keyboard-external-conflict'and 'External builtin delivery V1 cannot combine with another pilot.' in log))
  elif mode in ('off','external','floor','extended'):
   prior=P(self.m['priorBuildDirs'][mode]);expected=self.m['priorBuildFiles'][mode];assert files(prior)==expected and files(out)==expected and all(direct(prior/k,out/k)for k in expected)
  else:
   prior=P(self.m['priorBuildDirs']['extended'if mode=='keyboard-extended'else'floor']);before=files(prior);after=files(out);assert set(before)==set(after)and all(direct(prior/k,out/k)for k in before if k!='index.html')and not direct(prior/'index.html',out/'index.html')
   assert '表示中央を配置候補にする' in (out/'index.html').read_text()
  receipt(self.W/('build-'+mode+'-independent.json'),{'terminal':'PASS_BUILD_BOUNDARY_ONLY','mode':mode,'source':self.candidate(),'noBrowserClaim':True,'allPriorByteExact':not reject and mode in ('off','external','floor','extended')})
 def raw(self,arm):
  self.candidate();assert arm in ('A0','B','A1');W=self.W/('raw-stage-'+arm);out=self.W/('raw-'+arm);assert not W.exists()and not out.exists();mem(self.W);S=self.C if arm=='B'else self.B;shutil.copytree(S,W,symlinks=True);extra=W/'private-raw-worker';extra.mkdir();shutil.copy2(D/'raw-worker.test.ts',extra/'actual.test.ts')
  pin=P(self.m['rawPins']);assert sha(pin)==self.m['rawPinsSHA'];q=json.loads(pin.read_text());assert q['base']==self.m['baseSource']and q['transformed']==self.m['candidateSource'] and len(q['raw'])==18
  self.run('raw-'+arm,['./node_modules/.bin/vitest','run','private-raw-worker/actual.test.ts','--maxWorkers=1'],cwd=W,extra={'HIBIKI_CONTINUATION_PRIVATE_RAW_ARM':arm,'PLACEMENT_TENANT_RAW_OUT':str(out),'PLACEMENT_TENANT_RAW_PIN_FILE':str(pin)})
  assert inv(S,'src')==inv(W,'src')and inv(S,'scripts')==inv(W,'scripts')
  r=json.loads((out/'receipt.json').read_text());assert r['terminal']=='PLACEMENT_TENANT_ISOLATED_RAW_'+arm+'_PASS_ONLY'
  prior=P(self.m['priorRawDir']);assert all(blob(prior/k)['sha256']==v['sha256']and blob(prior/k)['bytes']==v['bytes']and direct(prior/k,out/k)for k,v in q['raw'].items())
  receipt(self.W/('raw-'+arm+'-independent.json'),{'terminal':'PASS_RAW18_DIRECT_EXACT_ONLY','arm':arm,'source':self.candidate(),'raw18DirectExact':True,'ordinary17':True,'privateContinuationExisting1':True,'hibikiNegativeNoSvg':True})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--plan',type=P,required=True);p.add_argument('--expected-plan-sha',required=True);p.add_argument('--work',type=P,required=True);p.add_argument('--root-authorized',action='store_true');p.add_argument('mode',choices=['preflight','stage','target','actual_reaudit','build','raw']);p.add_argument('--variant')
 a=p.parse_args();g=Gate(a.plan,a.expected_plan_sha,a.work)
 if a.mode=='preflight':g.base();print('PASS_BASE_PREFLIGHT_ONLY')
 else:
  assert a.root_authorized,'ROOT_AUTHORIZATION_REQUIRED'
  if a.mode in ('build','raw'):getattr(g,a.mode)(a.variant)
  else:getattr(g,a.mode)()
