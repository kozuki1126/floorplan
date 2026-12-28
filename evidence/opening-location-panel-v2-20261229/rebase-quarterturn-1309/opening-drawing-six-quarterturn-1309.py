"""Root-only opening drawing six additive integration candidate on adopted quarterturn1303.
All old source immutable; no runtime UI activation or branch write. Gate phases separately."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/floorpoint-quarterturn-1303-private')
PAY=P('/tmp/offline-cg-source-package-opening-location-panel-1307-v2')
B=P('/tmp/opening-drawing-six-quarterturn-1309-private')
PREFIX=P('/tmp/opening-drawing-six-quarterturn-1309')
OLD=(1303,'fcb6685f6591fca3d95ab2ce484141ede8c6428ed85138764e427ed650f99641')
PRIVATE=(1307,'f718b7cee6b63097d83ee0f821466f46968230069bc7a1e5e17d054dc230a8a9')
NEW=(1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430')
BASE_COMMIT='e6fd49c6fc504548a683d79a920cf9a194821556'
PATHS={
'src/lib/openingLocationReferenceSheetV1.ts':(7553,'3c4a0a2e5e48cf7070e442797ab5e132793ae819b5e9672a950005aaabe44e4e','7b81b90d69b7d80354fa9c35c5c2edf9216d6e47'),
'src/lib/openingLocationReferenceSheetV1.test.ts':(3132,'636e7a0a42adcfc88958ccf68b7616c6d4f255d5e33ec31ae783bf54a772a55e','0f98445989af6540e6ec57dee6c0e179721c55d3'),
'src/lib/openingLocationPairedDrawingSetV1.ts':(16131,'3b7ed032748b4dff569e687f7b6cb6fe9f864f4af999a0e23b7e491f9083f976','2a31089d03374a28ecf38f658039eefbb0389cac'),
'src/lib/openingLocationPairedDrawingSetV1.test.ts':(5272,'ed55df6fa3ea76cd7b5e8bbd122abe726cca7c9a730bd579238af6af128f1fb0','284684f2ef7cc547dcb2d5d2d2df9f8ae4f2cc3d'),
'src/lib/openingLocationPairedDrawingSetV2.ts':(12872,'ce48ca96d5074be6e3d6007a16670de6fc70ccc99327195f52200ec5249de8c9','7c8997ca3c67557f5960ac1dcc66f28d938f316e'),
'src/lib/openingLocationPairedDrawingSetV2.test.ts':(5030,'a4b397021f2823deebe7470a729e65388f70107400cc204f9b5846bd58a0f933','48e7b3a51dd99d6cc6f22c71e2e7b29c2220107e')}
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
CFG=['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']
LINKS=['node_modules','public','docs','artifacts','evidence']
def fresh(p):assert not os.path.lexists(p),str(p)
def pin(p,g,h=None):
 b=P(p).read_bytes();assert G(b)==g,str(p)
 if h:assert H(b)==h,str(p)
 return b
def source(root,private=False):
 d={};inodes={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink(),str(p)
  if p.is_file():
   b=p.read_bytes();k=str(p.relative_to(root));s=p.stat();d[k]=(len(b),H(b));inodes[k]=(s.st_dev,s.st_ino,s.st_nlink)
   if private:assert s.st_nlink==1,str(p)
 return d,inodes
def inv(d):return (len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode()))
def compare0():
 q=json.loads(pin('/tmp/opening-location-panel-actual-v2-compare.log','89fba72e92964d65e3407f738da0301550a45d64'));assert q['terminal']=='OPENING_LOCATION_PANEL_V2_ACTUAL_RAW_TARGET_ONLY_PASS'and q['source']==list(PRIVATE)and q['pairComplete'] and not q['drawingSetComplete'] and len(q['cases'])==2
 r=json.loads(pin('/tmp/opening-location-panel-actual-v2/receipt.json','10551450d66156bf2bb510877716ad67831a43bb'));assert r['terminal']=='OPENING_LOCATION_PANEL_V2_ACTUAL_WRITTEN_ONLY'and r['source']==list(PRIVATE)and len(r['negative'])==16 and r['atomicBatchRename']
 p=json.loads(pin('/tmp/opening-location-panel-actual-v2-preview/receipt.json','d37922c131db7399b22d244e4c4e9e5845a2324b'));assert p['terminal']=='ACTUAL_PANEL_V2_SVG_RASTER_PREVIEW_WRITTEN_ONLY'and p['source']==list(PRIVATE)and len(p['images'])==4
 for c in r['cases']:
  for n,v in c['files'].items():
   b=(P('/tmp/opening-location-panel-actual-v2/atomic-pairs')/c['id']/n).read_bytes();assert len(b)==v['bytes']and H(b)==v['sha256']
 for x in p['images']:
  b=(P('/tmp/opening-location-panel-actual-v2-preview')/(x['case']+'-'+x['name']+'.png')).read_bytes();assert len(b)==x['pngBytes']and H(b)==x['pngSHA256']
def pre():
 a,i=source(BASE);p,pi=source(PAY);assert inv(a)==OLD and inv(p)==PRIVATE
 for k,(n,h,g)in PATHS.items():assert k not in a and p[k]==(n,h)and len(pin(PAY/k,g,h))==n
 assert H((BASE/'src/lib/planSvg.ts').read_bytes())=='d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04'
 assert H((BASE/'src/lib/exporters.ts').read_bytes())=='62ee292e9acf79429ff202af4dfd98e4ebde30bf8df4d444a5edb27c32c2047d'
 assert H((BASE/'src/lib/storage.ts').read_bytes())=='8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62'
 assert H((BASE/'vite.config.ts').read_bytes())=='0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880'
 f=pin('/tmp/floorpoint-quarterturn-1303-full.log','7828e54123fed7baf73a594cb4877112b18acddd')
 assert re.search(rb'Test Files\s+494 passed \(494\)',f)and re.search(rb'Tests\s+5011 passed \(5011\)',f)
 s=json.loads(pin('/tmp/floorpoint-quarterturn-1303-stage.json','c8dc71ea9da65f6dac20c809d87f1de2d6d1d1e1'));assert s['after']==list(OLD)and s['terminal']=='FLOORPOINT_QUARTERTURN_PRIVATE_STAGE_EXACT'
 for mode,g in {'active':'1c83b518fdec76c09d02a57f532fc1f08d6def06','historical':'e3ebe00a54d58d6012af8b3b07e33f391ef0dfea','p0':'00245e78f4d8351e9ed1f3808b8078efc2db3efd','passive':'9b4bddb8268d35e4171763b3fa719af1294a21d1'}.items():
  d=json.loads(pin('/tmp/offline-cg-pack-quarterturn-1303-'+mode+'.verify.json',g));assert d['terminal']=='QUARTERTURN_1303_RAW4_BYTE_EXACT_ONLY'and d['mode']==mode and [d['sourceInventory']['files'],d['sourceInventory']['sha256']]==list(OLD)
 for k,h in {'assets/samples/fictional-projects/localmart-ceil1.floorplan.json':'65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a','assets/samples/fictional-projects/localmart-original.floorplan.json':'c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'}.items():assert H((BASE/k).read_bytes())==H((PAY/k).read_bytes())==h
 compare0()
 expect={**a,**{k:(n,h)for k,(n,h,g)in PATHS.items()}};assert inv(expect)==NEW
 return a,i,p,pi,expect
def verify():
 a,i,p,pi,expected=pre();b,j=source(B,True);assert b==expected and all(i[k][:2]!=j[k][:2]for k in a)and all(pi[k][:2]!=j[k][:2]for k in PATHS)
 for n in CFG:assert (B/n).read_bytes()==(BASE/n).read_bytes()and not(B/n).is_symlink()
 for n in LINKS:assert (B/n).is_symlink()and (B/n).resolve(strict=True)==(BASE/n).resolve(strict=True)
 return True
def rec(t):return P(str(PREFIX)+'-'+t+'.json')
def log(t):return P(str(PREFIX)+'-'+t+'.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
def stage():
 a,i,p,pi,_=pre();fresh(B);fresh(rec('stage'));assert shutil.disk_usage(B.parent).free>=100*1024*1024
 B.mkdir()
 for n in ('src','assets','scripts'):shutil.copytree(BASE/n,B/n,symlinks=True,copy_function=shutil.copy2)
 for n in CFG:shutil.copy2(BASE/n,B/n)
 for n in LINKS:assert (BASE/n).is_symlink();(B/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 for k,(n,h,g)in PATHS.items():q=B/k;fresh(q);q.write_bytes(pin(PAY/k,g,h))
 verify();aa,ii,pp,ppi,_=pre();assert aa==a and ii==i and pp==p and ppi==pi
 write(rec('stage'),{'terminal':'DORMANT_OPENING_SIX_1309_PRIVATE_STAGE_EXACT_ONLY','source':NEW,'base':OLD,'baseCommit':BASE_COMMIT,'paths':PATHS,'privateProofSource':PRIVATE,'baseAndInodesUnchanged':True,'priorSourceAndInodesUnchanged':True,'priorPanelActualArchiveGit':'b177661a39c024f5f47cdee29aa4bd93b290bf88','rebasePlanGit':'a99203a9e8390c95fb1ec7eb34296dd59782e284','publicActivation':False,'adoption':False})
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
 s=re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M).group(1)
 return s.split(',')[0].split('-')[0]
def env(mode='off'):
 e=os.environ.copy()
 for k in ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE']:e.pop(k,None)
 if mode=='floor-on':e.update(VITE_FLOOR_POINT_PLACEMENT_PILOT='1',VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE='0',VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE='0')
 return e
def counts(raw,want):
 clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw)
 a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',clean);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',clean)
 got=[int(a[1])if a else None,int(b[1])if b else None];return got,bool(a and b and got==want and int(a[2])==want[0] and int(b[2])==want[1])
def artifacts(r):
 return {f.relative_to(r).as_posix():[f.stat().st_size,H(f.read_bytes())]for f in r.rglob('*')if f.is_file()}
def build_reference(mode):
 proof={'off':'3d1582f659d983708e48e64ac9a7038b46d9c8f2','floor-on':'e5f7348bcb1cc225e14cbc26c01f8b384ffddc65'}[mode]
 p=json.loads(pin('/tmp/floorpoint-quarterturn-1303-build-'+mode+'-proof.json',proof))
 assert p['source']==list(OLD)and p['mode']==mode and len(p['actual'])==8
 assert p['terminal']==('PASS_QUARTERTURN_1303_OFF_ALL8_EXACT'if mode=='off'else'PASS_QUARTERTURN_1303_FLOOR_ON_STATIC_ONLY')
 d=P('/tmp/floorpoint-quarterturn-1303-dist-'+mode);assert artifacts(d)==p['actual']
 return d,p
def run(t):
 verify();rr=json.loads(rec('stage').read_bytes());assert rr['terminal']=='DORMANT_OPENING_SIX_1309_PRIVATE_STAGE_EXACT_ONLY'and rr['source']==list(NEW)
 want=None;mode='off';out=None;reference=None
 if t=='target':
  cmd=['./node_modules/.bin/vitest','run','src/lib/openingLocationReferenceSheetV1.test.ts','src/lib/openingLocationPairedDrawingSetV1.test.ts','src/lib/openingLocationPairedDrawingSetV2.test.ts','--maxWorkers=1','--exclude','evidence/**'];want=[3,10]
 elif t in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if t=='app-tsc'else'tsconfig.node.json']
 elif t=='docs':
  prior('target');cmd=['node','scripts/check-doc-links.mjs']
 elif t=='full':
  for q in ('target','app-tsc','node-tsc','docs'):prior(q)
  cmd=['npm','test','--','--maxWorkers=1'];want=[497,5021]
 else:
  prior('full');mode=t.removeprefix('build-')
  if mode=='floor-on':prior('build-off')
  reference=build_reference(mode);out=P(str(PREFIX)+'-dist-'+mode);fresh(out)
  assert shutil.disk_usage(out.parent).free>=120*1024*1024
  cmd=['./node_modules/.bin/vite','build','--outDir',str(out)]
 m=mem(t);fresh(log(t));fresh(rec(t));cmd=['taskset','-c',cpu(),*cmd]
 with log(t).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(mode),stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=r.returncode==0;checks={}
 try:verify();checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 if want:
  got,valid=counts(raw,want);checks.update(actualCounts=got,expectedCounts=want,exactCounts=valid);ok=ok and valid
 if t in ('docs','full'):
  good=bool(re.search(rb'Documentation links:\s+\d+ indexes checked,\s+0 broken\.',raw));checks['docsNoBroken']=good;ok=ok and good
 if reference:
  try:
   d,p=reference;result=artifacts(out);assert len(result)==8 and result==p['actual']and all((out/k).read_bytes()==(d/k).read_bytes()for k in result)
   checks.update(all8ByteExactToSelectedPredecessor=True,mode=mode,dist=str(out),artifacts=result)
  except Exception as ex:ok=False;checks.update(all8ByteExactToSelectedPredecessor=False,artifactError=str(ex))
 write(rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'argv':cmd,'returncode':r.returncode,'logSha256':H(raw),'logBytes':len(raw),'MemAvailableKiBBefore':m,**checks,'publicActivation':False,'adoption':False,'raw4NewAdmission':False,'ordinaryPublicAdmission':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','target','app-tsc','node-tsc','docs','full','build-off','build-floor-on','qualify']);t=p.parse_args().action
 if t=='pre':pre();print(json.dumps({'terminal':'DORMANT_OPENING_SIX_REBASE_PRECHECK_EXACT_ONLY','base':OLD,'candidate':NEW,'baseCommit':BASE_COMMIT,'priorPanelActualPass':True},indent=2))
 elif t=='stage':stage()
 elif t=='qualify':
  for step in ('target','app-tsc','node-tsc','docs','full','build-off','build-floor-on'):run(step)
 else:run(t)
