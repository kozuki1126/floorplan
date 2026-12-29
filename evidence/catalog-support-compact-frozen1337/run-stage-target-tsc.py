"""Root-only source composition. Select exact frozen base 1337 or 1339; no Git ref changes."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,shutil,subprocess
ROOT=P('/tmp/run-catalog-support-compact-chain-combined1329.py')
assert hashlib.sha256(ROOT.read_bytes()).hexdigest()=='47cb42258234ff32d65253586b4dd44d2137dab4452bdddea12155e99c0d1777'
spec=importlib.util.spec_from_file_location('compact1329',ROOT);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
TABLE={"1337":{"base":[1337,"5782fae5a4ad8afd6d6185a7e7a487fc62d9e5db72ab6c0963c4c5825df8a3ea"],"candidate":[1339,"c36a4c457c3db6be3677c47dc8b2a64f7d145d18a1aa7ce5c3af8976f06933c9"],"stage":"/tmp/hibiki-atelier-composition-1337-private","target":[30,328],"full":[513,5092],"tests":["src/App.test.ts","src/AppFloorPointPilot.test.tsx","src/components/CatalogPresetIdentity.test.tsx","src/components/CatalogSupportPlacementDisclosure.test.tsx","src/components/ExportPanelWalkthroughPackageV4.test.ts","src/components/FixturePlacementModeControls.test.tsx","src/components/Inspector.test.tsx","src/components/InspectorBasicPlacementOrder.test.tsx","src/components/ReadonlyPanels.test.tsx","src/components/useAtelierDrawingReferenceAppActionV1.test.tsx","src/lib/assetStoreReadLifecycle.test.ts","src/lib/assetValidationImageBitmapLifecycle.test.ts","src/lib/atelierDrawingReferenceChainV1.test.ts","src/lib/atelierDrawingReferencePrivateBuildTransformV1.test.ts","src/lib/atelierDrawingReferenceSessionV1.test.ts","src/lib/atelierJapaneseLabelReferenceV1.test.ts","src/lib/atelierP01NearbyTagReferenceV1.test.ts","src/lib/atelierSchedulePanelReferenceV2.test.ts","src/lib/atelierZone7RailReferenceV1.test.ts","src/lib/catalogSearch.test.ts","src/lib/continuationDrawingSetPreflightV1.test.ts","src/lib/continuationDrawingSetScheduleSvgV1.test.ts","src/lib/continuationScheduleReferenceZipV1.test.ts","src/lib/continuationScheduleTableReferenceV2.test.ts","src/lib/fixtureAutoPlacement.test.ts","src/lib/floorPointPlacementIntentV1.test.ts","src/lib/openingPairPrivateBuildTransformV1.test.ts","src/lib/openingPairPrivateZipV2.test.tsx","src/lib/planSvgRasterImageLifecycle.test.ts","src/lib/walkthroughPrivateFlagV4.test.ts"],"transformed":[1339,"4272abbdf88263308077c42f1bd7d72b425c33ab4345d0642e0f808a3f442348"]},"1339":{"base":[1339,"5fd9e04e0cbc375ae46b78963c474ba115d662e1894f17260ebc8e55d16a594f"],"candidate":[1341,"885b795c7f6a267eb757a0a210b79d1fd46df25211bee5f33a7ce03ae82de6a0"],"stage":"/tmp/hibiki-continuation-zip-v2-1339-private","target":[31,331],"full":[514,5095],"tests":["src/App.test.ts","src/AppFloorPointPilot.test.tsx","src/components/CatalogPresetIdentity.test.tsx","src/components/CatalogSupportPlacementDisclosure.test.tsx","src/components/ExportPanelWalkthroughPackageV4.test.ts","src/components/FixturePlacementModeControls.test.tsx","src/components/Inspector.test.tsx","src/components/InspectorBasicPlacementOrder.test.tsx","src/components/ReadonlyPanels.test.tsx","src/components/useAtelierDrawingReferenceAppActionV1.test.tsx","src/lib/assetStoreReadLifecycle.test.ts","src/lib/assetValidationImageBitmapLifecycle.test.ts","src/lib/atelierDrawingReferenceChainV1.test.ts","src/lib/atelierDrawingReferencePrivateBuildTransformV1.test.ts","src/lib/atelierDrawingReferenceSessionV1.test.ts","src/lib/atelierJapaneseLabelReferenceV1.test.ts","src/lib/atelierP01NearbyTagReferenceV1.test.ts","src/lib/atelierSchedulePanelReferenceV2.test.ts","src/lib/atelierZone7RailReferenceV1.test.ts","src/lib/catalogSearch.test.ts","src/lib/continuationDrawingSetPreflightV1.test.ts","src/lib/continuationDrawingSetScheduleSvgV1.test.ts","src/lib/continuationScheduleReferenceZipV1.test.ts","src/lib/continuationScheduleReferenceZipV2.test.ts","src/lib/continuationScheduleTableReferenceV2.test.ts","src/lib/fixtureAutoPlacement.test.ts","src/lib/floorPointPlacementIntentV1.test.ts","src/lib/openingPairPrivateBuildTransformV1.test.ts","src/lib/openingPairPrivateZipV2.test.tsx","src/lib/planSvgRasterImageLifecycle.test.ts","src/lib/walkthroughPrivateFlagV4.test.ts"],"transformed":[1341,"b76b34ea5629aebc91af805760277e3b331fd68bc277b334ff6a635da72ea6f5"]}}
FLAGS=[*m.FLAGS,'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE']
VITE='edf8b35b9a2935199937591456c740175d4fde25f060fb24fc88acf4396dc389'
PINS={"/tmp/catalog-support-compact-chain-combined1329-stage.json":{"bytes":6198,"sha256":"336a3cc2fad18559cae0f298cab5ee27a05c349cf06427f2840a8a5b3fc6d8db","git":"b0d2327e2acc2c408ab33933014f65a967e94a20"},"/tmp/catalog-support-compact-chain-combined1329-target.json":{"bytes":1745,"sha256":"902a1c3a8a6ac93b94858557f09312aff10636bee7a85cf1b8a05ddcf2ac6ecb","git":"a58196535fc41039e5d625f4dc5a360faa5964b8"},"/tmp/catalog-support-compact-chain-combined1329-app-tsc.json":{"bytes":498,"sha256":"88d9d52de9a03346b596ef2ce86e86b4e2ed1a3d28214e4cfef8aeb74b00f079","git":"75a4309c1cebede219e3f66be23e6d090c00c0be"},"/tmp/catalog-support-compact-chain-combined1329-node-tsc.json":{"bytes":500,"sha256":"6733d5e5bffbbb2511262a78d1c867be6d6f06bf55008271cc7343b7940df9fe","git":"f6b4bbd09b36d2c08691fc4ef45079cfd6a569a6"},"/tmp/catalog-support-compact-chain-combined1329-static-build-gates.json":{"bytes":3835,"sha256":"3f8450a49e25125c5e02fbd168a0d01a53e9d215ada7da9a1ca4424e35817ed8","git":"22fa2798e96579bfbf1cf49db7fb916d3855f713"},"/tmp/atelier-drawing-ui-1333-stage.json":{"bytes":2738,"sha256":"00cb991796081b5dbd904d7150376f949ae03ef892c5aeb50ec750847c106b7e","git":"7973f4626a1826efa256429b19eb15730cbbe191"},"/tmp/atelier-drawing-ui-1333-target.json":{"bytes":1046,"sha256":"760aa757924c49744b2f8492a298f29341689b0c3e18463c479435c0e5611037","git":"acc3103d61fa7ae4196ad713ae881a74e02cd399"},"/tmp/atelier-drawing-ui-1333-runners/raw-worker-B.test.ts":{"bytes":5970,"sha256":"bd87cdb96d490ca0cb82ee4523e97c20cfba32a046086213826a21e879def101","git":"c11ca3233ed573b104d61b74b23b004ac8a9b233"},"/tmp/atelier-drawing-ui-1333-runners/transformed-typecheck.py":{"bytes":2596,"sha256":"4cddd9d1ed3d4c020737cf9b557129958059c889d19f98bd8612ac9d42f21fc4","git":"7a12929c91f4de5403cf530b7b48c5bf5a9ab991"},"/tmp/atelier-drawing-ui-1333-raw-B/private-reference.svg":{"bytes":84412,"sha256":"3640ec989e3d82aa79739a3edc831e9009d3186091c91bd30609796cb5cacb15","git":"9def072d64ac0766f32787702c36f8004d0e792a"},"/tmp/atelier-drawing-ui-1333-raw-B/receipt.json":{"bytes":2934,"sha256":"886115ea3d5981cd2b7a7eab7a5b3db46f57b0fe8a523efe4482ef6eff29e8f5","git":"19e0092e2efe2e9a7eb3415440bd4900a46de5fb"},"/tmp/hibiki-atelier-composition-1337-stage.json":{"bytes":1677,"sha256":"8faee80810e23baa4a358db5da36f64a28652e1807fe48281ba4babc695e38bf","git":"21da1b1e2143a2b9be14e679fb410f4d6c17b897"},"/tmp/hibiki-atelier-composition-1337-target.json":{"bytes":1281,"sha256":"8dfbde5cd13ca0c63c32614c3e359f15b5c5e8ceb3b70db53dc87ce7ddb7f608","git":"dbfdb10392f294f06c678ee1c83c1868001f1ad6"},"/tmp/hibiki-atelier-composition-1337-build-default-off.json":{"bytes":2016,"sha256":"e8ef9c886c8703f812984b03d4f63a0b9da8ce5f7521f2123ec096680ef440a7","git":"cd3a8cf92800e49cc5e5c3d8fbfa95936f2f6396"},"/tmp/hibiki-atelier-composition-1337-build-private-on.json":{"bytes":2014,"sha256":"25bebf22856039b9ff38c396f35dcc79e0960829fd0e638cfb0bbbf301afe743","git":"97642b8e14335209cc2ffdec304650390bd356b1"},"/tmp/hibiki-continuation-zip-v2-1339-stage.json":{"bytes":1073,"sha256":"b0751a836b8ed818f6b86406a76831b7da944846c90f43039b16bcf7ace2fbb6","git":"db13fed127dd46498405ec6513d5939719105ac9"},"/tmp/hibiki-continuation-zip-v2-1339-target.json":{"bytes":874,"sha256":"638e4c5d9c3fdd4c1bfc41fd74b5ef6cec84aa02b549159d5edc45d3402e853d","git":"58cf19e06e3c0a21ee2e8b55c376f80c565b58ff"}}
def env(flag=None):
 e=m.env(flag)
 for k in FLAGS[6:]:e.pop(k,None)
 assert {k for k in FLAGS if k in e}==({flag}if flag else set())
 return e
def cfg(key):
 t=TABLE[key];A=P(t['stage']);prefix=P('/tmp/catalog-support-compact-frozen'+key);B=P(str(prefix)+'-private');return t,A,B,prefix
def rec(p,n):return P(str(p)+'-'+n+'.json')
def gate(key,staged=False):
 t,A,B,p=cfg(key); a=m.inv(A,'src');assert [len(a),m.fp(a)]==t['base']
 assert m.sha(A/'vite.config.ts')==VITE
 for k,v in m.DELTA.items():m.checkblob(A/k,v['old']);m.checkblob(m.B/k,v['new'])
 # Four compact paths are exactly source-copyable, not merged by hand.
 for k,v in m.DELTA.items():assert k not in m.CHAIN and k not in m.GHOST
 b=m.inv(m.B,'src');assert [len(b),m.fp(b)]==m.CANDIDATE
 for x,v in PINS.items():m.checkblob(P(x),dict(v,mode='100644'))
 r=json.loads(P('/tmp/catalog-support-compact-chain-combined1329-static-build-gates.json').read_bytes());assert all(all(g.values())for g in r['gates'].values())
 raw=P('/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-independent.json')
 if staged:assert raw.is_file()
 if raw.is_file():
  r=json.loads(raw.read_bytes());assert r['terminal']=='CATALOG_SUPPORT_RAW_V2_CHAIN_COMBINED_ABA_RAW_PASS_ONLY' and r['actualRawFilesPerArm']==14 and r['directExactA0BA1'] and r['crossExactIsolatedA0']
 if not staged:return
 b=m.inv(B,'src');assert [len(b),m.fp(b)]==t['candidate'];assert {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}==set(m.DELTA)
 for k,v in m.DELTA.items():m.checkblob(B/k,v['new'])
 assert all(not os.path.samefile(A/k,B/k)for k in a)
 assert m.inv(A,'scripts')==m.inv(B,'scripts') and m.assets(A)==m.assets(B)
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert m.sha(A/k)==m.sha(B/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert os.readlink(A/k)==os.readlink(B/k)
 assert m.sha(B/'vite.config.ts')==VITE
def stage(key):
 t,A,B,p=cfg(key);gate(key);assert P('/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-independent.json').is_file()
 m.fresh(B);m.fresh(rec(p,'stage'));m.mem();assert shutil.disk_usage('/tmp').free>=140*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k in m.DELTA:shutil.copy2(m.B/k,B/k)
 gate(key,True)
 m.write(rec(p,'stage'),{'terminal':'FROZEN_COMPACT_STAGE_EXACT_ONLY','base':t['base'],'source':t['candidate'],'compactDelta':m.DELTA,'viteSHA':VITE,'sourceExact':True,'adoption':False})
def run(key,n):
 t,A,B,p=cfg(key);gate(key,True);assert json.loads(rec(p,'stage').read_bytes())['source']==t['candidate']
 r=rec(p,n);l=P(str(p)+'-'+n+'.log');m.fresh(r);m.fresh(l)
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*t['tests']];want=t['target']
 elif n in ['app-tsc','node-tsc']:cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json'];want=None
 else:raise ValueError(n)
 if n!='target':assert json.loads(rec(p,'target').read_bytes())['terminal']=='TARGET_PASS_ONLY'
 cmd=['taskset','-c',m.cpu(),*cmd];mm=m.mem()
 with l.open('xb')as f:out=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 gate(key,True);ok=out.returncode==0 and (want is None or m.counts(l.read_text(),want))
 m.write(r,{'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':t['candidate'],'argv':cmd,'actualExit':out.returncode,'expectedCounts':want,'exactCounts':None if want is None else m.counts(l.read_text(),want),'logSHA':m.sha(l),'MemAvailableKiB':mm,'sourceExact':True,'browserActual':False,'adoption':False})
 if not ok:raise SystemExit(out.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('base',choices=TABLE);p.add_argument('mode',choices=['pre','stage','verify','target','app-tsc','node-tsc']);a=p.parse_args()
 if a.mode=='pre':gate(a.base);print('FROZEN_COMPACT_BASE_SOURCE_ONLY')
 elif a.mode=='stage':stage(a.base)
 elif a.mode=='verify':gate(a.base,True)
 else:run(a.base,a.mode)
