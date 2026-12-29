"""Root-only private floor-point direction adjustment, latest adopted HIBIKI/compact source.
No branch mutation and no browser or public activation."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,shutil,subprocess
R=P('/tmp/run-catalog-support-compact-frozen.py')
assert hashlib.sha256(R.read_bytes()).hexdigest()=='7ae879c5200bcd4eb9a1720475ed2aa45206d5e9ca052a525174e0d1b5bf55f0'
spec=importlib.util.spec_from_file_location('frozen',R);g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g);m=g.m
A=P('/tmp/hibiki-zip-v2-compact-1341-private');PREFIX=P('/tmp/floor-point-nudge1343');B=P(str(PREFIX)+'-private')
BASE=[1341,"08e9bd7c05422ec7c7f3cf9d8c2d13655bbd0ca7ac4b6d85fb092e67d1109123"]
CANDIDATE=[1343,"e7a6a73353749f239ee17a3200c39fa7a97445e4f91597219e979d8933d4b9d0"]
DELTA=json.loads("{\"src/components/FloorPointPlacementPilotControls.tsx\":{\"old\":{\"bytes\":8730,\"sha256\":\"41a7a9efc7ce2f56c5cb4a3b388bc2c70097cdb64f58f424e97ea7316055a371\",\"git\":\"d649bc902af3172ca9b137d5079f5987c5f0051d\",\"mode\":\"100644\"},\"new\":{\"bytes\":9995,\"sha256\":\"59ec9a6d37ed60130bf085548e3f4d7b0cf5800852248d0d15ce37377c3c6ea9\",\"git\":\"4d8bb73814a231432f586b4fdc164c806ec59956\",\"mode\":\"100644\"}},\"src/AppFloorPointPilot.tsx\":{\"old\":{\"bytes\":276711,\"sha256\":\"92cb7fb12896b800a9b58b4947e500b562e0339512bd64a0d20cdbd7d56e7bbc\",\"git\":\"d0c1ea427a93d3b024ea4748de70dc0bdafea67a\",\"mode\":\"100644\"},\"new\":{\"bytes\":277520,\"sha256\":\"11683c9db9618b4547b60d00a2ddf17fc25fdd93bc1787b0fc6aa52c1f32adc2\",\"git\":\"c48c4b4f3f1c281d57e612909e07f50080724256\",\"mode\":\"100644\"}},\"src/lib/floorPointNudgeIntentV1.ts\":{\"old\":null,\"new\":{\"bytes\":1465,\"sha256\":\"91b83a0b7d7fa96fa7117a13d4239f293955d6cd597e56a6704851c5b4209f2a\",\"git\":\"1655afb35afc54ce6af8dd48eff8538f87024714\",\"mode\":\"100644\"}},\"src/lib/floorPointNudgeIntentV1.test.tsx\":{\"old\":null,\"new\":{\"bytes\":8328,\"sha256\":\"bb315e49330f538be1a7d13509b170519e5744441414c66f622fb7bcb71d5919\",\"git\":\"ba3b50796ed2cf6699d652b6688a4e8cef5dca9b\",\"mode\":\"100644\"}}}")
PINS=json.loads("{\"/tmp/hibiki-zip-v2-compact-1341-stage.json\":{\"bytes\":1068,\"sha256\":\"9ff0ab43caad157120d4468f31c073fabfdca235d6374291ba4f27906bc98a7c\",\"git\":\"998288866e717aec3ae82edd2c807a2d51c4930c\",\"mode\":\"100644\"},\"/tmp/hibiki-zip-v2-compact-1341-target.json\":{\"bytes\":939,\"sha256\":\"5a3812abe03a2d43e081ab1340476fd92a4ad13bb815ef6570886dd56edce65f\",\"git\":\"84c1b8247d6f5dbc9740fa7ca68d582a148a5c19\",\"mode\":\"100644\"},\"/tmp/hibiki-zip-v2-compact-1341-app-tsc.json\":{\"bytes\":498,\"sha256\":\"f4044709c8344687da82f19f14e2135f2fe2b79a6c620540b06623e1ba98c11b\",\"git\":\"f0aec24ca0a1447508de06d69410e283249b4189\",\"mode\":\"100644\"},\"/tmp/hibiki-zip-v2-compact-1341-node-tsc.json\":{\"bytes\":500,\"sha256\":\"fe44b4efb91977f127d2ccac43f56f33dfda919d12b72032e26e9b065a6dd03a\",\"git\":\"190495a6393fedfa46988a17a79c039384a5e47d\",\"mode\":\"100644\"},\"/tmp/hibiki-zip-v2-compact-1341-build-off.json\":{\"bytes\":2004,\"sha256\":\"3460902ecec3c068a18cab3a385c8dd689d88ab4a38780eeedcc21d9750b53ec\",\"git\":\"87fbe37a13b674bfc6bf38b1c94f409e6123815e\",\"mode\":\"100644\"},\"/tmp/hibiki-zip-v2-compact-1341-build-floor.json\":{\"bytes\":2008,\"sha256\":\"40135440cde202b3b82662bba60cb87a81457d58ef33df5e672f3ad4c1377d8c\",\"git\":\"e4def36c47d4292305e21422521e1b6d26c46259\",\"mode\":\"100644\"},\"/tmp/hibiki-zip-v2-compact-1341-build-atelier.json\":{\"bytes\":2012,\"sha256\":\"482c7c2c45d26b31d23467bcd81eafe38865c36814a94f5906262cc4e37d3ae9\",\"git\":\"76f07641d960ba016dba7e6da92d1c223b234e3b\",\"mode\":\"100644\"},\"/tmp/floor-point-ghost-precision1317-v2-resource-retry-target.json\":{\"bytes\":1234,\"sha256\":\"3eeed945ba6fd9a575fc8c739b5dabcc30c6de7d120ad1990e9255b656b8d494\",\"git\":\"cf53a9ae822094a4b3c89e6c43bb7f74c9c23149\",\"mode\":\"100644\"},\"/tmp/catalog-support-compact-frozen1337-target.json\":{\"bytes\":2145,\"sha256\":\"1798b3f66ae2cd8db90075eb5b133052f324a0af03520fc9ad0a548c599bb823\",\"git\":\"0512790c5b7300c9a6716c1e3d58648de82c21e9\",\"mode\":\"100644\"}}")
TARGET=["src/lib/floorPointPlacementIntentV1.test.ts","src/AppFloorPointPilot.test.tsx","src/lib/fixtureAutoPlacement.test.ts","src/components/FixturePlacementModeControls.test.tsx","src/components/InspectorBasicPlacementOrder.test.tsx","src/App.test.ts","src/lib/walkthroughPrivateFlagV4.test.ts","src/components/ExportPanelWalkthroughPackageV4.test.ts","src/lib/openingPairPrivateBuildTransformV1.test.ts","src/lib/openingPairPrivateZipV2.test.tsx","src/lib/assetStoreReadLifecycle.test.ts","src/lib/assetValidationImageBitmapLifecycle.test.ts","src/lib/planSvgRasterImageLifecycle.test.ts","src/components/CatalogSupportPlacementDisclosure.test.tsx","src/lib/floorPointNudgeIntentV1.test.tsx"]
FLAGS=g.FLAGS;VITE='edf8b35b9a2935199937591456c740175d4fde25f060fb24fc88acf4396dc389'
EXPECTED=[15,174]
def rec(n):return P(str(PREFIX)+'-'+n+'.json')
def log(n):return P(str(PREFIX)+'-'+n+'.log')
def basegate():
 a=m.inv(A,'src');assert [len(a),m.fp(a)]==BASE
 assert m.sha(A/'vite.config.ts')==VITE
 for k,v in DELTA.items():m.checkblob(A/k,v['old'])
 for k,v in PINS.items():m.checkblob(P(k),v)
 for name in ['target','app-tsc','node-tsc']:
  q=P('/tmp/hibiki-zip-v2-compact-1341-'+name+'.json');r=json.loads(q.read_bytes());assert r['source']==BASE and r['terminal']==name.upper()+'_PASS_ONLY'and r['sourceExact']and r['actualExit']==0
 for name in ['off','floor','atelier']:
  q=P('/tmp/hibiki-zip-v2-compact-1341-build-'+name+'.json');r=json.loads(q.read_bytes());assert r['source']==BASE and r['actualExit']==0 and r['sourceExact'] and r['all8DirectByteExactAdoptedCompact1339']
  assert r['artifacts']==m.inv(P('/tmp/hibiki-zip-v2-compact-1341-dist-'+name))
 return a
def stagegate():
 a=basegate();b=m.inv(B,'src');assert [len(b),m.fp(b)]==CANDIDATE
 assert {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}==set(DELTA)
 for k,v in DELTA.items():m.checkblob(B/k,v['new'])
 assert all(not os.path.samefile(A/k,B/k)for k in a)
 assert m.inv(A,'scripts')==m.inv(B,'scripts')and m.assets(A)==m.assets(B)
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert m.sha(A/k)==m.sha(B/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert os.readlink(A/k)==os.readlink(B/k)
 assert m.sha(B/'vite.config.ts')==VITE
def stage(payload):
 basegate();PLOAD=P(payload)
 for k,v in DELTA.items():m.checkblob(PLOAD/k,v['new'])
 m.fresh(B);m.fresh(rec('stage'));m.mem();assert shutil.disk_usage('/tmp').free>=140*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k in DELTA:shutil.copy2(PLOAD/k,B/k)
 stagegate();m.write(rec('stage'),{'terminal':'FLOOR_POINT_NUDGE_1343_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'sourceExact':True,'publicActivation':False,'adoption':False})
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY'and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==m.sha(log(n));return r
def run(n):
 stagegate();assert json.loads(rec('stage').read_bytes())['source']==CANDIDATE
 m.fresh(rec(n));m.fresh(log(n));want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=EXPECTED
 elif n in ['app-tsc','node-tsc']:prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 else:raise ValueError(n)
 cmd=['taskset','-c',m.cpu(),*cmd];mm=m.mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=g.env(),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 if want is not None:
  exact=m.counts(log(n).read_text(),want);ok=ok and exact;extra.update(expectedCounts=want,exactCounts=exact)
 m.write(rec(n),{'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':m.sha(log(n)),'MemAvailableKiB':mm,**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def cross(a,b,exclude=frozenset()):
 x,y=m.inv(a),m.inv(b);return len(x)==len(y)==8 and set(x)==set(y)and all(x[k]==y[k]and m.exact(a/k,b/k)for k in x if k not in exclude)
def build(name):
 stagegate()
 for n in ['target','app-tsc','node-tsc']:prior(n)
 n='build-'+name;ref=P('/tmp/hibiki-zip-v2-compact-1341-dist-'+name);out=P(str(PREFIX)+'-dist-'+name)
 for p in [out,rec(n),log(n)]:m.fresh(p)
 assert shutil.disk_usage('/tmp').free>=140*1024*1024
 cmd=['taskset','-c',m.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)];mm=m.mem();flag=FLAGS[0]if name=='floor'else FLAGS[5]if name=='atelier'else None
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=g.env(flag),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 gates={};art={}
 if r.returncode==0:
  art=m.inv(out);raw=(out/'index.html').read_bytes()
  new=['data-floor-point-nudge','配置候補の方向調整','配置候補の移動量'];floor=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation','data-floor-point-commit-state','候補点をクリック・タップ','点を選択済み・未配置'];atelier=['atelier-private-reference-action','ATELIER-FP-01-private-japanese-reference.svg','source-ordinary-not-pinned'];normal=['SVG図面','PNG画像','DXF','A3設計図PDF','ZIP一括','GLB 3Dモデル','catalog-support-placement-disclosure','施工・通路未確認']
  # Last safety label is private FLOOR only; ordinary labels retain all others.
  markers={k:raw.count(k.encode())for k in [*new,*floor,*atelier,*normal,'opening-pair-private-download','walkthrough-input-package-v4','generic-opening-detail-private-download']}
  gates={'nonIndex7Exact':cross(ref,out,{'index.html'}),'nudgeOnlyFloor':all((markers[k]>0)==(name=='floor')for k in new),'floorExpected':all((markers[k]>0)==(name=='floor')for k in floor),'atelierExpected':all((markers[k]>0)==(name=='atelier')for k in atelier),'normalLabels':all(markers[k]>0 for k in normal[:-1]),'floorWarningRetained':name!='floor'or markers[normal[-1]]>0,'otherPrivateAbsent':all(markers[k]==0 for k in ['opening-pair-private-download','walkthrough-input-package-v4','generic-opening-detail-private-download'])}
  if name=='floor':gates['indexIntentionalPrivateOnly']=art['index.html']!=m.inv(ref)['index.html']
  else:gates['all8DirectExactLatestAdopted']=cross(ref,out)
  ok=ok and all(gates.values());extra['markers']=markers
 else:ok=False
 m.write(rec(n),{'terminal':'FLOOR_POINT_NUDGE_1343_'+name.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'base':BASE,'actualExit':r.returncode,'argv':cmd,'logSHA':m.sha(log(n)),'MemAvailableKiB':mm,'artifacts':art,'gates':gates,**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','stage','verify','target','app-tsc','node-tsc','build-off','build-floor','build-atelier']);p.add_argument('--payload');a=p.parse_args()
 if a.mode=='pre':basegate();print('FLOOR_POINT_NUDGE_1343_SOURCE_BASE_EXACT_ONLY')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('FLOOR_POINT_NUDGE_1343_SOURCE_EXACT_ONLY')
 elif a.mode.startswith('build-'):build(a.mode[6:])
 else:run(a.mode)
