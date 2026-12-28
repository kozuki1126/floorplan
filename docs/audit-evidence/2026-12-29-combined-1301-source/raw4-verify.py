"""Source-only actual1287 -> UI1301 isolated exact raw4 requalification; root grant only."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,sys,time
BASE=P('/tmp/offline-cg-source-package-combined-final-1287')
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
OLD={'files':1287,'sha256':'cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
NEW={**OLD,'files':1301,'sha256':'02c4a3ceaee07684840346838303fb757c45f0d4ed3fac51579728fa6d28458b'}
oldP='e8f8ab567fec2ba893812d7b3c0294bbffebad400bc83c100b3d0978bd88e878';newP='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
helper='90b4a14fd9df8be6f01e28eae9a3e1bc226b1cc8dbddb2d691753e4ad6069968'
oldA='e57091eeadde9a382cffa6b01ae72f4a41373a37c39f45cf6975d3c4c78ea980';newA='e57091eeadde9a382cffa6b01ae72f4a41373a37c39f45cf6975d3c4c78ea980'
oldC='1547a26a771208bf976d9c6c69a4fb95bd05393a9b8b5878bb5ada6fb64d65b9';newC='5e5ec0143fce93685a1daf730d6ab881c3f4323f7eecd069112d20c12dd6fae0'
oldH='5707d31ae230b1bc467e0e95b049a1d0e89389f157c470337fb85fdbb30b2a24';newH='5707d31ae230b1bc467e0e95b049a1d0e89389f157c470337fb85fdbb30b2a24'
ARMS={'historical':(oldH,newH,'12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701'),'p0':('45fd66367ee9bbddb6b4435d80548641a4e5873889cba6dd869a6398da8ac342','a235aa2e0bc03a09d3ccca54add23cbc9086c6d930a9e118d1a4514a1185b3d2','e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'),'active':('1bdd0ac858fdae7cab60a17097afae21bd1389a7f62ddf89452fe5a69bfc5a36','aa2ee5d82f8ff8a29f03f49cf8c583a9348a15610a23514babb0f59195fc26f7','65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5'),'passive':('6b8d45d7687be4d5727b28c57f1df2630966e91665af22f2294fcf5f96131e88','65b8484599bdd4dea5f9d4d2e554700efa7d2109e0a42ae05a4687038fcc3fd6','76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce')}
def fresh(p):assert not os.path.lexists(p),str(p)
def inventory(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=(p.stat().st_size,sha(p))
 return d
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def old(mode):return P('/tmp/offline-cg-result-pack-combined-cg-link-hibiki-precision-1287-'+mode)
def out(mode):return P('/tmp/offline-cg-result-pack-w5-normal-asset-cause-rotation-1301-'+mode)
OLD_ACTUAL={'historical':('8038901b515520372b36667f4e6346e68d4103e77706514ef546640fd7bdbcf2','a9b1fd44099542e65a99c37b25714abb94738403dde5f8416feae29e46458e6d'),'p0':('f4fd88e45d17ed75ad87447c13cd22b95e76dd200f67d497b73f4ced0c7cdc37','ed16931b97bc41c6dd1f2f983798673c1d3c44d531fdd00e0ec975d3edc6e2ba'),'active':('6f3d708b25ec58623fc6524173776706524700eb06306324e2d14553017c1067','f42716d6d5f031458f87b3d803f4197e52365cceda148ddef573eac8cdc75b6b'),'passive':('acffc4c889c61461dd61de57e7b0ad5d1be5861b3f918fb15800c29c7a1ae46a','887a29d737063eeddbc60201cedcd40cf11e987ffc13c12a6cb9d830999bf981')}
def expected(mode):
 assert sha(old(mode)/'manifest.json')==OLD_ACTUAL[mode][0] and sha(old(mode)/'supervisor.json')==OLD_ACTUAL[mode][1]
 m=json.loads((old(mode)/'manifest.json').read_bytes());q=json.loads((old(mode)/'supervisor.json').read_bytes())
 assert m['sourceInventory']==OLD and q['sourceAfter']==OLD and q['preflight']['sourceInventory']==OLD and m['toolPins']['baseViteConfigSha256']=='d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6' and q['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 a=(old(mode)/'worker/receipt.json').read_bytes();assert H(a)==ARMS[mode][1] and sha(old(mode)/'worker/offline-diagnostic.glb')==ARMS[mode][2]
 return a
def pre(stage):
 assert stage.is_dir()and stage.resolve()==stage and stage!=BASE
 a=inventory(BASE);b=inventory(stage);assert len(a)==1287 and invsha(a)==OLD['sha256'] and len(b)==1301 and invsha(b)==NEW['sha256']
 assert set(a)<=set(b)
 assert set(b)-set(a)=={'src/components/ExportPanelWalkthroughPackageV4.test.ts','src/components/PlanningAssetCauseReadout.test.tsx','src/components/PlanningAssetCauseReadout.tsx','src/components/SurfaceQuickRotationControls.test.tsx','src/components/SurfaceQuickRotationControls.tsx','src/lib/planningAssetCauseReadoutV1.ts','src/lib/useWalkthroughPackageExportV4.test.ts','src/lib/useWalkthroughPackageExportV4.ts','src/lib/walkthroughEmbeddedResourcesV4.test.ts','src/lib/walkthroughEmbeddedResourcesV4.ts','src/lib/walkthroughExportLeaseV4.test.ts','src/lib/walkthroughExportLeaseV4.ts','src/lib/walkthroughPassiveHandoffV4.test.ts','src/lib/walkthroughPassiveHandoffV4.ts'}
 assert {k for k in a if a[k]!=b[k]}=={'src/App.tsx','src/components/ExportPanel.tsx','src/components/Inspector.tsx','src/components/InspectorFloorPointPilot.tsx','src/components/PlanningReservationReference.tsx','src/lib/useWalkthroughSidecarAppSession.ts'}
 critical={'src/components/ThreePreview.tsx','src/lib/cgUdsAuthoredSupportV1.ts','src/lib/threeMaterials.ts','src/lib/gltfMaterialCompatibility.ts','src/lib/builtinAssets.ts','src/lib/verifiedImportRegistry.ts','src/lib/storage.ts','src/lib/walkthroughPlanV1.ts','src/lib/cgGlbExportContract.ts','src/lib/glbImageDedup.ts','src/lib/proceduralMaterialMaps.ts','src/lib/exporters.ts','src/lib/planSvg.ts','src/lib/planSvgAsync.ts','src/lib/planSvg.worker.ts'}
 assert all(a[k]==b[k]for k in critical)
 assert sha(BASE/'vite.config.ts')==sha(stage/'vite.config.ts')=='d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6'
 assert sha(BASE/'scripts/offline-cg/contract.mjs')==oldC and sha(BASE/'scripts/offline-cg/admissions.mjs')==oldA
 assert sha(stage/'scripts/offline-cg/contract.mjs')==newC and sha(stage/'scripts/offline-cg/admissions.mjs')==newA
 def scripts(root):return {str(p.relative_to(root)):sha(p) for p in (root/'scripts').rglob('*') if p.is_file()}
 s0=scripts(BASE);s1=scripts(stage);assert set(s0)==set(s1) and {k for k in s0 if s0[k]!=s1[k]}=={'scripts/offline-cg/contract.mjs'}
 for mode in ARMS:expected(mode)
 print('1301_PREPARED_EXPECTED_RAW4_BYTE_EXACT',flush=True)
def memory():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,('memory gate',m)
def run(stage,mode):
 memory();o=out(mode);fresh(o);m=json.loads((old(mode)/'manifest.json').read_bytes());m['sourceRoot']=str(stage);m['sourceInventory']=NEW;m['outputDir']=str(o);assert m['toolPins']['admissionsSha256']==oldA;m['toolPins']['admissionsSha256']=newA
 if mode!='historical':
  h=out('historical')/'worker/receipt.json';assert h.read_bytes()==expected('historical')
  assert m['controls']['serialHistoricalReceipt']['sha256']==oldH;m['controls']['serialHistoricalReceipt']={'path':str(h),'sha256':newH}
 prefix=P('/tmp/offline-cg-pack-w5-normal-asset-cause-rotation-1301-'+mode);mp=P(str(prefix)+'.manifest.json');lp=P(str(prefix)+'.log');vp=P(str(prefix)+'.verify.json')
 for p in [mp,lp,vp]:fresh(p)
 cmd=['node','scripts/offline-cg/make-manifest.mjs',m['admissionId'],m['sourceRoot'],m['native']['path'],m['outputDir'],*[k+'='+v['path']for k,v in m['controls'].items()]]
 raw=subprocess.check_output(cmd,cwd=stage);assert json.loads(raw)==m and raw==(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode();mp.write_bytes(raw)
 with lp.open('xb')as log:subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',H(raw)],cwd=stage,stdout=log,stderr=subprocess.STDOUT,check=True)
 assert (o/'manifest.json').read_bytes()==raw
 oldr=(old(mode)/'worker/receipt.json').read_bytes();newr=(o/'worker/receipt.json').read_bytes();assert newr==expected(mode)
 assert (o/'worker/offline-diagnostic.glb').read_bytes()==(old(mode)/'worker/offline-diagnostic.glb').read_bytes()
 a=json.loads((old(mode)/'supervisor.json').read_bytes());b=json.loads((o/'supervisor.json').read_bytes())
 pf={**a['preflight'],'sourceInventory':NEW}
 if mode!='historical':pf['controlHashes']={**pf['controlHashes'],'serialHistoricalReceipt':newH}
 assert b['preflight']==pf and b['verified']==a['verified'] and b['workerExit']==a['workerExit'] and b['sourceAfter']==NEW and b['manifestSha']==H(raw) and b['workerReceiptSha']==H(newr)
 trace=[json.loads(x)for x in (o/'worker/trace.jsonl').read_bytes().splitlines()];assert [x['seq']for x in trace]==list(range(1,len(trace)+1))and sum(x['stage']=='terminal'for x in trace)==1
 result={'terminal':'1301_RAW4_BYTE_EXACT_ONLY','mode':mode,'rawSHA':ARMS[mode][2],'oldReceiptSHA':H(oldr),'newReceiptSHA':H(newr),'workerReceiptByteExact':True,'sourceInventory':NEW,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 vp.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('stage',type=P);p.add_argument('mode',choices=['pre',*ARMS]);a=p.parse_args();pre(a.stage)
 if a.mode!='pre':run(a.stage,a.mode)
