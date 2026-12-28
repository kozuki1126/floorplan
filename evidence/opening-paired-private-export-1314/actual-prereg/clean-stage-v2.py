"""Root-only private building-opening pair UI stage; never enable public/default mode."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/opening-drawing-six-quarterturn-1309-full-v2-private')
PAY=P('/tmp/opening-pair-private-ui-1314-payload')
B=P('/tmp/opening-pair-private-ui-1314-private')
PREFIX=P('/tmp/opening-pair-private-ui-1314')
OLD=(1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430')
NEW=(1314,'7ae3bca1eca9e040b35afdf223d2a33308995a6cd8805d91506fefa160df7eeb')
PATHS={"src/lib/openingPairPrivateZipV2.ts":{"pre":None,"post":[5368,"42a292c47813935fe09dbe9200f2f257dc191649ea3b70ceab4a623277a1d9f6"],"git":"6470c1e19bcfec3e15f43011ca1f9ee681d32b3a"},"src/components/OpeningPairPrivateDownload.tsx":{"pre":None,"post":[3620,"9cd2a36bf99bf116eb8f0e1218c418f33d16f7f3b1a29ae7f69d4563838927a0"],"git":"819518b231f4e65e5df30bdadf3f3f9a8f59689f"},"src/lib/openingPairPrivateBuildTransformV1.ts":{"pre":None,"post":[3210,"e143563372d1b929c23ed3416aa07ebaa2b5e7a262dcb8252283d64175aa6aad"],"git":"15006d57d3bb0fac40da7ff031f2cedd4ce6bcfd"},"src/lib/openingPairPrivateZipV2.test.tsx":{"pre":None,"post":[4947,"be0171d8b54244d0adac13e2d3d50811d428e2b865441e8fa21e8ecec4c00726"],"git":"e52fb78beab165e3204544cf3134e493cd9e00a5"},"src/lib/openingPairPrivateBuildTransformV1.test.ts":{"pre":None,"post":[2169,"5d7319a5379591c0aac80a143dcc1bb58c767dc4e05f7f1ad79f935915a48628"],"git":"8c1dcf73b3e94b492d8ddb2b43f276c419b516a1"},"vite.config.ts":{"pre":[1271,"0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880"],"post":[1998,"31d7906a13c69e2d25786fd27664b3b2bd9b7e16a1c0d8aca8e76795d87331f8"],"git":"6763e4a95ef9c2ad4ddfdba164df02ac7608f518"}}
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
CFG=['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']
LINKS=['node_modules','public','docs','artifacts','evidence']
def fresh(p):assert not os.path.lexists(p),str(p)
def sig(b):return [len(b),H(b)]
def source(root,private=False):
 d={};inodes={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():
   b=p.read_bytes();k=str(p.relative_to(root));s=p.stat();d[k]=sig(b);inodes[k]=(s.st_dev,s.st_ino,s.st_nlink)
   if private:assert s.st_nlink==1,str(p)
 return d,inodes
def inv(d):return (len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode()))
def pre():
 a,i=source(BASE);assert inv(a)==OLD
 for k,p in PATHS.items():
  b=(PAY/k).read_bytes();assert sig(b)==p['post']and G(b)==p['git']
  if k.startswith('src/'):assert k not in a and p['pre'] is None
  else:assert k=='vite.config.ts'and sig((BASE/k).read_bytes())==p['pre']
 assert H((BASE/'src/components/ExportPanel.tsx').read_bytes())=='19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd'
 expect={**a,**{k:p['post']for k,p in PATHS.items()if k.startswith('src/')}};assert inv(expect)==NEW
 assert len([f for f in (BASE/'scripts').rglob('*')if f.is_file()])==57 and not any((BASE/'scripts').rglob('*.actual.test.ts'))
 return a,i,expect
def base_gate():
 q=P('/tmp/opening-drawing-six-quarterturn-1309')
 def old(t):
  d=json.loads(P(str(q)+'-'+t+'.json').read_bytes());assert d['terminal']==('FULL_PASS_ONLY'if t=='full-v2'else t.upper()+'_PASS_ONLY')and d['source']==list(OLD)and d['sourceExact']and d['returncode']==0 and H(P(str(q)+'-'+t+'.log').read_bytes())==d['logSha256'];return d
 assert old('full-v2')['actualCounts']==[497,5021] and old('full-v2')['stage']==str(BASE)
 assert old('build-off')['all8ByteExactToSelectedPredecessor']
 assert old('build-floor-on')['all8ByteExactToSelectedPredecessor']
 c=P('/tmp/opening-location-panel-actual-quarter1309-compare.log');b=c.read_bytes();assert G(b)=='ec862fa7d0b92e0c126da5a0393e68f8597ad9af'
 d=json.loads(b);assert d['terminal']=='OPENING_LOCATION_PANEL_V2_QUARTERTURN1309_RAW_REQUALIFICATION_PASS'and d['source']==list(OLD)and d['pairComplete']
 return True
def verify():
 a,i,expect=pre();b,j=source(B,True);assert b==expect and inv(b)==NEW
 assert all(i[k][:2]!=j[k][:2]for k in a)
 for n in CFG:
  p=B/n;assert not p.is_symlink()
  if n=='vite.config.ts':assert sig(p.read_bytes())==PATHS[n]['post']and G(p.read_bytes())==PATHS[n]['git']
  else:assert p.read_bytes()==(BASE/n).read_bytes()
 for n in LINKS:assert (B/n).is_symlink()and (B/n).resolve(strict=True)==(BASE/n).resolve(strict=True)
 assert {f.relative_to(B/'scripts').as_posix():sig(f.read_bytes())for f in(B/'scripts').rglob('*')if f.is_file()}=={f.relative_to(BASE/'scripts').as_posix():sig(f.read_bytes())for f in(BASE/'scripts').rglob('*')if f.is_file()}
 return True
def rec(t):return P(str(PREFIX)+'-'+t+'.json')
def log(t):return P(str(PREFIX)+'-'+t+'.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
def stage(commit):
 assert re.fullmatch(r'[0-9a-f]{40}',commit or ''),'root verified source adoption commit required'
 base_gate();a,i,_=pre();fresh(B);fresh(rec('stage'));assert shutil.disk_usage(B.parent).free>=100*1024*1024
 B.mkdir()
 for n in ('src','assets','scripts'):shutil.copytree(BASE/n,B/n,symlinks=True,copy_function=shutil.copy2)
 for n in CFG:shutil.copy2(BASE/n,B/n)
 for n in LINKS:assert (BASE/n).is_symlink();(B/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 for k,p in PATHS.items():
  q=B/k;raw=(PAY/k).read_bytes()
  if k.startswith('src/'):fresh(q);q.write_bytes(raw)
  else:assert sig(q.read_bytes())==p['pre'];tmp=q.with_name(q.name+'.private-new');fresh(tmp);tmp.write_bytes(raw);os.replace(tmp,q)
 verify();aa,ii,_=pre();assert aa==a and ii==i
 write(rec('stage'),{'terminal':'OPENING_PAIR_PRIVATE_UI_STAGE_EXACT_ONLY','base':OLD,'source':NEW,'rootVerifiedAdoptedSourceCommit':commit,'paths':PATHS,'sourceOldUnchanged':True,'ordinaryExportPanelSourceUnchanged':True,'privateFlagDefaultOff':True,'publicActivation':False,'adoption':False,'priorActualArchiveGit':'28942402b58b7b1e0d5102b0a453d57d557d5ef8'})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
 if m<4194304:
  p=rec(t+'-resource-first-hold')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(f'resource HOLD {t} {m} KiB')
 return m
def prior(t):
 d=json.loads(rec(t).read_bytes());assert d['terminal']==t.upper()+'_PASS_ONLY'and d['source']==list(NEW)and d['sourceExact']and H(log(t).read_bytes())==d['logSha256'];return d
def cpu():
 s=re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M).group(1);return s.split(',')[0].split('-')[0]
def env(mode='off'):
 e=os.environ.copy()
 for k in ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE']:e.pop(k,None)
 if mode in ('on','conflict'):e.update(VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE='1',VITE_FLOOR_POINT_PLACEMENT_PILOT='1'if mode=='conflict'else'0',VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE='0',VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE='0')
 return e
def counts(raw,want):
 clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw)
 a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',clean);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',clean)
 got=[int(a[1])if a else None,int(b[1])if b else None];return got,bool(a and b and got==want and int(a[2])==want[0]and int(b[2])==want[1])
def artifacts(r):return {f.relative_to(r).as_posix():sig(f.read_bytes())for f in r.rglob('*')if f.is_file()}
def off_reference():
 d=json.loads(P('/tmp/opening-drawing-six-quarterturn-1309-build-off.json').read_bytes());assert d['terminal']=='BUILD-OFF_PASS_ONLY'and d['source']==list(OLD)and d['all8ByteExactToSelectedPredecessor']
 p=P(d['dist']);assert artifacts(p)==d['artifacts']and len(d['artifacts'])==8
 return p,d['artifacts']
def run(t):
 verify();q=json.loads(rec('stage').read_bytes());assert q['terminal']=='OPENING_PAIR_PRIVATE_UI_STAGE_EXACT_ONLY'and q['source']==list(NEW)
 want=None;mode='off';out=None;ref=None
 if t=='target':
  cmd=['./node_modules/.bin/vitest','run','src/lib/openingPairPrivateZipV2.test.tsx','src/lib/openingPairPrivateBuildTransformV1.test.ts','src/lib/openingLocationReferenceSheetV1.test.ts','src/lib/openingLocationPairedDrawingSetV1.test.ts','src/lib/openingLocationPairedDrawingSetV2.test.ts','--maxWorkers=1','--exclude','evidence/**'];want=[5,16]
 elif t in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if t=='app-tsc'else'tsconfig.node.json']
 elif t=='full':
  for q in ('target','app-tsc','node-tsc'):prior(q)
  cmd=['npm','test','--','--maxWorkers=1'];want=[499,5027]
 else:
  for q in ('target','app-tsc','node-tsc'):prior(q)
  mode=t.removeprefix('build-')
  if mode in ('on','conflict'):prior('build-off')
  if mode!='conflict':ref=off_reference()
  out=P(str(PREFIX)+'-dist-'+mode);fresh(out);assert shutil.disk_usage(out.parent).free>=120*1024*1024
  cmd=['./node_modules/.bin/vite','build','--outDir',str(out)]
 m=mem(t);fresh(log(t));fresh(rec(t));cmd=['taskset','-c',cpu(),*cmd]
 with log(t).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(mode),stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=r.returncode==0;checks={}
 try:verify();checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 if want:
  got,valid=counts(raw,want);checks.update(actualCounts=got,expectedCounts=want,exactCounts=valid);ok=ok and valid
 if t=='full':
  good=bool(re.search(rb'Documentation links:\s+\d+ indexes checked,\s+0 broken\.',raw));checks['docsNoBroken']=good;ok=ok and good
 if ref:
  try:
   a,expected=ref;actual=artifacts(out);assert len(actual)==8 and set(actual)==set(expected)
   b=(out/'index.html').read_bytes();marker=b'opening-pair-private-download'
   if mode=='off':
    assert actual==expected and all((out/k).read_bytes()==(a/k).read_bytes()for k in actual)and marker not in b
    checks['all8ByteExact']=True
   else:
    assert actual['index.html']!=expected['index.html']and b.count(marker)==1
    assert all(actual[k]==expected[k]and (out/k).read_bytes()==(a/k).read_bytes()for k in actual if k!='index.html')
    assert '建具位置図付きZIP（参考）'.encode()in b and 'GLB 3Dモデル'.encode()in b and 'ZIP一括'.encode()in b
    assert b'data-floor-point-ghost'not in b and b'walkthrough-input-package-v4'not in b and 'CG資料・読み込み不可'.encode()not in b
    checks['same7NonIndex']=True;checks['onePrivateActionMarker']=True
   checks['artifacts']=actual;checks['dist']=str(out);checks['privateFlagEnabled']=mode=='on'
  except Exception as ex:ok=False;checks['artifactError']=str(ex)
 if mode=='conflict':
  valid=r.returncode!=0 and b'Private opening pair cannot be combined with other private UI pilots.'in raw and not out.exists()
  checks['explicitCombinedFlagRejectedBeforeOutput']=valid;ok=valid and checks.get('sourceExact',False)
 write(rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'argv':cmd,'returncode':r.returncode,'logSha256':H(raw),'logBytes':len(raw),'MemAvailableKiBBefore':m,**checks,'publicActivation':False,'adoption':False,'browserAdmission':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','target','app-tsc','node-tsc','full','build-off','build-on','build-conflict']);p.add_argument('--adopted-commit');a=p.parse_args()
 if a.action=='pre':pre();print(json.dumps({'terminal':'OPENING_PAIR_PRIVATE_UI_PRECHECK_EXACT_ONLY','base':OLD,'candidate':NEW},indent=2))
 elif a.action=='stage':stage(a.adopted_commit)
 else:run(a.action)
