# 非排気系設備の引渡し資料登録：次期P0狭小スライス（静的）
基点 dev f8670119f6a3668be695e69186d0dd5fc892ed2f / tree2fcf57084b06a937f6091515d51ab3c0b7821d75。source1163 SHA b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545、build5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc。新候補2ファイルのみ、App/既存ファイル変更0。pure未実行、型検査/ビルド/実UI未実施。
- src/lib/tenantUtilityReferenceAuthoringV1.ts Git09f185bc5b9c703c5c26962267b10f2e33e56dd5、SHA be31d68f411daffd84293d04511f548719f21618afdbe3625dfbf63c18455f5e
- src/lib/tenantUtilityReferenceAuthoringV1.test.ts Git99a790e4e23948e93634b4d64ba97cb1d08f6df6、SHA95a04b2c0802cde6fc74fff80c2b86865cb9e41f450a3b6db7d1723910458229、10 test cases
既存根拠：排気authoring Git ec1f97de286fc0fc65bf84d14f43d9189a89b161、tenantContextV1 Git9d5471acf8713a42b715fca44392a781e6625e9a、service coordination Git204fb3c378c622e6491dd134439b316bcc4c3218、lease SVG Git4a79535259a428501978acfa840f1fe7e7c23720、audit CSV Git98de40e821b53b752dd481ee5352dbb994b3c4db。

## 優先理由
商業区画の内装・厨房・空調・電力設計で、貸主の部分高さ・固定条件・区画/正面は入力済みの一方、排気以外の設備引渡し資料を現行の座標/容量欄へ登録できない。既存schemaの power/water/drain/gas/refrigerant/data・reference overlay・A3協議図・設備取合いCSVには既に読取経路がある。新しい物理系統図や容量計算を作る前に出典付き入力を補うのが小さく価値が高い。排気専用authoringと一般還気の別schemaは既存意味・入口とも維持。

## 施設資料の限定例
[神保町駅 C/E 工事区分資料 p.9](https://www.kotsu.metro.tokyo.jp/pickup_information/news/pdf/2019/otr_i_201901078361_h_02.pdf#page=9)の公式公開インデックス本文では、電気設備の施設側/出店者側の工事範囲に区別があり、E固有の動力設備も含まれる。これは役割区分参考で、機器の位置・引込電圧/容量・実接続権限・費用の根拠ではない。直接PDF閲覧/図面確認は未実施、既取得の公式インデックス要約のみ。区画固有の座標、局所FL、資料容量値と単位が確認できるまでunknownを記録し、A/B/C記号の意味を別施設へ一般化しない。既存の神保町Eサッシ受材合成ケースとは別。

## 入力契約
- 既存 TenantUtilityHandoffV1 に append-only。種類は電気・給水・排水・ガス・冷媒・通信の明示選択のみ。排気／一般還気／汎用空調を混同しない。
- 位置は資料値X/Y/現在階FLの3値が全てあるか、3値unknown/nullか。0.1mm格子に厳密正規化（2000.1mm→2.0001m）し、借区画内・境界接触まで、外部0.1mmを拒否。建物基準FLを局所FLに自動変換しない。位置未知は点・配管・接続先・枠を作らない。既存utility/air-returnと同じ確定位置は曖昧な重複HOLD。異なる未知資料は混同せず、同じ内容の再記録を拒否（JSONキー順非依存）。
- 資料容量は資料に記載の数値と単位の組、またはnull。0は資料記録値でunknownとの別。数値は非負、上限は既存schema1e12、最大小数6桁、数値への正確な十進round-tripのみ。精度欠落・指数・負値・不正単位を拒否。単位文字列は資料表記のまま、種類から単位/電圧/流量を補わない。実容量使用可否、必要量、合計、変換、裕度、施工は判断しない。
- 資料名・資料番号を必須、確認日任意、所有はschema未定義のまま（一律貸主としない）。接続、容量評価、承認は未評価。明示IDの重複/旧参照復活拒否、資料/階/lock/viewerの変化でstale、previewからfresh再計算、既存リンク/一般還気/排気/全既存レコードを保全。既存普通の区画編集で追加しない。価格・数量・物理形状・配管・機器・工事承認を生成しない。

## 検証ゲート
1. pure10: six kinds, exact 0.1mm FL, null/zero・unknown独立, literal capacity/precision, polygons (boundary/0.1mm diagonal notch), old utility/return same location, unknown sources semantic duplicate/key order, forged preview/ID/stale/readonly/version/source/32cap, existing links byte-identical。CSV既存全行同じ＋新source1行・容量値と状態・位置状態・所有not-in-schema・リンク0・接続not-designed/容量not-assessed/承認not-assessed。貸区画参考SVGは既知点のみ、未知点は表のみ。通常SVG/DXF/fixture CSV完全一致。tsc/関連排気、context、service/lease SVG tests。
2. pure PASS後のみ別UI：既存「設備引渡し参考(n)」内に「新規設備参照」。閉時下書きなし、種類/資料状態の選択、位置未知時3欄非表示、容量未知時2欄非表示、源資料名・番号、確認プレビュー、参考記録。44px、幅320/390/1440。外側の小さい成功receiptはcurrent history/level/visibilityに限定、既存安全auto-OFF維持、drawer/focus/tab/mode/level切替やUndo/Redoで旧通知復活なし。先の固定参照と同様の専用history CAS、旧receipt保持、1Undo、物理/価格出力不変。
3. 実操作は合成ケース（power known capacity=0、water known XY+未知容量、drain未知位置+未知容量など）と資料未確認/lock/独立店舗/別階、基点A0/B/A1、通常生バイトと独立PDF系譜ID以外全バイト一致。同じutility recordのCSVと協議SVG追加だけ独立監査、unknownを物理位置にしない。真HOLDは保存、閾値緩和なし。全体回帰後devのみ。本番・法令・容量・工事認証なし。

## 次順
商業施設の設計確認帯（借区画内）と共用区域の限定利用資料は別schema/参照-only設計を次段。施設ごとの資料に記された用途・区域・運用条件を出典付きで分離し、共用部権利や避難経路の承認・標準幅の推定・配置許可を自動生成しない。
