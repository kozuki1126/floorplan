#!/usr/bin/env python3
"""Root explicit grant only, combined dormant1277 exact raw4 source requalification.
Generic transition tool still rejects changed Vite critical pin; this separate
explicitly approved config repin is conditional on actual full/default byte gates.
No runtime flags enabled, no new admission, no worker/GLB threshold changes."""
from pathlib import Path
import argparse,hashlib,json,os,re,subprocess,time
P=Path('/tmp/offline-cg-source-package-combined-dormant-1264')
Q=Path('/tmp/offline-cg-source-package-combined-placement-catalog-dormant-v3-1277')
D=Path('/tmp');PREV=Path('/workspace/scratch/ccdb7c42ce26/retained-industry-actual')
TAG='combined-placement-catalog-dormant-v3-1277'
OLD={'files':1264,'sha256':'4b94dfe83d46832f75f29e3f2df0d400a288dfcecd29155d75ffa8c82d03029f','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
NEW={**OLD,'files':1277,'sha256':'676d26217b3426fb99c1e8e075c8f45ef69f3a5609d8a8d7d63ecd6de99744dc'}
OLD_CONTRACT='d4e1f51f94c1456efe61f5ca720c2545540e9417514ffd129e29f5af2c4c5cc9'
NEW_CONTRACT='934b954e4b8134ba9bba41488cc20c2d27f28285a20654e8a5c536f53235bbde'
OLD_VITE='d2d1dd00bb77530bd35d9ed685e8b1c46a10ba1f7ebe575f79dc64124eac4e98'
NEW_VITE='d0e2d0e8481220e5b1213c0d55b0002178d28b74154c58615a11d7fe03b4b9f6'
ADMISSIONS='2adea30137d4b97b796556469eb7cfe2e76d18017e61ede48e75a9814bd4b83f'
PREDECESSOR='258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037'
SRC_ADD={k:tuple(v)for k,v in json.loads("{\"src/lib/fictionalProjectCatalog.ts\":[18732,\"ee134174d6615425b604f4f3e6d2704730f3e51e3e97e1d39f68147c1bcf7096\"],\"src/lib/fictionalProjectCatalog.test.ts\":[5130,\"19ea48f7aad24c8fb4853e789fccd26e581fa1eb083d745c91fab30d3c407815\"],\"src/components/FictionalProjectCatalogDetails.tsx\":[2007,\"e29f16782f707a043623917b53bf1af55255f466c14ab0885dea85300da1c79e\"],\"src/components/FictionalProjectCatalogDetails.test.tsx\":[4691,\"a7a7e6b2e197fe581573f8cd0d09492366723cd1b090dbc227ff647c4ef2b321\"],\"src/components/ExportPanelFictionalCatalogPilot.tsx\":[37886,\"fe3366c543df026cc03b8e19e1d119a43766e2abd387e34589c166c57f93c29c\"],\"src/components/ExportPanelFictionalCatalogPilot.css\":[905,\"49fdd65a286805d8ed7449a7bfbc23edf54156345abc2f161bbdebc93782cd50\"],\"src/AppFloorPointPilot.test.tsx\":[4545,\"9f07b447b72077430e43bf7d6d07c118632f0717a4da1b10b3ba52fcc4d50715\"],\"src/AppFloorPointPilot.tsx\":[275399,\"12a22518dea35ec44b0d7940ca8decdd2e1be2d0887b91441747b0082585dfae\"],\"src/components/Editor2DFloorPointPilot.tsx\":[321989,\"64f0fe5a3256456fc1107263a3ff32dd9597eac3210a93143fbc6e8d101df013\"],\"src/components/FloorPointPlacementPilotControls.tsx\":[5253,\"ddc194497582b3734f6be1c3330bb2386aeafe72e2de462aaee03242a8475a62\"],\"src/components/InspectorFloorPointPilot.tsx\":[214844,\"7cb74f9533874b078287e7105ea9b98b126bdb344d40d7c22b86495563fb8ee1\"],\"src/lib/floorPointPlacementIntentV1.ts\":[12337,\"bf640184f2db11a7d3c92a2ea8af1ad6123453b8a9872f70ce170bea2a7c62df\"],\"src/lib/floorPointPlacementIntentV1.test.ts\":[8546,\"1fdcb2974b7264ef36dc793cfdef87191e766ba40cfc87f218013540a645d402\"]}").items()}
ASSET_ADD={k:tuple(v)for k,v in json.loads("{\"assets/samples/fictional-projects/cafe-original.floorplan.json\":[44379,\"e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7\"],\"assets/samples/fictional-projects/yoru-original.floorplan.json\":[38226,\"c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8\"],\"assets/samples/fictional-projects/mugi-original.floorplan.json\":[38314,\"4817aac8ebdeb3add9cfdbe627c9c5989e481426449cdad2589774adf5c223b6\"],\"assets/samples/fictional-projects/hibiki-original.floorplan.json\":[55795,\"1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd\"],\"assets/samples/fictional-projects/atelier-original.floorplan.json\":[34530,\"c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17\"],\"assets/samples/fictional-projects/localmart-original.floorplan.json\":[40326,\"c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0\"],\"assets/samples/fictional-projects/east-court.floorplan.json\":[66223,\"a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c\"],\"assets/samples/fictional-projects/yoru-b1.floorplan.json\":[38949,\"c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7\"],\"assets/samples/fictional-projects/mugi-ceil1.floorplan.json\":[38932,\"d0ab4139c1405b169b755c4457bf2d7c17ce1be62725198e59efc61f34a0ede9\"],\"assets/samples/fictional-projects/localmart-ceil1.floorplan.json\":[40674,\"65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a\"],\"assets/samples/fictional-projects/atelier-facility.floorplan.json\":[36720,\"464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0\"],\"assets/samples/fictional-projects/mugi-xfx-off.floorplan.json\":[39314,\"1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858\"]}").items()}
ARMS=json.loads("{\"historical\":[\"a07b5c04903957e9f974f307a6c59847aa6ff0344d290bc46563077baf376534\",\"fd66f866542339dea24652b87e0b8748ffcb2e253b9a8e0c53cd08a4b7118a41\",\"258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037\",\"12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701\",\"3ba6999ffca0df4ec7521f3b6fa1d78bf6d4ff7c2cb54860edbe9118261bc1a3\"],\"p0\":[\"93609d12e1b1d80bba433d0c5f59eedb203443c11d45389fc31c00cd7df62eea\",\"3eb1b28fe4a6d2a4eb42a0215f53a7560d258a78bad0e025a79fbb7060ff6917\",\"45fd66367ee9bbddb6b4435d80548641a4e5873889cba6dd869a6398da8ac342\",\"e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d\",\"d8779fd116720497916dd338d482615b780b1c5405b997c90016f62e6c60fe5e\"],\"active\":[\"28509cdcdb398d999472844f565131bd97d1fc99524042b3eb0ab1349a2ee505\",\"68d82c8835f496eabc96dd6dc77b971cae5686ee196e7f4e970cde3228a034ee\",\"1bdd0ac858fdae7cab60a17097afae21bd1389a7f62ddf89452fe5a69bfc5a36\",\"65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5\",\"ab9d2e369a5a9fbe93cf43e358b0abbbe246c69f1721f7fbb9de224e20e38fbd\"],\"passive\":[\"49a443da26c0b38ae5227e89ccf55328b35572bc69a33289b536667915f953d3\",\"ba540002841843b26a2052187c549b37f823ece5b0ece847f60a01707bd9d2bb\",\"6b8d45d7687be4d5727b28c57f1df2630966e91665af22f2294fcf5f96131e88\",\"76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce\",\"62e3d53618cd44efaac80f56a4f28f4b7cf1200885bbdc4434f771253a88fad2\"]}")
FIELDS=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb','worker/trace.jsonl']
FLAGS=('VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE')
def sha(b):return hashlib.sha256(b).hexdigest()
def get(p,expected=None):
 assert p.is_file()and not p.is_symlink()and p.resolve()==p,str(p)
 raw=p.read_bytes()
 if expected:assert sha(raw)==expected,str(p)
 return raw
def fresh(p):assert not os.path.lexists(p),str(p)
def inv(r,k,strict=False):
 result={}
 for p in (r/k).rglob('*'):
  if strict:assert not p.is_symlink(),str(p)
  if p.is_file():result[str(p.relative_to(r))]=(p.stat().st_size,sha(p.read_bytes()))
 return result
def digest(m):return hashlib.sha256(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(m.items())).encode()).hexdigest()
def out(mode):return D/('offline-cg-result-pack-'+TAG+'-'+mode)
def prev(mode):return PREV/('offline-cg-result-pack-combined-dormant-1264-'+mode)
def rd(mode):return [get(prev(mode)/f,h)for f,h in zip(FIELDS,ARMS[mode])]
def flags_off():
 assert all(k not in os.environ for k in FLAGS),'both pilot env flags must be absent'
def stage(require_repin=True):
 flags_off()
 x=inv(P,'src',True);y=inv(Q,'src',True);assert len(x)==1264 and digest(x)==OLD['sha256']
 assert not x.keys()&SRC_ADD.keys()and y=={**x,**SRC_ADD}and len(y)==1277 and digest(y)==NEW['sha256']
 aa,bb=inv(P,'assets'),inv(Q,'assets');assert len(aa)==289 and digest(aa)=='fd023bbedf03b35838c2cb157f1afb958f53f4a5b2b55bc79ffffab86657ab5d'
 assert not aa.keys()&ASSET_ADD.keys()and bb=={**aa,**ASSET_ADD}and len(bb)==301 and digest(bb)=='34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28'
 assert inv(P,'public')==inv(Q,'public')
 s0=inv(P,'scripts',True);s1=inv(Q,'scripts',True);key='scripts/offline-cg/contract.mjs'
 old=get(P/key,OLD_CONTRACT);a=b"files:1264,sha256:'"+OLD['sha256'].encode()+b"'";b=b"files:1277,sha256:'"+NEW['sha256'].encode()+b"'"
 assert old.count(a)==1 and old.count(OLD_VITE.encode())==1
 changed=old.replace(a,b).replace(OLD_VITE.encode(),NEW_VITE.encode())
 assert changed.replace(b,a).replace(NEW_VITE.encode(),OLD_VITE.encode())==old and sha(changed)==NEW_CONTRACT
 assert s1==({**s0,key:(len(changed),NEW_CONTRACT)}if require_repin else s0)
 assert get(Q/key,NEW_CONTRACT if require_repin else OLD_CONTRACT)==(changed if require_repin else old)
 if require_repin:assert (Q/key).stat().st_ino!=(P/key).stat().st_ino
 assert get(P/'vite.config.ts',OLD_VITE)
 vc=get(Q/'vite.config.ts',NEW_VITE).decode()
 assert all(k+"==='1'"in vc for k in FLAGS) and "...(pilotAliases.length?{resolve:{alias:pilotAliases}}:{})"in vc
 for k in ['package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:assert (P/k).read_bytes()==(Q/k).read_bytes(),k
 assert get(P/'scripts/offline-cg/admissions.mjs',ADMISSIONS)==get(Q/'scripts/offline-cg/admissions.mjs',ADMISSIONS)
 for mode in ARMS:
  mb,sb,rb,gb,tb=rd(mode);m=json.loads(mb);s=json.loads(sb);r=json.loads(rb)
  assert m['sourceInventory']==OLD and s['sourceAfter']==OLD and s['preflight']['sourceInventory']==OLD and s['manifestSha']==sha(mb)
  assert m['toolPins']['baseViteConfigSha256']==OLD_VITE and m['toolPins']['admissionsSha256']==ADMISSIONS
  assert s['terminal']==s['verified']['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'and s['workerExit']=={'code':0,'signal':None,'interrupted':None}
  assert s['workerReceiptSha']==sha(rb)and s['verified']['outputSha']==sha(gb)and r['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY'
  assert all(s[k]is r[k]is False for k in ('rendererAdmission','videoAdmission','packageAdmission'))
  get(Path(m['native']['path']),m['native']['sha256'])
  for role,value in m['controls'].items():
   if role=='serialHistoricalReceipt':
    assert value['sha256']==PREDECESSOR and Path(value['path']).resolve()==prev('historical')/'worker/receipt.json'
    assert get(prev('historical')/'worker/receipt.json',PREDECESSOR)==rd('historical')[2]
   else:get(Path(value['path']),value['sha256'])
 print('PASS_EXACT_DORMANT_SRC_ADD13_ASSETS_ADD12_EXPLICIT_VITE_'+('TWO_CONTRACT_PINS'if require_repin else 'PREPATCH'),flush=True)
def runtime():
 flags_off()
 f=(D/(TAG+'-full.log')).read_text()
 assert re.search(r'Test Files\s+480 passed \(480\)',f)and re.search(r'Tests\s+4933 passed \(4933\)',f)
 for name in ('app-tsc','node-tsc'):assert (D/(TAG+'-'+name+'.log')).read_bytes()==b''
 proof=json.loads((D/(TAG+'-runtime-proof.json')).read_bytes())
 assert proof['terminal']=='COMBINED_DORMANT_FULL_DEFAULT8_AND_PRIVATE_BOTH_GRAPH_PASS_ONLY'and proof['sourceSHA']==NEW['sha256']and proof['defaultByteExact'] is True and proof['browserActual']is False and proof['runtimeAdmission']is False
 a=inv(P,'dist');b=inv(Q,'dist-off');b={k.replace('dist-off/','dist/',1):v for k,v in b.items()}
 assert len(a)==len(b)==8 and a==b and a['dist/index.html'][1]=='3bb77d02492a727305b4173bfd42085ace94fbfa4c7ae503af0654bc9569bd3e'
 for k in a:assert (P/k).read_bytes()==(Q/k.replace('dist/','dist-off/',1)).read_bytes()
 print('PASS_ACTUAL_FULL480_4933_AND_DEFAULT_RUNTIME8_BYTE_EXACT',flush=True)
def call(cmd):
 flags_off();return subprocess.run(cmd,cwd=Q,check=True,stdout=subprocess.PIPE).stdout
def pure():
 log=D/(TAG+'-raw4-contract-pure.log');fresh(log)
 with log.open('xb')as f:subprocess.run(['node','--test','scripts/offline-cg/contract.unit.mjs','scripts/offline-cg/repin-transition.unit.mjs'],cwd=Q,stdout=f,stderr=subprocess.STDOUT,check=True)
 t=log.read_text();assert 'ℹ tests 27'in t and 'ℹ pass 27'in t and 'ℹ fail 0'in t
 a=(D/'combined-dormant-1264-raw4-default-files.log').read_text().splitlines()
 raw=call([str(Q/'node_modules/.bin/vitest'),'list','--filesOnly','--exclude','evidence/**','src','scripts']);b=raw.decode().splitlines()
 assert len(a)==len(set(a))==476 and len(b)==len(set(b))==480 and set(a)<=set(b)
 assert set(b)-set(a)=={p for p in SRC_ADD if p.endswith(('.test.ts','.test.tsx'))}
 z=call([str(Q/'node_modules/.bin/vitest'),'list','--filesOnly','--config','scripts/offline-cg/vitest.offline.config.ts'])
 assert z==(D/'combined-dormant-1264-raw4-optin-files.log').read_bytes()and b'officialSourceDiagnostic.worker'in z and not any('officialSourceDiagnostic.worker'in x for x in b)
 for name,rb in [('default',raw),('optin',z)]:
  p=D/(TAG+'-raw4-'+name+'-files.log');fresh(p);p.write_bytes(rb)
 print('PASS_CONTRACT27_DISCOVERY480_AND_PRIVATE_OPTIN1',flush=True)
def memory():
 for i in range(19):
  m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',Path('/proc/meminfo').read_text(),re.M).group(1))
  if m>=4194304:return
  if i<18:time.sleep(5)
 raise RuntimeError('memory gate HOLD')
def exact_manifest(mode):
 old=json.loads(rd(mode)[0]);old['sourceRoot']=str(Q);old['sourceInventory']=NEW;old['outputDir']=str(out(mode))
 assert old['toolPins']['baseViteConfigSha256']==OLD_VITE
 old['toolPins']['baseViteConfigSha256']=NEW_VITE
 if mode!='historical':
  assert old['controls']['serialHistoricalReceipt']['sha256']==PREDECESSOR
  control=out('historical')/'worker/receipt.json';assert get(control,PREDECESSOR)==rd('historical')[2]
  old['controls']['serialHistoricalReceipt']['path']=str(control)
 return old
def validate(mode):
 mb,sb,rb,gb,tb=rd(mode);prior_s=json.loads(sb);m=exact_manifest(mode);o=out(mode)
 fresh_m=get(o/'manifest.json');fresh_s=json.loads(get(o/'supervisor.json'));fresh_r=get(o/'worker/receipt.json');fresh_g=get(o/'worker/offline-diagnostic.glb');trace=get(o/'worker/trace.jsonl')
 assert json.loads(fresh_m)==m and fresh_r==rb and fresh_g==gb
 assert fresh_s['manifestSha']==sha(fresh_m)and fresh_s['workerReceiptSha']==sha(fresh_r)
 assert fresh_s['preflight']=={**prior_s['preflight'],'sourceInventory':NEW}
 assert fresh_s['sourceAfter']==NEW and fresh_s['verified']==prior_s['verified']and fresh_s['workerExit']==prior_s['workerExit']
 assert fresh_s['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'and all(fresh_s[k]is False for k in('rendererAdmission','videoAdmission','packageAdmission'))
 trace_rows=[json.loads(x)for x in trace.splitlines()];assert [x['seq']for x in trace_rows]==list(range(1,len(trace_rows)+1))and sum(x['stage']=='terminal'for x in trace_rows)==1
 return {'terminal':'RAW_DORMANT_SOURCE_EXACT_ONLY','mode':mode,'glbSha256':sha(fresh_g),'glbBytes':len(fresh_g),'workerReceiptSha256':sha(fresh_r),'workerReceiptBytes':len(fresh_r),'rawAndReceiptByteExact':True,'verifiedSupervisorExactExceptManifestSourceAndTimes':True,'oldTraceSha256':sha(tb),'freshTraceSha256':sha(trace),'freshTraceRows':len(trace_rows),'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
def run(mode):
 m=exact_manifest(mode);o=out(mode);fresh(o);prefix=D/('offline-cg-pack-'+TAG+'-'+mode)
 mp=Path(str(prefix)+'.manifest.json');lp=Path(str(prefix)+'.log');vp=Path(str(prefix)+'.verify.json')
 for p in(mp,lp,vp):fresh(p)
 memory();cmd=['node','scripts/offline-cg/make-manifest.mjs',m['admissionId'],m['sourceRoot'],m['native']['path'],m['outputDir'],*[k+'='+v['path']for k,v in m['controls'].items()]]
 raw=call(cmd);assert json.loads(raw)==m and raw==(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode();mp.write_bytes(raw)
 with lp.open('xb')as log:subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',sha(raw)],cwd=Q,stdout=log,stderr=subprocess.STDOUT,check=True)
 result=validate(mode);vp.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result),flush=True)
def main():
 pa=argparse.ArgumentParser();pa.add_argument('mode',choices=['prepatch','stage','run','verify']);a=pa.parse_args()
 if a.mode=='prepatch':stage(False);return
 stage();runtime()
 if a.mode=='stage':return
 if a.mode=='run':
  memory();pure()
  for mode in ARMS:run(mode)
 stage();runtime();r=[validate(mode)for mode in ARMS]
 print(json.dumps({'terminal':'DORMANT1277_RAW4_WORKER_RECEIPT_GLB_EXACT_ONLY','arms':r,'publicAdmission':False},indent=2))
if __name__=='__main__':main()
