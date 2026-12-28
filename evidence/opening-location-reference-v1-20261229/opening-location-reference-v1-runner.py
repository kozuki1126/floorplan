"""Root-only private opening-location reference sheet V1. No default export/UI/adoption."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,struct,subprocess,sys
BASE=P('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301-v2')
B=P('/tmp/offline-cg-source-package-opening-location-reference-1303-v1')
OUT=P('/tmp/opening-location-reference-actual-v1')
GEN=P('/tmp/opening-location-reference-v1-gen.py')
WORKER=P('/tmp/opening-location-reference-v1.worker.ts')
CMP=P('/tmp/opening-location-reference-v1-compare.py')
REL='scripts/opening-location-reference.actual.test.ts'
OLD=(1301,'3bdccea7ab5f42be2289300792fad5726a568e1ddb16d0507cc4fc8cec73983c')
NEW=(1303,'ecec28f0e2c1d64754c45681f9ecbd621df65d0e9b81089af3ce5205056c9635')
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
PATHS={
'src/lib/openingLocationReferenceSheetV1.ts':(7553,'3c4a0a2e5e48cf7070e442797ab5e132793ae819b5e9672a950005aaabe44e4e','7b81b90d69b7d80354fa9c35c5c2edf9216d6e47'),
'src/lib/openingLocationReferenceSheetV1.test.ts':(3132,'636e7a0a42adcfc88958ccf68b7616c6d4f255d5e33ec31ae783bf54a772a55e','0f98445989af6540e6ec57dee6c0e179721c55d3')}
PINS={GEN:'d4924ae37027785ad2c6bb94bca50a32990d43e5',WORKER:'4789bd90a632d9792bb3ca006862cdf682d77285',CMP:'708687fc6066b520a5336a0585386ba1a557b00b'}
CASES={'fos6':('/tmp/localmart-fos6-variant-v1.floorplan.json','7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'),'wallpair':('/tmp/localmart-fos-wall-pair-variant-v2.floorplan.json','91bf8bd6fa56dcffd7c53db7d3d22ba99e2acafb739ad932712c4fbe9aec78df')}
PRIOR=P('/tmp/ceiling-mark-recovery-actual-v3-A0')
NAMES=['plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json']
CFG=['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']
LINKS=['node_modules','public','docs','artifacts','evidence']
def pin(p,g=None,h=None):
 b=P(p).read_bytes()
 if g:assert G(b)==g,str(p)
 if h:assert H(b)==h,str(p)
 return b
def fresh(p):assert not os.path.lexists(p),str(p)
def source(root,private=False):
 d={};inodes={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink(),str(p)
  if p.is_file():
   b=p.read_bytes();k=str(p.relative_to(root));s=p.stat();d[k]=(len(b),H(b));inodes[k]=(s.st_dev,s.st_ino,s.st_nlink)
   if private:assert s.st_nlink==1,str(p)
 return d,inodes
def inv(d):return (len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode()))
def recpath(task):return P(str(B)+'-'+task+'.json')
def logpath(task):return P(str(B)+'-'+task+'.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
def mem(task):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
 if m<4194304:
  # Preserve the first resource stop; subsequent separately granted execution may proceed unchanged.
  p=P(str(B)+'-'+task+'-resource-first-hold.json')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':task,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(f'resource HOLD {task}: {m} KiB < 4194304')
 return m
def pre():
 a,i=source(BASE);assert inv(a)==OLD
 for k in PATHS:assert k not in a
 for p,g in PINS.items():pin(p,g)
 f=json.loads(pin(str(BASE)+'-full.json','41c51dd7995823bda6236283dbdb826239d6eaf1','2466f923320fad187b6959ae07206ca0f13301f29274e5be6fdb6023d04a232d'));assert f['terminal']=='FULL_PASS_ONLY'and f['source']==list(OLD)and f['actualCounts']==[493,4992]
 pin(str(BASE)+'-full.log','1ee81e6b64a6945577ee7bad59d3a3305eac710f','7d7f73a5c1dd0c408e308365f6dc79b5bdc89c139a9b3cd81c8d34f0cb36c931')
 prior=json.loads(pin(PRIOR/'receipt.json','47257d1612c12ee42580c00c6533c2911aef77eb','bed17fdf74a5ddc33052c86c8a02d1bbc605e7b389a261d54ea416ca64a060fd'))
 driver=json.loads(pin(str(PRIOR)+'-driver.json','54ada26aef57d6e48a77482fb49106337f04c38d','11158d2d838a5789115ec50a8c59cc14e5d2d6634726ce6d5907386033b33583'))
 assert prior['terminal']=='SOURCE_ONLY_OPENING_TAG_ARTIFACTS_WRITTEN'and prior['source']==list(OLD)and prior['arm']=='A0'
 assert driver['terminal']=='ACTUAL_ARM_ARTIFACTS_PASS_ONLY'and driver['returncode']==0
 raw={}
 for tag,(path,sha)in CASES.items():
  inp=pin(path,h=sha);r=next(c for c in prior['cases']if c['id']==tag);assert r['nativeSHA']==sha and set(r['files'])==set(NAMES)
  row={'sourceInput':{'path':path,'bytes':len(inp),'sha256':sha}}
  for n in NAMES:
   b=pin(PRIOR/tag/n,h=r['files'][n]['sha256']);assert len(b)==r['files'][n]['bytes'];row[n]={'bytes':len(b),'sha256':H(b),'git':G(b)}
  raw[tag]=row
 expect={**a,**{k:(n,h)for k,(n,h,g)in PATHS.items()}};assert inv(expect)==NEW
 return a,i,expect,raw
def verify():
 a,i,expect,raw=pre();b,j=source(B,True);assert b==expect and inv(b)==NEW
 assert all(i[k][:2]!=j[k][:2]for k in a)
 for n in CFG:assert (B/n).read_bytes()==(BASE/n).read_bytes()and not(B/n).is_symlink()
 for n in LINKS:assert (B/n).is_symlink()and (B/n).resolve(strict=True)==(BASE/n).resolve(strict=True)
 pin(B/REL,PINS[WORKER])
 return raw
def stage():
 a,i,expect,raw=pre();payload=P(str(B)+'-payload')
 for p in (B,payload,recpath('stage'),OUT):fresh(p)
 assert shutil.disk_usage(B.parent).free>=100*1024*1024
 g=json.loads(subprocess.check_output([sys.executable,'-B',str(GEN),'--base',str(BASE),'--payload',str(payload)]))
 assert g['base']==list(OLD)and g['candidate']==list(NEW)
 assert {r['path']:(*r['post'],r['git'])for r in g['paths']}==PATHS and all(r['pre']is None for r in g['paths'])
 B.mkdir()
 for n in ('src','assets','scripts'):shutil.copytree(BASE/n,B/n,symlinks=True,copy_function=shutil.copy2)
 for n in CFG:shutil.copy2(BASE/n,B/n)
 for n in LINKS:assert (BASE/n).is_symlink();(B/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 for k,(n,h,g)in PATHS.items():
  p=B/k;fresh(p);b=pin(payload/k,g,h);assert len(b)==n;p.write_bytes(b)
 fresh(B/REL);(B/REL).write_bytes(pin(WORKER,PINS[WORKER]))
 verify();aa,ii,_,_=pre();assert aa==a and ii==i
 write(recpath('stage'),{'terminal':'OPENING_LOCATION_REFERENCE_PRIVATE_STAGE_EXACT_ONLY','source':NEW,'base':OLD,'paths':PATHS,'workerGit':PINS[WORKER],'comparatorGit':PINS[CMP],'baseAndInodesUnchanged':True,'ordinaryRawWitness':raw,'ordinaryOutputsPerCase':5,'separateOriginalInputPerCase':1,'adoption':False})
def receipt(task):
 d=json.loads(recpath(task).read_bytes());assert d['terminal']==task.upper()+'_PASS_ONLY'and d['source']==list(NEW)and H(logpath(task).read_bytes())==d['logSha256'];return d
def counts(data,want):
 s=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',data)
 m=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',s);n=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',s)
 got=[int(m[1])if m else None,int(n[1])if n else None]
 return got,bool(m and n and got==want and int(m[2])==want[0]and int(n[2])==want[1])
def env():
 e=os.environ.copy();e.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);e.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None);return e
def run(task,cmd,expected=None,extra=None):
 raw=verify();m=mem(task);fresh(logpath(task));fresh(recpath(task))
 e=env();e.update(extra or {})
 with logpath(task).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=e,stdout=f,stderr=subprocess.STDOUT)
 data=logpath(task).read_bytes();ok=r.returncode==0;checks={}
 try:assert verify()==raw;checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 if expected is not None:
  c,v=counts(data,expected);checks.update(actualCounts=c,expectedCounts=expected,exactCounts=v);ok=ok and v
 if task=='actual':
  try:
   d=json.loads((OUT/'receipt.json').read_bytes());assert d['terminal']=='OPENING_LOCATION_REFERENCE_SVG_ACTUAL_WRITTEN_ONLY'and d['source']==list(NEW)and [c['id']for c in d['cases']]==list(CASES)
   for c in d['cases']:
    tag=c['id'];assert c['nativeSHA']==raw[tag]['sourceInput']['sha256']
    for n,p in c['files'].items():b=pin(OUT/tag/n,h=p['sha256']);assert len(b)==p['bytes']
    for n in NAMES:
     b=(OUT/tag/('ordinary-plan.svg'if n=='plan.svg'else n)).read_bytes();assert H(b)==raw[tag][n]['sha256']and len(b)==raw[tag][n]['bytes']
   checks['actualWorkerReceiptSHA256']=H((OUT/'receipt.json').read_bytes());checks['ordinary5AndOriginalInputExactPerCase']=True
  except Exception as ex:ok=False;checks['workerError']=str(ex)
 if task=='compare':
  try:
   d=json.loads(data);assert d['terminal']=='OPENING_LOCATION_REFERENCE_SVG_ACTUAL_PASS_ONLY'and [x['case']for x in d['cases']]==list(CASES);assert not d['primaryPlanRendered']and not d['drawingSetComplete']and not d['physicalAdmission']
  except Exception as ex:ok=False;checks['comparatorError']=str(ex)
 write(recpath(task),{'terminal':task.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'argv':cmd,'returncode':r.returncode,'logSha256':H(data),'logBytes':len(data),'MemAvailableKiBBefore':m,**checks,'adoption':False,'ordinaryAdmission':False,'primaryPlanRendered':False})
 if not ok:raise SystemExit(r.returncode or 2)
def preview():
 receipt('compare');raw=verify();m=mem('preview');dest=P(str(OUT)+'-preview');fresh(dest);dest.mkdir()
 rows=[]
 try:
  for tag in CASES:
   # Also retain legacy faulty plan raster as side-by-side reference, no normal admission.
   for name in ('ordinary-plan','opening-location'):
    src=OUT/tag/(name+'.svg');png=dest/(tag+'-'+name+'.png');log=dest/(tag+'-'+name+'.log')
    cmd=['inkscape',str(src),'--export-type=png','--export-width=1680','--export-filename='+str(png)]
    fresh(png);fresh(log)
    with log.open('xb')as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT,env={**os.environ,'OMP_NUM_THREADS':'1'})
    assert r.returncode==0,(tag,name,r.returncode)
    b=png.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n'and b[12:16]==b'IHDR'
    w,h=struct.unpack('>II',b[16:24]);assert w==1680 and h>0
    rows.append({'case':tag,'name':name,'svgSHA256':H(src.read_bytes()),'pngBytes':len(b),'pngSHA256':H(b),'dimensions':[w,h],'logSHA256':H(log.read_bytes())})
  assert verify()==raw
  write(dest/'receipt.json',{'terminal':'ACTUAL_SVG_RASTER_PREVIEW_WRITTEN_ONLY','source':NEW,'MemAvailableKiBBefore':m,'images':rows,'manualVisualReviewPending':True,'drawingAdmission':False,'adoption':False})
 except Exception as ex:
  write(dest/'receipt.json',{'terminal':'HOLD','source':NEW,'images':rows,'error':str(ex),'adoption':False});raise
def task(t):
 if t=='stage':stage()
 elif t=='target':run(t,['./node_modules/.bin/vitest','run','src/lib/openingLocationReferenceSheetV1.test.ts','--maxWorkers=1','--exclude','evidence/**'],[1,3])
 elif t=='app-tsc':receipt('target');run(t,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
 elif t=='actual':receipt('target');receipt('app-tsc');fresh(OUT);run(t,['./node_modules/.bin/vitest','run',REL,'--maxWorkers=1','--exclude','evidence/**'],[1,1],{'FP_OPENING_LOCATION_OUT':str(OUT)})
 elif t=='compare':receipt('actual');run(t,[sys.executable,'-B',str(CMP),str(OUT)])
 elif t=='preview':preview()
 elif t=='pre':a,i,b,r=pre();print(json.dumps({'terminal':'SOURCE_PRECHECK_EXACT_ONLY','base':OLD,'candidate':NEW,'priorRaw':r},indent=2))
 elif t=='all':
  for x in ('stage','target','app-tsc','actual','compare','preview'):task(x)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','target','app-tsc','actual','compare','preview','all']);task(p.parse_args().action)
