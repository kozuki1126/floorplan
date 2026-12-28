# 業態別・実レンダリング監査からの開発判断台帳
**2026-12-28 22:33 JST時点の観測（途中処理を含む）**。目的：店舗設計アプリの設計精度・業務実用性・CG表現を同時に上げる。実画像の生成、源データの検査、商品出典の確認、現行版での機能検証を別の合格条件とする。現行ソース1255件のインベントリ SHA256 `f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb`。旧版の検証を現行版の出力に読み替えない。数値は画像品質や法令適合の認証ではない。全業態の完成CG/商用運用/動画品質は **HOLD**。

## 業態別の実証と不足

| 業態 | 実画像・源データの到達点 | 現物を見て判明した優先不足 |
|---|---|---|
| 朝灯珈琲 Morning Light | CEIL1 N180 旧1242系の固定構図A0/B/A1 実撮影済み。Bは現物設備の向きを見せる近景、独立rawのみPASS。別に East Court B と128spp客席の実画像、外観SITE3/斜視40mmあり。いずれも現行1255の新規公開出力とは別。 | N180の近景は棚・冷蔵設備を識別できるが木/金属/ガラスの質感とgrainに難。客席・入口・外構を一体化した照明と意匠が不足。実在素材に基づく床・壁・ガラスを別々に検証。既存照明、OIDN、床のHOLDは保持。 |
| ATELIER 8.4 アパレルテナント | 現行1255 private再適格化したGLB `c0774209…`、2枚（通路側ファサード、売場側）実撮影。未知の3境界、共用部/柱/天井高/電源等は意図的にモデル化していない。 | 灰色の未設計境界、空のハンガー什器、試着・レジ/商品見せ場不明。外側建物を勝手に補完してはならない。テナント範囲・既設設備・責任区分・実測天井/サイン/共用動線を入力し、貸主未確認を明示する必要。 |
| 夜凪麺房 ラーメン | 現行1255 private native/GLB `c90854a7…`、24什器・130536三角形。Blender private importは元sourceの32面復元を独立監査済みだが公開GLB変更なし。実客席画像32/64spp、公式CPU OIDN guided画像あり。64spp復元A1 decoded RGB完全一致、guided whole MAE 4.3319→2.5871（相関64spp参照に対し−40.28%）；source mask2件と床目地 .780342<.8 でHOLD。 | 暗く空の客席、厨房が壁に遮られ、丼/配膳、食事用面、レジ、列が分からない。厨房動線や6つの従来エラー、5未配置要求は未解決。CGでノイズを消すだけでは店舗らしさ・業務設計を回復できない。 |
| 麦ノ庭 BAKERY | 旧actual frozen D `b3ff51d1…`（現行15選択アセットbyte一致、現行公開GLBではない）。売場・製造窓・厨房3枚、実カメラ14/14、17床什器＋12既設相当OFF照明体、可視空きオーブン床95本、製造窓1732本のsource straight-ray。 | 空棚、白い箱状レジ、暗い製造窓、grain、厨房機器断面が汎用的。BL024 オーブン・BL026排気・BL028食品陳列/衛生・BL005レジ等。現行版のnative/CAD/raw再検証は独立source用意済み、今回の旧rawを更新扱いしない。 |
| ひびき市場 HIBIKI スーパー | 現行1255 preencode private raw `1620cde6…`、28什器/14アセット、109488三角形、売場・冷蔵什器detail・店頭3枚。raw終端は診断のみ `HIBIKI_RETAIL_A_PREENCODE_RAW_DIAGNOSTIC_ONLY`。public preencode候補の4 test files/26 PASS・tscは別候補の証拠、正式WebGL/GLB一致の証明ではない。 | 空の冷蔵ケース/陳列什器、屋根/天井未登録・灰色開放面。生鮮/冷蔵/常温/惣菜の使い分け、補充・冷蔵設備/設置/電源・温度・品質未検証。実在製品の寸法と棚/冷却能力を確認してから追加。 |
| 栞書店 SHIORI 新規書店 | 現行1255 private raw `490f2e51…`、15什器/7アセット、102384三角形、売場・書棚detail・店頭3枚。7什器の壁固定必須条件は未確認、天井なし。CG stock独立実験は5棚owner/30段・401架空書籍prop、7388三角形、A0/B画像あり、A1途中観測（全比較/採用は未確定）。元native在庫/寸法/実商品/予算変更なし。 | 空棚・白い什器で書店か分かりづらい。商品厚/判型/棚支え/重量、固定、POS/平台と来客導線を源資料から設計。架空の書籍背表紙はCGのみ、実在書名/ISBN/価格/在庫と混同しない。 |
| LOCAL MART10.8 コンビニ | 今回の現行1255業態別スプリント新規stillsは**未完了**。旧S1 1233 source pair runtime 8 byte exact、以前のPET6局所可視PASS＋whole visual HOLDは保全。新しい業態別画像と最新source実装は未確認。 | 冷蔵・冷凍・常温棚、レジ/補充・搬入、床/天井、店頭とセキュリティの統合。過去のdrink CG-only propsを実在庫として報告しない。 |

### 新規カウンターの判断（ラーメン）
原創custom concept Near/Mid/Far `144/144/112` triangles、3 draws、W3300×D600×H900mm（Near raw bbox検証）、Near `0164e94f…`。客側開放膝空間/スタッフ側閉じた木面のstudio実画像2枚は別実測（customer/staff）。現時点では**寸法・形状のraw参考のみ**。実店舗に配置、正式登録、価格、脚部の荷重/固定、着席時膝/足の余裕、継ぎ目、配線、清掃や作業動線は未検証。実写真・実在製品として認定しない。次はカウンター原寸の客席/スタッフ検証と、正式なcustom見積り・寸法差表示・設計図の独立試験。

## 実装の優先順位（7件、合格条件を先に固定）
| 優先 | 採用すべき作業 | 実装合格条件（独立検査） |
|---|---|---|
| P0-1 業種共通 | **native設計とCGの源データ同一性**。業態ごとに現行公開/独立raw、座標精度、fixture/near asset、標準出力と参照CGを別管理。 | canonical readback＋編集/保存/復元/Undo、0.1mm値維持、源SKU/寸法/姿勢/LOD/素材役/価格unknown、全非対象source不変。1440/390/320実画面とCAD/SVG/DXF/PDF/CSV/GLB各出力。旧版・ private診断・正式公開の証拠を別に提示。JISへの参照は正式適合認定ではない。 |
| P0-2 厨房 | **業務動線・機器不足**。ラーメン/製パンの加熱、ミキサー、ホイロ、オーブン、排気、冷蔵、洗浄、搬送、配膳。 | 出典図面/型式、外寸/設置/サービス包絡を分離。例：MUGI W1200×D1200空き枠にMBCO nominal770×645×610mm・閉姿勢805×740mm参考の収納余裕395×460mm、サービス包絡1270×1300は−70/−100mm。許容方向/上下支持/電源排気未確認を明示、実際のcart（W495×D620）を含む連続移動/回転/扉の独立検査、食安全/施工は別。 |
| P0-3 小売/書店 | **実在什器のラインアップ＋用途別プリセット**。冷蔵/冷凍、両面/片面棚、食品用トレー、書棚支持、サイズ違い、レジ。 | メーカー図面・カタログ一致、Near/Mid/Far原寸とホスト/空隙/取付け/荷重の明示。足りない場合は既成寸法と調整差、残り未配置、価格出典とunknownを表示。勝手に拡縮、在庫追加、設置を認定しない。 |
| P0-4 テナント/外装 | **天井、躯体/借用範囲、開口、外構、面材をユーザー所有の明示sourceとして整備**。ATELIERの未知境界、HIBIKI/SHIORIの未登録天井、店外/共用部。 | standalone/tenant区別、施設責任・未知値/共用動線・設備容量を別入力。source wall/door/window/ceiling geometriesの高さ・方向・衝突・遮蔽・出力を正確化。未知物をCGで隠す/補完しない。施工/防災/賃貸条件確認は別。 |
| P1-5 見せ方 | **源データに基づく照明/面材と現実感あるCG層**。窓/床/木/ステンレス、接地・反射・質感、適切なカメラ。 | exact現行GLB・camera・light・material lineageを元にA0/B/A1、影/接地/寸法保持、実測光学/edge/clip/mean controlと全体辛口レビュー。一度に1因子。32→64sppは本来source同一、ガイドOIDNはtrue HDR/albedo/normalのみ、範囲違反ならHOLD。独立seedでtexture/noise分離、前の閾値を緩めない。 |
| P1-6 商品演出 | **架空商品/サインのCG-only層**。書籍、パン、ボトル、衣服、陳列POP/ブランドタイポ・サイン。 | native図面・什器SKU・数量/予算を不変。実寸支持と独立collision/occlusion/anchor線、near-only budget、著作物を再現しない原創。A0/B/A1復元、製品とCG props別台帳、実画像で売場の意味と視認性。架空価格や実在庫認定なし。 |
| P1-7 プロ操作 | **設計→設備表/見積→CG・ウォークスルーのつながり**。少ない文字、測定/edit/selection、日常操作、安全情報、予算不明項目。 | 現行ブラウザで入力/Undo/Redo/保存/出力、1440/390/320 keyboard/touch/focus。設計寸法・設備/什器・金額/unknownを失わず縮約し、CGにのみ外構/商品/演出可能。動画は実カメラsource/衝突/遮蔽/時刻/フレーム lineage、実rendered image/videoのみ。正式プロ品質合格は業態ごとの独立レビュー後。 |

実行順：P0-1/2/3/4を並行・source重複なし、P1-5/6は元データ確定済みのscopeから、P1-7は並行UI実装。次の実験はどの未達を解消するか、源資料、計測条件、期待するユーザー操作を実行前に定義。単なる三角形数やPNG生成件数を完成率にしない。

## 照合できる固定証拠
以下のパスは同じVMにある実証、SHA256で保存済み証拠と照合。将来VM交換時はGit枝の対応manifestから復元する。rootの保全済リポジトリ以外に公開しない。
- café N180 `/tmp/ceil1-n180-E-actual-v1/receipt.json` SHA `3ea56e2df96c1a2c949c77edd84ba25af0bbf94f87bac63f788618712adfaf4f`、B PNG `e93f393646d736cc2e66e8869b464bb8c13b75f60d8543ff081f4661baa7aed4`。East context receipt `7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143`、客席128spp receipt `44531477e6bc8140cf78c909ad56d52bec1e192effcc2d52c7019d048f0d59cb`。
- ATELIER `/tmp/atelier-industry-1255-B-stills/receipt.json` SHA `237c8205b75e8e1722ac466e08747be91b496c902fbeac5e500241b8f64d07db`。PNG 2 `d806ea5fc6a4ee26e7d62b55e812e755a535a6364cda9f702faba958fb61e49b`, `181edba0025163ff67ab8b76ed0f11c0f8d56af112ca82af72638d55b36ebe3d`。
- YORU current `/tmp/yoru-industry-interior-stills-v1/receipt.json` SHA `3100329abc489be2862f7a49af1b166a8569018d758bc49db59b5113977f56e3`、raw64 manifest Git `75a3779e1815f89c792ef416a77c8e6779d2b886`、guided20原file manifest Git `9e6dc1d9c52dde34a5694c784fd7deeaebc9483e`、B guided PNG `1dc3ffa1c1c66362d06d8de7318da0654935e471e56c7711491f946741b3e5b3`。Counter `/tmp/yoru-counter-custom-actual-v1/verified.json` SHA `bd75e65744725dafcb4d7bff27f79b9fa15be7e31007ad7403a50bc3331ede37`、customer/staff receipt `011e50775133ba1d6989d8ecd6e3ae18c41ecc93162773401b81ded5a1846e12`, `23466d394bb99933508cfba5e02f79b35a2459c0c25d03caba82f217e3efa3c9`。
- MUGI `/tmp/mugi-industry-audit-1255-render-actual/independent-audit.json` SHA `aebd06fdd183cae3aa3dae67795f4c805a8376e6c6aae54f7f52940878c04302`、3 actual PNG + logs manifest Git `dd827aa57d68b321cdc1c94aad77c193be8cd974`。
- HIBIKI `/tmp/hibiki-retail-1255-A-preencode-B-raw/receipt.json` SHA `b960812a065a76afd3a3553947cb93a1514097949294113ce13319f2e410a170`、rawGLB `1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758`、3 stills receipt SHA `f750f1d9518582944a8462163772b8905b9be56fa0270a6abd2911bfad3d8904`、3 images `504c0762…`, `7c8831ef…`, `89e10f46…`。
- SHIORI `/tmp/shiori-1255-source-stills-v2/receipt.json` SHA `8b595a57a1697f1fc747171e06bec6fa5db9d8abfe6631e05a1eb07df5f8c9d1`、raw GLB `490f2e51d8baba49d4bc35397fa97b86ebbc8a6c143481dff94bb4324d021176`、3 base images `937a3163…`, `204e8a75…`, `bdb2b5fd…`。Stock experiment source manifest Git `6599cff1f33ec27b4a561b5efd448f7d3bec4c1f`, B2 actual provisional PNGs `158ae625aa0cd904bf268e22e943d28f0e5e7beebc4d888d1674d8fa9a29e28d`, `196f873a65c3a33b6ec938ccd711302042c10cf467c5d4108922b7b8218efd09`、最終receipt可変・採用未確定。
- LOCAL MART older only `/tmp/localmart-s1-1233-pair-runtime-proof.json` SHA `231595b39a1bc37ba52be5368958693c76cd7f8c7decfb31c9f744fdd0fd9455`、PET6 previously `5aeb233b9eaf5bb6639f5fbd3ae12695592a3cb4b52cde3845a4973153033cb6`。現スプリント画像未完了。
