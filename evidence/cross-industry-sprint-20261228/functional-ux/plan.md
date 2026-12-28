# 四業種サンプル・機能/操作性監査（adopted1255、source-only）
対象は原版の夜凪麺房・麦ノ庭・ひびき市場・ATELIER V2。後続の天井/施設/入口/配置派生モデルを混ぜない。4原本82什器・38重複なしSKU、82 sourceURLあり（URL保有≠資料/模型の完全性）。全4原本天井0、計画仮予算1,400/1,500/2,400/950万円、unitCost入力0/adjustment0（未入力≠無料）。ルール確認の新実行/現1255ブラウザ・CG/実施設・法令/JIS・実施工認証はなし。現1255実full473/4891はparent確認済、対象4業種の再E2E合格ではない。画像を生成/再撮影したとは報告しない。

| 原版 | 採寸/配置範囲 | 欠落/作業資料 | 過去実操作（f867、desktop 1440 SW） |
|---|---|---|---|
| 夜凪麺房 | 24/12 SKU、1壁3開口、16明示floor/8mode省略 | native未配置5うちP0 3(麺/提供台/換気) | 15/15、X2650→2660、Undo/Redo、通常6 bytes一致、A3寸法。3D native12+12proxy、全詳細HOLD。旧validator6err/14warn/6info score0 |
| 麦ノ庭 | 17/14、5壁6開口、全floor | sidecar未配置5/P0 4、route6; nativeにplanningReferenceなし | 14/14、保存/通常6/A3寸法。3D4frame12 metadata/5proxy; 全詳細HOLD。旧validator8err/12warn/3info score0 |
| ひびき市場 | 28/14、5壁7開口、全floor | sidecar未配置6/P0 4、route12; nativeにplanningReferenceなし | 14/14、保存/通常6/A3寸法。3D最初の撮影12s HOLD、成功fresh frameなし。旧validator7err/19warn/6info score0 |
| ATELIER V2 | 13/8、3壁4開口、全floor、tenantContext/Frontageあり | sidecar route7、未設置要件は文書のみ（衣服・ハンガー・カーテン・防犯等。数は作らない） | 15/15、X250→260、Undo/Redo、通常6/A3寸法。3D初回12s HOLD; proxy2のみ確認。施設実測/共用権限未知 |

## 現行操作の裏付けと残る境界
- 配置/移動/回転/採寸: current App、Editor2D、Inspector、fixturePlacement/fixtureAutoPlacement、units/LengthInputはソース・既存テストあり。多選択、ロック、閲覧、固定点回転/精密座標、source dimensionと任意調整、撤回を分離。Inspector新計測折畳みは7 effective tests、読み取った2対象数値と出典を開閉で維持、施工安全とは別。過去4店舗の実操作は各1軸・保存往復中心、ドラッグ/連続回転/多選択・タッチ・モバイルの4業種再実証なし。次の新案で必ず固定SKU1台のXYZ/中心回転/Undo/Redo/同じnative保存再読込/図面と一致を確認。
- 既存予約: sanitizePlanningReferenceはsourceKind=builtin-business-sample、sourceVersion manifest-v1-fnv32…、geometry key一致、unplaced-referenceのみ。独自架空店舗に無断でbuilt-in originを捏造しない。編集後の参照staleは正常な別状態。現3原本の資料はJSON/nativeへ自動編入されず、再読込だけでは要求管理を保持できない。route矩形はnominal/referenceのみ。
- 業務機能: validate.ts 43-56の generic kind＋寸法閾値、307の存在判定が独立の確認。3厨房/食品店舗にBS2-126Nの実source URLとW1200×D600×H800があるが保存kind custom → sink要件の源形状が存在してもgeneric判定に入らない。食品小売MRS/JCMCは登録kind fridge、冷凍機能の構成認識に不一致リスク。表示元の本体/部分/異種/未確認を分け、score/severity/充足はそのまま。KZ標準ステージ8台は追加棚機能ではない。ATELIER試着2fallback bodyはカーテン実装なし、W1200会計台≠POS。旧source-only functional-wording候補は保全済で現runtime helper未確認; 再採用前にexact現baseへ新たにピン。新規実source inspectionで all4 issue再計数を要す。
- 作業・搬入: 既存operationalReferenceAuditV1＋export純関数/CLIは名目開口＋明示投影、既知閉矩形、generic前面帯・unknown分離のテストと過去LOCAL MART actual CSVがある。現在UI/Appに統合されていない（source検索でmodule usageはstandalone exportとCLI）。同機能を再発明しない。前面方向・扉開時/入出荷荷物/施工未確認、0㎡≠安全。具体：麦ノ庭のホイロ前270mm vs generic900短630、ひびき市場MRS壁向き・前面開扉の条件比較は独立旧監査; 元の閉矩形/fixture identityを変えない。
- 保存/図面/見積: current storage guard/Undo/Redo、正本JSON・普通6・A3/A4、fixtureCsvPrecisionReferenceにより以前の座標/投影丸め問題へ対処済（現4原本実再試験なし）。価格参照はmanufacturerReferenceBudgetとMetrics compact表示、原本にuser unitCostなし。旧麦ノ庭6/17値付き参考税抜311.4万、11未確認；ひびき13/28参考税抜534.436万、15未確認（2026-12-25調査時、現在価格/総額ではない）。工程・据付・税・追加費用・調整差・設備能力を別で見せる。正式JIS認証と個別CAD実習は別。
- 3D: current tenantAuthoredGeometry CG-only権威、normal legacy、独立native/proxy/CG readinessと保存GLB開閉UIあり。正本のない天井/施設外壁を作ったことにしない。新サンプルは源geometry+外装/室内の各roles、同pose実native/CGのfresh frame+保存rawを別評価。既存オフライン実GLB/Blender受領をブラウザ実UIに置き換えない。旧差分HOLDは残す。

## 次の3優先（共通作業を早くする）
1. **P0 要件・ルート台帳の設計資料化**。3原本にstructured native planningReferenceなし、明示資料上16未配置(11 P0)＋25 sidecar route rectangles（麦6、ひびき12、ATELIER7）。独立source-bound audit sidecar（原本SHA/geometry key、project/level/zone/opening/fixture ID、要件役割、仮定寸法、未配置/参考配置/未確認、source links、最終検証時刻）、まずread-only UI/JSON/CSV prototype under explicit profile。既存builtin unchanged。源のないATELIER要件を「0不足」としない。source drift/changed layout stale、no fake fulfillment、原本保護、Undo/Redo no hidden data mutation、unknown source exact retained。第一対象は麦/ひびきの11既知未配置・18route。業務上の効果: まず設計要件を失わず各派生店舗の進捗を比較できる。
2. **P0 什器の機能/作業参照ビュー**。既存source-bound body/datumとgeneric validateを分離、sink/冷凍庫/陳列棚/受付台の「外形あり／部材・機能未確認」の短い文言だけ先行（採点不変）。既存operational audit CLIの結果を選択1開口・1対向ペアのcompact disclosure/別出力へ持ってくる。source direction未知・noncardinal・swing・actual cargoは未確認。夜凪＋麦のBS2を最小代表、ひびきMRS/KZ/会計台とATELIER試着/防犯の負例、旧severity/order/normal6 exact。0㎡は安全と表示しない。業務上の効果: 見た目や未登録モデル生成だけで不足を消さず、設計の次行動が明確になる。
3. **P1 ワークフローと出力準備の一枚サマリー**。今の設計名、要件未確認数、対象階/原寸一致、ユーザー見積/メーカー参考（値付き数・未知数）、普通図面の保存状態、実3D/CG (proxy/failed/fresh)を短く区別; 詳細リンク/折畳みのみ。現在の製品/図面機能を作り直さず、同一source snapshotからnative/ordinary/CAD/CG/walkthrough lineageを照合。新規サンプル置換と保存別、未確認数を消さない。Desktop1440/390/320でキーボード・タッチ・44px・アクセス性、同一SKUの寸法→移動/中心回転→Undo/Redo→保存再読込→普通6/A3/選択CG raw検証。実ブラウザが不可ならHOLD、offline proofを別表示。業務上の効果: どの資料が最新・完成候補かを一目で確認。

新源実機検証なし。各サンプルの原本ハッシュ、現在ソースハッシュ、過去実証範囲と価格未確認は source-audit.json。採点平均や法令認定を出さない。新source candidateは独立1件、対象操作A/B/A1と元HOLDを維持して順次実施。
