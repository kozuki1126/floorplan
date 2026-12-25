"""Disposable negative rollback/cancel/stale runner. Never normal performance proof."""
import argparse,hashlib,json,threading,http.server,socketserver,functools,time,base64,math,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--lane',required=True,choices=['R1','R2','R3','R4']);p.add_argument('--sample',required=True,choices=['bakery-nkb120-display-trial']);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--reference',type=Path);p.add_argument('--reference-sha');p.add_argument('--output',type=Path,required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
dist=a.dist.resolve();out=a.output.resolve();source=a.source_root.resolve();reference=a.reference.resolve() if a.reference else None
assert sha(dist/'index.html')==a.expected_build
SPECS={
 'bakery':('assets/samples/business-samples-linked.json','f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15',8,254016,3460,3456,48,46),
 'bakery-workline-width-variants':('assets/samples/bakery-workline-width-variants.json','8339055906a3c5d183a9b6918c76276e314613d0b9685c64c87cdf13b46c16c2',10,281120,4060,4056,55,53),
 'bakery-nkb120-display-trial':('assets/samples/bakery-nkb120-display-trial.json','a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b',11,336412,4748,4744,64,62)}
source_hashes={'src/components/ThreePreview.tsx':'23b46df021d0f74b98115a0e63b9b10180cc1069ece4f32b175ea674dcf712f5','src/lib/exactAtomicRosterPilot.ts':'17b1a06e020f735ed02673fa9564bcfd7291518f83b9a219b365c26fa9647aa7','src/lib/atomicRosterExperiment.ts':'83d6522fd6133bce14443cd38fbc065a78cff2f2b79be80728821c5cb68d9279'}
def git_hash(f):
 b=f.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
git_pins={'src/lib/atomicNativePreview.ts':'9325aa14b054c4df33c4ca508d72d4ccf8534877','src/lib/verifiedImportRegistry.ts':'6abf5e4edfbac837f8071ae4c49a299c526ac9db','src/lib/businessSampleLibrary.ts':'aa9cf362d69f446cf0f9b5a87d9c60202956a536','src/data/fixtureAssets.ts':'c80f640e6c1a31a0520ed865fa29aa57f4716fd6','src/components/Inspector.tsx':'b02ff9c5deb0b54d5cd2ad78641e1dc330a0be84'}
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
assert reference is not None and a.reference_sha=='4516dfcd68b5c8755ad24ba1551ad23632b668d0ad83a5ab4bd5545598ff5223'
if reference is not None:assert sha(reference)==a.reference_sha
expected=json.loads(reference.read_text()) if reference is not None else None
MODE='atomic'
CASE={'R1':'prepare-fail','R2':'post-proof-fail','R3':'stale-camera','R4':'cancel-plan'}[a.lane]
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
r={'lane':a.lane,'sample':a.sample,'mode':'intentional isolated fault injection '+CASE+', not timing qualification','negativeCase':CASE,'experimentMode':MODE,'build':a.expected_build,'referenceSha':a.reference_sha,'manifestSha':sha(manifest),'manifestOriginVersion':source_version(sample),'sourceAssetPins':asset_pins,'sourceHashes':source_hashes,'baseGitPins':git_pins,'expectedNative':{'roots':N,'bytes':BYTES,'renderTriangles':RENDER_TRI,'sourceTriangles':SOURCE_TRI,'draws':DRAWS,'meshes':MESHES,'transparentMeshes':2},'errors':[],'consoleErrors':[],'cdpExceptions':[],'dataset':None,'strictAppGatePass':False,'strictIndependentBoundedPass':False,'scope':'runtime SWIFTSHADER only; separate Near GLB audit not executed; no installation, support or hardware certification'}
def canonical(d):
 # Only the established top-level save timestamp can differ from independent
 # input exported earlier. All model/project/asset/planning/view fields must match.
 return {k:v for k,v in d.items() if k!='updatedAt'}
def numeric(v):
 try:return float(v) if math.isfinite(float(v)) else None
 except (ValueError,TypeError):return None
def strict_core(ds):
 # Same ordinary strict gate, except native readiness is intentionally rejected.
 frames=numeric(ds.get('candidateProgramStabilizationFrameCount'));ms=numeric(ds.get('candidateProgramStabilizationMs'));stable=numeric(ds.get('candidateProgramStableFrameCount'));prepared=numeric(ds.get('candidatePreparedProgramCount'));rendered=numeric(ds.get('candidateRenderedProgramCount'))
 h=[z for z in json.loads(ds.get('candidateProgramAuditHistory','[]')) if z.get('key')=='viewing:fast:work' and z.get('stage')=='fast'];last=h[-1] if h else {}
 return bool(ds.get('webglRendererClass')=='software' and ds.get('qualityBuildStage')=='rendered' and ds.get('candidateProgramValidation')=='pass' and ds.get('requestedQualityKey')==ds.get('renderedQualityKey')=='viewing:fast:work' and ds.get('qualityFallback')!='baseline-program-stabilization' and frames is not None and frames.is_integer() and 3<=frames<=6 and ms is not None and 0<=ms<=3000 and stable is not None and stable.is_integer() and 2<=stable<=frames-1 and prepared is not None and prepared.is_integer() and prepared>0 and prepared==rendered and ds.get('candidateProgramCountDelta')=='0' and last.get('outcome')=='pass' and last.get('valid') is True and last.get('delta')==0 and last.get('prepared')==last.get('rendered')==prepared)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
def audit_trace(trace,ds):
 assert isinstance(trace,list) and 0<len(trace)<64
 def one(name):
  rows=[z for z in trace if z['event']==name];assert len(rows)==1,(name,len(rows));return rows[0]
 events=[z['event'] for z in trace];r['traceEventOrder']=events
 start=one('start');assert start['valid'] is True and strict_core(start['coreDataset'])
 r['strictCoreBeforeInjection']=True
 ids=start['ids'];assert len(ids)==len(set(ids))==N and set(ids)=={'fixture-'+a.sample+'-'+f['key'] for f in sample['fixtures']}
 ini=start['snapshot'];assert ini['currentRoot'] is True and ini['cancelled'] is False and ini['imported']==ini['published']==[]
 assert {row['id'] for row in ini['proxy']}==set(ids) and all(row.get('hidden') is False and type(row['visible']) is bool for row in ini['proxy'])
 assert all(len(row['matrix'])==16 and all(math.isfinite(v) for v in row['matrix']) for row in ini['proxy'])
 # Viewing deliberately hides ONE shared front-direction editing cue, not the
 # actual fixture bodies. Independently prove its exact 11 source matrices
 # from updateFastFixtureBatchMesh and one exact visible body per fixture.
 # All initial/rollback matrices and visibility flags still compare exactly.
 hidden=[row for row in ini['proxy'] if row['visible'] is False]
 assert len(hidden)==N and {row['id'] for row in hidden}==set(ids) and len({row['uuid'] for row in hidden})==1 and {row['index'] for row in hidden}==set(range(N))
 visible=[row for row in ini['proxy'] if row['visible'] is True]
 assert not ({row['uuid'] for row in hidden}&{row['uuid'] for row in visible})
 src={f'fixture-{a.sample}-{f["key"]}':f for f in sample['fixtures']}
 max_cue=0;max_body=0
 for fid in ids:
  f=src[fid];w,d,h=[v/1000 for v in f['nominalMm']]
  x0=f['xMm']/1000+w/2-sample['footprintMm'][0]/2000;z0=f['yMm']/1000+d/2-sample['footprintMm'][1]/2000
  theta=-math.radians(f['rotationDeg']);co=math.cos(theta);si=math.sin(theta)
  def matrix(sx,sy,sz,x,y,z):
   return [co*sx,0,-si*sx,0,0,sy,0,0,si*sz,0,co*sz,0,x,y,z,1]
  def error(row,expected):return max(abs(x-y) for x,y in zip(row['matrix'],expected))
  marker_w=max(.12,min(.42,w*.3));marker_d=max(.08,min(.22,d*.18));offset=-d/2+marker_d*.44
  cue=next(row for row in hidden if row['id']==fid)
  cue_error=error(cue,matrix(marker_w,1,marker_d,x0+si*offset,h+.014,z0+co*offset))
  body_errors=[error(row,matrix(w,h,d,x0,h/2,z0)) for row in visible if row['id']==fid]
  assert cue_error<=1e-6 and body_errors and min(body_errors)<=1e-6,(fid,cue_error,body_errors)
  max_cue=max(max_cue,cue_error);max_body=max(max_body,min(body_errors))
 r['initialProxySourceProof']={'frontEditingCueRows':len(hidden),'frontEditingCueOneSharedBatch':True,'allVisibleBodyCount':N,'maxCueMatrixErrorM':max_cue,'maxBodyMatrixErrorM':max_body,'matrixToleranceM':1e-6,'sourceDerivedOnly':True}
 assert not any(e in events for e in ('publish-before','publish-after','wait-timeout'))
 roll=one('rollback-enter');end=one('rollback-exit');result=one('results');assert end['stagedDetached'] is True and result['statuses']==['rejected']*N
 assert events.index('start')<events.index('rollback-enter')<events.index('rollback-exit')<events.index('results')
 prepared=[z['id'] for z in trace if z['event']=='prepare-result' and z['prepared']]
 disposed=[z['id'] for z in trace if z['event']=='disposed' and z['parentNull']]
 assert prepared==roll['ids']==disposed and len(disposed)==len(set(disposed)) and len([z for z in trace if z['event']=='disposed'])==len(disposed)
 assert end['snapshot']['rootUuid']==ini['rootUuid'] and end['snapshot']['imported']==end['snapshot']['published']==[]
 same=end['snapshot']['currentRoot'] and not end['snapshot']['cancelled'];r['sameRootRollback']=same;r['disposedIds']=disposed
 if same:
  assert end['snapshot']['authoredChildren']==ini['authoredChildren'] and end['snapshot']['proxy']==ini['proxy'],'real proxy matrices/visibility or authored child identities differ'
  r['proxyRestorationExact']=True
 else:r['proxyRestorationExact']=None # detached old scene not required to restore proxies
 if CASE=='prepare-fail':
  assert same and len(prepared)==1 and one('inject-prepare')['ordinal']==2 and 'commit-enter' not in events and roll['touched']==[] and roll['drawStarted'] is False and all('QA_NEGATIVE_PREPARE_2' in reason for reason in result['reasons'])
  assert 'rollback-redraw-enter' not in events
 elif CASE=='post-proof-fail':
  assert same and prepared==ids and one('commit-enter')['ids']==ids and one('hooks-restored')['count']==MESHES and one('hooks-restored')['exact'] is True and one('inject-post-proof')
  proof=one('inject-post-proof')['proof']
  assert proof['roots']==N and proof['expectedMeshes']==proof['observedMeshes']==MESHES and proof['expectedNativeDraws']==proof['observedNativeDraws']==DRAWS and proof['sceneCalls']>=DRAWS and proof['preGlError']==proof['postGlError']==0 and proof['contextLost'] is False and proof['renderMs']>0
  assert roll['touched']==ids and roll['drawStarted'] is True and all('QA_NEGATIVE_POST_PROOF' in reason for reason in result['reasons'])
  assert one('rollback-redraw-enter') and one('rollback-redraw-returned')
  r['actualOriginalLiveProofBeforeInjectedException']=proof
 elif CASE=='stale-camera':
  assert same,'public camera changed model root; cancellation cannot qualify same-root stale'
  wait=one('waiting-public-action');released=one('released');assert wait['ordinal']==2 and wait['cameraPreset']=='iso' and released['cameraPreset']=='top' and not released['valid'] and not released['cancelled'] and released['currentRoot']
  assert 'commit-enter' not in events and roll['touched']==[] and not roll['drawStarted'] and len(prepared) in (1,2) and all('stale' in reason.lower() for reason in result['reasons'])
 elif CASE=='cancel-plan':
  wait=one('waiting-public-action');released=one('released');assert wait['ordinal']==2 and released['cancelled'] and not released['valid'] and not same and r.get('planVisibleAfterCancel') is True
  assert 'commit-enter' not in events and roll['touched']==[] and not roll['drawStarted'] and len(prepared) in (1,2) and all('stale' in reason.lower() for reason in result['reasons'])
  assert not ds,'cancelled original canvas must have unmounted'
 if same:
  assert ds.get('fastBuiltinBatchState')=='rolled-back' and ds.get('fastBuiltinReadyCount')=='0' and ds.get('fastBuiltinFailedCount')==str(N) and 'fastBuiltinVariant' not in ds
  timing=json.loads(ds.get('exactAtomicRosterPilotTiming','{}'))
  assert timing.get('mode')=='atomic' and timing.get('state')=='failed' and not any(k in timing for k in ('elapsedMs','startedAtMs','finishedAtMs'))
  r['failedTimingReceipt']=timing
 return True
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'],headless=True)
 c=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000)
 page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('console',lambda m:r['consoleErrors'].append(m.text) if m.type=='error' else None)
 cdp=c.new_cdp_session(page);cdp.on('Runtime.exceptionThrown',lambda e:r['cdpExceptions'].append(e));cdp.send('Runtime.enable')
 def cap(name):
  f=out/(name+'.png');f.write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));return {'name':f.name,'sha256':sha(f)}
 def doc(name):
  page.get_by_role('tab',name='出力').click()
  with page.expect_download(timeout=30000) as d:page.get_by_role('button',name='JSON プロジェクト保存',exact=False).click()
  f=out/name;d.value.save_as(str(f));return f,json.loads(f.read_text())
 def get_trace():return page.evaluate('window.__qaAtomicNegative?.trace??[]')
 def release():return page.evaluate('(()=>{const q=window.__qaAtomicNegative;if(typeof q?.release==="function"){q.release();return true;}return false;})()')
 canvas=page.locator('canvas[aria-label="店舗3Dプレビュー"]')
 try:
  url='http://127.0.0.1:'+str(srv.server_address[1])+'/?exactAtomicRosterPilot=atomic&qaAtomicNegative='+CASE;page.goto(url);assert page.url==url
  page.get_by_role('tab',name='出力').click();menu=page.get_by_role('combobox',name='業態別設計サンプル');assert menu.locator('option').count()==25
  menu.select_option(a.sample);page.get_by_role('button',name='選択中の業態サンプルを読み込む').click();page.get_by_role('button',name='読み込んで置き換える',exact=True).click()
  page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click();page.get_by_role('button',name='図面全体を表示').click()
  before,loaded=doc('loaded.json');r['loadedSha']=sha(before);assert authored_source_exact(loaded) and canonical(loaded)==canonical(expected)
  page.get_by_role('tab',name='編集').click();page.locator('button[data-group-value="plan"]').click();assert canvas.count()==0
  view=page.locator('button[data-group-value="viewing"]');view.click();page.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'");assert canvas.count()==0
  page.locator('button[data-group-value="three"]').click();canvas.wait_for()
  if CASE in ('stale-camera','cancel-plan'):
   page.wait_for_function("window.__qaAtomicNegative?.trace.some(e=>e.event==='waiting-public-action')",timeout=20000)
   r['beforePublicActionImage']=cap('before-public-action')
   if CASE=='stale-camera':
    page.get_by_role('button',name='上面表示',exact=True).click();page.wait_for_function("document.querySelector('button[aria-label=上面表示]')?.getAttribute('aria-pressed')==='true'")
   else:
    page.locator('button[data-group-value="plan"]').click();canvas.wait_for(state='detached')
    r['planVisibleAfterCancel']=page.locator('button[data-group-value="plan"]').get_attribute('aria-pressed')=='true' and canvas.count()==0
   assert release(),'old transaction release missing'
  page.wait_for_function("window.__qaAtomicNegative?.trace.some(e=>e.event==='results')",timeout=30000)
  if CASE!='cancel-plan':
   page.wait_for_function("""(() => {const d=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]')?.dataset;return d?.fastBuiltinBatchState==='rolled-back'&&d.fastBuiltinFailedCount==='11'&&JSON.parse(d.exactAtomicRosterPilotTiming??'{}').state==='failed';})()""",timeout=10000)
  trace=get_trace();ds=canvas.evaluate('(e)=>({...e.dataset})') if canvas.count()==1 else {}
  r['trace']=trace;r['dataset']=ds;r['observedImage']=cap('negative-result');r['traceAuditPass']=audit_trace(trace,ds)
  after,_=doc('after.json');r['documentByteInvariant']=before.read_bytes()==after.read_bytes();assert r['documentByteInvariant']
  r['sourceByteInvariant']=sha(manifest)==r['manifestSha'] and all(sha(source/name)==h for name,h in source_hashes.items()) and all(git_hash(source/name)==h for name,h in git_pins.items()) and all(sha(source/'src/assets/builtin'/pin[lod]['file'])==pin[lod]['sha256'] for pin in asset_pins.values() for lod in ('near','far'));assert r['sourceByteInvariant']
  r['captureCompleted']=True
 except Exception as e:
  r['errors'].append(str(e));r['exception']=traceback.format_exc()
  try:r['trace']=get_trace();r['dataset']=canvas.evaluate('(e)=>({...e.dataset})') if canvas.count()==1 else {};r['failureScreenshot']=cap('failure-observed')
  except Exception:pass
 finally:
  try:release()
  except Exception:pass
  try:cdp.detach()
  except Exception:pass
  b.close();srv.shutdown();srv.server_close()
# Intentional errors caught by the actual transaction should not escape JS.
qualified=bool(r.get('captureCompleted') and r.get('traceAuditPass') and r.get('documentByteInvariant') and r.get('sourceByteInvariant') and not r['errors'] and not r['consoleErrors'] and not r['cdpExceptions'])
r['outcome']='EXPECTED_TRANSACTION_REJECTION_PROVEN' if qualified else 'NEGATIVE_LIFECYCLE_HOLD'
r['scope']='disposable intentional failure only; not ordinary native performance or hardware certification'
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(r['outcome'],r.get('traceEventOrder'),r['errors'],flush=True)
raise SystemExit(0 if qualified else 1)
