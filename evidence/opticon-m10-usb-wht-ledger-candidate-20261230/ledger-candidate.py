"""Non-mutating backlog proposal and registry diagnostics; no fixture preset additions."""
import hashlib,csv,json,io,re,zipfile
from pathlib import Path
D=Path(__file__).parent
R=Path('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work/candidate-private')
sha=lambda b:hashlib.sha256(b).hexdigest()
L=R/'assets/catalog/asset-ledger.csv';B=R/'assets/catalog/business-asset-backlog.csv';F=R/'src/data/fixtureAssets.ts';G=R/'src/data/fixtures.ts'
source={L:'000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369',B:'06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0',F:'e902d2b30a80d5d0a90e8f3e8108a624145e415d3226632cf4788597369a9dd2',G:'be77ee72241d3aaba22ccc40d2261f4df561efdf5c9c9e1a8d22a534e8779364'}
assert all(sha(p.read_bytes())==s for p,s in source.items())
l=list(csv.DictReader(L.open()));b=list(csv.DictReader(B.open()));assert len(l)==157 and len(b)==64
parent=next(x for x in b if x['backlog_id']=='BL-029');assert parent['model_status']=='pending_source'and parent['integration_status']=='not_integrated'
pattern=re.compile(r'opticon|オプトエレクトロニクス|m[-_ ]?10[-_ ]?(?:usb|wht)',re.I)
assert not any(pattern.search(r['preset_id']+' '+r['preset_model']+' '+r['preset_manufacturer'])for r in l)
assert not any(pattern.search(r['candidate_model']+' '+r['maker'])for r in b)
assert not pattern.search(F.read_text()) and not pattern.search(G.read_text())
assert all(r['backlog_id']!='BL-065'for r in b)
assert 'FIXTURE_ASSET_PRESETS: FixtureAssetPreset[]' in F.read_text()and 'export interface FixtureAssetPreset' in F.read_text()
r=json.loads((D/'materialize-receipt.json').read_text());z=D/'opticon-m10-usb-wht-reference.zip';assert sha(z.read_bytes())==r['sha256']and z.stat().st_size==r['bytes']
row={
 'backlog_id':'BL-065','priority':'P1','family':'卓上バーコード読取スキャナ（BL-029関連別SKU）','need_scenarios':'小売/カフェ（SHIORI、LOCAL MART、HIBIKI参考）','sample_quantity_range':'要設計 / 独立機器が必要な場合のみ','maker':'オプトエレクトロニクス','candidate_model':'M-10-USB-WHT','nominal_width_mm':'76','nominal_depth_mm':'70','nominal_height_mm':'139.5',
 'source_url':'https://www.opto.co.jp/products/on_in_counter_scanner/M-10.html',
 'source_scope_status':'メーカー現行日本公称76×70×139.5、2018日本資料M-10-USB-WHT white USB-HID・固定標準台、前傾60°/後傾15°、ケーブル2.1mは静止占有と別。旧海外72×70×139との混同なし。窓開口・ボタン等の細部寸法未確認、暗色窓/4グリルは静的proxy。',
 'model_status':'blender_candidate_visual_hold','related_existing_preset':'BL-029親未充足、BL-005カウンター参考のみ、WebSpeezaSL-S等の統合スキャン可能性と機能混同なし',
 'next_gate':'実独立OFF v1 raw3LOD Near436/Mid340/Far292 各5draw、実54ray、原寸・source三角一致0.001mm・外部資源なしPASS。480²32spp actual front-oblique、黒面/4グリル識別局所参考、白面平坦/trigger/支柱/影粒状の外観HOLD。実制作原本 archive manifest Git bba282b397b3d0fb6ddd4db93f9a7714dea665b3 SHA c0e2fd3fd57d201bf2b4b04afaa28897940110a67484845d578efea86c6b3379 (tar.xz content SHA、manifest SHAとは別)。Near SHA5b704202e331d1b434f3ab007e5d42752e513d428b141b63adb3be5c13de973a。SHIORI小天板D200と単純差130mmは幾何算術のみ、現物支持・配線・他機器共存・使用動作・必要性・光学・tilt実包絡・設置未確認。HIBIKI/LOCAL MART統合POS可能性、独立スキャナ必要数未確定。参照専用運搬ZIP raw+3LODのみ、private loader実機能未実装。次はexact scope lease/独立GLB hierarchy検証と私的閲覧gate。旧BL029行・原サンプルの要求・価格・正本配置保持、通常preset未登録、予算未加算。',
 'catalog_reference_price_ex_tax_yen':'','catalog_price_observed_jst':'','catalog_price_scope':'公式型番価格未確認、見積・価格計上なし',
 'candidate_archive':'evidence/opticon-m10-usb-wht-ledger-candidate-20261230/opticon-m10-usb-wht-reference.zip','candidate_sha256':r['sha256'],'integration_status':'raw_candidate_visual_hold_not_integrated'}
assert set(row)==set(parent)and row['catalog_reference_price_ex_tax_yen']==''and row['catalog_price_observed_jst']==''
# Candidate only; append preview in memory, prove 64 original row fields unchanged.
out=io.StringIO(newline='');w=csv.DictWriter(out,fieldnames=list(parent));w.writeheader();w.writerow(row);data=out.getvalue();assert list(csv.DictReader(io.StringIO(data)))==[row]
original=B.read_bytes();assert original.endswith(b'\n')
csv_line=data.splitlines(keepends=True)[1:];candidate=original+''.join(csv_line).encode('utf-8')
parsed=list(csv.DictReader(io.StringIO(candidate.decode('utf-8'))));assert len(parsed)==65 and parsed[:-1]==b and parsed[-1]==row and candidate[:len(original)]==original
assert all(sha(p.read_bytes())==s for p,s in source.items())
(D/'proposed-BL065-row.csv').write_bytes(data.encode('utf-8'))
receipt={'status':'PASS_LEDGER_APPEND_PREVIEW_ONLY_NO_REPOSITORY_MUTATION','conditionalProposedBacklogId':'BL-065','parentBacklog':'BL-029','candidateClass':'generated-but-unregistered','originalRegisteredLedgerRows':157,'originalBacklogRows':64,'appendPreviewRows':65,'originalRowsExact':True,'parentRowExact':True,'normalRegistryMatch':False,'sourceSHA256':{str(p.relative_to(R)):s for p,s in source.items()},'appendPreviewSHA256':sha(candidate),'proposedRowSHA256':sha(data.encode('utf-8')),'candidateArchiveSHA256':r['sha256'],'backlogIDRequiresRecheckBeforeActualAppend':True,'normalRegistration':False,'nativePlacement':None,'actualInstalledEnvelope':None,'requirementFulfillment':False,'budgetContribution':False,'opticalAdmission':False,'physicalSupport':False,'wholeVisual':'HOLD','appPrivateReferenceActual':False}
print(json.dumps(receipt,ensure_ascii=False,indent=2))
