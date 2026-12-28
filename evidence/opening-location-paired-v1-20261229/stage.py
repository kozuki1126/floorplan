"""Private sealed opening-location pair candidate stage/target only; source-only until root grant."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/offline-cg-source-package-opening-location-reference-1303-v1')
B=P('/tmp/offline-cg-source-package-opening-location-paired-1305-v1')
PAY=P('/tmp/opening-location-paired-v1-payload')
OLD=(1303,'ecec28f0e2c1d64754c45681f9ecbd621df65d0e9b81089af3ce5205056c9635')
NEW=(1305,'0377c86f2a0b1fca288e77bb7732ef326b441bbea65ae9cdf752d30f26766dc5')
PATHS={'src/lib/openingLocationPairedDrawingSetV1.ts':(16131,'3b7ed032748b4dff569e687f7b6cb6fe9f864f4af999a0e23b7e491f9083f976','2a31089d03374a28ecf38f658039eefbb0389cac'),'src/lib/openingLocationPairedDrawingSetV1.test.ts':(5272,'ed55df6fa3ea76cd7b5e8bbd122abe726cca7c9a730bd579238af6af128f1fb0','284684f2ef7cc547dcb2d5d2d2df9f8ae4f2cc3d')}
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
def pre():
 a,i=source(BASE);assert inv(a)==OLD
 for k,(n,h,g)in PATHS.items():assert k not in a and len(pin(PAY/k,g,h))==n
 plan=(BASE/'src/lib/planSvg.ts').read_bytes()
 assert H(plan)=='d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04'
 for suffix,g,t in [('target.json','1339d833ee48023799cab80995757e7cc16b1f08','TARGET_PASS_ONLY'),('app-tsc.json','ca3f9a10d1d6aa17c23cb4f14ab24a3704d3b0cd','APP-TSC_PASS_ONLY'),('actual.json','01e095ff955ec0f16dc841d3ed179dbdace49822','ACTUAL_PASS_ONLY'),('compare.json','830beb963f0ce4bbc374469ef053cf5354e13278','COMPARE_PASS_ONLY')]:
  d=json.loads(pin(str(BASE)+'-'+suffix,g));assert d['terminal']==t and d['source']==list(OLD)
 p=json.loads(pin(str(BASE)+'-compare.log','d531febb6e2774f013ce985fc635ecf3441f30d5'));assert p['terminal']=='OPENING_LOCATION_REFERENCE_SVG_ACTUAL_PASS_ONLY'and not p['primaryPlanRendered']and len(p['cases'])==2
 expect={**a,**{k:(n,h)for k,(n,h,g)in PATHS.items()}};assert inv(expect)==NEW
 return a,i,expect
def verify():
 a,i,expect=pre();b,j=source(B,True);assert b==expect and inv(b)==NEW
 assert all(i[k][:2]!=j[k][:2]for k in a)
 for n in CFG:assert (B/n).read_bytes()==(BASE/n).read_bytes()and not(B/n).is_symlink()
 for n in LINKS:assert (B/n).is_symlink()and (B/n).resolve(strict=True)==(BASE/n).resolve(strict=True)
 return True
def rec(t):return P(str(B)+'-'+t+'.json')
def log(t):return P(str(B)+'-'+t+'.log')
def write(p,d):
 fresh(p);p.write_text(json.dumps(d,indent=2)+'\n');print(p.read_text(),flush=True)
def stage():
 a,i,_=pre();fresh(B);fresh(rec('stage'));assert shutil.disk_usage(B.parent).free>=100*1024*1024
 B.mkdir()
 for n in ('src','assets','scripts'):shutil.copytree(BASE/n,B/n,symlinks=True,copy_function=shutil.copy2)
 for n in CFG:shutil.copy2(BASE/n,B/n)
 for n in LINKS:assert (BASE/n).is_symlink();(B/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 for k,(n,h,g)in PATHS.items():q=B/k;fresh(q);q.write_bytes(pin(PAY/k,g,h))
 verify();aa,ii,_=pre();assert aa==a and ii==i
 write(rec('stage'),{'terminal':'PAIR_PRIVATE_SOURCE_STAGE_EXACT_ONLY','source':NEW,'base':OLD,'paths':PATHS,'priorActualArchiveGit':'9ebb51fa463099337e2a9b484338118db069e37e','ordinaryPlanSvgSourceUnchanged':True,'baseAndInodesUnchanged':True,'publicActivation':False,'adoption':False})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
 if m<4194304:
  p=rec(t+'-resource-first-hold')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(f'resource HOLD {t} {m} KiB')
 return m
def run(t):
 verify();rr=json.loads(rec('stage').read_bytes());assert rr['terminal']=='PAIR_PRIVATE_SOURCE_STAGE_EXACT_ONLY'and rr['source']==list(NEW)
 if t=='target':cmd=['./node_modules/.bin/vitest','run','src/lib/openingLocationReferenceSheetV1.test.ts','src/lib/openingLocationPairedDrawingSetV1.test.ts','--maxWorkers=1','--exclude','evidence/**']
 else:
  d=json.loads(rec('target').read_bytes());assert d['terminal']=='TARGET_PASS_ONLY'and d['source']==list(NEW)and d['actualCounts']==[2,7]and H(log('target').read_bytes())==d['logSha256']
  cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']
 m=mem(t);fresh(log(t));fresh(rec(t));e=os.environ.copy();e.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);e.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None)
 with log(t).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=e,stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=r.returncode==0;checks={}
 try:verify();checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 if t=='target':
  clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw)
  a=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',clean);b=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',clean)
  got=[int(a[1])if a else None,int(b[1])if b else None];valid=bool(a and b and got==[2,7]and int(a[2])==2 and int(b[2])==7)
  checks.update(actualCounts=got,expectedCounts=[2,7],exactCounts=valid);ok=ok and valid
 write(rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'argv':cmd,'returncode':r.returncode,'logSha256':H(raw),'logBytes':len(raw),'MemAvailableKiBBefore':m,**checks,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','target','app-tsc','all']);t=p.parse_args().action
 if t=='pre':pre();print(json.dumps({'terminal':'PAIR_STAGE_PRECHECK_EXACT_ONLY','base':OLD,'candidate':NEW},indent=2))
 elif t=='stage':stage()
 elif t=='all':stage();run('target');run('app-tsc')
 else:run(t)
