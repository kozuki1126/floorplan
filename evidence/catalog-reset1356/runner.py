"""Root-only stable catalog reset, latest FOS typed pure1354 adopted source."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,shutil,subprocess
R=P('/tmp/run-fixture-spec-compact-delta1350.py')
assert hashlib.sha256(R.read_bytes()).hexdigest()=='3d8f8726181feee1101aeb81cc2789d0a426dce14b0106278f890975b40a17a5'
spec=importlib.util.spec_from_file_location('delta1350',R);s=importlib.util.module_from_spec(spec);spec.loader.exec_module(s);g=s.g
FOS=P('/tmp/fos-near-reuse-rebase-20261229-typed');A=FOS/'candidate-private';PREFIX=P('/tmp/catalog-reset1356');B=P(str(PREFIX)+'-private')
BASE=[1354,"899f43cfe71e1294070febee9f68548d687528a3c58b1e711ec046046f967374"];CANDIDATE=[1356,"3a80daac01785247eab0d094a53754fe49b553ed196824960821737d574f673e"]
DELTA=json.loads("{\"src/components/Inspector.tsx\":{\"old\":{\"bytes\":211420,\"sha256\":\"a73757377afb519fe50007105d407d9fa2acd80c09e6e41aaeacfe9966f94de3\",\"git\":\"d7629abdd6ac49be20e6209314c3dbf8ce232e82\",\"mode\":\"100644\"},\"new\":{\"bytes\":210833,\"sha256\":\"4bdd884e91f7935c1c74782f51422900ab78bf8967e32ca83b6645b1b50d6e8c\",\"git\":\"a228c7708fef3ac0e1ce4247ad04105cc8016dc7\",\"mode\":\"100644\"}},\"src/components/InspectorFloorPointPilot.tsx\":{\"old\":{\"bytes\":212966,\"sha256\":\"629994f56d9b583865d5da2f4d5b4a6586d8746fc752bd2a4b9953b386f4b5dc\",\"git\":\"8ce0f1112a8fddb6824a30d5282407cf585c44f7\",\"mode\":\"100644\"},\"new\":{\"bytes\":212379,\"sha256\":\"258a7a24ca98fefe42208aa0724a7a75decd7eb825f88a93580128c58c0061a2\",\"git\":\"bcd47d32c5e2e0834c6bedfb855992c5aa8df6e4\",\"mode\":\"100644\"}},\"src/components/CatalogSearchResultStatus.tsx\":{\"old\":null,\"new\":{\"bytes\":1621,\"sha256\":\"1a51ac033feebf5982bdf2e57b0dc96ead3aa7deb542e7b60d03b37e9e22e11d\",\"git\":\"f2c8467aa9fcfffed46459aeee2d75e004e57380\",\"mode\":\"100644\"}},\"src/components/CatalogSearchResultStatus.test.tsx\":{\"old\":null,\"new\":{\"bytes\":4298,\"sha256\":\"2f03229b7a7e069962a359060373b77f7b7a7fddaa1f59864546ac0ab72ad658\",\"git\":\"780008020db125002e3594cbdbe9b720ffc888df\",\"mode\":\"100644\"}}}")
TARGET=['src/components/Inspector.test.tsx','src/components/ReadonlyPanels.test.tsx','src/components/CatalogSupportPlacementDisclosure.test.tsx','src/components/CatalogPresetIdentity.test.tsx','src/lib/catalogSearch.test.ts','src/components/InspectorBasicPlacementOrder.test.tsx','src/components/CatalogSearchResultStatus.test.tsx']
EXPECTED=[7,135]
def rec(n):return P(str(PREFIX)+'-'+n+'.json')
def log(n):return P(str(PREFIX)+'-'+n+'.log')
def basegate():
 s.stagegate();[s.prior(n)for n in ['target','app-tsc','node-tsc']]
 for n in ['target','app-tsc','node-tsc']:
  r=json.loads((FOS/(n+'.json')).read_bytes());assert r['source']==BASE and r['terminal']==n.upper()+'_PASS_ONLY'and r['actualExit']==0 and r['sourceExact']
 for n in ['off','floor','atelier','hibiki']:
  r=json.loads((FOS/('build-'+n+'.json')).read_bytes());assert r['source']==BASE and r['terminal']=='FOS_DOUBLE_PRIVATE_NEAR_TYPED_1354_'+n.upper()+'_STATIC_PASS_ONLY' and r['sourceExact']and r['actualExit']==0 and r['all8DirectByteExactAdopted1350']and r['artifacts']==g.inv(FOS/('dist-'+n))
 r=json.loads((FOS/'raw-independent.json').read_bytes());assert r['source']==BASE and r['terminal']=='FOS_DOUBLE_PRIVATE_NEAR_TYPED_1354_RAW18_ABA_DIRECT_EXACT_ADOPTED1350'and r['raw18PerArm']and r['actualFiles54']
 assert g.sha(A/'vite.config.ts')=='b2a65d987bfef70924b4eac0db4a25bf3d2706a5d68d94d9d4e2bce4c89483c5'
 a=g.inv(A,'src');assert [len(a),g.fp(a)]==BASE
 for k,v in DELTA.items():g.checkblob(A/k,v['old'])
 return a
def stagegate():
 a=basegate();b=g.inv(B,'src');assert [len(b),g.fp(b)]==CANDIDATE
 assert {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}==set(DELTA)
 for k,v in DELTA.items():g.checkblob(B/k,v['new'])
 assert all(not os.path.samefile(A/k,B/k)for k in a)
 assert g.inv(A,'scripts')==g.inv(B,'scripts')and g.assets(A)==g.assets(B)
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert g.sha(A/k)==g.sha(B/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert os.readlink(A/k)==os.readlink(B/k)
def stage(payload):
 basegate();pload=P(payload)
 for k,v in DELTA.items():g.checkblob(pload/k,v['new'])
 g.fresh(B);g.fresh(rec('stage'));g.mem();assert shutil.disk_usage('/tmp').free>=140*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k in DELTA:shutil.copy2(pload/k,B/k)
 stagegate();g.write(rec('stage'),{'terminal':'CATALOG_RESET_1356_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'sourceExact':True,'adoption':False})
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY'and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==g.sha(log(n));return r
def run(n):
 stagegate();g.fresh(rec(n));g.fresh(log(n));want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=EXPECTED
 elif n in ['app-tsc','node-tsc']:prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 else:raise ValueError(n)
 cmd=['taskset','-c',g.cpu(),*cmd];mm=g.mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=g.env(),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,error=str(e))
 if want:
  text=log(n).read_text();good=bool(re.search(r'Test Files\s+'+str(want[0])+r' passed \('+str(want[0])+r'\)',text)and re.search(r'Tests\s+'+str(want[1])+r' passed \('+str(want[1])+r'\)',text));ok=ok and good;extra.update(expectedCounts=want,exactCounts=good)
 g.write(rec(n),{'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':g.sha(log(n)),'MemAvailableKiB':mm,**extra,'browserActual':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def build(name):
 stagegate()
 for n in ['target','app-tsc','node-tsc']:prior(n)
 n='build-'+name;ref=FOS/('dist-'+name);out=P(str(PREFIX)+'-dist-'+name)
 for p in [out,rec(n),log(n)]:g.fresh(p)
 assert shutil.disk_usage('/tmp').free>=140*1024*1024
 cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)];mm=g.mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=g.env(s.VITE_FLAGS[name]),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={};art={};gates={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,error=str(e))
 if r.returncode==0:
  old,art=g.inv(ref),g.inv(out);raw=(out/'index.html').read_bytes();priorRaw=(ref/'index.html').read_bytes()
  stable=['内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。','卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。','catalog-support-placement-disclosure','fixture-spec-compact-delta','登録寸法との差あり・既製品原寸保証なし','data-floor-point-nudge','施工・通路未確認','atelier-private-reference-action','hibiki-continuation-private-reference-action','本図未生成・施工／申請未認証','SVG図面','PNG画像','DXF','A3設計図PDF','ZIP一括','GLB 3Dモデル','実寸プリセットを検索','3Dモデル種別','プリセット検索をクリア','一致するプリセットがありません','検索・カテゴリ・3Dモデル絞り込みを解除','asset-result-count','data-asset-preset']
  counts={k:[priorRaw.count(k.encode()),raw.count(k.encode())]for k in stable}
  gates={'nonIndex7Exact':len(art)==len(old)==8 and set(art)==set(old)and all(g.exact(ref/k,out/k)for k in old if k!='index.html'),'indexIntentionalSearchStatusChange':art['index.html']!=old['index.html'],'newStatusMarkerOnceOldAbsent':priorRaw.count(b'catalog-search-result-status')==0 and raw.count(b'catalog-search-result-status')==1,'oldVerboseHintAbsent':'↓で結果へ'.encode()not in raw,'newKeyboardHintPresent':'下矢印キーで結果へ移動'.encode()in raw,'stableMeasurementsWarningsAndPrivateMarkers':all(a==b for a,b in counts.values())}
  ok=ok and all(gates.values());extra['markers']=counts
 g.write(rec(n),{'terminal':'CATALOG_RESET_1356_'+name.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','base':BASE,'source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':g.sha(log(n)),'MemAvailableKiB':mm,'artifacts':art,'gates':gates,**extra,'browserActual':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','stage','verify','target','app-tsc','node-tsc','build-off','build-floor','build-atelier','build-hibiki']);p.add_argument('--payload');a=p.parse_args()
 if a.mode=='pre':basegate();print('CATALOG_RESET_1356_SOURCE_BASE_EXACT_ONLY')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('CATALOG_RESET_1356_SOURCE_EXACT_ONLY')
 elif a.mode.startswith('build-'):build(a.mode[6:])
 else:run(a.mode)
