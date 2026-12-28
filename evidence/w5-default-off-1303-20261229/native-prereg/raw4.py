"""Private 1303 native raw4 exact prior 1301 readback. Root grant only."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess
D=P(__file__).resolve().parent;PIN=json.loads((D/'qualification-pins.json').read_text())
BASE=P('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301-v2-raw4')
STAGE=P('/tmp/offline-cg-source-w5-default-off-1303-native-raw4')
FULL=P('/tmp/w5-default-off-1303-full-proof.json')
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());ALG='sorted-src-path-NUL-size-NUL-sha256-LF-v1'
OLD={'files':PIN['sourceBefore'][0],'sha256':PIN['sourceBefore'][1],'algorithm':ALG}
NEW={'files':PIN['sourceAfter'][0],'sha256':PIN['sourceAfter'][1],'algorithm':ALG}
ARMS=PIN['prior1301Raw4'];FS=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb']
def old(m):return P('/tmp/offline-cg-result-pack-w5-normal-asset-cause-rotation-1301-v2-'+m)
def out(m):return P('/tmp/offline-cg-result-pack-w5-default-off-1303-'+m)
def fresh(p):assert not os.path.lexists(p),str(p)
def inv(r,k):
 d={}
 for p in (r/k).rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(r))]=[p.stat().st_size,sha(p)]
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def expected(m):
 q=old(m);assert {f:sha(q/f)for f in FS}==ARMS[m]
 x=json.loads((q/FS[0]).read_bytes());r=json.loads((q/FS[1]).read_bytes())
 assert x['sourceInventory']==OLD and x['toolPins']['baseViteConfigSha256']==PIN['oldConfigSHA'] and r['sourceAfter']==OLD and r['preflight']['sourceInventory']==OLD and r['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 return (q/FS[2]).read_bytes()
def pre():
 r=json.loads(FULL.read_text());assert r['terminal']=='PASS_W5_DEFAULT_OFF_1303_FULL_ONLY'and r['source']==PIN['sourceAfter']and r['expectedCounts']==[494,5006]and all(r['gates'].values())and r['flagsOff']and r['ceiling1302Excluded']
 a,b=inv(BASE,'src'),inv(STAGE,'src');assert [len(a),fp(a)]==PIN['sourceBefore']and [len(b),fp(b)]==PIN['sourceAfter']
 delta={k:{'old':a.get(k),'new':b.get(k)}for k in set(a)|set(b)if a.get(k)!=b.get(k)};assert delta==PIN['allowedSourceDelta']
 assert all(a[k]==b[k]==v for k,v in PIN['criticalSourceExact'].items())
 assert sha(BASE/'vite.config.ts')==PIN['oldConfigSHA']and sha(STAGE/'vite.config.ts')==PIN['newConfigSHA']
 assert sha(BASE/'scripts/offline-cg/contract.mjs')==PIN['privateContractOldSHA']and sha(STAGE/'scripts/offline-cg/contract.mjs')==PIN['privateContractNewSHA']
 d,e=inv(BASE,'scripts'),inv(STAGE,'scripts');assert set(d)==set(e)and {k for k in d if d[k]!=e[k]}=={'scripts/offline-cg/contract.mjs'}
 for m in ARMS:expected(m)
 print('1303_RAW4_PRECHECK_EXACT_FULL_PASS_REQUIRED',flush=True)
def run(m):
 assert int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))>=4194304
 o=out(m);fresh(o);v=json.loads((old(m)/'manifest.json').read_bytes());v['sourceRoot']=str(STAGE);v['sourceInventory']=NEW;v['outputDir']=str(o);v['toolPins']['baseViteConfigSha256']=PIN['newConfigSHA']
 if m!='historical':
  h=out('historical')/'worker/receipt.json';assert h.read_bytes()==expected('historical') and v['controls']['serialHistoricalReceipt']['sha256']==ARMS['historical']['worker/receipt.json'];v['controls']['serialHistoricalReceipt']['path']=str(h)
 p=P('/tmp/offline-cg-pack-w5-default-off-1303-'+m);mp=P(str(p)+'.manifest.json');lp=P(str(p)+'.log');vp=P(str(p)+'.verify.json')
 for q in (mp,lp,vp):fresh(q)
 env=dict(os.environ)
 for k in ('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE'):env.pop(k,None)
 cmd=['node','scripts/offline-cg/make-manifest.mjs',v['admissionId'],v['sourceRoot'],v['native']['path'],v['outputDir'],*[k+'='+x['path']for k,x in v['controls'].items()]]
 raw=subprocess.check_output(cmd,cwd=STAGE,env=env);assert json.loads(raw)==v and raw==(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode();mp.write_bytes(raw)
 with lp.open('xb')as log:subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',H(raw)],cwd=STAGE,env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
 assert (o/FS[0]).read_bytes()==raw and (o/FS[2]).read_bytes()==expected(m)and(o/FS[3]).read_bytes()==(old(m)/FS[3]).read_bytes()
 a=json.loads((old(m)/FS[1]).read_bytes());b=json.loads((o/FS[1]).read_bytes())
 assert b['preflight']=={**a['preflight'],'sourceInventory':NEW}and b['sourceAfter']==NEW and b['verified']==a['verified']and b['workerExit']==a['workerExit']and b['workerReceiptSha']==ARMS[m][FS[2]]and b['manifestSha']==H(raw)
 trace=[json.loads(x)for x in (o/'worker/trace.jsonl').read_bytes().splitlines()];assert [x['seq']for x in trace]==list(range(1,len(trace)+1))and sum(x['stage']=='terminal'for x in trace)==1
 r={'terminal':'1303_RAW4_BYTE_EXACT_ONLY','mode':m,'rawSHA':ARMS[m][FS[3]],'workerReceiptSHA':ARMS[m][FS[2]],'sourceInventory':NEW,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'normalZipAdmission':False}
 vp.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre',*ARMS]);a=p.parse_args();pre()
 if a.mode!='pre':run(a.mode)
