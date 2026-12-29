"""Root-only compact registered-dimension summary: exact latest HIBIKI UI base, no source mutation of App/Panel/config."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,shutil,subprocess,re
R=P('/tmp/hibiki-continuation-ui-v2-nudge-1349-runners/stage-target-tsc.py')
assert hashlib.sha256(R.read_bytes()).hexdigest()=='b9a15b7689b19397dd86643b66b681e69bf97cd371f0fa7a15a0f7baf8e6509a'
spec=importlib.util.spec_from_file_location('hibiki1349',R);g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
A=P('/tmp/hibiki-continuation-ui-v2-nudge-1349-private');PREFIX=P('/tmp/fixture-spec-compact-delta1350');B=P(str(PREFIX)+'-private')
BASE=[1349,"bd1642a479598b93e63b049448d8f24bc1074ed19765672bb86a40c6d37b32cd"]
CANDIDATE=[1350,"984185870579f946522b7089caaf0991e348b54f679b8b778529a1fccd61e025"]
DELTA=json.loads("{\"src/components/FixtureSpecificationCard.tsx\":{\"old\":{\"bytes\":7399,\"sha256\":\"44d76f5cdb7669520f4f5cd162a5bc34a6aae6990fbe7e8b6f5f9cef5dc0cce9\",\"git\":\"0822d11c08d071639aa72d38bfe97b05b40ea5e2\",\"mode\":\"100644\"},\"new\":{\"bytes\":9890,\"sha256\":\"b6e4b170b29e4ce3f2dadcdc5a58898c2bb3b2b80c75a0a314d769453a6b65ee\",\"git\":\"60329f347145b9366fd7f5720f554cf603975156\",\"mode\":\"100644\"}},\"src/components/FixtureSpecificationCard.compactDelta.test.tsx\":{\"old\":null,\"new\":{\"bytes\":5185,\"sha256\":\"f1a411b0644536b6a4bda9ce1ded554ca3467cfda89e495ebcf47791938cdc14\",\"git\":\"2b68ae07e0e2b172e0556e0cfc8889208beccf9c\",\"mode\":\"100644\"}}}")
PINS=json.loads("{\"/tmp/hibiki-continuation-ui-v2-nudge-1349-stage.json\":{\"bytes\":2790,\"sha256\":\"4e0b1af1e247812ea01777c4b3a1e0019e1af84de5c88676b6e8ae863a90dd94\",\"git\":\"74ae5017e178dc28b001bd1ba6e830adde388d40\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-target.json\":{\"bytes\":1136,\"sha256\":\"a106aa660da7381b41ea6f15cbeb1c5f2f7d3067592a82885e0cea9b53484751\",\"git\":\"f04dc2c2447d84142541fe18d5dd094f9583ad09\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-app-tsc.json\":{\"bytes\":498,\"sha256\":\"a9f88fa0ce60215bb2b0308bd523958cf12dad7acf7e4088fce2bdf002baea1f\",\"git\":\"599fc4ab852cdd1ab8fe62e8c3929374a2d48ef0\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-node-tsc.json\":{\"bytes\":500,\"sha256\":\"10238edb2f475acbf4c5b11d8e633d913908060db84b9fad1ea9d2451f7f9637\",\"git\":\"c24cfa542201612c36d19d459ac611e9e8444a95\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-build-off.json\":{\"bytes\":2021,\"sha256\":\"e81d337756e325106fe021958825a0998203b9c3fa6eb11044fa566caa45ee0e\",\"git\":\"e6261e8ed90a3b6a2aa929ffbd2f854613c54ce9\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-build-floor.json\":{\"bytes\":2025,\"sha256\":\"ec7437e5e08fd9ba25c35f61d0d008f3ed85ae2f53172f2b71ac40abe4ac87c4\",\"git\":\"3d14d3278007f3ad576f819917668d682ae1d6ed\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-build-atelier.json\":{\"bytes\":2029,\"sha256\":\"a0ae12bbdeda2731670e0304acb98c21a47ee485fd4faea880ba102cdaed2717\",\"git\":\"126d1b43f176eeed8c98226dd93691698e2991c1\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-build-hibiki.json\":{\"bytes\":2120,\"sha256\":\"123c980b3f7e5178da02395444e4420c4ce5411b611cee47d36ae9fdfe0f3de9\",\"git\":\"33300655eb23b90b492611ff4c3c429f2e730976\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-transformed-tsc.json\":{\"bytes\":633,\"sha256\":\"ecb05f815f49787795f4d8b4a46751dc4c7210b353f58757d7b346d0b80ecc16\",\"git\":\"df1cd639530d67f06a23ab166c5d7fba4ed47787\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-A0/receipt.json\":{\"bytes\":2856,\"sha256\":\"4ab26751856e131baabb74d67bf9270452047b4fe56ed23db4323e398ee39ee6\",\"git\":\"4bf5e95aa1b45dfeca2f983e7aa235e85a6156c2\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-B/receipt.json\":{\"bytes\":2944,\"sha256\":\"efbe97e8ef0e88b818c6183d180c426a3cde9e95ad056422dac28757bc01fe94\",\"git\":\"42f552a2eb6b8b0839dfd36b2916b94c7617a9ab\",\"mode\":\"100644\"},\"/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-A1/receipt.json\":{\"bytes\":2856,\"sha256\":\"ae0596e3c731f469d2a2d7a44bfee97292b6195fc50261f208ead85485a35b53\",\"git\":\"fda3fa98172c285666436312357eabb026c9b2d5\",\"mode\":\"100644\"}}")
TARGET=["src/lib/fixtureSpecificationAudit.test.ts","src/components/FixtureSpecificationCard.mpr3.test.tsx","src/components/FixtureSpecificationCard.vtb20.test.tsx","src/lib/manufacturerReferenceBudget.test.tsx","src/components/Inspector.test.tsx","src/components/ReadonlyPanels.test.tsx","src/components/FixtureSpecificationCard.compactDelta.test.tsx"];EXPECTED=[7,150]
VITE='b2a65d987bfef70924b4eac0db4a25bf3d2706a5d68d94d9d4e2bce4c89483c5'
VITE_FLAGS={'off':None,'floor':g.FLAGS[0],'atelier':g.FLAGS[5],'hibiki':g.FLAGS[7]}
def rec(n):return P(str(PREFIX)+'-'+n+'.json')
def log(n):return P(str(PREFIX)+'-'+n+'.log')
def basegate():
 a=g.inv(A,'src');assert [len(a),g.fp(a)]==BASE and g.sha(A/'vite.config.ts')==VITE
 for k,v in DELTA.items():g.checkblob(A/k,v['old'])
 for k,v in PINS.items():g.checkblob(P(k),v)
 for n in ['target','app-tsc','node-tsc']:
  r=json.loads(P(str(A).replace('-private','')+'-'+n+'.json').read_bytes());assert r['source']==BASE and r['terminal']==n.upper()+'_PASS_ONLY'and r['sourceExact']and r['actualExit']==0
 for n in VITE_FLAGS:
  r=json.loads(P(str(A).replace('-private','')+'-build-'+n+'.json').read_bytes());assert r['source']==BASE and r['actualExit']==0 and r['sourceExact']and r['terminal']=='HIBIKI_CONTINUATION_UI_V2_NUDGE_1349_'+n.upper()+'_STATIC_PASS_ONLY'
  assert r['artifacts']==g.inv(P(str(A).replace('-private','')+'-dist-'+n))
 for arm in ['A0','B','A1']:
  r=json.loads(P(str(A).replace('-private','')+'-raw-'+arm+'/receipt.json').read_bytes());assert r['terminal']=='HIBIKI_CONTINUATION_UI_NATIVE_RAW_'+arm+'_PASS_ONLY'
  assert r['privateActionSimulated']==(arm=='B')
 assert g.sha(P('/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-B/private-continuation-reference.zip'))=='555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef'
 return a
def stagegate():
 a=basegate();b=g.inv(B,'src');assert [len(b),g.fp(b)]==CANDIDATE
 assert {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}==set(DELTA)
 for k,v in DELTA.items():g.checkblob(B/k,v['new'])
 assert all(not os.path.samefile(A/k,B/k)for k in a)
 assert g.inv(A,'scripts')==g.inv(B,'scripts') and g.assets(A)==g.assets(B)
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert g.sha(A/k)==g.sha(B/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert os.readlink(A/k)==os.readlink(B/k)
 assert g.sha(B/'vite.config.ts')==VITE
def stage(payload):
 basegate();pload=P(payload)
 for k,v in DELTA.items():g.checkblob(pload/k,v['new'])
 g.fresh(B);g.fresh(rec('stage'));g.mem();assert shutil.disk_usage('/tmp').free>=140*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k in DELTA:shutil.copy2(pload/k,B/k)
 stagegate();g.write(rec('stage'),{'terminal':'FIXTURE_SPEC_COMPACT_DELTA_1350_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'sourceExact':True,'auditCsvSourceUnchanged':True,'adoption':False})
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
 n='build-'+name;ref=P('/tmp/hibiki-continuation-ui-v2-nudge-1349-dist-'+name);out=P(str(PREFIX)+'-dist-'+name)
 for p in [out,rec(n),log(n)]:g.fresh(p)
 assert shutil.disk_usage('/tmp').free>=140*1024*1024
 cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)];mm=g.mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=g.env(VITE_FLAGS[name]),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={};art={};gates={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,error=str(e))
 if r.returncode==0:
  old,art=g.inv(ref),g.inv(out);raw=(out/'index.html').read_bytes();priorRaw=(ref/'index.html').read_bytes()
  stable=['製品寸法・調整・価格根拠','登録寸法との差あり・既製品原寸保証なし','調整の由来','メーカー公表参考単価（入力価格と別枠）','SVG図面','PNG画像','DXF','A3設計図PDF','ZIP一括','GLB 3Dモデル','catalog-support-placement-disclosure','data-floor-point-nudge','配置候補の方向調整','施工・通路未確認','atelier-private-reference-action','ATELIER-FP-01-private-japanese-reference.svg','hibiki-continuation-private-reference-action','A-01-全幅続き表のみ-参考.zip','本図未生成・施工／申請未認証']
  marker={k:[priorRaw.count(k.encode()),raw.count(k.encode())]for k in stable}
  new=['fixture-spec-compact-delta','登録差','別設計・比較資料未確認','独立フィラー・比較なし','製品照合未確認']
  gates={'nonIndex7Exact':len(art)==len(old)==8 and set(art)==set(old)and all(g.exact(ref/k,out/k)for k in old if k!='index.html'),'indexIntentionalSummaryChange':art['index.html']!=old['index.html'],'newSummaryMarkerOnceOldAbsent':priorRaw.count(b'fixture-spec-compact-delta')==0 and raw.count(b'fixture-spec-compact-delta')==1,'newComparisonLabelsPresent':all(x.encode()in raw for x in new),'stableWarningsLabelsMarkersExactCount':all(a==b for a,b in marker.values()),'floorOnly':(marker['data-floor-point-nudge'][1]>0)==(name=='floor'),'atelierOnly':(marker['atelier-private-reference-action'][1]>0)==(name=='atelier'),'hibikiOnly':(marker['hibiki-continuation-private-reference-action'][1]>0)==(name=='hibiki')}
  ok=ok and all(gates.values());extra['markers']=marker
 g.write(rec(n),{'terminal':'FIXTURE_SPEC_COMPACT_DELTA_1350_'+name.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','base':BASE,'source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':g.sha(log(n)),'MemAvailableKiB':mm,'artifacts':art,'gates':gates,**extra,'browserActual':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','stage','verify','target','app-tsc','node-tsc','build-off','build-floor','build-atelier','build-hibiki']);p.add_argument('--payload');a=p.parse_args()
 if a.mode=='pre':basegate();print('FIXTURE_SPEC_COMPACT_DELTA_1350_SOURCE_BASE_EXACT_ONLY')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('FIXTURE_SPEC_COMPACT_DELTA_1350_SOURCE_EXACT_ONLY')
 elif a.mode.startswith('build-'):build(a.mode[6:])
 else:run(a.mode)
