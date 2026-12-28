"""Actual 1287 -> test-only-fixed 1301 V2 private raw4 exact requalification. Root grant only."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess
BASE=P('/tmp/offline-cg-source-package-combined-final-1287')
FIRST=P('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301')
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
ALG='sorted-src-path-NUL-size-NUL-sha256-LF-v1'
OLD={'files':1287,'sha256':'cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012','algorithm':ALG}
NEW={'files':1301,'sha256':'3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c','algorithm':ALG}
OLD_CONTRACT='1547a26a771208bf976d9c6c69a4fb95bd05393a9b8b5878bb5ada6fb64d65b9';NEW_CONTRACT='407545071bcd15ba4fa0e507d21a499de831cc9e3e5f97e89274b73e4fdb16d6'
ADM='e57091eeadde9a382cffa6b01ae72f4a41373a37c39f45cf6975d3c4c78ea980'
VITE='d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6'
ARMS={
'historical':('8038901b515520372b36667f4e6346e68d4103e77706514ef546640fd7bdbcf2','a9b1fd44099542e65a99c37b25714abb94738403dde5f8416feae29e46458e6d','5707d31ae230b1bc467e0e95b049a1d0e89389f157c470337fb85fdbb30b2a24','12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701'),
'p0':('f4fd88e45d17ed75ad87447c13cd22b95e76dd200f67d497b73f4ced0c7cdc37','ed16931b97bc41c6dd1f2f983798673c1d3c44d531fdd00e0ec975d3edc6e2ba','a235aa2e0bc03a09d3ccca54add23cbc9086c6d930a9e118d1a4514a1185b3d2','e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'),
'active':('6f3d708b25ec58623fc6524173776706524700eb06306324e2d14553017c1067','f42716d6d5f031458f87b3d803f4197e52365cceda148ddef573eac8cdc75b6b','aa2ee5d82f8ff8a29f03f49cf8c583a9348a15610a23514babb0f59195fc26f7','65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5'),
'passive':('acffc4c889c61461dd61de57e7b0ad5d1be5861b3f918fb15800c29c7a1ae46a','887a29d737063eeddbc60201cedcd40cf11e987ffc13c12a6cb9d830999bf981','65b8484599bdd4dea5f9d4d2e554700efa7d2109e0a42ae05a4687038fcc3fd6','76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce')}
def old(m):return P('/tmp/offline-cg-result-pack-combined-cg-link-hibiki-precision-1287-'+m)
def out(m):return P('/tmp/offline-cg-result-pack-w5-normal-asset-cause-rotation-1301-v2-'+m)
def fresh(p):assert not os.path.lexists(p),str(p)
def inv(r,k):
 d={}
 for p in (r/k).rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(r))]=(p.stat().st_size,sha(p))
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def expected(mode):
 q=old(mode);fs=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb'];assert tuple(sha(q/f)for f in fs)==ARMS[mode]
 m=json.loads((q/fs[0]).read_bytes());r=json.loads((q/fs[1]).read_bytes())
 assert m['sourceInventory']==OLD and r['sourceAfter']==OLD and r['preflight']['sourceInventory']==OLD and r['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 return (q/fs[2]).read_bytes()
def pre(stage):
 assert stage.is_dir()and stage.resolve()==stage and stage not in (BASE,FIRST)
 a=inv(BASE,'src');b=inv(FIRST,'src');c=inv(stage,'src')
 assert len(a)==1287 and fp(a)==OLD['sha256'] and len(b)==1301 and fp(b)=='02c4a3ceaee07684840346838303fb757c45f0d4ed3fac51579728fa6d28458b' and len(c)==1301 and fp(c)==NEW['sha256']
 k='src/components/NoodlePlanningComparisonPanel.test.tsx'
 assert set(b)==set(c) and {x for x in b if b[x]!=c[x]}=={k}
 assert b[k]==(6906,'63177f99bd4327364e0a7914ec3f95c9a53767d9cdb5f7dcd1235862f328d1e1') and c[k]==(7043,'6fb9d4d379ebf33d4f5de3bc8e2691280a48f4e2752e161f6bf7dd85f1d410fc')
 critical={'src/components/ThreePreview.tsx','src/lib/cgUdsAuthoredSupportV1.ts','src/lib/threeMaterials.ts','src/lib/gltfMaterialCompatibility.ts','src/lib/builtinAssets.ts','src/lib/verifiedImportRegistry.ts','src/lib/storage.ts','src/lib/walkthroughPlanV1.ts','src/lib/cgGlbExportContract.ts','src/lib/glbImageDedup.ts','src/lib/proceduralMaterialMaps.ts','src/lib/exporters.ts','src/lib/planSvg.ts','src/lib/planSvgAsync.ts','src/lib/planSvg.worker.ts'}
 assert all(a[x]==c[x]for x in critical)
 assert sha(BASE/'vite.config.ts')==sha(stage/'vite.config.ts')==VITE
 assert sha(BASE/'scripts/offline-cg/contract.mjs')==OLD_CONTRACT and sha(stage/'scripts/offline-cg/contract.mjs')==NEW_CONTRACT
 assert sha(BASE/'scripts/offline-cg/admissions.mjs')==sha(stage/'scripts/offline-cg/admissions.mjs')==ADM
 d=inv(BASE,'scripts');e=inv(stage,'scripts');assert set(d)==set(e)and {x for x in d if d[x]!=e[x]}=={'scripts/offline-cg/contract.mjs'}
 for m in ARMS:expected(m)
 print('1301_V2_RAW4_PRECHECK_EXACT',flush=True)
def run(stage,mode):
 assert int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))>=4194304
 o=out(mode);fresh(o);m=json.loads((old(mode)/'manifest.json').read_bytes());m['sourceRoot']=str(stage);m['sourceInventory']=NEW;m['outputDir']=str(o)
 if mode!='historical':
  h=out('historical')/'worker/receipt.json';assert h.read_bytes()==expected('historical')
  assert m['controls']['serialHistoricalReceipt']['sha256']==ARMS['historical'][2]
  m['controls']['serialHistoricalReceipt']['path']=str(h)
 p=P('/tmp/offline-cg-pack-w5-normal-asset-cause-rotation-1301-v2-'+mode);mp=P(str(p)+'.manifest.json');lp=P(str(p)+'.log');vp=P(str(p)+'.verify.json')
 for x in (mp,lp,vp):fresh(x)
 env=dict(os.environ);env.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);env.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None)
 cmd=['node','scripts/offline-cg/make-manifest.mjs',m['admissionId'],m['sourceRoot'],m['native']['path'],m['outputDir'],*[k+'='+v['path']for k,v in m['controls'].items()]]
 raw=subprocess.check_output(cmd,cwd=stage,env=env);assert json.loads(raw)==m and raw==(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode();mp.write_bytes(raw)
 with lp.open('xb')as log:subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',H(raw)],cwd=stage,env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
 assert (o/'manifest.json').read_bytes()==raw and (o/'worker/receipt.json').read_bytes()==expected(mode) and (o/'worker/offline-diagnostic.glb').read_bytes()==(old(mode)/'worker/offline-diagnostic.glb').read_bytes()
 a=json.loads((old(mode)/'supervisor.json').read_bytes());b=json.loads((o/'supervisor.json').read_bytes());assert b['preflight']=={**a['preflight'],'sourceInventory':NEW} and b['sourceAfter']==NEW and b['verified']==a['verified'] and b['workerExit']==a['workerExit'] and b['workerReceiptSha']==ARMS[mode][2] and b['manifestSha']==H(raw)
 trace=[json.loads(x)for x in (o/'worker/trace.jsonl').read_bytes().splitlines()];assert [x['seq']for x in trace]==list(range(1,len(trace)+1)) and sum(x['stage']=='terminal'for x in trace)==1
 r={'terminal':'1301_V2_RAW4_BYTE_EXACT_ONLY','mode':mode,'rawSHA':ARMS[mode][3],'workerReceiptSHA':ARMS[mode][2],'sourceInventory':NEW,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 vp.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('stage',type=P);p.add_argument('mode',choices=['pre',*ARMS]);a=p.parse_args();pre(a.stage)
 if a.mode!='pre':run(a.stage,a.mode)
