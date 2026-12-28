"""Private opening drawing 1309 native raw4 exact adopted quarterturn 1303 readback. Root grant only."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess
D=P(__file__).resolve().parent;PIN=json.loads((D/'qualification-pins.json').read_text())
BASE=P('/tmp/offline-cg-source-quarterturn-1303-native-raw4')
STAGE=P('/tmp/offline-cg-source-opening-drawing-six-1309-native-raw4-v2')
ORIGINAL=P('/tmp/offline-cg-source-opening-drawing-six-1309-native-raw4')
CLEAN=P('/tmp/opening-drawing-six-quarterturn-1309-full-v2-private')
FULL=P('/tmp/opening-drawing-six-quarterturn-1309-full-v2.json')
PREFIX='/tmp/opening-drawing-six-quarterturn-1309'
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());ALG='sorted-src-path-NUL-size-NUL-sha256-LF-v1'
OLD={'files':PIN['sourceBefore'][0],'sha256':PIN['sourceBefore'][1],'algorithm':ALG}
NEW={'files':PIN['sourceAfter'][0],'sha256':PIN['sourceAfter'][1],'algorithm':ALG}
ARMS=PIN['prior1303Raw4'];FS=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb']
def old(m):return P('/tmp/offline-cg-result-pack-quarterturn-1303-'+m)
def out(m):return P('/tmp/offline-cg-result-pack-opening-drawing-six-1309-v2-'+m)
def fresh(p):assert not os.path.lexists(p),str(p)
def inv(r,k):
 d={}
 for p in (r/k).rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(r))]=[p.stat().st_size,sha(p)]
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
# Asset-only exact discovered link roster. Never use this function for src/scripts/dist.
ASSET_TARGET=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
ASSET_BASE=P('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301-v2/assets')
ASSET_DIRS=['assets/blender','assets/catalog','assets/pilots','assets/reference-previews','assets/samples','assets/samples/fictional-projects']
def assetinv(r):
 root=r/'assets'
 if r==CLEAN:assert root.is_dir() and not root.is_symlink() and root.resolve(strict=True)==root
 else:
  target=ASSET_BASE if r==BASE else CLEAN/'assets'
  assert root.is_symlink() and os.readlink(root)==str(target) and root.resolve(strict=True)==target
 d={};links={};regular={};dirs=[]
 for f in root.rglob('*'):
  k=f.relative_to(r).as_posix()
  if f.is_symlink():
   target=ASSET_TARGET/k
   assert os.readlink(f)==str(target) and f.resolve(strict=True)==target and target.is_file() and not target.is_symlink() and target.resolve(strict=True)==target
   z={'size':target.stat().st_size,'sha256':sha(target)}
   links[k]={'target':str(target),**z};d[k]=[z['size'],z['sha256']]
  elif f.is_file():
   z={'size':f.stat().st_size,'sha256':sha(f)};regular[k]=z;d[k]=[z['size'],z['sha256']]
  elif f.is_dir():dirs.append(k)
  else:raise AssertionError(('unsupported asset entry',k))
 canonical=lambda v:H(json.dumps(v,sort_keys=True,separators=(',',':')).encode())
 assert sorted(dirs)==ASSET_DIRS and len(links)==289 and len(regular)==12 and len(d)==301
 assert canonical(links)=='a62e3d073ec64a8ab3470b15697c640eaa90fa0854f38e0af99a2c0ec081c9cb'
 assert canonical(regular)=='462b1ea63bdd90764af1bf16bd2ad81465ea96fa17a32a831ad00dd9e7ec98e9'
 assert [len(d),fp(d)]==PIN['assetInventory'];return d
def expected(m):
 q=old(m);assert {f:sha(q/f)for f in FS}==ARMS[m]
 x=json.loads((q/FS[0]).read_bytes());r=json.loads((q/FS[1]).read_bytes())
 assert x['sourceInventory']==OLD and x['toolPins']['baseViteConfigSha256']==PIN['oldConfigSHA'] and r['sourceAfter']==OLD and r['preflight']['sourceInventory']==OLD and r['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 return (q/FS[2]).read_bytes()
def pre():
 f=json.loads(FULL.read_bytes());assert f['terminal']=='FULL_PASS_ONLY' and f['source']==PIN['sourceAfter'] and f['stage']==str(CLEAN) and f['returncode']==0 and f['actualCounts']==[497,5021] and f['expectedCounts']==[497,5021] and f['exactCounts'] and f['sourceExact'] and f['docsNoBroken'] and not f['extraExcludeAdded']
 assert sha(P(PREFIX+'-full-v2.log'))==f['logSha256']
 assert sha(P(PREFIX+'-full.json'))==PIN['firstFullHoldSHA'] and sha(P(PREFIX+'-full.log'))==PIN['firstFullHoldLogSHA']
 hold=json.loads(P(PREFIX+'-full.json').read_bytes());assert hold['terminal']=='HOLD' and hold['returncode']!=0
 stage=P(PREFIX+'-full-v2-stage.json');assert sha(stage)==PIN['cleanStageReceiptSHA'];st=json.loads(stage.read_bytes());assert st['terminal']=='FULL_V2_CLEAN_ORDINARY_STAGE_EXACT_ONLY' and st['diagnosticWorkerPreservedOldStageOnly'] and st['ordinaryScriptsExactOriginal57'] and st['firstHoldPreserved']
 for mode,key in [('off','priorOffProofSHA'),('floor-on','priorOnProofSHA')]:
  p=P(PREFIX+'-build-'+mode+'.json');r=json.loads(p.read_bytes());assert r['terminal']=='BUILD-'+mode.upper()+'_PASS_ONLY' and r['source']==PIN['sourceAfter'] and r['stage']==str(CLEAN) and r['returncode']==0 and r['sourceExact'] and r['all8ByteExactToSelectedPredecessor'] and r['fullV2ReceiptSHA256']==sha(FULL)
  assert sha(P(PREFIX+'-build-'+mode+'.log'))==r['logSha256']
  q=P('/tmp/floorpoint-quarterturn-1303-build-'+mode+'-proof.json');assert sha(q)==PIN[key];old=json.loads(q.read_bytes())
  oldDist=P('/tmp/floorpoint-quarterturn-1303-dist-'+mode);newDist=P(PREFIX+'-dist-'+mode)
  a,b=inv(oldDist,''),inv(newDist,'');assert len(a)==len(b)==8 and a==b==old['actual']==r['artifacts'] and all((oldDist/k).read_bytes()==(newDist/k).read_bytes()for k in a)
 a,c=inv(BASE,'scripts'),inv(CLEAN,'scripts');assert len(a)==PIN['priorScriptFiles']and len(c)==PIN['cleanScriptFiles']
 assert {k:{'prior':a.get(k),'clean':c.get(k)}for k in set(a)|set(c)if a.get(k)!=c.get(k)}==PIN['cleanScriptsVsPrior']
 assert not any(k.endswith('.actual.test.ts')for k in c)
 assert inv(CLEAN,'src')==inv(STAGE,'src')
 assert assetinv(BASE)==assetinv(CLEAN)==assetinv(ORIGINAL)==assetinv(STAGE)
 assert inv(ORIGINAL,'src')==inv(STAGE,'src') and inv(ORIGINAL,'scripts')==inv(STAGE,'scripts')
 assert sha(ORIGINAL/'scripts/offline-cg/contract.mjs')==PIN['privateContractNewSHA']
 a,b=inv(BASE,'src'),inv(STAGE,'src');assert [len(a),fp(a)]==PIN['sourceBefore']and [len(b),fp(b)]==PIN['sourceAfter']
 delta={k:{'old':a.get(k),'new':b.get(k)}for k in set(a)|set(b)if a.get(k)!=b.get(k)};assert delta==PIN['allowedSourceDelta']
 assert all(a[k]==b[k]==v for k,v in PIN['criticalSourceExact'].items())
 assert sha(BASE/'vite.config.ts')==PIN['oldConfigSHA']and sha(STAGE/'vite.config.ts')==PIN['newConfigSHA']
 assert sha(BASE/'scripts/offline-cg/contract.mjs')==PIN['privateContractOldSHA']and sha(STAGE/'scripts/offline-cg/contract.mjs')==PIN['privateContractNewSHA']
 d,e=inv(BASE,'scripts'),inv(STAGE,'scripts');assert set(d)==set(e)and {k for k in d if d[k]!=e[k]}=={'scripts/offline-cg/contract.mjs'}
 for m in ARMS:expected(m)
 print('OPENING_1309_RAW4_V2_PRECHECK_EXACT_KNOWN_ASSET_LINKS_FULL_OFF_ON_REQUIRED',flush=True)
def run(m):
 assert int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))>=4194304
 o=out(m);fresh(o);v=json.loads((old(m)/'manifest.json').read_bytes());v['sourceRoot']=str(STAGE);v['sourceInventory']=NEW;v['outputDir']=str(o);v['toolPins']['baseViteConfigSha256']=PIN['newConfigSHA']
 if m!='historical':
  h=out('historical')/'worker/receipt.json';assert h.read_bytes()==expected('historical') and v['controls']['serialHistoricalReceipt']['sha256']==ARMS['historical']['worker/receipt.json'];v['controls']['serialHistoricalReceipt']['path']=str(h)
 p=P('/tmp/offline-cg-pack-opening-drawing-six-1309-v2-'+m);mp=P(str(p)+'.manifest.json');lp=P(str(p)+'.log');vp=P(str(p)+'.verify.json')
 for q in (mp,lp,vp):fresh(q)
 env=dict(os.environ)
 for k in ('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE'):env.pop(k,None)
 env.pop('NODE_OPTIONS',None)
 cmd=['node','scripts/offline-cg/make-manifest.mjs',v['admissionId'],v['sourceRoot'],v['native']['path'],v['outputDir'],*[k+'='+x['path']for k,x in v['controls'].items()]]
 raw=subprocess.check_output(cmd,cwd=STAGE,env=env);assert json.loads(raw)==v and raw==(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode();mp.write_bytes(raw)
 with lp.open('xb')as log:subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',H(raw)],cwd=STAGE,env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
 assert (o/FS[0]).read_bytes()==raw and (o/FS[2]).read_bytes()==expected(m)and(o/FS[3]).read_bytes()==(old(m)/FS[3]).read_bytes()
 a=json.loads((old(m)/FS[1]).read_bytes());b=json.loads((o/FS[1]).read_bytes())
 assert b['preflight']=={**a['preflight'],'sourceInventory':NEW}and b['sourceAfter']==NEW and b['verified']==a['verified']and b['workerExit']==a['workerExit']and b['workerReceiptSha']==ARMS[m][FS[2]]and b['manifestSha']==H(raw)
 trace=[json.loads(x)for x in (o/'worker/trace.jsonl').read_bytes().splitlines()];assert [x['seq']for x in trace]==list(range(1,len(trace)+1))and sum(x['stage']=='terminal'for x in trace)==1
 r={'terminal':'OPENING_1309_RAW4_V2_BYTE_EXACT_ONLY','mode':m,'rawSHA':ARMS[m][FS[3]],'workerReceiptSHA':ARMS[m][FS[2]],'sourceInventory':NEW,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'normalZipAdmission':False}
 vp.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre',*ARMS]);a=p.parse_args();pre()
 if a.mode!='pre':run(a.mode)
