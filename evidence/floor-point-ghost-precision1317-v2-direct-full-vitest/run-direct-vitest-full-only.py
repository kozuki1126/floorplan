"""Root-only direct full Vitest scope for Ghost V2, not npm test or docs gate.
Restore exact adopted native fixtures first. Distinct frozen copy and receipts."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,shutil,subprocess,re
ROOT=P('/tmp/run-floor-point-ghost-precision1317-v2-resource-retry.py')
H=lambda b:hashlib.sha256(b).hexdigest()
assert H(ROOT.read_bytes())=='627bd63e1dafecb87abbb25253bb6b98a40399f3123e11d1194b409190b47666'
spec=importlib.util.spec_from_file_location('ghostresourceprior',ROOT);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
m=v.m;A,B=v.A,v.B
PREFIX=P('/tmp/floor-point-ghost-precision1317-v2-direct-vitest-full-only')
C=P(str(PREFIX)+'-private')
CANDIDATE=v.SOURCE
INPUTS=json.loads("[{\"path\":\"evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json\",\"ref\":\"ea0849372e0b66490639eb006a2dc92b216df449\",\"bytes\":34530,\"sha256\":\"c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17\",\"git\":\"f1fc6a8950142d2610d3a70b67ead901777a2b1a\",\"projectId\":\"fiction-atelier\",\"name\":\"ATELIER 8.4 ／ 駅ビル2F・架空アパレル\",\"revision\":\"2026-12-27T09:40:00.000Z\",\"fixtures\":13,\"zones\":7,\"levels\":[\"level_ground\"],\"version\":4},{\"path\":\"evidence/fictional-retail-tenant-convenience-20261227/atelier-v2-concept.floorplan.json\",\"ref\":\"ea0849372e0b66490639eb006a2dc92b216df449\",\"bytes\":34692,\"sha256\":\"ab0ebd126b8a934324a744fe73468aad8f6a770be768ec2bca74b33cc91245f0\",\"git\":\"b9aa07648b33138f6e3bc97bc3ee1556bd511ebf\",\"projectId\":\"fiction-atelier\",\"name\":\"ATELIER 8.4 ／ 駅ビル2F・架空アパレル\",\"revision\":\"2026-12-27T09:40:00.000Z\",\"fixtures\":13,\"zones\":7,\"levels\":[\"level_ground\"],\"version\":4},{\"path\":\"evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json\",\"ref\":\"ea0849372e0b66490639eb006a2dc92b216df449\",\"bytes\":40326,\"sha256\":\"c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0\",\"git\":\"7b1c8d3293eaeb7df165bfa02e536e48fd083772\",\"projectId\":\"fiction-localmart\",\"name\":\"LOCAL MART 10.8 ／ 架空路面コンビニ\",\"revision\":\"2026-12-27T09:40:00.000Z\",\"fixtures\":21,\"zones\":8,\"levels\":[\"level_ground\"],\"version\":4},{\"path\":\"evidence/fictional-store-audit-20261227/cafe.floorplan.json\",\"ref\":\"ea0849372e0b66490639eb006a2dc92b216df449\",\"bytes\":44379,\"sha256\":\"e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7\",\"git\":\"08720fcc24e9f986c2f97dfe085a07c21daee7e1\",\"projectId\":\"business-sample-fictional-cafe-morning-light\",\"name\":\"架空店舗｜朝灯珈琲 Morning Light\",\"revision\":\"2026-12-27T09:45:08.024Z\",\"fixtures\":30,\"zones\":7,\"levels\":[\"level_ground\"],\"version\":4},{\"path\":\"evidence/round14/fixtures/round14-34-zone.floorplan.json\",\"ref\":\"ea0849372e0b66490639eb006a2dc92b216df449\",\"bytes\":10134,\"sha256\":\"b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501\",\"git\":\"de0a4c48c174d1309043331b0002affcf2c8a078\",\"projectId\":\"project_round14_34_zone\",\"name\":\"Round14 34区画・A3性能検証\",\"revision\":\"2026-08-10T00:00:00.000Z\",\"fixtures\":0,\"zones\":34,\"levels\":[\"level_ground\"],\"version\":4}]")
PRIOR={'precheck':'246dca5475864c7e8643e93a83cf5d6981bd828485ec3255f3fa2b9872540a26','target':'3eeed945ba6fd9a575fc8c739b5dabcc30c6de7d120ad1990e9255b656b8d494','app-tsc':'c6099a352c02abf65f79f275a0060bb6413ea97b271b4d439a367d2b16d2f2df','node-tsc':'a6ec98ad13f40466c660d8fa5939bda76820d0710748fa3b62c7481a7fa2d219','static-build-gates':'b2002741a6dae0e9156fe6f599509ef2a25d6f186f0a0cd36877488e5f86fdf6'}
def p(n):return P(str(PREFIX)+'-'+n+'.json')
def sha(p):return H(p.read_bytes())
def nativegate(roots):
 for x in INPUTS:
  files=[r/x['path']for r in roots]
  assert all(f.is_file()and not f.is_symlink()for f in files) and len({str(f.resolve())for f in files})==1
  raw=files[0].read_bytes()
  assert all(f.read_bytes()==raw for f in files)
  assert len(raw)==x['bytes'] and H(raw)==x['sha256'] and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==x['git']
  d=json.loads(raw);d=d.get('document',d)
  assert d['project']['id']==x['projectId'] and d['project']['name']==x['name'] and d['updatedAt']==x['revision'] and d['version']==x['version']
  assert len(d['fixtures'])==x['fixtures'] and len(d['zones'])==x['zones'] and [l['id']for l in d['levels']]==x['levels']
def priorgate():
 v.stagegate()
 for n,expected in PRIOR.items():assert sha(v.rec(n) if n!='static-build-gates' else P(str(v.PREFIX)+'-'+n+'.json'))==expected
 for n in ['target','app-tsc','node-tsc']:v.prior(n)
 t=v.prior('target');assert t['expectedCounts']==[13,165] and t['exactCounts']
 s=json.loads(P(str(v.PREFIX)+'-static-build-gates.json').read_bytes())
 assert s['terminal']=='GHOST_PRECISION_1317_V2_RESOURCE_RETRY_OFF_AND_FLOOR_ABA_STATIC_BUILD_GATES_PASS_ONLY' and s['source']==CANDIDATE and all(all(g.values())for g in s['gates'].values())
 nativegate([A,B])
def inspect():
 priorgate()
 return {'terminal':'GHOST_PRECISION_V2_DIRECT_FULL_VITEST_PRECHECK_ONLY','source':CANDIDATE,'priorReceiptSHA256':PRIOR,'priorTwoNativeInputs':v.INPUTS,'fiveAdditionalNativeInputs':INPUTS,'fullExpected':[502,5059],'scope':'direct-vitest-only','packageNpmTest':False,'documentationGateExecuted':False,'documentation610IndexesPass':False,'browserActual':False,'adoption':False}
def pre():
 m.fresh(p('precheck'));m.write(p('precheck'),inspect());print('GHOST_PRECISION_V2_DIRECT_FULL_VITEST_PRECHECK_ONLY',flush=True)
def gate():
 assert json.loads(p('precheck').read_bytes())==inspect()
def copied():
 gate();assert C.is_dir()and not C.is_symlink()
 for sub in ['src','scripts']:
  a,b=m.inv(B,sub),m.inv(C,sub);assert a==b
  for k in a:assert not os.path.samefile(B/k,C/k)
 assert [len(m.inv(C,'src')),m.fp(m.inv(C,'src'))]==CANDIDATE
 assert len(m.inv(C,'scripts'))==66 and m.fp(m.inv(C,'scripts'))=='d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4'
 assert m.assets(B)==m.assets(C)
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert m.sha(B/k)==m.sha(C/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert (B/k).is_symlink()and (C/k).is_symlink()and os.readlink(B/k)==os.readlink(C/k)
 nativegate([A,B,C])
 for x in v.INPUTS:
  a,c=A/x['path'],C/x['path'];assert a.read_bytes()==c.read_bytes() and H(c.read_bytes())==x['sha256']
 tests=[q for r in [C/'src',C/'scripts']for q in r.rglob('*')if q.is_file()and re.search(r'\.(?:test|spec)\.(?:[cm]?[jt]sx?)$',q.name)]
 assert len(tests)==502 and sum(q.is_relative_to(C/'src')for q in tests)==499
 return True
def copy():
 gate();m.fresh(C);assert shutil.disk_usage('/tmp').free>=120*1024*1024;m.mem()
 shutil.copytree(B,C,symlinks=True);copied();print('EXACT_DIRECT_VITEST_PRIVATE_COPY_ONLY',flush=True)
def run():
 copied();lp=P(str(PREFIX)+'.log');rp=P(str(PREFIX)+'.json');m.fresh(lp);m.fresh(rp)
 output=C/'floorplan-a3-audit.svg';m.fresh(output)
 env=m.env();assert all(k not in env for k in ['BUSINESS_SAMPLE_OUT','BUSINESS_PILOT_OUT'])
 cmd=['taskset','-c',m.cpu(),'./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**'];memory=m.mem()
 with lp.open('xb')as f:r=subprocess.run(cmd,cwd=C,env=env,stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:copied();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 count=m.counts(lp.read_text(),[502,5059]);ok=ok and count
 audit=None
 if output.is_file()and not output.is_symlink():audit={'path':str(output),'bytes':output.stat().st_size,'sha256':m.sha(output)}
 ok=ok and audit is not None
 m.write(rp,{'terminal':'GHOST_PRECISION_V2_DIRECT_VITEST_502_5059_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'argv':cmd,'actualExit':r.returncode,'expectedCounts':[502,5059],'exactCounts':count,'logSHA':m.sha(lp),'precheckSHA':m.sha(p('precheck')),'MemAvailableKiB':memory,'generatedA3AuditSvg':audit,**extra,'packageNpmTest':False,'documentationGateExecuted':False,'documentation610IndexesPass':False,'browserActual':False,'uiEventActual':False,'raw4Actual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['pre','copy','verify','run']);n=a.parse_args().mode
 if n=='pre':pre()
 elif n=='copy':copy()
 elif n=='verify':copied();print('EXACT_DIRECT_VITEST_PRIVATE_COPY_ONLY',flush=True)
 else:run()
