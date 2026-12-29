"""Conditional appendix for an existing actual candidate; no source/registry edits."""
from pathlib import Path
import csv,json,hashlib,io,re
D=Path(__file__).parent;R=Path('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work/candidate-private')
sha=lambda b:hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
old=(D/'branch-backlog.csv').read_bytes();assert len(old)==87883 and git(old)=='0a94eacb3432379e2bdea57e138d49d84a474011' and sha(old)=='686ca35e46b6a75904e442d55f4010ce561d4e205610f13c00540fe65f969a26'
b=list(csv.DictReader(io.StringIO(old.decode('utf-8'))));assert len(b)==65 and b[-1]['backlog_id']=='BL-065'
p=next(q for q in b if q['backlog_id']=='BL-051');assert p['candidate_model']=='MBK-4'and p['model_status']=='integrated_development'and [p[k]for k in ('nominal_width_mm','nominal_depth_mm','nominal_height_mm')]==['770','645','850']
assert not any(q['candidate_model']=='MBK-4M' or q['backlog_id']=='BL-066'for q in b)
L=R/'assets/catalog/asset-ledger.csv';F=R/'src/data/fixtureAssets.ts';G=R/'src/data/fixtures.ts'
registry=json.loads((D/'registry-head-proof.json').read_text())
for q in registry['rows']:assert git((R/q['path']).read_bytes())==q['oid']and sha((R/q['path']).read_bytes())==q['sha256']
l=list(csv.DictReader(L.open()));assert len(l)==157
assert not any(q['preset_model']=='MBK-4M'for q in l)
rx=re.compile(r'(?<![\w-])MBK-4M(?![\w-])',re.I)
assert not rx.search(F.read_text()) and not rx.search(G.read_text())
m=Path('/tmp/mugi-flow/current30.floorplan.json').read_bytes();assert sha(m)=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
f=json.loads(m)['fixtures'];assert len(f)==30
models=[q.get('model')for q in f];assert models.count('MBKH-4E')==1 and models.count('MBRC-620')==2 and models.count('MBCO-4ME')==models.count('MBK-4M')==0
r=json.loads((D/'materialize-receipt.json').read_text());z=(D/'maruzen-mbk-4m-04184-reference.zip').read_bytes();assert sha(z)==r['sha256']and len(z)==r['bytes']
row={'backlog_id':'BL-066','priority':'P0','family':'Mシリーズ専用架台・高型（BL-024/BL-051関連別SKU）','need_scenarios':'ベーカリー／MUGIの独立MBCO-4ME参考案','sample_quantity_range':'要設計 / 4ME案採用時の別条件','maker':'マルゼン','candidate_model':'MBK-4M','nominal_width_mm':'700','nominal_depth_mm':'700','nominal_height_mm':'850','source_url':'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=30','source_scope_status':'現2026年7月カタログp29適用MBCO-4ME(L)。メーカー旧承認図04184/2007.2 W700 D700 H850、天板40・胴660・脚150、脚芯596×582、7段85ピッチ、SUS430/304。天板収納400×300 14枚又は400×600/390×540 7枚は資料値。重量55kgは荷重定格でない。MBK-4（770×645）、MBK-5M（D800）、MBK-S4M（H500/3段）別SKU。','model_status':'blender_candidate_visual_hold','related_existing_preset':'BL-051 MBK-4既登録を保持、BL-024旧4E要求未充足。MBCO-4ME別案のみ、MBKH-4E/MBRC-620既存と自動代替なし。',
'next_gate':'既存V2 actual raw3LOD Near1508/Mid932/Far740 各5draw、各13検証項目・原寸・7段rail/4脚PASS。実studio正面俯瞰・前斜め2カメラ参考、V1カメラHOLDと全体金属細部visual HOLD保持。既存raw manifest evidence/maruzen-mbk-4m-04184-reference-20261229/manifest.json Git750014db2542cf81ffeb6cd96a0f9026a20f0bbd、原分割archive SHA a65fc37c472188cd819581101079b3ce3abb9026f3f1b37719e2d12235969203。studio Git75444e0ea96c45aa6ab96b10f80ee04edc46da23。Near SHA0cfdb205b35909e1b358dc2742d899ecae876f5f9d580330b152c2569267b3f1。4ME単体H580（脚50+胴530）+4M H850=1430対メーカー組合せ700×700×1380（−50）。脚取外し等推定不可、実幾何の単純低下は1mm重複負例、原ペア監査Git66c7f74bf9db122db0d2a68070393825c61d0938。上部排気+120、前突出+75、開扉前540別。支持荷重・取付/脚基準・固定・熱/給排気/給排水・動線・施工未認証。現MUGI30の既存MBKH-4E/MBRC-620保持、4ME/4Mとも0配置。原4E/5E要求/価格/数量非対象exact。参照運搬ZIP raw+3LODのみ、通常preset未登録・private viewer未実装。次は配線/取付条件資料と仮参考選択、正式support gate別。',
'catalog_reference_price_ex_tax_yen':'','catalog_price_observed_jst':'','catalog_price_scope':'今回価格計上なし、正式見積・施工費未確認、元BL051価格保持','candidate_archive':'evidence/maruzen-mbk-4m-04184-ledger-candidate-20261230/maruzen-mbk-4m-04184-reference.zip','candidate_sha256':r['sha256'],'integration_status':'raw_candidate_visual_hold_not_integrated'}
assert set(row)==set(p)
o=io.StringIO(newline='');w=csv.DictWriter(o,fieldnames=list(p));w.writeheader();w.writerow(row);data=o.getvalue().encode('utf-8');assert list(csv.DictReader(io.StringIO(data.decode())))==[row]
new=old+data.split(b'\n',1)[1];n=list(csv.DictReader(io.StringIO(new.decode('utf-8'))));assert len(n)==66 and n[:-1]==b and n[-1]==row and new[:len(old)]==old
(D/'proposed-BL066-row.csv').write_bytes(data);(D/'business-asset-backlog.appended-preview.csv').write_bytes(new)
print(json.dumps({'status':'PASS_EXISTING_MBK4M_BACKLOG_APPEND_PREVIEW_ONLY','conditionalProposedBacklogID':'BL-066','priorBranchHead':registry['ref'],'oldBacklogGitBlob':git(old),'oldBacklogSHA':sha(old),'oldBacklogBytes':len(old),'newBacklogGitBlob':git(new),'newBacklogSHA':sha(new),'newBacklogBytes':len(new),'oldRows':65,'newRows':66,'oldExactBytePrefix':True,'BL051AndBL065Preserved':True,'oldAllRowsPathsAndPricesExact':True,'registryLedgerRows':157,'normalRegistryMBK4MAbsent':True,'actualMugi30Unchanged':True,'sourceMugiSHA':sha(m),'actualMugi4MCount':0,'actualMugi4MECount':0,'sourceArchiveExisting':r['sourceArchive'],'transportSHA':r['sha256'],'priceFieldsBlank':True,'newGeneration':False,'nativeAdmission':False,'actualPlacement':None,'actualFit':None,'physicalSupport':False,'wholeVisual':'HOLD'},ensure_ascii=False,indent=2))
