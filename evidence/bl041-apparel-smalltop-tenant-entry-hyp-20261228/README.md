# BL041入口設計｜アパレル小天板レジサンプルの独立案

## 原本と変更範囲
旧サンプルは entryMm=[3700,12000,2600] の計画メタおよび出入口ゾーンのみ。native v4原本の walls/openings は空であり、入口のホスト壁や物理開口は正本に存在しない。アプリ側は旧サンプルの入口ゾーンから外周開口を推定する可能性があるが、これは登録入口の位置・有効寸法・扉の施工条件を証明しない。旧予約 BL041 はX650–1050/Y11200–11800で、入口ゾーンから2,550mm離れる。元予約を移動せず、元4不足すべて未充足のまま。

今回のファイルは別の検証候補（元プロジェクトID・正本原点・17什器・6ゾーン・全寸法/価格/予算/元台帳を維持し、元ファイルに上書きしない）。追加は tenantContext、tenantFrontageLayouts、壁1、開口1 の4箇所のみ。逆変換で元オブジェクト完全一致。元baselineLayoutKeyは更新しないため edited-layout が正しい。候補SHA256 d110eea01448c631fbbeb7f1de09325ccd728e44af60d3d3d2613b2e96b102f5。

## 架空設計条件
- 10,000×12,000mm、FL0、既存レベルH2,800mm。外部共用通路は幅3,000mmの架空参照。実際の広さ、梁下・天井・施設固定物・所有権・許認可は未確認。
- 主前面は既存Y12,000。境界方向は東→西、外向法線＋Y。新規入口ホスト壁は西→東、壁心Y12,000、T120/H2,800/FL0。共有境界を壁心と仮定するため厚みの60mmは共用側へ出る。実施設の壁面基準/貸主承認を意味しない。壁面基準の場合は再設計（単純オフセットや勝手な境界変更をしない）。
- 開口はW2,600×H2,400/FL0、X3700–6300、前面station3700–6300、左右余り各3,700mm・上400mm。kind=passage、operation=none。扉・引戸・防犯ゲートは未選定。動線方向は共用側+Yから店内−Y、開閉方向を主張しない。
- 施設側上限、電源、通信、換気引渡し位置/容量はnull・未確認。固定物配列が空なのは未登録であり不存在の証明ではない。外装仕上げ・シャッター・召合せ・戸袋・有効幅・固定/荷重・設備施工の根拠は未確認。
- 既存の1,350mm幅対象動線2本を変更せず、入口から店内x3,700–6,300/y9,600–12,000、接続帯x3,200–7,400/y9,600–11,000を独立幾何として評価。既存17什器AABBと新接続帯/元動線の正面積重複0、最短480mm（帯と什器、通行幅とは別）。共用側実測・客流・障害物・避難やアクセシビリティは未認証。これら接続帯は native route/什器/積算に登録しない。

## source-only検証結果と保留
- exact current runtime1194 8ef3782b… の source modules を read-only in-memory で実行。parseDocumentは候補を変更なしで受理、makeDocument→parseDocumentでupdatedAt以外canonical一致。計画状態 edited-layout、前面 layout concept-valid（仕上げ未知の要確認）。
- compareTenantEntranceOpeningV1 は authored envelope 参照一致（全mm差0）、review-required。usableOpeningWidth/approval/construction/operation/egress/fire は全て not-assessed。製品の実有効幅は未確認。
- deriveExteriorShellOwnership は新規壁IDと authored entrance1件のみ返す。旧自動入口との二重生成はsource結果上出ていないが、旧facade metadataは非対象として残存。次の実画面で立体の壁・開口・ファサードパネル・通常GLB（前面ポータル内の重複/閉塞の有無）・図面を別ゲートで実査する。VMブラウザ制約により現在は未実施。
- BL041の実在製品寸法/設置/台数を決定しない。旧予約、全不足、価格は元のまま。図は派生概念図で実画面ではない。

## 再現
原本: `docs/evidence/20261226-1147/tenant-final-receipts-exports.zip` 内 `A0-desktop/apparel-archived-source.json`（SHA2290fdb8…）。`python generate.py <repo-root>` は原本/サンプルの検証と追加データ、独立mm幾何のJSONを標準出力する（ファイル変更なし）。`native-proof.mjs` は正確な1194 source rootで `node --input-type=module -e "$(cat native-proof.mjs)" '<candidateとselectionのJSON>'` の形式で実行した内容。ローカル依存は既存rolldownのみ、出力はメモリ内、ブラウザ/GPUなし。保存した native receipt に実行観測を明示。
