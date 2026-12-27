# W1F — 実指定した床仕上げ範囲（設計提案・未実装）
日付 2026-12-27 JST / CG raw デスクトップ2件 PASS後の設計優先案。これは資料・受入条件であり、現在のCG候補や正本を変更しない。

## 1. 現状と最初の具体ゴール
- `src/types.ts`: Zoneは用途(kind)・計画色(color)・形状・notesのみ。物理床材IDを持たない。StoreProject.floorFinish は全体共有の4種 concrete / oak / terrazzo / dark-tile。Sidebar の「床仕上げ」と levelLocks の共有階ロックもこの全体値を参照。
- `ThreePreview.tsx`: `createViewportFloorMaterial`→`createShellFloor3D` が実床スラブ（材質とFL、outer/holes、階別penetration）。`Zone_Surface` は用途色から作る自動参考面で、物理床ではない。今回CG rawから除去した4+7葉がこの差。将来もこの用途色を材質の正本に転用しない。
- `MaterialDefinition`: floor種別、色・roughness・metalness・opacity・textureScale・任意画像ID・単価等を持つが、Zoneにもglobal floorFinishにも直接の割当IDはない。現存 `mat_floor_oak` は資料上の名称・資材単価であり、実床への明示割当は別。
- `analysis.ts:buildCostLines`: 現在のDesignCostLineは fixture/wall/ceiling のみ。床仕上げは見積合計に入っていない。全体global仕上げを分配する既存床費用は存在しない。初版では見積や要求充足を変更しない。
- CGの実rawは元café ordinary1223→CG1212ノード、CEIL1 ordinary1224→CG含1213/省1212。全残存原本一致、native30。CGで計画色を外しても本物の異素材床は自動的に現れない。
- 元café正本: 9×11.5m、v4 single region outer、holesなし・stairs/EVなし・tenantなし。floorFinish='oak'。厨房の用途矩形は x0..9, y0..3.25 = 29.25㎡、全スラブ103.50㎡、残74.25㎡。最初は**架空設計の別案に一件だけ、ユーザーが厨房の床仕上げ範囲を明示作成**。例えば厨房をタイル調、残を既存オーク調にする設計試作。元図面と要求は不変、厨房にタイルが実在する・防滑/衛生適合という主張はしない。配色・材質は実際の意匠希望として選択されるまで未設定。

## 2. 正本モデル（提案、型宣言はまだ追加しない）
独立した任意 versioned collection `StoreProject.floorFinishRegionsV1`（名称仮）を採用。従来Zoneを拡張/上書きしない。旧文書にない場合は原本出力完全同一。
- 一レコード: stable id, levelId, absolute plan polygon（schemaVersion/座標単位を明示、0.1mm tick精度）、対象のvalidated footprint region identity、material reference、source/evidence state、任意の元Zone IDと**作成時polygon fingerprint**、lock/ownership。座標そのものが正本、名称/Zone.kindではない。
- material referenceは排他的に、existing project procedural profile（concrete/oak/terrazzo/dark-tile）または登録MaterialDefinition.category='floor'の明示ID。材質名、実寸repeat、orientation/phase、根拠（使用者の意匠指定、メーカー資料確認済、未確認）を区別。型番や防滑、耐火、厨房適合、施工方法を自動推定しない。資料のない画像材はCGでも未認証/停止を維持。
- Zoneから作るときも「この範囲を床仕上げにコピー」と明示して固定座標を作る。後から元Zoneを動かしても物理仕上げは勝手に移動/伸縮しない。source hash不一致は再確認の小警告、別操作で更新。元Zone削除も物理仕上げの自動削除をしない。仕上げ削除は明示操作・Undo可。
- Level lockを別途適用：当該階lock中は変更不可、別階のunlock/共有仕上げを同一操作で密輸しない。テナントは正本lease polygonとownerを検証し、共有通路・固定建物境界外に書き出さない。権限未確認は設計参考表示/HOLD。
- 仕様 V1 は同一FLの**仕上げ表面表現**だけ。床高さ、床厚、段差下地、構造材、施工仕様は別設計。面を装飾planeとして浮かせない。

## 3. 形状権限・重複と生成
### Stage F0: 純粋検証、無描画
- 現行 `resolveProjectFootprintRegions2D` は正本v4 outer/holes/階別regionが無効ならfail-closed。 `polygonInsideProjectFootprint` は通常既定10mm toleranceと微小面積許容があるため、そのまま仕上げの無重複ゲートに使わない。 `polygonIntersectionArea` は耳切り＋凸交差の面積評価で、Boolean partition実装ではない。tenantContextV1の厳密格子・properCross/境界判定を参考に、仕上げ専用の不変条件を別検証。
- 既存プロジェクトの座標を丸めない。新規仕上げ境界のみ0.1mm tick入力を明示。変換誤差が許容範囲外なら勝手に丸めずHOLD。重複ID、無効階、自己交差/零面積/非有限/ゼロ長辺、外側、穴・有効階段床貫通侵入、物理仕上げ同士の正面積重複を拒否。境界線だけ共有可。
- 現行 `deriveVerticalFloorPenetrations3D` + `createShellFloor3D` が実際に引くpenetration、設計source footprint穴、CL/tenant境界を正本とする。未決の穴/古いregion identityがあればHOLD、隠蔽しない。
- 速度優先のF0/F1最初のadmission: 単階・rectangular region、軸平行長方形の明示範囲、貫通/穴なし、同一region内。元caféの一件を満たし、実測可能な基礎を確立。将来concave/複数region/穴ありは独立Boolean/分割証明ができるまでHOLD、矩形近似で通さない。

### Stage F1: 実床表面分割、同一物理FL
- 生成正本は床スラブの top face partition。全体スラブの底面/側面、FL、外周/穴・貫通、スラブ厚は保持。割当面＋残りの全体床面を排他的に三角形分割し、既存top faceを同じ面積のpartitionへ**置換**。上面を残したまま多重面を足さず、z-fighting・疑似段差・重複面積を禁止。
- 共通境界頂点を共有して隙間なし。正本証明はグリッド上の分割面積/union、partition内部交差ゼロ、残り面積正確、各三角形が実床内・穴外。原本メッシュのBBox/FL/下端側面と全什器姿勢は維持。raw Float32/描画誤差は別層で計測、格子上の正本座標は変えない。
- `physicalFloorFinishRegionId` + material source ID + levelId + footprint region ID を出力metadataに明記。CGのWeakMap計画用途除去には登録しない。既存のZone_Surface/Zone_は計画用であり引き続き別、未来physical finishは色・alpha/nameから判断しない。
- 既存 procedural material maps を使う。実寸テクスチャrepeat/世界座標位相、目地方向・質感（albedo/normal/roughness）を明示。材質境界でUVを引き延ばさない。暗く塗る半透明planeではなく真正PBR surface。近景テクスチャ・遠景LODの概要は既存予算を保持、細密材質の追加予算は事前gate。画像指定材の独立decode未対応ならfail-closed、user-provided/正式sourceの取り込みは別作業。

## 4. 編集/CG/書類/費用を混同しない
- 選択Zoneまたは描画したpolygonのInspectorに一行「床仕上げ: 全体使用 / 個別設定」。範囲確認→material swatch/選択→「範囲に適用」。通常は詳細資料閉じる、面積・材質・未確認状態は必要時短く提示。プレビューは原本へ未適用、適用はUndo対象。2D計画色表示と物理仕上げ表示レイヤーは独立、色が似ても別ID。閲覧/CGで計画色非表示のとき物理面は消えない。
- CG独立出力は登録物理仕上げ全件を保持、計画色だけ除外。通常詳細GLBはCG操作の影響なし。元の旧JSON(任意fieldなし)・六普通出力はbyte exact。新fieldを保存・再読込・Undoした場合のみ新JSONに記録。無効present fieldを黙って除去して古い設計に戻さない。
- F2書類: 仕上げ平面図/材質表（別オプトイン）はlevel、仕上げID、正本polygon、面積、source、材質・未確認を明示し、通常用途ゾーンCSVや設計DXFの意味を変更しない。CAD/JIS適合は別監査。設計用材質ハッチ・仕上げ境界、拡大図/尺度は最後に、既存設計図面に無断重ね描きしない。
- F3費用: net physical slab area = explicit non-overlapping finish areas + residual global finish. 通常は什器が上にあっても床面を差し引かない（実際に敷かない範囲を authored exclusion として別管理）。既存BuildCostLinesのfixture/wall/ceilingを変更せず、独立の床材計画cost scheduleから始める。単価資料なしはnull/未確認、無料0円や自動想定金額に置換しない。税/工事費/廃材率/施工条件は別。面積合計と数量二重計上ゼロを証明後、ユーザーが明示選択した場合のみ正式見積統合。

## 5. 具体受入条件・優先順
**P0/F0**: 旧無しschema legacy exact、元café 29.25㎡個別+74.25㎡全体=103.50㎡、境界接触許容/重複・外側・穴・階lock・stale zone・不明材質を拒否。既存要求/数量/price/zone geometry不変。
**P0/F1**: 同一GLB元café A0/B/A1、raw structural side/bottom and bbox/FL/原本30fixture pose/accessor/material source unchanged、Bのみ正本床top partition＋独立 material IDs。上面三角形 union=103.50㎡、内部重複0、同FL、物理面正しいshader, material maps repeat/normal, A0=A1 raw exact。CGで計画色除去しても新物理面残存、普通出力との違いを明示。固定編集/Work/Presentation/CG/天井含省のカメラROIを事前固定、実画面1440/390/320、近景/遠景とraw独立監査。未設定/不正/unsupported時はHOLDまたは明示的legacy floor（原本の無指定時のみ）、不正を塗り替えてPASS扱いしない。
**P1/F2**: 元café→ラーメン/ベーカリー/食品小売の実素材・境界例、商業テナント（共有廊下・既設柱・借区）別、既存sampleからの意匠材料を独立作成。段差/穴/複数階は別厳格証明。
**P2/F3**: 仕上げ表、面積/見積の独立出力→ユーザー明示統合。材質に伴う安全/衛生/耐火/施工の未認証を常に分離。

現時点は提案のみ。CG実原本PASSとは別gateであり、追加のschema、コード、モデル、テスト、見積、図面を実装・採用していない。
