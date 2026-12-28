"""Source-only conditional1277 -> CG-link+HIBIKI1280 isolated exact raw4 requalification; root grant only."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,sys,time
BASE=P('/tmp/offline-cg-source-package-combined-placement-catalog-dormant-v3-1277')
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
OLD={'files':1277,'sha256':'676d26217b3426fb99c1e8e075c8f45ef69f3a5609d8a8d7d63ecd6de99744dc','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
NEW={**OLD,'files':1280,'sha256':'7372e102917bd2861de1ba2c33d009aeb81caff7264a49e64ef441c6a57a9585'}
oldP='e8f8ab567fec2ba893812d7b3c0294bbffebad400bc83c100b3d0978bd88e878';newP='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
helper='90b4a14fd9df8be6f01e28eae9a3e1bc226b1cc8dbddb2d691753e4ad6069968'
oldA='2adea30137d4b97b796556469eb7cfe2e76d18017e61ede48e75a9814bd4b83f';newA='e57091eeadde9a382cffa6b01ae72f4a41373a37c39f45cf6975d3c4c78ea980'
oldC='d4e1f51f94c1456efe61f5ca720c2545540e9417514ffd129e29f5af2c4c5cc9';newC='c1d9a81ee83072db622b73f8fda1f5daa838a2078ef348c3d48b6a46be72e113'
oldH='258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037';newH='5707d31ae230b1bc467e0e95b049a1d0e89389f157c470337fb85fdbb30b2a24'
ARMS={'historical':(oldH,newH,'12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701'),'p0':('45fd66367ee9bbddb6b4435d80548641a4e5873889cba6dd869a6398da8ac342','a235aa2e0bc03a09d3ccca54add23cbc9086c6d930a9e118d1a4514a1185b3d2','e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'),'active':('1bdd0ac858fdae7cab60a17097afae21bd1389a7f62ddf89452fe5a69bfc5a36','aa2ee5d82f8ff8a29f03f49cf8c583a9348a15610a23514babb0f59195fc26f7','65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5'),'passive':('6b8d45d7687be4d5727b28c57f1df2630966e91665af22f2294fcf5f96131e88','65b8484599bdd4dea5f9d4d2e554700efa7d2109e0a42ae05a4687038fcc3fd6','76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce')}
def fresh(p):assert not os.path.lexists(p),str(p)
def inventory(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=(p.stat().st_size,sha(p))
 return d
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def old(mode):return P('/tmp/offline-cg-result-pack-combined-dormant-1264-'+mode)
def out(mode):return P('/tmp/offline-cg-result-pack-combined-cg-link-hibiki-1280-'+mode)
def expected(mode):
 a=(old(mode)/'worker/receipt.json').read_bytes();assert H(a)==ARMS[mode][0] and sha(old(mode)/'worker/offline-diagnostic.glb')==ARMS[mode][2]
 d=json.loads(a);assert not any('yamato-uds211w10' in str(x)for x in d['fixtureRows'])
 line=b'    "src/lib/threeMaterials.ts":';add=b'    "src/lib/cgUdsAuthoredSupportV1.ts": "'+helper.encode()+b'",\n'
 assert a.count(oldP.encode())==a.count(line)==1
 b=a.replace(oldP.encode(),newP.encode()).replace(line,add+line)
 if mode!='historical':
  assert b.count(oldH.encode())==1;b=b.replace(oldH.encode(),newH.encode())
 assert H(b)==ARMS[mode][1];return b
def pre(stage):
 assert stage.is_dir()and stage.resolve()==stage and stage!=BASE
 a=inventory(BASE);b=inventory(stage);assert len(a)==1277 and invsha(a)==OLD['sha256']
 assert len(b)==1280 and invsha(b)==NEW['sha256']
 assert set(b)-set(a)=={'src/lib/cgUdsAuthoredSupportV1.ts','src/lib/cgUdsAuthoredSupportV1.test.ts','src/lib/exportOpaqueImageStagingAdapter.test.ts'} and set(a)<=set(b)
 assert {k for k in a if a[k]!=b[k]}=={'src/components/ThreePreview.tsx','src/lib/exportOpaqueImageStagingAdapter.ts'}
 assert b['src/lib/exportOpaqueImageStagingAdapter.ts']==(30799,'0fed3b02aff1139cfb61f89e844ed14e53f660689e96262037057ff2205bd248') and b['src/lib/exportOpaqueImageStagingAdapter.test.ts']==(5853,'01dd11000aff77a16557174821013130e5effbf525a36ab92f6cfd9df5bc2e40')
 assert sha(BASE/'scripts/offline-cg/contract.mjs')==oldC and sha(BASE/'scripts/offline-cg/admissions.mjs')==oldA
 assert sha(stage/'scripts/offline-cg/contract.mjs')==newC and sha(stage/'scripts/offline-cg/admissions.mjs')==newA
 for mode in ARMS:expected(mode)
 print('CG_LINK_HIBIKI_1280_PREPARED_EXPECTED_RAW4_ONLY',flush=True)
def memory():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,('memory gate',m)
def run(stage,mode):
 memory();o=out(mode);fresh(o);m=json.loads((old(mode)/'manifest.json').read_bytes());m['sourceRoot']=str(stage);m['sourceInventory']=NEW;m['outputDir']=str(o);assert m['toolPins']['admissionsSha256']==oldA;m['toolPins']['admissionsSha256']=newA
 if mode!='historical':
  h=out('historical')/'worker/receipt.json';assert h.read_bytes()==expected('historical')
  assert m['controls']['serialHistoricalReceipt']['sha256']==oldH;m['controls']['serialHistoricalReceipt']={'path':str(h),'sha256':newH}
 prefix=P('/tmp/offline-cg-pack-combined-cg-link-hibiki-1280-'+mode);mp=P(str(prefix)+'.manifest.json');lp=P(str(prefix)+'.log');vp=P(str(prefix)+'.verify.json')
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
 result={'terminal':'CG_LINK_HIBIKI_1280_NON_UDS_RAW_EXACT_ONLY','mode':mode,'rawSHA':ARMS[mode][2],'oldReceiptSHA':H(oldr),'newReceiptSHA':H(newr),'expectedSourcePinsAndHistoricalReceiptRebindOnly':True,'sourceInventory':NEW,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 vp.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('stage',type=P);p.add_argument('mode',choices=['pre',*ARMS]);a=p.parse_args();pre(a.stage)
 if a.mode!='pre':run(a.stage,a.mode)
