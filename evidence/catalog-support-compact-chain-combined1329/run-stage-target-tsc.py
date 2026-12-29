"""Root-only exact Ghost V2 + ATELIER chain + compact support source composition.
Isolated source/target/TSC/static gates, no branch/public adoption."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,subprocess,shutil,stat
def load_exact(path,sha,tag):
 p=P(path);assert hashlib.sha256(p.read_bytes()).hexdigest()==sha
 spec=importlib.util.spec_from_file_location(tag,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
g=load_exact('/tmp/run-floor-point-ghost-precision1317-v2-resource-retry.py','627bd63e1dafecb87abbb25253bb6b98a40399f3123e11d1194b409190b47666','ghost_resource_prior')
c=load_exact('/tmp/run-catalog-support-compact1319-count-retry-v2.py','06fbefe9230005e7b6d0db991e15a642e117899c089d8703397f5216dd425165','compact_count_prior')
h=load_exact('/tmp/atelier-drawing-chain-1327-runners/stage-target-tsc.py','7456d0da5cb3829aabba72e024a949619aa1c0482d8db9160b12b921cea18d75','atelier_chain_prior')
m=g.m
A=h.B;OLD=c.B;B=P('/tmp/catalog-support-compact-chain-combined1329-private');PREFIX=P('/tmp/catalog-support-compact-chain-combined1329')
BASE=[1327,"ac2eb0d36dba155b2d612796e79b199d9b83db8b4c27e01385b40cebf4c5f3e7"];GHOSTBASE=[1317,"c70aba0eb49005fb1e50b2869d450c227c74355ac690c5c11bd5f24326faa6ce"];ISOLATED=[1319,"b265f62c0158a0f59a62e4a74444c1d992d7b79e61830f5ab69bcc5ea772d123"];CANDIDATE=[1329,"8f62b4be2e3e5e40dc2180107a4f025de0699c41cbe5016807dd4e5af6acc5af"]
DELTA=json.loads("{\"src/components/CatalogSupportPlacementDisclosure.test.tsx\":{\"old\":null,\"new\":{\"bytes\":4710,\"sha256\":\"8a5eb73ccbe4308aae60b39165cab0ae2a837b99e2332b4d5e442a87997ae98d\",\"git\":\"b79c8c54fcb9e23748e20682c3eea57aa630e455\",\"mode\":\"100644\"}},\"src/components/CatalogSupportPlacementDisclosure.tsx\":{\"old\":null,\"new\":{\"bytes\":2078,\"sha256\":\"40fa2cee21cd5f82ee20e9c850854732344f5b42cc20f89f814c813213adde20\",\"git\":\"530671922b63c5e0a856e6da699c35e856ee7b5f\",\"mode\":\"100644\"}},\"src/components/Inspector.tsx\":{\"old\":{\"bytes\":211667,\"sha256\":\"ed93c86b6a139ab9aad7d835876ad92a81d415b33ff128d75744de54cec51077\",\"git\":\"7d73c2edab64d9df453d1325128d90f6a0143c1d\",\"mode\":\"100644\"},\"new\":{\"bytes\":211420,\"sha256\":\"a73757377afb519fe50007105d407d9fa2acd80c09e6e41aaeacfe9966f94de3\",\"git\":\"d7629abdd6ac49be20e6209314c3dbf8ce232e82\",\"mode\":\"100644\"}},\"src/components/InspectorFloorPointPilot.tsx\":{\"old\":{\"bytes\":213213,\"sha256\":\"46dbd248ce32ed5ab816689f40d5acd5f34a5f78ff78a95a2992e4c815a668a3\",\"git\":\"5b350b65815216ffac99329f1943ae759889b85e\",\"mode\":\"100644\"},\"new\":{\"bytes\":212966,\"sha256\":\"629994f56d9b583865d5da2f4d5b4a6586d8746fc752bd2a4b9953b386f4b5dc\",\"git\":\"8ce0f1112a8fddb6824a30d5282407cf585c44f7\",\"mode\":\"100644\"}}}")
GHOST=json.loads("{\"src/AppFloorPointPilot.test.tsx\":{\"old\":{\"bytes\":8468,\"sha256\":\"073c074605aa964e4763908df8b531c36e3a5829c6fcbb1f22fb9c5757e75d32\",\"git\":\"b479fd9a96cfabd071233fc9218a82c5291f308d\",\"mode\":\"100644\"},\"new\":{\"bytes\":15557,\"sha256\":\"935ae45f4e507090155629675c8e91356a267ddff727993a83254ca172f9304b\",\"git\":\"b17a730d54436c69abacf391dbf136b017ff248c\",\"mode\":\"100644\"}},\"src/components/FloorPointPlacementPilotControls.tsx\":{\"old\":{\"bytes\":6633,\"sha256\":\"181e889fd0444933aa2dacb53f7aa153e29b244f7b006d9282fbd233b6906d7a\",\"git\":\"6294c99d0d3b2a78c98862c79adc70db9752d8ed\",\"mode\":\"100644\"},\"new\":{\"bytes\":8730,\"sha256\":\"41a7a9efc7ce2f56c5cb4a3b388bc2c70097cdb64f58f424e97ea7316055a371\",\"git\":\"d649bc902af3172ca9b137d5079f5987c5f0051d\",\"mode\":\"100644\"}}}")
CHAIN=json.loads("{\"src/lib/atelierDrawingReferenceChainV1.test.ts\":{\"old\":null,\"new\":{\"bytes\":12372,\"sha256\":\"bb1a34cd75985cb62cb9c670d8c3b819f1e513a77a1e102cbdba13e68c07a5ba\",\"git\":\"1c434a7c8d5a105369cbd81b9c9e371629829ce2\",\"mode\":\"100644\"}},\"src/lib/atelierDrawingReferenceChainV1.ts\":{\"old\":null,\"new\":{\"bytes\":8134,\"sha256\":\"6d6fd548208096f642e200da2a54d1df49ee47cd9968cd5f6b7aa88d60832dab\",\"git\":\"00d1af2580640fdc9347d2d9b6664e76f0bba70c\",\"mode\":\"100644\"}},\"src/lib/atelierJapaneseLabelReferenceV1.test.ts\":{\"old\":null,\"new\":{\"bytes\":4331,\"sha256\":\"a88feb299e8f48a775e58c7cea6a32651ddb11d37f531708091bda36e3009414\",\"git\":\"1d2c8909a4c167aa2cd22a72ec272c2641576cd3\",\"mode\":\"100644\"}},\"src/lib/atelierJapaneseLabelReferenceV1.ts\":{\"old\":null,\"new\":{\"bytes\":13654,\"sha256\":\"cdd259ac313a21d5e564963a7cab8cfa79fa18b97a5e10dcf59b6ebf3d1e5e09\",\"git\":\"dea89c1778c0a60339639c6caa9c497b4c1cc816\",\"mode\":\"100644\"}},\"src/lib/atelierP01NearbyTagReferenceV1.test.ts\":{\"old\":null,\"new\":{\"bytes\":3627,\"sha256\":\"271989eb311fc997f2153bb766529b0497e36c834bce6a291043321ec98da527\",\"git\":\"628698875f1d92447dee15d551e260c42e367b74\",\"mode\":\"100644\"}},\"src/lib/atelierP01NearbyTagReferenceV1.ts\":{\"old\":null,\"new\":{\"bytes\":6897,\"sha256\":\"675da33fd1b8ac3cd121a61d7602940d9d99cb2bcf6033292d60a78e863fdcc5\",\"git\":\"b9d9916d4092f7dbbec2011fd9a9de89812f6926\",\"mode\":\"100644\"}},\"src/lib/atelierSchedulePanelReferenceV2.test.ts\":{\"old\":null,\"new\":{\"bytes\":4507,\"sha256\":\"228be02ceb0d33a7633e55485392b43dd97c83d7c2af577b1e21a54fa2085189\",\"git\":\"2ee073b83427cf5427ca417614b04af789b0c043\",\"mode\":\"100644\"}},\"src/lib/atelierSchedulePanelReferenceV2.ts\":{\"old\":null,\"new\":{\"bytes\":8394,\"sha256\":\"4ea541760c65d381520868c020864b2950acba891fa36762fe96658896521abb\",\"git\":\"fbf67976e23c1f82b7f10178ead29ff04de45609\",\"mode\":\"100644\"}},\"src/lib/atelierZone7RailReferenceV1.test.ts\":{\"old\":null,\"new\":{\"bytes\":3253,\"sha256\":\"4fa7977635b54efc0f7496259c71d927e7542720c585dab4799b597cb2975f96\",\"git\":\"3d6aea69a0cdc257fdad05f25aa4c3ddb7843bc0\",\"mode\":\"100644\"}},\"src/lib/atelierZone7RailReferenceV1.ts\":{\"old\":null,\"new\":{\"bytes\":7826,\"sha256\":\"0ca2a0816249cf1d75a653a5b58dbddac9daf9f58f89b4c4856106aa77b4db9c\",\"git\":\"e6dce78989e76c9072b8e09491be0f199c1195b1\",\"mode\":\"100644\"}}}")
TARGET=["src/lib/floorPointPlacementIntentV1.test.ts","src/AppFloorPointPilot.test.tsx","src/lib/fixtureAutoPlacement.test.ts","src/components/FixturePlacementModeControls.test.tsx","src/components/InspectorBasicPlacementOrder.test.tsx","src/App.test.ts","src/lib/walkthroughPrivateFlagV4.test.ts","src/components/ExportPanelWalkthroughPackageV4.test.ts","src/lib/openingPairPrivateBuildTransformV1.test.ts","src/lib/openingPairPrivateZipV2.test.tsx","src/lib/assetStoreReadLifecycle.test.ts","src/lib/assetValidationImageBitmapLifecycle.test.ts","src/lib/planSvgRasterImageLifecycle.test.ts","src/lib/atelierSchedulePanelReferenceV2.test.ts","src/lib/atelierZone7RailReferenceV1.test.ts","src/lib/atelierP01NearbyTagReferenceV1.test.ts","src/lib/atelierJapaneseLabelReferenceV1.test.ts","src/lib/atelierDrawingReferenceChainV1.test.ts","src/components/CatalogSupportPlacementDisclosure.test.tsx","src/components/Inspector.test.tsx","src/components/ReadonlyPanels.test.tsx","src/lib/catalogSearch.test.ts","src/components/CatalogPresetIdentity.test.tsx"]
NATIVE=json.loads("[{\"path\":\"evidence/fictional-store-audit-20261227/ramen.floorplan.json\",\"bytes\":38226,\"sha256\":\"c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8\",\"git\":\"304435bc1926646317f9b20b6770f8506897cd1d\",\"projectId\":\"business-sample-fictional-ramen-yoru\",\"revision\":\"2026-12-27T09:45:08.151Z\",\"fixtures\":24},{\"path\":\"evidence/fictional-bakery-foodretail-20261227/food-retail.project.json\",\"bytes\":55795,\"sha256\":\"1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd\",\"git\":\"17b61029a56ad74f28dd3b4ba02adfa8dd1997da\",\"projectId\":\"fictional-mini-super-hibiki-20261227\",\"revision\":\"2026-12-27T09:00:00.000Z\",\"fixtures\":28},{\"path\":\"evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json\",\"bytes\":34530,\"sha256\":\"c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17\",\"git\":\"f1fc6a8950142d2610d3a70b67ead901777a2b1a\",\"projectId\":\"fiction-atelier\",\"revision\":\"2026-12-27T09:40:00.000Z\",\"fixtures\":13},{\"path\":\"evidence/fictional-retail-tenant-convenience-20261227/atelier-v2-concept.floorplan.json\",\"bytes\":34692,\"sha256\":\"ab0ebd126b8a934324a744fe73468aad8f6a770be768ec2bca74b33cc91245f0\",\"git\":\"b9aa07648b33138f6e3bc97bc3ee1556bd511ebf\",\"projectId\":\"fiction-atelier\",\"revision\":\"2026-12-27T09:40:00.000Z\",\"fixtures\":13},{\"path\":\"evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json\",\"bytes\":40326,\"sha256\":\"c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0\",\"git\":\"7b1c8d3293eaeb7df165bfa02e536e48fd083772\",\"projectId\":\"fiction-localmart\",\"revision\":\"2026-12-27T09:40:00.000Z\",\"fixtures\":21},{\"path\":\"evidence/fictional-store-audit-20261227/cafe.floorplan.json\",\"bytes\":44379,\"sha256\":\"e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7\",\"git\":\"08720fcc24e9f986c2f97dfe085a07c21daee7e1\",\"projectId\":\"business-sample-fictional-cafe-morning-light\",\"revision\":\"2026-12-27T09:45:08.024Z\",\"fixtures\":30},{\"path\":\"evidence/round14/fixtures/round14-34-zone.floorplan.json\",\"bytes\":10134,\"sha256\":\"b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501\",\"git\":\"de0a4c48c174d1309043331b0002affcf2c8a078\",\"projectId\":\"project_round14_34_zone\",\"revision\":\"2026-08-10T00:00:00.000Z\",\"fixtures\":0}]")
H=lambda b:hashlib.sha256(b).hexdigest()
sha,inv,exact,fp,assets,env,mem,cpu,fresh,write,counts=(getattr(m,k)for k in ['sha','inv','exact','fp','assets','env','mem','cpu','fresh','write','counts'])
FLAGS=h.FLAGS;env=h.env
GPROOF={'precheck':'246dca5475864c7e8643e93a83cf5d6981bd828485ec3255f3fa2b9872540a26','target':'3eeed945ba6fd9a575fc8c739b5dabcc30c6de7d120ad1990e9255b656b8d494','app-tsc':'c6099a352c02abf65f79f275a0060bb6413ea97b271b4d439a367d2b16d2f2df','node-tsc':'a6ec98ad13f40466c660d8fa5939bda76820d0710748fa3b62c7481a7fa2d219','static-build-gates':'b2002741a6dae0e9156fe6f599509ef2a25d6f186f0a0cd36877488e5f86fdf6'}
CPROOF={'precheck':'c1593ebf4f306e1f8ceb00b74447bb6c13dbd341a9ef78cb2391db699fa650ee','target':'e509ade4d57bfecc413a5e23c83b6f93bea50be746251d0100b1c5b1c0e4a82f','app-tsc':'48b636e1d84709b64c42f2106ad6c0ef399b674d7f27928be0afd52ad88aae00','node-tsc':'05cf7d98727d148f0326298daa29389fc5c98c1db28da7494914c1a0e3e10e68'}
CDEFAULT={'off-a0':'8e1ed34388a2bda661183ea977d7b2a5a53816b146693e74a09e26c8f462bddb','off-b':'be6ebc8f08fe62cba72c58704fd9c38b8e7de33af223ffff87e5de1a0fa3849c','off-a1':'68bf5aa8369ae81a59069cedd91f0892145d773695151b034e819ee60e177e43'}
HPROOF={'stage':'3444524aab71e9f7d3eaa263c0de1f5fc002ae623837834482ecdf94dbf66567','target':'a2dca643fe774406f87b892d131a2c55fad91c9100939ca3190785e5f65d6b03','app-tsc':'6e94c292d31696176cd65645bf978e496091ab7dc8aee144e16f65724a0c338f','node-tsc':'4cc151d80d4fbc22e487529c04b63067d35883db7aad3440daebf528485e08a3','build-default-off':'0d274538d8bf495019ac04846248fbf692fd213e156fc0affa793595f240901f','build-flag-on-unwired':'a0bb2698abf0e7193d509f4e208e46430e7eb0695c30d56d9cbc962eb591d52d'}
ISORAW=P('/tmp/catalog-support-compact1319-native-raw-v2-independent.json')
ISORAW_SHA='f73aa0c6ebc55c01b1f30b604bb79f3a5eef7da414a6378f77d8ee29987c7563'
ISORAW_ARCHIVE='a9860dc38f74f63bdefd199822de9bea7230c8c8'
def rec(n):return P(str(PREFIX)+'-'+n+'.json')
def log(n):return P(str(PREFIX)+'-'+n+'.log')
def checkblob(p,v):
 if v is None:assert not os.path.lexists(p);return
 assert p.is_file()and not p.is_symlink()and stat.S_IMODE(p.stat().st_mode)==0o644
 b=p.read_bytes();assert len(b)==v['bytes'] and H(b)==v['sha256'] and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==v['git']
def isolatedgate():
 g.stagegate();h.stagegate();c.stagegate()
 for n,want_sha in GPROOF.items():assert sha(P(str(g.PREFIX)+'-'+n+'.json'))==want_sha
 for n,want_sha in CPROOF.items():assert sha(P(str(c.PREFIX)+'-'+n+'.json'))==want_sha
 for n,hh in HPROOF.items():assert sha(P(str(h.PREFIX)+'-'+n+'.json'))==hh
 for k in ['target','app-tsc','node-tsc']:g.prior(k);h.prior(k);c.prior(k)
 assert h.prior('target')['expectedCounts']==[5,13]and h.prior('target')['exactCounts']
 for n,t in [('build-default-off','CHAIN_DORMANT_DEFAULT_OFF_STATIC_EXACT_ONLY'),('build-flag-on-unwired','CHAIN_FLAG_ON_UNWIRED_STATIC_EXACT_ONLY')]:
  r=json.loads(P(str(h.PREFIX)+'-'+n+'.json').read_bytes());assert r['terminal']==t and r['source']==BASE and r['actualExit']==0 and r['sourceExact']and r['all8ByteExact']and r['privateMarkersAbsent']
 assert g.prior('target')['expectedCounts']==[13,165] and g.prior('target')['exactCounts']
 assert c.prior('target')['expectedCounts']==[7,137] and c.prior('target')['exactCounts']
 full=P('/tmp/floor-point-ghost-precision1317-v2-direct-vitest-full-only.json')
 assert sha(full)=='218c45d4dc75f4a0a35610a994d7af32b7c8049108374544c202975a0e98fdb7'
 f=json.loads(full.read_bytes());assert f['terminal']=='GHOST_PRECISION_V2_DIRECT_VITEST_502_5059_PASS_ONLY'and f['source']==GHOSTBASE and f['expectedCounts']==[502,5059]and f['exactCounts'] and f['actualExit']==0 and f['sourceExact']and not f['packageNpmTest']
 assert sha(P('/tmp/floor-point-ghost-precision1317-v2-direct-vitest-full-only.log'))==f['logSHA']=='d1719c9c5d7301755cb3255c39416f2bb2ac1e83e13cf32dfc7443f3135104cc'
 old=P(str(c.PREFIX)+'-static-build-gates.json');r=json.loads(old.read_bytes())
 assert r['terminal']=='CATALOG_SUPPORT_COMPACT_1319_COUNT_RETRY_V2_DEFAULT_AND_FLOOR_ABA_STATIC_PASS_ONLY'and r['source']==ISOLATED and all(all(z.values())for z in r['gates'].values())
 for n,want_sha in r['receipts'].items():assert sha(P(str(c.PREFIX)+'-build-'+n+'.json'))==want_sha
 assert all(r['receipts'][n]==want_sha for n,want_sha in CDEFAULT.items())
 assert sha(old)=='c956c7c922382dfe35fdb5a4bcb074fd1cf2a972df8d321adcf3dd502fc89970'
 assert sha(ISORAW)==ISORAW_SHA
 raw=json.loads(ISORAW.read_bytes());assert raw['terminal']=='CATALOG_SUPPORT_RAW_V2_ISOLATED_ABA_RAW_PASS_ONLY'and raw['candidate']==ISOLATED and raw['directExactA0BA1'] and raw['actualRawFilesPerArm']==14 and raw['positiveSvgCases']==2 and raw['negativeExactHibikiNoSvg']
 for n,x in raw['receipts'].items():
  p=P('/tmp/catalog-support-compact1319-native-raw-v2-'+n)
  assert sha(p/'receipt.json')==x['receiptSHA256']and sha(P(str(p)+'.log'))==x['logSHA256']
 return sha(old)
def basegate():
 isolated=isolatedgate()
 a=inv(A,'src');old=inv(OLD,'src');assert [len(a),fp(a)]==BASE and [len(old),fp(old)]==ISOLATED
 assert not (set(DELTA)&set(GHOST) or set(DELTA)&set(CHAIN)or set(GHOST)&set(CHAIN))
 for k,v in DELTA.items():checkblob(A/k,v['old']);checkblob(OLD/k,v['new'])
 for k,v in GHOST.items():checkblob(A/k,v['new']);checkblob(OLD/k,v['old'])
 for k,v in CHAIN.items():checkblob(A/k,v['new']);checkblob(OLD/k,v['old'])
 return a,isolated
def srcgate():
 a,h=basegate();b=inv(B,'src');assert [len(b),fp(b)]==CANDIDATE
 assert {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}==set(DELTA)
 for k,v in DELTA.items():checkblob(B/k,v['new'])
 for k,v in GHOST.items():checkblob(B/k,v['new'])
 for k,v in CHAIN.items():checkblob(B/k,v['new'])
 for k in a:assert not os.path.samefile(A/k,B/k)
 aa,bb=inv(A,'scripts'),inv(B,'scripts');assert aa==bb and len(aa)==66 and fp(aa)=='d88254f59773fd1f2df403b0d1cb86d86003aded2f1edd61e21b9e1a80a853d4'
 assert not any(k.endswith('.actual.test.ts')for k in aa)
 aa,bb=assets(A),assets(B);assert aa==bb and len([v for v in aa.values()if v[0]!='dir'])==301
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert sha(A/k)==sha(B/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert (A/k).is_symlink()and (B/k).is_symlink()and os.readlink(A/k)==os.readlink(B/k)
 assert sha(B/'src/App.tsx')=='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601'and sha(B/'src/components/ExportPanel.tsx')=='19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd'
 return h
def stage(payload):
 _,h=basegate();fresh(B);fresh(rec('stage'));p=P(payload)
 for k,v in DELTA.items():checkblob(p/k,v['new'])
 mem();assert shutil.disk_usage('/tmp').free>=120*1024*1024
 shutil.copytree(A,B,symlinks=True)
 for k,v in DELTA.items():shutil.copy2(p/k,B/k)
 assert srcgate()==h
 write(rec('stage'),{'terminal':'CHAIN_COMPACT_COMBINED_1329_EXACT_STAGE_ONLY','base':BASE,'isolatedCompact':ISOLATED,'source':CANDIDATE,'isolatedCompactStaticReceiptSHA':h,'delta':DELTA,'ghostPreserved':GHOST,'chainPreserved':CHAIN,'isolatedCompactRawArchiveGit':ISORAW_ARCHIVE,'sourceExact':True,'adoption':False})
def stagegate():
 h=srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='CHAIN_COMPACT_COMBINED_1329_EXACT_STAGE_ONLY'and r['source']==CANDIDATE and r['sourceExact']and r['isolatedCompactStaticReceiptSHA']==h
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY'and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n));return r
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[23,304]
 elif n in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 else:raise ValueError(n)
 fresh(log(n));fresh(rec(n));cmd=['taskset','-c',cpu(),*cmd];mm=mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 if want:good=counts(log(n).read_text(),want);ok=ok and good;extra.update(expectedCounts=want,exactCounts=good)
 write(rec(n),{'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':sha(log(n)),'MemAvailableKiB':mm,**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def fullRoot():return P(str(PREFIX)+'-direct-full-private')
def fullgate():
 stagegate()
 for n in ['target','app-tsc','node-tsc']:prior(n)
 C=fullRoot();assert C.is_dir()and not C.is_symlink()
 for sub in ['src','scripts']:
  a,b=inv(B,sub),inv(C,sub);assert a==b
  for k in a:assert not os.path.samefile(B/k,C/k)
 assert assets(B)==assets(C)
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert sha(B/k)==sha(C/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert os.readlink(B/k)==os.readlink(C/k)
 for x in NATIVE:
  a,b,z=A/x['path'],B/x['path'],C/x['path'];r=a.read_bytes()
  assert a.is_file()and b.is_file()and z.is_file()and a.resolve()==b.resolve()==z.resolve()and r==b.read_bytes()==z.read_bytes()
  assert len(r)==x['bytes']and H(r)==x['sha256']and hashlib.sha1(b'blob '+str(len(r)).encode()+b'\0'+r).hexdigest()==x['git']
  d=json.loads(r);d=d.get('document',d);assert d['project']['id']==x['projectId']and d['updatedAt']==x['revision']and len(d['fixtures'])==x['fixtures']
 files=[p for r in [C/'src',C/'scripts']for p in r.rglob('*')if p.is_file()and re.search(r'\.(?:test|spec)\.(?:[cm]?[jt]sx?)$',p.name)]
 assert len(files)==508 and sum(p.is_relative_to(C/'src')for p in files)==505
def fullcopy():
 stagegate()
 for n in ['target','app-tsc','node-tsc']:prior(n)
 C=fullRoot();fresh(C);mem();assert shutil.disk_usage('/tmp').free>=120*1024*1024;shutil.copytree(B,C,symlinks=True);fullgate();print('EXACT_COMBINED_DIRECT_FULL_COPY_ONLY',flush=True)
def fullrun():
 fullgate();C=fullRoot();lp=log('direct-full');rp=rec('direct-full');fresh(lp);fresh(rp);audit=C/'floorplan-a3-audit.svg';fresh(audit)
 e=env();assert all(k not in e for k in ['BUSINESS_SAMPLE_OUT','BUSINESS_PILOT_OUT'])
 cmd=['taskset','-c',cpu(),'./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**'];mm=mem()
 with lp.open('xb')as f:r=subprocess.run(cmd,cwd=C,env=e,stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:fullgate();extra['sourceExact']=True
 except Exception as err:ok=False;extra.update(sourceExact=False,sourceError=str(err))
 got=counts(lp.read_text(),[508,5075]);ok=ok and got
 out={'path':str(audit),'bytes':audit.stat().st_size,'sha256':sha(audit)}if audit.is_file()and not audit.is_symlink()else None
 ok=ok and out is not None
 write(rp,{'terminal':'CHAIN_COMPACT_COMBINED_1329_DIRECT_VITEST_508_5075_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'argv':cmd,'actualExit':r.returncode,'expectedCounts':[508,5075],'exactCounts':got,'logSHA':sha(lp),'MemAvailableKiB':mm,'generatedA3AuditSvg':out,**extra,'packageNpmTest':False,'documentation610IndexesPass':False,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['base','stage','verify','target','app-tsc','node-tsc','full-copy','full-verify','full-direct']);p.add_argument('--payload');a=p.parse_args()
 if a.mode=='base':basegate();print('EXACT_CHAIN_COMPACT_ISOLATED_PRECHECK_ONLY',flush=True)
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('EXACT_COMBINED_SOURCE_STAGE_ONLY',flush=True)
 elif a.mode=='full-copy':fullcopy()
 elif a.mode=='full-verify':fullgate();print('EXACT_COMBINED_DIRECT_FULL_COPY_ONLY',flush=True)
 elif a.mode=='full-direct':fullrun()
 else:run(a.mode)
