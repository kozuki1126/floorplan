"""Conditional bookkeeping append for existing LGH nominal reference, no model or registry mutation."""
from pathlib import Path
import csv,json,hashlib,io,re
D=Path(__file__).parent;R=Path('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work/candidate-private')
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
old=(D/'branch-backlog.csv').read_bytes();assert len(old)==90158 and git(old)=='95dbe370f397c7d55d13f450fff1b07b09a387ef'and sha(old)=='fe73d911612afb0b340eed38a69ce71fff875c31be967ff1e229d06282b876f5'
b=list(csv.DictReader(io.StringIO(old.decode('utf-8'))));assert len(b)==66 and b[-1]['backlog_id']=='BL-066'
p=next(q for q in b if q['backlog_id']=='BL-026');assert p['candidate_model']=='SPF-120'and p['model_status']=='blender_candidate'
g=next(q for q in b if q['backlog_id']=='BL-052');assert g['candidate_model']=='GV-FR 200×200'
rx=re.compile(r'lgh[-_ ]?n?25rx4|lossnay|ロスナイ',re.I)
assert not any(rx.search(q['candidate_model'])or q['backlog_id']=='BL-067'for q in b)
reg=json.loads((D/'registry-head-proof.json').read_text())
for q in reg['rows']:assert git((R/q['path']).read_bytes())==q['oid']and sha((R/q['path']).read_bytes())==q['sha256']
l=list(csv.DictReader((R/'assets/catalog/asset-ledger.csv').open()));assert len(l)==157
assert not any(rx.search(q['preset_model']+' '+q['preset_id'])for q in l)
for pth in ('src/data/fixtureAssets.ts','src/data/fixtures.ts'):assert not rx.search((R/pth).read_text())
r=json.loads((D/'materialize-receipt.json').read_text());z=(D/'mitsubishi-lgh-n25rx4-reference.zip').read_bytes();assert sha(z)==r['sha256']and len(z)==r['bytes']
row={'backlog_id':'BL-067','priority':'P1','family':'一般室換気・天井埋込形全熱交換器（BL-026/052関連の別機能）','need_scenarios':'飲食客席／小売／テナント一般室換気（設計参考）','sample_quantity_range':'要設計／必要性・数・風量未確定','maker':'三菱電機','candidate_model':'LGH-N25RX4','nominal_width_mm':'908','nominal_depth_mm':'893.5','nominal_height_mm':'289','source_url':'https://www.mitsubishielectric.co.jp/ldg/wink/ssl/displayProduct.do?pid=324472','source_scope_status':'現メーカー exact LGH-N25RX4 100V、公式外形908×893.5×289。個別50Hz承認外形図ND122094 2023.02.13 p2、胴平面780×735、4口φ142/160、軸方向64、対ピッチ530、吊金具4・長穴13×20資料。D893.5相対基準未解決（735+115+43.5は明示した配置proxy）、port高174/絶対datum等推定。Z0局所基準、設置FL未確定。200V D型、旧型別。一般室換気で厨房グリス排気・給気フードとは別。','model_status':'blender_candidate_visual_hold','related_existing_preset':'BL-026 SPF-120厨房フード候補・BL-052 GV-FR吸込端末保持、室内AC等既存別機能、要求充足なし。',
'next_gate':'実独立 nominal-layout raw3LOD Near888/Mid632/Far376 各5draw、23×3=69独立BIN ray、0.001mm源三角形/外形・4象徴port・外部資源なしPASS。480²32spp実studio、RA/SA2口とservice cover局所視認、白灰平坦・継目/金具簡略・ノイズの全体visual HOLD。原actual manifest evidence/mitsubishi-lgh-n25rx4-layout-actual-20261230/actual-manifest.json Git ea4e1f600ad495de436aab4deae13dbf209665ce、原分割archive SHA11067fa36501133fdb75a2e997d1191389e91db90a32d16669368de2716880f0。Near SHA cbee829a4ccb185685b9ffbeabd82ca56f2e1cdbc925aa05854268ab239e0982。EA/OA/RA/SA象徴4口、開口は筐体で止まり実風路なし。吊金具はproxy、長穴なし。本体・ダクト・点検口/保守600+資料は静止proxyと別、天井懐・施工位置・支持・機種選定/流量・電気・接続・断熱・保守未確認。8既存native exact familyなし、必要性や台数は未確定、厨房排気を自動充足しない。参照用raw+3LOD運搬ZIPのみ、private viewer未実装、通常preset/配置/予算未反映。次は実天井設備計画・非接続参考区分と独立source lease、正式工事条件別。',
'catalog_reference_price_ex_tax_yen':'','catalog_price_observed_jst':'','catalog_price_scope':'今回価格計上なし・機種選定/数量/正式見積未確定','candidate_archive':'evidence/mitsubishi-lgh-n25rx4-ledger-candidate-20261230/mitsubishi-lgh-n25rx4-reference.zip','candidate_sha256':r['sha256'],'integration_status':'raw_candidate_visual_hold_not_integrated'}
assert set(row)==set(p)
o=io.StringIO(newline='');w=csv.DictWriter(o,fieldnames=list(p));w.writeheader();w.writerow(row);data=o.getvalue().encode('utf-8');assert list(csv.DictReader(io.StringIO(data.decode())))==[row]
new=old+data.split(b'\n',1)[1];n=list(csv.DictReader(io.StringIO(new.decode('utf-8'))));assert len(n)==67 and n[:-1]==b and n[-1]==row and new[:len(old)]==old
(D/'proposed-BL067-row.csv').write_bytes(data);(D/'business-asset-backlog.appended-preview.csv').write_bytes(new)
print(json.dumps({'status':'PASS_EXISTING_LGH_BACKLOG_APPEND_PREVIEW_ONLY','conditionalProposedBacklogID':'BL-067','priorBranchHead':reg['ref'],'oldBacklogGitBlob':git(old),'oldBacklogSHA':sha(old),'oldBacklogBytes':len(old),'newBacklogGitBlob':git(new),'newBacklogSHA':sha(new),'newBacklogBytes':len(new),'oldRows':66,'newRows':67,'oldExactBytePrefix':True,'BL026BL052BL065BL066Preserved':True,'oldAllRowsPathsAndPricesExact':True,'registryLedgerRows':157,'normalRegistryLGHAbsent':True,'sourceArchiveExisting':r['sourceArchive'],'transportSHA':r['sha256'],'priceFieldsBlank':True,'nominalDepthDatumUnresolved':True,'functionalAirflow':False,'kitchenHoodReplacement':False,'quantity':None,'newGeneration':False,'nativeAdmission':False,'actualPlacement':None,'actualFit':None,'physicalSupport':False,'wholeVisual':'HOLD'},ensure_ascii=False,indent=2))
