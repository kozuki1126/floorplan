"""Merged M7/sidebar uninstrumented default-OFF proof, D1 optin no query baseline, D2 same-build duplicate query, D0 separate normal flag-off exact atomic query. Root only; one cold run each."""
import argparse,hashlib,json,threading,http.server,socketserver,functools,time,base64,math,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--lane',required=True,choices=['D0','D1','D2']);p.add_argument('--sample',required=True,choices=['bakery-nkb120-display-trial']);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--reference',type=Path);p.add_argument('--reference-sha');p.add_argument('--output',type=Path,required=True);p.add_argument('--optin-build-sha',required=True);p.add_argument('--reference-receipt',type=Path);p.add_argument('--reference-receipt-sha');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
dist=a.dist.resolve();out=a.output.resolve();source=a.source_root.resolve();reference=a.reference.resolve() if a.reference else None
assert sha(dist/'index.html')==a.expected_build
OPTIN=a.optin_build_sha
assert len(OPTIN)==64 and all(c in '0123456789abcdef' for c in OPTIN)
assert (a.expected_build!=OPTIN if a.lane=='D0' else a.expected_build==OPTIN)
QUERY={'D0':'?exactAtomicRosterPilot=atomic','D1':'','D2':'?exactAtomicRosterPilot=atomic&exactAtomicRosterPilot=direct'}[a.lane]
SPECS={
 'bakery':('assets/samples/business-samples-linked.json','f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15',8,254016,3460,3456,48,46),
 'bakery-workline-width-variants':('assets/samples/bakery-workline-width-variants.json','8339055906a3c5d183a9b6918c76276e314613d0b9685c64c87cdf13b46c16c2',10,281120,4060,4056,55,53),
 'bakery-nkb120-display-trial':('assets/samples/bakery-nkb120-display-trial.json','a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b',11,336412,4748,4744,64,62)}
source_hashes={'src/components/ThreePreview.tsx':'1727f9646d3b5510bcc7a25cb07a293b8edce23e85471ee87b38d6b93ac9c5e3','src/lib/exactAtomicRosterPilot.ts':'17b1a06e020f735ed02673fa9564bcfd7291518f83b9a219b365c26fa9647aa7','src/lib/atomicRosterExperiment.ts':'83d6522fd6133bce14443cd38fbc065a78cff2f2b79be80728821c5cb68d9279'}
def git_hash(f):
 b=f.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
git_pins={'src/lib/atomicNativePreview.ts':'9325aa14b054c4df33c4ca508d72d4ccf8534877','src/lib/verifiedImportRegistry.ts':'6abf5e4edfbac837f8071ae4c49a299c526ac9db','src/lib/businessSampleLibrary.ts':'aa9cf362d69f446cf0f9b5a87d9c60202956a536','src/data/fixtureAssets.ts':'c80f640e6c1a31a0520ed865fa29aa57f4716fd6','src/components/Inspector.tsx':'897d6fc02ec69c6a6187478d762d9a2a4da99394'}
for name,h in source_hashes.items():assert sha(source/name)==h,(name,'source changed')
for name,h in git_pins.items():assert git_hash(source/name)==h,(name,'base pin changed')
manifest_name,manifest_sha,N,BYTES,RENDER_TRI,SOURCE_TRI,DRAWS,MESHES=SPECS[a.sample]
manifest=source/manifest_name;assert sha(manifest)==manifest_sha
raw=json.loads(manifest.read_text());sample=next(x for x in raw['scenes'] if x['id']==a.sample) if 'scenes' in raw else raw
assert sample['id']==a.sample and len(sample['fixtures'])==N and len(sample['gaps'])==8 and len(sample['zones'])==4 and len(sample['routes'])=={'bakery':2,'bakery-workline-width-variants':3,'bakery-nkb120-display-trial':2}[a.sample]
ALL_ASSET_PINS=json.loads("{\"aichi-display-nkb120-back-open-box-shelf-reference\":{\"fields\":{\"manufacturer\":\"愛知ディスプレイ製作所\",\"model\":\"NKB-120\",\"kind\":\"shelf\",\"sourceUrl\":\"https://www.aichi-display.co.jp/item/nkb-mokuseiboxhitosyunou\",\"color\":\"#a66a48\",\"label\":\"NKB-120 木製BOX陳列棚（背面開・2箱棚・閉引違扉）\",\"shapeKey\":\"shelf-back-open-two-box-sliding-storage-reference\"},\"near\":{\"file\":\"aichi-display-nkb120-back-open-box-shelf-reference-v0.1.1-near.glb\",\"bytes\":63396,\"sha256\":\"a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a\",\"revision\":\"0.1.1\",\"id\":\"builtin-aichi-display-nkb120-back-open-box-shelf-reference-0.1.1-near-a5844ca1e882\",\"storageKey\":\"builtin:aichi-display-nkb120-back-open-box-shelf-reference-0.1.1-near-a5844ca1e882\"},\"far\":{\"file\":\"aichi-display-nkb120-back-open-box-shelf-reference-v0.1.1-far.glb\",\"bytes\":32452,\"sha256\":\"b231a0ab9b07b414a3a443c0cf5d0ba1c91dbf8f18cc8de9cff8ee6003646895\",\"revision\":\"0.1.1\",\"id\":\"builtin-aichi-display-nkb120-back-open-box-shelf-reference-0.1.1-far-b231a0ab9b07\",\"storageKey\":\"builtin:aichi-display-nkb120-back-open-box-shelf-reference-0.1.1-far-b231a0ab9b07\"}},\"fujimak-frbc121eb-closed\":{\"fields\":{\"manufacturer\":\"フジマック\",\"model\":\"FRBC121EB\",\"kind\":\"freezer\",\"sourceUrl\":\"https://www.fujimak.co.jp/products/02/000344.html\",\"color\":\"#aeb7ba\",\"label\":\"FRBC121EB ブラストチラー・ショックフリーザー（12段型・閉扉・停止）\",\"shapeKey\":\"blast-chiller-handleless-split-closed\"},\"near\":{\"file\":\"fujimak-frbc121eb-closed-v0.1.2-near.glb\",\"bytes\":174120,\"sha256\":\"b723530521a9b74f2c204b285855e0a9c88d17744d0bb0bc2249bddf8ccbf086\",\"revision\":\"0.1.2\",\"id\":\"builtin-fujimak-frbc121eb-closed-0.1.2-near-b723530521a9\",\"storageKey\":\"builtin:fujimak-frbc121eb-closed-0.1.2-near-b723530521a9\"},\"far\":{\"file\":\"fujimak-frbc121eb-closed-v0.1.2-far.glb\",\"bytes\":30968,\"sha256\":\"ddcb440e4e20144fa4bc32e9ebcbb6fab0dadf705cfdfb1a1b86947b9e340412\",\"revision\":\"0.1.2\",\"id\":\"builtin-fujimak-frbc121eb-closed-0.1.2-far-ddcb440e4e20\",\"storageKey\":\"builtin:fujimak-frbc121eb-closed-0.1.2-far-ddcb440e4e20\"}},\"hoshizaki-rt150mncj-handle626\":{\"fields\":{\"manufacturer\":\"ホシザキ\",\"model\":\"RT-150MNCJ\",\"kind\":\"fridge\",\"sourceUrl\":\"https://image.rakuten.co.jp/cleaveland/cabinet/mtcj/rt_150mncj_d.jpg\",\"color\":\"#a6b0b3\",\"label\":\"RT-150MNCJ 冷蔵コールドテーブル（閉扉・取手込D626）\",\"shapeKey\":\"coldtable-double-right-doors-left-unit-closed\"},\"near\":{\"file\":\"hoshizaki-rt150mncj-handle626-v0.1.1-near.glb\",\"bytes\":88040,\"sha256\":\"a657ed7806b8de809f74443f56837dec173e33dc0af7ade5701e2bc41c898cd4\",\"revision\":\"0.1.1\",\"id\":\"builtin-hoshizaki-rt150mncj-handle626-0.1.1-near-a657ed7806b8\",\"storageKey\":\"builtin:hoshizaki-rt150mncj-handle626-0.1.1-near-a657ed7806b8\"},\"far\":{\"file\":\"hoshizaki-rt150mncj-handle626-v0.1.1-far.glb\",\"bytes\":31696,\"sha256\":\"a34ea2475b231ce8cd5188a71f32f81c2f5e64bc695576f5077f19c4254bcb0a\",\"revision\":\"0.1.1\",\"id\":\"builtin-hoshizaki-rt150mncj-handle626-0.1.1-far-a34ea2475b23\",\"storageKey\":\"builtin:hoshizaki-rt150mncj-handle626-0.1.1-far-a34ea2475b23\"}},\"hoshizaki-ssb48dt\":{\"fields\":{\"manufacturer\":\"ホシザキ\",\"model\":\"SSB-48DT\",\"kind\":\"fridge\",\"sourceUrl\":\"https://www.hoshizaki.co.jp/p/ssb/lineup.html\",\"color\":\"#73a8c4\",\"label\":\"小形冷蔵ショーケース\",\"shapeKey\":\"showcase-glass\"},\"near\":{\"file\":\"hoshizaki-ssb48dt-v0.1.0-near.glb\",\"bytes\":293728,\"sha256\":\"b037ca42022340a29cb941a582c0b482fdbf49d8fd679fed89d4f1214079fb9d\",\"revision\":\"0.1.0\",\"id\":\"builtin-hoshizaki-ssb48dt-0.1.0-near-b037ca420223\",\"storageKey\":\"builtin:hoshizaki-ssb48dt-0.1.0-near-b037ca420223\"},\"far\":{\"file\":\"hoshizaki-ssb48dt-v0.1.0-far.glb\",\"bytes\":37968,\"sha256\":\"9b1dc4afd65f14c62e1b513325bc3f16dc8cb5a33bdcf6a69c610bd0158b07c4\",\"revision\":\"0.1.0\",\"id\":\"builtin-hoshizaki-ssb48dt-0.1.0-far-9b1dc4afd65f\",\"storageKey\":\"builtin:hoshizaki-ssb48dt-0.1.0-far-9b1dc4afd65f\"}},\"maruzen-bs2-126n\":{\"fields\":{\"manufacturer\":\"マルゼン\",\"model\":\"BS2-126N\",\"kind\":\"custom\",\"sourceUrl\":\"https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf\",\"color\":\"#aeb5b7\",\"label\":\"BS2-126N 二槽シンク（バックガードなし・空槽）\",\"shapeKey\":\"sink-double-no-backguard\"},\"near\":{\"file\":\"maruzen-bs2-126n-v0.1.1-near.glb\",\"bytes\":173480,\"sha256\":\"53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a\",\"revision\":\"0.1.1\",\"id\":\"builtin-maruzen-bs2-126n-0.1.1-near-53d8110509d3\",\"storageKey\":\"builtin:maruzen-bs2-126n-0.1.1-near-53d8110509d3\"},\"far\":{\"file\":\"maruzen-bs2-126n-v0.1.1-far.glb\",\"bytes\":28912,\"sha256\":\"8d417d22f12210b00eff5849e624067d7cd4b2086eb53f04c0799d62398c8f93\",\"revision\":\"0.1.1\",\"id\":\"builtin-maruzen-bs2-126n-0.1.1-far-8d417d22f122\",\"storageKey\":\"builtin:maruzen-bs2-126n-0.1.1-far-8d417d22f122\"}},\"maruzen-bw096-bg950\":{\"fields\":{\"manufacturer\":\"マルゼン\",\"model\":\"BW-096\",\"kind\":\"counter\",\"sourceUrl\":\"https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BW-096.pdf\",\"color\":\"#9da5a4\",\"label\":\"BW-096 作業台（BG込H950・天板800）\",\"shapeKey\":\"worktable-backguard-shelf-open-width-variant\"},\"near\":{\"file\":\"maruzen-bw096-bg950-v0.1.0-near.glb\",\"bytes\":48208,\"sha256\":\"67bef48c8036bb421bc093b7f245e8417640bc51554dca88f826afe958cd568d\",\"revision\":\"0.1.0\",\"id\":\"builtin-maruzen-bw096-bg950-0.1.0-near-67bef48c8036\",\"storageKey\":\"builtin:maruzen-bw096-bg950-0.1.0-near-67bef48c8036\"},\"far\":{\"file\":\"maruzen-bw096-bg950-v0.1.0-far.glb\",\"bytes\":11760,\"sha256\":\"a481fa739d930a4e8ef654c7112b34ca2df777de105bea9b778647388a334bc3\",\"revision\":\"0.1.0\",\"id\":\"builtin-maruzen-bw096-bg950-0.1.0-far-a481fa739d93\",\"storageKey\":\"builtin:maruzen-bw096-bg950-0.1.0-far-a481fa739d93\"}},\"maruzen-bw156-bg950\":{\"fields\":{\"manufacturer\":\"マルゼン\",\"model\":\"BW-156\",\"kind\":\"counter\",\"sourceUrl\":\"https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BW-156.pdf\",\"color\":\"#9da5a4\",\"label\":\"BW-156 作業台（BG込H950・天板800）\",\"shapeKey\":\"worktable-backguard-shelf-open-width-variant\"},\"near\":{\"file\":\"maruzen-bw156-bg950-v0.1.0-near.glb\",\"bytes\":48176,\"sha256\":\"e23f6a82caf4c6be57964f58cdf9ed22933fda055dfc450a7f6fe18cd44cf418\",\"revision\":\"0.1.0\",\"id\":\"builtin-maruzen-bw156-bg950-0.1.0-near-e23f6a82caf4\",\"storageKey\":\"builtin:maruzen-bw156-bg950-0.1.0-near-e23f6a82caf4\"},\"far\":{\"file\":\"maruzen-bw156-bg950-v0.1.0-far.glb\",\"bytes\":11728,\"sha256\":\"ad2c56cf9a9f4af78be97f3eeb7b75d8830e59970249e5a40b398e52c24e1bff\",\"revision\":\"0.1.0\",\"id\":\"builtin-maruzen-bw156-bg950-0.1.0-far-ad2c56cf9a9f\",\"storageKey\":\"builtin:maruzen-bw156-bg950-0.1.0-far-ad2c56cf9a9f\"}},\"maruzen-mbrc620\":{\"fields\":{\"manufacturer\":\"マルゼン\",\"model\":\"MBRC-620\",\"kind\":\"custom\",\"sourceUrl\":\"https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=32\",\"color\":\"#aeb7ba\",\"label\":\"MBRC-620 製菓用ラックカート（20段・空）\",\"shapeKey\":\"bakery-rack-cart-empty\"},\"near\":{\"file\":\"maruzen-mbrc620-v0.1.2-near.glb\",\"bytes\":169060,\"sha256\":\"172f9c90985a7f1d0a47efb623d0924839c6d490b67a362187a65c7a3fb2210e\",\"revision\":\"0.1.2\",\"id\":\"builtin-maruzen-mbrc620-0.1.2-near-172f9c90985a\",\"storageKey\":\"builtin:maruzen-mbrc620-0.1.2-near-172f9c90985a\"},\"far\":{\"file\":\"maruzen-mbrc620-v0.1.2-far.glb\",\"bytes\":33560,\"sha256\":\"d3832207770bb0d313fbaee4be17d3dff28fa35ee27cb35f9e98a07be31cc710\",\"revision\":\"0.1.2\",\"id\":\"builtin-maruzen-mbrc620-0.1.2-far-d3832207770b\",\"storageKey\":\"builtin:maruzen-mbrc620-0.1.2-far-d3832207770b\"}},\"tanico-tre-pr-150\":{\"fields\":{\"manufacturer\":\"タニコー\",\"model\":\"TRE-PR-150\",\"kind\":\"shelf\",\"sourceUrl\":\"https://tanico.co.jp/product/category/detail/33\",\"color\":\"#9ca4a6\",\"label\":\"パンラック\",\"shapeKey\":\"shelf-open\"},\"near\":{\"file\":\"tanico-tre-pr-150-v0.1.0-near.glb\",\"bytes\":338364,\"sha256\":\"cd173f5ecf9caad79791ed41acd4003247dc1605e4e1ae4f8fedc3b65194df35\",\"revision\":\"0.1.0\",\"id\":\"builtin-tanico-tre-pr-150-0.1.0-near-cd173f5ecf9c\",\"storageKey\":\"builtin:tanico-tre-pr-150-0.1.0-near-cd173f5ecf9c\"},\"far\":{\"file\":\"tanico-tre-pr-150-v0.1.1-far.glb\",\"bytes\":32888,\"sha256\":\"20e9106abd8c2c670362f46563b473375ce8c8aff1bb89d91cc4488edc921a50\",\"revision\":\"0.1.1\",\"id\":\"builtin-tanico-tre-pr-150-0.1.1-far-20e9106abd8c\",\"storageKey\":\"builtin:tanico-tre-pr-150-0.1.1-far-20e9106abd8c\"}},\"tanico-tre-wt150nb\":{\"fields\":{\"manufacturer\":\"タニコー\",\"model\":\"TRE-WT-150NB\",\"kind\":\"counter\",\"sourceUrl\":\"https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf?20251001=\",\"color\":\"#a0a8a7\",\"label\":\"TRE-WT-150NB ステンレス作業台 W1500（バックガードなし・板スノコ4枚）\",\"shapeKey\":\"worktable-no-backguard-removable-slat-reference\"},\"near\":{\"file\":\"tanico-tre-wt150nb-v0.1.0-near.glb\",\"bytes\":70140,\"sha256\":\"3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd\",\"revision\":\"0.1.0\",\"id\":\"builtin-tanico-tre-wt150nb-0.1.0-near-3e21cdca239a\",\"storageKey\":\"builtin:tanico-tre-wt150nb-0.1.0-near-3e21cdca239a\"},\"far\":{\"file\":\"tanico-tre-wt150nb-v0.1.0-far.glb\",\"bytes\":24720,\"sha256\":\"02ff33d56489c28d9b6b3dae6bac6fc8e1a75d0ded76925273cce58364be8ab1\",\"revision\":\"0.1.0\",\"id\":\"builtin-tanico-tre-wt150nb-0.1.0-far-02ff33d56489\",\"storageKey\":\"builtin:tanico-tre-wt150nb-0.1.0-far-02ff33d56489\"}},\"tanico-tre-wt180nb\":{\"fields\":{\"manufacturer\":\"タニコー\",\"model\":\"TRE-WT-180NB\",\"kind\":\"counter\",\"sourceUrl\":\"https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf\",\"color\":\"#a0a8a7\",\"label\":\"ステンレス作業台 1800（バックガードなし）\",\"shapeKey\":\"worktable-open\"},\"near\":{\"file\":\"tanico-tre-wt180nb-v0.1.0-near.glb\",\"bytes\":189684,\"sha256\":\"6da7a17a2970de848137fb943520c35833c4efc4cc9151174485ab0caecb11c7\",\"revision\":\"0.1.0\",\"id\":\"builtin-tanico-tre-wt180nb-0.1.0-near-6da7a17a2970\",\"storageKey\":\"builtin:tanico-tre-wt180nb-0.1.0-near-6da7a17a2970\"},\"far\":{\"file\":\"tanico-tre-wt180nb-v0.1.1-far.glb\",\"bytes\":28080,\"sha256\":\"0c42153aaea2406ccbcc3144e6cde6d64d46462e8af94c386d74c8ba6265adbb\",\"revision\":\"0.1.1\",\"id\":\"builtin-tanico-tre-wt180nb-0.1.1-far-0c42153aaea2\",\"storageKey\":\"builtin:tanico-tre-wt180nb-0.1.1-far-0c42153aaea2\"}},\"tanico-tre-wt90nb\":{\"fields\":{\"manufacturer\":\"タニコー\",\"model\":\"TRE-WT-90NB\",\"kind\":\"counter\",\"sourceUrl\":\"https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf?20251001=\",\"color\":\"#a0a8a7\",\"label\":\"TRE-WT-90NB ステンレス作業台 W900（バックガードなし・板スノコ2枚）\",\"shapeKey\":\"worktable-no-backguard-removable-slat-reference\"},\"near\":{\"file\":\"tanico-tre-wt90nb-v0.1.0-near.glb\",\"bytes\":63680,\"sha256\":\"0d9cbbe8d6eb5808fa6a6011b1784a1308bd42db821af8e51de2070745b3397f\",\"revision\":\"0.1.0\",\"id\":\"builtin-tanico-tre-wt90nb-0.1.0-near-0d9cbbe8d6eb\",\"storageKey\":\"builtin:tanico-tre-wt90nb-0.1.0-near-0d9cbbe8d6eb\"},\"far\":{\"file\":\"tanico-tre-wt90nb-v0.1.0-far.glb\",\"bytes\":20852,\"sha256\":\"c4e4b7fd2b1309b94892d9aad59f74d39bace16f2c4f3d9fa52648e496d5ad97\",\"revision\":\"0.1.0\",\"id\":\"builtin-tanico-tre-wt90nb-0.1.0-far-c4e4b7fd2b13\",\"storageKey\":\"builtin:tanico-tre-wt90nb-0.1.0-far-c4e4b7fd2b13\"}}}")
asset_pins={pid:ALL_ASSET_PINS[pid] for pid in sorted({f['presetId'] for f in sample['fixtures']})}
for spec in asset_pins.values():
 for lod in ('near','far'):
  meta=spec[lod];f=source/'src/assets/builtin'/meta['file'];assert sha(f)==meta['sha256'] and f.stat().st_size==meta['bytes']
assert sum(asset_pins[f['presetId']]['far']['bytes'] for f in sample['fixtures'])==BYTES
assert (a.reference is None)==(a.reference_sha is None)
assert (a.reference_receipt is None)==(a.reference_receipt_sha is None)
baseline=None;baseline_png=None
if a.lane=='D1':
 assert reference is None and a.reference_receipt is None,'D1 is independent latest baseline'
else:
 assert reference is not None and a.reference_receipt is not None and sha(a.reference_receipt)==a.reference_receipt_sha
 baseline=json.loads(a.reference_receipt.read_text())
 assert baseline['lane']=='D1' and baseline['build']==OPTIN and baseline['outcome']=='DEFAULT_OFF_STRICT_PASS' and baseline['defaultOffObserved'] and baseline['strictAppGatePass'] and baseline['strictIndependentBoundedPass'] and baseline['nativeExact'] and baseline['sourceByteInvariant'] and baseline['documentByteInvariant'] and baseline['loadedSha']==a.reference_sha
 assert reference.parent.resolve()==a.reference_receipt.parent.resolve()
 baseline_png=a.reference_receipt.parent/baseline['overview']['name'];assert sha(baseline_png)==baseline['overview']['sha256']
if reference is not None:assert sha(reference)==a.reference_sha
expected=json.loads(reference.read_text()) if reference is not None else None
MODE='off'
skip_ids=[]
expected_counts={'fastBuiltinRequestedCount':str(N),'fastBuiltinReadyCount':str(N),'fastBuiltinFailedCount':'0','fastBuiltinTriangles':str(RENDER_TRI),'fastBuiltinSourceTriangles':str(SOURCE_TRI),'fastBuiltinTransparentMeshes':'2','fastBuiltinDraws':str(DRAWS),'fastBuiltinBytes':str(BYTES),'fastBuiltinProofWebglError':'0','fastBuiltinProofContextLost':'false','fastBuiltinBudgetSkippedCount':'0'}
def normalize_js_numbers(x):
 if isinstance(x,list):return [normalize_js_numbers(v) for v in x]
 if isinstance(x,dict):return {k:normalize_js_numbers(v) for k,v in x.items()}
 if isinstance(x,float) and x.is_integer():return int(x)
 return x
def source_version(x):
 s=json.dumps(normalize_js_numbers(x),sort_keys=True,ensure_ascii=False,separators=(',',':'));u=s.encode('utf-16-le');h=2166136261
 for i in range(0,len(u),2):h=((h^(u[i]+256*u[i+1]))*16777619)&0xffffffff
 return f'manifest-v1-fnv32-{h:08x}-{len(u)//2}'
def authored_source_exact(d):
 p=d['project']
 assert p['id']=='business-sample-'+a.sample and [p['frontage'],p['depth']]==[x/1000 for x in sample['footprintMm']] and p['ceilingHeight']==sample['ceilingHeightMm']/1000
 assert len(d['levels'])==1 and d['levels'][0]['id']=='level_ground' and len(d['fixtures'])==N and len(d['walls'])==len(d['openings'])==len(d['obstacles'])==len(d['ceilings'])==len(d['verticalConnections'])==0
 assert len(d['zones'])==len(sample['zones'])
 zones={z['id']:z for z in d['zones']}
 for z in sample['zones']:
  live=zones['zone-'+a.sample+'-'+z['key']];assert live['kind']==z['kind'] and live['levelId']=='level_ground' and [live[k] for k in ('x','y','width','depth')]==[v/1000 for v in z['rectMm']]
 fs={f['id']:f for f in d['fixtures']};ts={t['id']:t for t in d['fixtureTypes']};assets={v['id']:v for v in d['assets']}
 assert len(fs)==len(ts)==N and len(assets)==len(asset_pins)
 for src in sample['fixtures']:
  fid='fixture-'+a.sample+'-'+src['key'];f=fs[fid];t=ts[f['fixtureTypeId']];pin=asset_pins[src['presetId']];near=pin['near']
  assert f['fixtureTypeId']=='type-'+fid and f['assetPresetId']==src['presetId'] and f['levelId']=='level_ground' and f['phase']=='new' and f['placementMode']=='floor'
  assert not any(k in f for k in ('supportFixtureId','hostWallId','hostWallSide','wallMountBaseElevation','adjustment'))
  assert [f[k] for k in ('x','y','rotation')]==[src['xMm']/1000,src['yMm']/1000,src['rotationDeg']] and [f[k] for k in ('width','depth','height')]==[x/1000 for x in src['nominalMm']]
  for k,v in pin['fields'].items():assert f['name' if k=='label' else k]==v,(fid,k)
  assert [t[k] for k in ('manufacturer','model','width','depth','height')]==[f[k] for k in ('manufacturer','model','width','depth','height')]
  assert t['assetModelId']==near['id'];asset=assets[near['id']]
  assert asset['id']==near['id'] and asset['storageKey']==near['storageKey'] and asset['byteLength']==near['bytes'] and asset['mimeType']=='model/gltf-binary'
 plan=p['planningReference'];o=plan['origin']
 assert o['sampleId']==a.sample and o['sourceKind']=='builtin-business-sample' and o['sourceVersion']==source_version(sample) and o['sourceLevelId']=='level_ground' and o['originalFootprintMm']==sample['footprintMm']
 assert len(plan['gaps'])==len(sample['gaps'])
 for x,y in zip(plan['gaps'],sample['gaps']):
  assert x['state']=='unplaced-reference' and x['key']==y['key'] and x['label']==y['label'] and x['priority']==y['priority'] and x['backlogIds']==y.get('backlogIds',[]) and x.get('rectMm')==y.get('requiredRectMm') and x.get('sizeBasis')==y.get('sizeBasis') and x['reason']==y['reason']
 assert plan.get('planningMemos',[])==sample.get('planningMemos',[])
 return True
out.mkdir(parents=True,exist_ok=False)
r={'lane':a.lane,'sample':a.sample,'mode':'ordinary default-off negative '+a.lane+', no selection, no diagnostic/shadow-sync/extra export/camera','query':QUERY,'experimentMode':MODE,'build':a.expected_build,'referenceSha':a.reference_sha,'referenceReceiptSha':a.reference_receipt_sha,'optinBuildSha':OPTIN,'manifestSha':sha(manifest),'manifestOriginVersion':source_version(sample),'sourceAssetPins':asset_pins,'sourceHashes':source_hashes,'baseGitPins':git_pins,'expectedNative':{'roots':N,'bytes':BYTES,'renderTriangles':RENDER_TRI,'sourceTriangles':SOURCE_TRI,'draws':DRAWS,'meshes':MESHES,'transparentMeshes':2},'errors':[],'consoleErrors':[],'cdpExceptions':[],'dataset':None,'strictAppGatePass':False,'strictIndependentBoundedPass':False,'scope':'runtime SWIFTSHADER only; separate Near GLB audit not executed; no installation, support or hardware certification'}
def canonical(d):
 # Only the established top-level save timestamp can differ from independent
 # input exported earlier. All model/project/asset/planning/view fields must match.
 return {k:v for k,v in d.items() if k!='updatedAt'}
def numeric(v):
 try:return float(v) if math.isfinite(float(v)) else None
 except (ValueError,TypeError):return None
def native_exact(ds):
 try:
  if ds.get('webglRendererClass')!='software' or ds.get('fastBuiltinVariant')!='authenticated-native-lambert' or ds.get('importedModelRequestCount')!=str(N) or ds.get('importedModelAcceptedCount')!=str(N):return False
  if not all(ds.get(k)==v for k,v in expected_counts.items()):return False
  if sorted(json.loads(ds.get('fastBuiltinBudgetSkippedFixtureIds','[]')))!=skip_ids or json.loads(ds.get('fastBuiltinDuplicateFixtureIds','[]')):return False
  # Existing mixed native admission may be direct (no batch state) or actual
  # committed batch. Neither branch bypasses positive real proof timing/GL.
  v=numeric(ds.get('fastBuiltinProofRenderMs'))
  if v is None or v<=0:return False
  state=ds.get('fastBuiltinBatchState')
  proof=json.loads(ds.get('fastBuiltinBatchProof','{}'))
  return state is None and not proof and 'fastBuiltinBatchProof' not in ds
  return state=='committed' and proof.get('roots')==N and type(proof.get('expectedMeshes')) is int and proof.get('expectedMeshes')==proof.get('observedMeshes')==MESHES and proof.get('expectedNativeDraws')==proof.get('observedNativeDraws')==DRAWS and type(proof.get('sceneCalls')) is int and proof['sceneCalls']>=DRAWS and proof.get('preGlError')==proof.get('postGlError')==0 and proof.get('contextLost') is False and all(numeric(proof.get(k)) is not None and numeric(proof.get(k))>=0 for k in ('preMs','renderMs','postMs')) and numeric(proof.get('renderMs'))>0
 except (ValueError,TypeError,KeyError):return False
def pilot_absent(ds):
 return all(k not in ds for k in ('exactAtomicRosterPilotTiming','fastBuiltinBatchState','fastBuiltinBatchProof','fastBuiltinBatchFailureReason'))
def strict_app(ds):
 return native_exact(ds) and ds.get('qualityBuildStage')=='rendered' and ds.get('candidateProgramValidation')=='pass' and ds.get('requestedQualityKey')==ds.get('renderedQualityKey')=='viewing:fast:work' and ds.get('qualityFallback')!='baseline-program-stabilization'
def history(ds):
 return [h for h in json.loads(ds.get('candidateProgramAuditHistory','[]')) if h.get('key')=='viewing:fast:work' and h.get('stage')=='fast']
def bounded(ds):
 frames=numeric(ds.get('candidateProgramStabilizationFrameCount'));ms=numeric(ds.get('candidateProgramStabilizationMs'));stable=numeric(ds.get('candidateProgramStableFrameCount'));prepared=numeric(ds.get('candidatePreparedProgramCount'));rendered=numeric(ds.get('candidateRenderedProgramCount'))
 h=history(ds);last=h[-1] if h else {}
 return bool(strict_app(ds) and frames is not None and frames.is_integer() and 3<=frames<=6 and ms is not None and 0<=ms<=3000 and stable is not None and stable.is_integer() and 2<=stable<=frames-1 and prepared is not None and prepared.is_integer() and prepared>0 and prepared==rendered and ds.get('candidateProgramCountDelta')=='0' and last.get('outcome')=='pass' and last.get('valid') is True and last.get('delta')==0 and last.get('prepared')==last.get('rendered')==prepared)
# Host timestamps are observations, not app elapsed time. Each completed poll
# brackets when its dataset snapshot could have been read. Use conservative
# bounds; never substitute CDP delivery latency for a precise app timing.
clock0=time.monotonic()
hostms=lambda:round((time.monotonic()-clock0)*1000,3)
polls=[];events=[];switch_sent=None
pollfile=(out/'ordinary-polls.ndjson').open('x',encoding='utf-8')
eventfile=(out/'ordinary-events.ndjson').open('x',encoding='utf-8')
def capture_poll(sent,returned,ds):
 row={'sendMs':sent,'returnMs':returned,'dataset':ds}
 if len(polls)<128:
  polls.append(row);pollfile.write(json.dumps(row,ensure_ascii=False,separators=(',',':'))+'\n');pollfile.flush()
def timing_bounds():
 completed=next((x for x in polls if native_exact(x['dataset'])),None)
 if not completed or switch_sent is None:return {'completeObserved':False,'qualification':'unavailable'}
 first=completed['returnMs'];end_before=max([switch_sent]+[x['sendMs'] for x in polls if x['returnMs']<=first and not native_exact(x['dataset'])])
 result={'completeObserved':True,'switchToAllNativeReadyHostBoundMs':[max(0,end_before-switch_sent),max(0,first-switch_sent)],'scope':'host 3D switch send to first all-native exact snapshot; includes core, browser and observation overhead'}
 if False: # native batch is never expected in any D lane
  staged=next((x for x in polls if x['dataset'].get('fastBuiltinBatchState')=='staging'),None)
  if staged is None or staged['returnMs']>first:
   result['stageToAllReadyBoundMs']=[0,max(0,first-switch_sent)]
   result['stageObserved']=False
  else:
   prior=max([switch_sent]+[x['sendMs'] for x in polls if x['returnMs']<=staged['returnMs'] and x['dataset'].get('fastBuiltinBatchState') not in ('staging','committed')])
   result['stageToAllReadyBoundMs']=[max(0,end_before-staged['returnMs']),max(0,first-prior)]
   result['stageObserved']=True
  result['stageBoundScope']='atomic staging through all-native ready; conservative host polling interval, not app timing'
  result['experimental5sGoalProven']=result['stageToAllReadyBoundMs'][1]<=5000
  result['experimental5sGoalDisproven']=result['stageToAllReadyBoundMs'][0]>5000
 result['cdpAttributeReceiptTimes']=[e for e in events if e['attribute']=='data-fast-builtin-batch-state' and e['nodeId']==r.get('canvasDOMNodeId')]
 return result
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 c=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000)
 # Read-only DOM observation from document start captures transient writes even
 # before CDP registration. No application instrumentation, no GL calls.
 page.add_init_script("""(() => {
 const watched=['data-exact-atomic-roster-pilot-timing','data-fast-builtin-batch-state','data-fast-builtin-batch-proof','data-fast-builtin-batch-failure-reason'];
 const rows=[],push=(name,value)=>{if(rows.length<32)rows.push({name,value});};
 const inspect=n=>{if(n.nodeType!==1)return;for(const name of watched){if(n.hasAttribute(name))push(name,n.getAttribute(name));}for(const child of n.querySelectorAll(watched.map(a=>'['+a+']').join(',')))inspect(child);};
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes')push(m.attributeName,{old:m.oldValue,now:m.target.getAttribute(m.attributeName)});else for(const n of m.addedNodes)inspect(n);}}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:watched,attributeOldValue:true});
 Object.defineProperty(window,'__qaDefaultOffMutations',{value:rows});
 })()""")
 page.on('pageerror',lambda e:r['errors'].append(str(e)))
 page.on('console',lambda m:r['consoleErrors'].append(m.text) if m.type=='error' else None)
 cdp=c.new_cdp_session(page);cdp.on('Runtime.exceptionThrown',lambda e:r['cdpExceptions'].append(e));cdp.send('Runtime.enable')
 def attr(e):
  name=e.get('name')
  if name not in ('data-fast-builtin-batch-state','data-fast-builtin-batch-proof','data-fast-builtin-ready-count','data-fast-builtin-failed-count','data-exact-atomic-roster-pilot-timing'):return
  if len(events)<256:
   row={'hostReceiptMs':hostms(),'nodeId':e.get('nodeId'),'attribute':name,'value':e.get('value')}
   events.append(row);eventfile.write(json.dumps(row,ensure_ascii=False,separators=(',',':'))+'\n');eventfile.flush()
 cdp.on('DOM.attributeModified',attr);cdp.send('DOM.enable')
 def cap(name):
  f=out/(name+'.png');f.write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  return {'name':f.name,'sha256':sha(f)}
 def doc(name):
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=30000) as d:page.get_by_role('button',name='JSON プロジェクト保存',exact=False).click()
  f=out/name;d.value.save_as(str(f));return f,json.loads(f.read_text())
 try:
  print('ordinary lane',a.lane,flush=True)
  url='http://127.0.0.1:'+str(srv.server_address[1])+'/'+QUERY;page.goto(url);assert page.url==url
  page.get_by_role('tab',name='出力').click();menu=page.get_by_role('combobox',name='業態別設計サンプル')
  assert menu.locator('option').count()==25
  assert menu.locator('option[value="'+a.sample+'"]').count()==1
  menu.select_option(a.sample);page.get_by_role('button',name='選択中の業態サンプルを読み込む').click();page.get_by_role('button',name='読み込んで置き換える',exact=True).click()
  page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click();page.get_by_role('button',name='図面全体を表示').click()
  before,loaded=doc('loaded.json');r['loadedSha']=sha(before);r['authoredSourceExact']=authored_source_exact(loaded);r['loadedExactExceptTime']=expected is None or canonical(loaded)==canonical(expected);assert r['loadedExactExceptTime'] and r['authoredSourceExact']
  page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click()
  # Deliberately no fixture selection in ANY lane: exact isolated pilot requires no selection.
  canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]');assert canvas.count()==0
  view=page.locator('button[data-group-value="viewing"]');view.click();page.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'");assert canvas.count()==0
  r['viewFirstNoContext']=True
  root_node=cdp.send('DOM.getDocument',{'depth':0})['root']['nodeId']
  switch_sent=hostms()
  page.locator('button[data-group-value="three"]').click();canvas.wait_for();assert view.get_attribute('aria-pressed')=='true'
  try:r['canvasDOMNodeId']=cdp.send('DOM.querySelector',{'nodeId':root_node,'selector':'canvas[aria-label="店舗3Dプレビュー"]'})['nodeId']
  except Exception as e:r['domRegistrationError']=str(e)
  start=time.monotonic();prev=None;stable=0
  while time.monotonic()-start<40:
   page.wait_for_timeout(350);sent=hostms()
   try:ds=canvas.evaluate('(e)=>({...e.dataset})',timeout=25000)
   except Exception as e:r['locatorTimeoutOrFailure']=str(e);raise
   capture_poll(sent,hostms(),ds);r['dataset']=ds
   assert pilot_absent(ds),'unexpected pilot/batch dataset in default-off generation'
   if any(k in ds for k in ('candidateProgramAttribution','candidateProgramAttributionStatus','nativeDirectImportTrace','nativeDirectImportActive','coldShadowLightStateSync')):raise AssertionError('separate diagnostic or shadow sync unexpectedly active')
   timing_state=json.loads(ds.get('exactAtomicRosterPilotTiming','{}')).get('state')
   if ds.get('qualityBuildStage')=='rendered' and ds.get('candidateProgramValidation')=='degraded-baseline':
    r['earlyCoreHold']='existing strict core degraded-baseline; no further waiting for native qualification';break
   if ds.get('qualityBuildStage')=='failed' or ds.get('fastBuiltinBatchState')=='rolled-back' or timing_state=='failed':break
   k=(ds.get('qualityBuildStage'),ds.get('candidateProgramValidation'),ds.get('renderedQualityKey'),ds.get('fastBuiltinReadyCount'),ds.get('fastBuiltinRequestedCount'),ds.get('fastBuiltinProofWebglError'))
   stable=stable+1 if k==prev else 0;prev=k
   if stable>=2 and native_exact(ds) and pilot_absent(ds) and ds.get('qualityBuildStage')=='rendered' and ds.get('candidateProgramValidation')=='pass':break
  r['harnessWaitSeconds']=round(time.monotonic()-start,3);assert r['dataset'] is not None
  ds=r['dataset'];r['nativeExact']=native_exact(ds);r['pilotDatasetAbsent']=pilot_absent(ds);r['strictAppGatePass']=strict_app(ds)
  frames=numeric(ds.get('candidateProgramStabilizationFrameCount'));ms=numeric(ds.get('candidateProgramStabilizationMs'));stableframes=numeric(ds.get('candidateProgramStableFrameCount'))
  r['strictIndependentBoundedPass']=bounded(ds)
  h=history(ds);r['candidateProgramHistory']=h;r['firstSecondProgramAuditPresent']=len(h)>=2 and h[0].get('outcome')=='checkpoint' and sum(x.get('outcome')=='checkpoint' for x in h)==1
  r['secondFrameDelta']=h[1].get('delta') if r['firstSecondProgramAuditPresent'] else None
  r['secondFrameUnexpected']=h[1].get('unexpected') if r['firstSecondProgramAuditPresent'] else None
  r['secondFrameNoGrowth']=r['firstSecondProgramAuditPresent'] and r['secondFrameDelta']==0 and r['secondFrameUnexpected']==[]
  r['batchProof']=json.loads(ds.get('fastBuiltinBatchProof','{}'));r['batchState']=ds.get('fastBuiltinBatchState');r['nativeTimingBounds']=timing_bounds()
  r['viewportBounds']=canvas.bounding_box()
  r['canvasPixelSize']=canvas.evaluate('(e)=>({width:e.width,height:e.height,dpr:window.devicePixelRatio})')
  r['canvasOverlayBounds']=canvas.evaluate("""(e)=>{
    const panel=e.closest('.three-panel'); if(!panel) return null;
    return [...panel.children].filter(x=>!x.classList.contains('three-canvas')).flatMap(x=>{
      const b=x.getBoundingClientRect(),s=getComputedStyle(x);
      return b.width>0&&b.height>0&&s.display!=='none'&&s.visibility!=='hidden'?[{tag:x.tagName,role:x.getAttribute('role'),className:String(x.className),x:b.x,y:b.y,width:b.width,height:b.height}]:[];
    });
  }""")
  r['cameraEvidence']={k:v for k,v in ds.items() if k.startswith('camera') or k.startswith('selectionFocus') or k in ('drawCalls','renderedTriangles','renderedLines','shaderProgramCount','pixelRatio','requestedQualityKey','renderedQualityKey')}
  r['overview']=cap('ordinary-overview')
  r['pixelBytesExactLatestD1']=None if baseline is None else r['overview']['sha256']==baseline['overview']['sha256']
  if baseline is not None:
   ckeys=lambda d:{k:v for k,v in d.items() if k.startswith('camera') or k in ('pixelRatio','requestedQualityKey','renderedQualityKey','drawCalls','renderedTriangles','renderedLines')}
   r['cameraDrawAndViewportExactLatestD1']=ckeys(r['cameraEvidence'])==ckeys(baseline['cameraEvidence']) and r['canvasPixelSize']==baseline['canvasPixelSize'] and all(abs(r['viewportBounds'][k]-baseline['viewportBounds'][k])<=.01 for k in ('x','y','width','height'))
  else:r['cameraDrawAndViewportExactLatestD1']=None
  r['forbiddenMutationTrace']=page.evaluate('window.__qaDefaultOffMutations.slice()')
  after,_=doc('after.json');r['documentByteInvariant']=before.read_bytes()==after.read_bytes();r['sourceByteInvariant']=(baseline is None or sha(a.reference_receipt)==a.reference_receipt_sha and sha(baseline_png)==baseline['overview']['sha256']) and (reference is None or sha(reference)==a.reference_sha) and sha(manifest)==r['manifestSha'] and all(sha(source/name)==h for name,h in source_hashes.items()) and all(git_hash(source/name)==h for name,h in git_pins.items()) and all(sha(source/'src/assets/builtin'/pin[lod]['file'])==pin[lod]['sha256'] and (source/'src/assets/builtin'/pin[lod]['file']).stat().st_size==pin[lod]['bytes'] for pin in asset_pins.values() for lod in ('near','far'))
  assert r['documentByteInvariant'] and r['sourceByteInvariant']
  r['forbiddenMutationTrace']=page.evaluate('window.__qaDefaultOffMutations.slice()')
  r['captureCompleted']=True
 except Exception as e:
  r['errors'].append(str(e));r['exception']=traceback.format_exc()
  try:r['failureScreenshot']=cap('failure-observed')
  except Exception:pass
 finally:
  try:cdp.detach()
  except Exception:pass
  b.close();srv.shutdown();srv.server_close();pollfile.close();eventfile.close()
# Retain the last complete poll and actual partial observation even after timeout.
r['nativeTimingBounds']=timing_bounds()
r['pollCount']=len(polls);r['domEventCount']=len(events)
for name in ('ordinary-polls.ndjson','ordinary-events.ndjson'):r[name+'Sha256']=sha(out/name)
ds=r.get('dataset')or{}
r.setdefault('nativeExact',native_exact(ds))
r.setdefault('batchProof',json.loads(ds.get('fastBuiltinBatchProof','{}')))
r.setdefault('batchState',ds.get('fastBuiltinBatchState'))
r.setdefault('candidateProgramHistory',history(ds))
h=r['candidateProgramHistory']
r.setdefault('firstSecondProgramAuditPresent',len(h)>=2 and h[0].get('outcome')=='checkpoint' and sum(x.get('outcome')=='checkpoint' for x in h)==1)
r.setdefault('secondFrameDelta',h[1].get('delta') if r['firstSecondProgramAuditPresent'] else None)
r['strictAppGateObserved']=strict_app(ds);r['strictBoundedGateObserved']=bounded(ds)
r['unexpectedConsoleErrors']=r['consoleErrors']
r['pilotDatasetAbsent']=pilot_absent(ds)
r['allObservedPollsPilotAbsent']=bool(polls) and all(pilot_absent(p['dataset']) for p in polls)
r['forbiddenCdpEvents']=[e for e in events if e['attribute'] in ('data-fast-builtin-batch-state','data-fast-builtin-batch-proof','data-exact-atomic-roster-pilot-timing')]
r['defaultOffObserved']=r['pilotDatasetAbsent'] and r['allObservedPollsPilotAbsent'] and r.get('forbiddenMutationTrace')==[] and r['forbiddenCdpEvents']==[]
common=bool(r.get('captureCompleted') and not r['errors'] and not r['cdpExceptions'] and not r['unexpectedConsoleErrors'] and r.get('nativeExact') and isinstance(r.get('canvasOverlayBounds'),list) and r.get('viewportBounds') and r.get('canvasPixelSize') and r.get('sourceByteInvariant') and r.get('documentByteInvariant') and r.get('firstSecondProgramAuditPresent'))
qualified=bool(common and r['strictAppGatePass'] and r['strictIndependentBoundedPass'] and r.get('authoredSourceExact') and r['defaultOffObserved'] and (a.lane=='D1' or r.get('pixelBytesExactLatestD1') and r.get('cameraDrawAndViewportExactLatestD1')))
r['outcome']='DEFAULT_OFF_STRICT_PASS' if qualified else 'DEFAULT_OFF_HOLD'
r['scope']='uninstrumented rendering default-off; DOM observation only; no fault injection; software WebGL; no performance pilot timing or hardware certification'
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in r.items() if k not in ('dataset','consoleErrors','candidateProgramHistory','exception')},ensure_ascii=False),flush=True)
raise SystemExit(0 if qualified else 1)
