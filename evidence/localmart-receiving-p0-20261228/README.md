# DESIGN-LOCALMART-RECEIVING-01｜搬入入口の独立候補
## 結論・対象
原本 `evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json` SHA c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0 を唯一のA基準とする。MRS060回転案/FOS陳列案を混ぜない。元の21什器・10資産・8ゾーン・6壁・5開口、原点、用途、全材料、全価格と予算、冷蔵冷凍什器、5対象動線を維持。独立Bでは既存2什器のx/y/rotationだけを変え、原本を上書きしない。原寸/台帳登録・商品/在庫・数量の追加なし。元のP0は静的な入口投影の遮断のみ；Bで物体侵入を解消したが、運用・施工・荷物通過を解決したとは報告しない。

## 入口正本と投影
- outer `opening-mart-receiving`: back wall（方向+X、T150）にhost、中心1650mm、名目W1100/H2200、FL0、区間x1100–2200。
- inner `opening-mart-stock`: stock-front wall（方向+X、T120、Y2200）にhost、中心1600mm、名目W1100/H2100、FL0、区間x1050–2150。
- 両方単片引戸/left、現在のSource planは+Y側track、矢印−X。Sourceタグ clearWidthMm=placedWidthMm=1100（コード上、開口寸法そのものであり枠・戸・ストッパー・把手等を除いた実有効幅ではない）。実測有効幅、開放位置/レール/戸袋/金物、段差・FL接続は未知。現登録開口の閉パネル記号は各開口を横切る。通路投影は扉が開いている仮定の幾何だけ。
- Aの単純搬入投影 x1100–2200 / Y75–2140 にstock shelfが350×450=157500mm²/0.1575㎡、receiving rackが550×600=330000mm²/0.33㎡侵入。正面積合計487500mm²=0.4875㎡。Y250–700同時遮断区間の名目投影における幾何間隙200mm。実通過幅とは別。
- Aの両開口名目区間の共通部分x1100–2150（1050mm）。Bはこの共通正本投影の物体侵入ゼロ。既存補充動線x1100–2100/Y2300–7100、名目1000mmは維持し、二つの名目開口を介した1000mm幅参考ストリップの静的閉AABB侵入0（未登録の分析のみ、外部搬入経路/扉開放位置なし）。

## B 100mm計画余裕を選択
|既存什器|元の保存x/y/角度|Bの保存x/y/角度|B回転AABB mm|
|---|---|---|---|
|オカムラ 63Y6AM ZA75 W1200×D450×H2100|250 / 250 / 0°|175 / 550 / 90°|x550–1000, y175–1375|
|タニコー TRE-PR-150 W1500×D600×H1850|1650 / 250 / 0°|1850 / 625 / 270°|x2300–2900, y175–1675|

原本実寸native資産を再使用、元の型番、寸法、価格、資産ID/GLB SHA, placementMode floor、typeを維持。対面前方向はstock側+X、rack側−X（認証済native原本の+Z frontをsource runtimeが−Zへ揃える契約と回転に基づく。実表示は別ゲート）。
Bでは元の閉什器間1300mm、外側搬入投影との左右100mm、back wall内面Y75→両什器Y175の余100mm。既存typeの一般的sideClearance=100mmと合わせて選択した計画値であり、施工・防火・実許容差・荷重・使用条件ではない。固定した向き/この余裕の中で座標軸の必要な変更だけ（stock −75/+300mm、rack +200/+375mm）、配置の大規模組替えなし。全体最適性の証明ではない。
初期50mm案は要検討の履歴としてのみ保存（対面1200、各前方900mm帯相互600mm幅/0.72㎡、type一般side100に対し50mm不足）。現Bでは対面1300、各900mm帯相互重複500×1200mm=0.6㎡。それぞれの前方帯内に相手閉什器の侵入0だが両帯同士と搬入参考ストリップが重複。補充・検品・荷捌き・通過の同時作業を保証せず、運用時間の分離/別スペースの要検討をP0として残す。実商品の突出、棚アクセス、作業員、カゴ/台車・梱包寸法、曲がり/段差/高さ/重量は未知。
## 検証
- 独立0.01mm格子（原本にある0.25mm座標保持）でA/B 21物体の閉AABB対、既存5動線矩形、内壁静止区間、外壁内側への収まりを検査し重複0。新しい直線投影は壁切欠き名目位置を使いB侵入0。固定壁/開口/レベル/全非対象元原本と厳密逆差分一致。
- exact1194 current runtime 8ef3782b… source modules をread-only in-memory実行。A/B両方parseDocument差分なし。makeDocument→parseDocumentでupdatedAt以外canonical一致。既存開口2件の native buildOpeningPlanGeometry全体A/B exact、wallCut名目、片引戸矢印、source tag全一致。外周source ownershipは既存4 authored plansのまま、搬入口 authored1件。表示・SVG/DXF/PDF/GLB等のactualはVM制約によって未実施/HOLDを保持。
- 次は実機で寸法/視覚、実開戸位置・有効幅と搬入対象荷物原寸/台車取り回し・段差/避難防火/施設経路、前方帯重複と作業員/補充時間の互換性を別々に検証。既存source geometryの静的改善と実運用/法的判断を混同しない。
## 再現
`python generate.py <repo-root>` は元正本と実寸台帳/GLB原本をSHAで照合、B候補・独立geometry receiptを標準出力（変更なし）。`native-proof.mjs` は正確なsource1194 rootで `node --input-type=module -e "$(cat native-proof.mjs)" '<{"A":元JSON文字列,"B":候補JSON文字列}>'` の形で実行した。既存依存rolldownのみ、メモリ内。図は派生概念図（撮影/実画面ではない）。
