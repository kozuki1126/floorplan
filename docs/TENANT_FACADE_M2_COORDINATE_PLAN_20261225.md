# M2 テナント正面選択・正面展開設計案（2026-12-25 / M1保存基盤後）

## 前提と実装順
M1 tenantContext は資料構造・JSON検証のみ。既存の建物外形、配置可否、道路側ファサード、描画・輸出を変えていない。M2もまず独立した純粋正面カーネル→断面/寸法線→輸出試作の順。共用通路進出/防火・避難・施工・貸主承認は別工程、未確認は「要確認」。Astra実行や認証の主張なし。

## 既存ソースと利用法
- `src/lib/tenantContextV1.ts` strict parser、ordered ring vertices と directed edge IDs。primaryFrontEdgeIdはmall-frontに限定。standaloneはundefined。これを前面の唯一の安定ID基点とし、`project.facade.primaryEdgeId` の外皮geometry署名とは別。
- `src/lib/facadeDesign.ts:92–180/278–335`: FacadeEdge/outwardNormal/station、FacadeOpeningProjection、FacadeBay/Mullion、FacadeElevationDesign、FacadeDesignInput。deriveFacadeDesign (396) は **外皮全周と階の設計**、edge signature (565) は外皮mm正規化。tenantの直接呼出しやダミーbuilding footprint生成はしない。後工程で一面向け純粋な部材生成を抽出し再利用。
- `src/lib/facadeAssembly.ts:11–105/212`: integer-mmのauthoritative opening interval、assembly partition/trim/canopy、rect/depth/source IDs、面積一致検証。開口控除/非重複/面積QAは再利用候補。既存外皮APIを変更せず、tenant用adapter/小カーネルを別ファイル。**0.1mm入力と斜辺長を整数に黙って丸めない**。integer-mmすべて完全一致の場合のみ既存演算に渡せる、そうでなければ10倍整数またはdecimal対応の抽出後に使用（単位混同禁止）。
- `src/lib/openingGeometry2D.ts:302/322/361`: 実壁 host frame、開口 offset/width、方向。既存開口を使う場合は明示 wall+opening ID、同一level、外皮でなく対象tenant edgeの正しい位置/向き・FLを独立確認。中心線・仕上面オフセット差は明記、不明なら自動一致なし。
- `src/lib/wallElevationSvg.ts` A3 1:20/1:50候補・FL基準・寸法extension/tick・尺バー・SVG metadata/警告。既存壁ID/壁面展開と用途が違う。紙レイアウトと寸法正本を再利用するが、既存exporterやwallElevationVectorsの要素認識を直接流用して無認識ベクタを落とさない。
- `Editor2D`、`ThreePreview`、`planSvg.ts`、DXF FACADE出力は外皮用。将来tenant専用リスト/レイヤ/GLB metadataで同じfront IDs。共用通路の参照背景だけ描画。

## M2 pure API（最初の差分）
`src/lib/tenantFrontageFrame.ts` 独立:
`deriveTenantFrontageFrame(context: TenantContextV1, level: Pick<Level,'id'|'height'|'elevation'>, edgeId?: string): Result<Frame, Issue[]>`
- sanitize context/level照合、edgeId supplied→primaryのみ、欠損/unknown/non-front/foreign levelはHOLD（勝手な一番長いedge選択なし）。複数 mall-frontは明示選択、各edgeの独立正面・corner sheet。
- Frame: tenantId/levelId/edgeId/startVertexId/endVertexId/points A,B, lengthM, lengthMmExact, tangent T, outwardNormal N, levelElevationM, levelHeightM, viewReversed, coordinateUnit. 入出力は有限、ゼロ辺拒否。保存edge IDsは変更しない。
- Directed station s=(P-A)·T×1000、normal offset n=(P-A)·N×1000、FL z=高さ(m)×1000。点復元 P=A+(s/1000)T+(n/1000)N。正面の符号は+x右,+y下の計画座標とring signed orientationを照合。数学shoelace正なら外向き N=(Ty,-Tx)、負なら逆。外側から見た水平表示は正ringなら x_view=L−s、負ringなら x_view=s（正面下辺 A右→B左の試験で看板文字が反転しない）。stationはcanonical start→endを維持、display reverseのみ。描画紙は x_p=x0+x_view/den, y_p=y0−FLmm/den。DXFの独立立面Xはview station/1000、YはFL/1000、Z=0、canonical station metadataと方向記録。ワールドGLBは既存変換をアダプタのみ。斜辺長は丸めなし、0.1mm正本の範囲端比較は明示許容（1e−6mm程度の浮動誤差）と紙/CAD表記精度を分離。
- `projectPointToFrontage(frame, point)` は domain外点をクランプしない; `unprojectFrontage(frame, stationMm, normalMm)`, `frontageViewStation(frame, stationMm)` inverseと roundtrip。範囲判定関数は別。
- `deriveTenantFrontageDimensions(frame, elements, optionalSourceConditions)` は正面部材と寸法extension正本（下記）。M2aでは未保存 transient elements sample、M2b 永続optional schema検討（M1 tenant schemaのstrict unknownを破らず、独立optional project tenantFrontageDesign schemaVersion1、既存tenant must link、前面選択は M1 primaryFrontEdgeId だけ更新）。
- `resolveTenantOpeningReference(frame, walls, openings, explicitHost, sourceDatum)`: `placeOpeningOnWall` の authored offset vs placed一致、開口両端のstation、投影面の法線距離、同一level/非demolish/host側/壁center-face datum確認、曖昧はreject。未設定の任意幅を「入口実測」に昇格しない。初回M2aは explicit reference opening 未指定で任意の試作入口は `authored-concept` のみ。

## 部材モデル案（原寸mm、0.1mm入力、FL基準）
`TenantFrontageElementV1` stable id + edgeId, kind, semantic layer, startStationMm/endStationMm/bottomFlMm/topFlMm, normalStartMm/normalEndMm（負=区画内、正=共用側）, materialRef? phase/current evidence + `geometryAuthority:authored-concept|host-opening-reference|landlord-reference`。
- kinds: `glazed-panel,opaque-panel,entrance,security-shutter,sign-band,sign,head-cap,plinth,mullion,jamb,transom,height-limit-reference`。
- layer: `opening,partition,trim,accessory,constraint`。openingは壁開口引用または試作入口、面積控除の基準。partition（ガラス/不透明）は openingを塞がず重複しない。trim/accessoryは重なり意味あり、面積合計に足さない。sign/cap は幅/高さ/突出寸法、sign text/光源は意匠参考。security shutterは閉/巻上収納の別静止姿勢（初回は閉参考）、実稼働/防火分類/巻上軌道未確認、入口との平面干渉を「安全」判定しない。参考height lineは実部材にしない。
- 入口W/H/FL、区画全長/総高、サイン帯H、パネルW、キャップFL、建具枠、部材Depth、共用突出nを保持。任意の防火戸/庇規定寸法は自動作成しない。
- station範囲・FL範囲・finite・ID一意・支持/限界不明はissue。tenant基準階高は参考画面上限であり貸主許可値ではない。M1 heightLimit polygonと前面交差区間を次段で投影、適用範囲不明は要確認。正方向突出はM2初回は明示警告/認証なし、禁止判定の実装は別M3。

## 寸法補助線／展開図の正本
`DimensionRecord`: id, edgeId, axis ('station'|'fl'|'normal'), from/to値 (mm), spanMm, anchor refs, layer ('datum'|'chain'|'overall'|'opening'|'sign'|'limit'), evidence, status。各寸法extension始終点は同一Frame station＋FL、BBoxでは計算しない。
- 水平: 0…L overall、入口/壁・パネルの駆動境界 chainを昇順dedup（同値は参照列保持）、入口W/パネルW、方立心/実幅別。垂直: FL0、上端、開口H/下端、sign band top/bottom、cap/高さ制約別。正面から見て表示順reverseしても数字正値。余白確保、補助線は部材輪郭から小間隔を置く、寸法値・線分実長・出力スケール一致。
- A3 420×297, 1:20/1:50採用可否を実幅/高さ/寸法レーンで判定、必要なら複数面1:50、図面尺度・単位・FL/方向/edge ID、設計参考/JIS適合未認証。SVG paper mmとメタ原寸mm(小数0.1)、既存 wallElevation と別profile。DXF R12 native LINE/POLYLINE/TEXTとXDATA、X/Y（正面局所m）、UTF8HEX source IDs、原寸復元/CAD再保存テスト。3D/planに同じelement IDと法線offsetを付与、選択同期は後段。テナント専用レイヤと一般外皮レイヤを混同しない。

## サンプル・最小pure QA
**Inline:** 8×12m区画、共用側4m（旧M1 test）、下辺 A=(8,12), B=(0,12), N=(0,+1), L8000、正面 view reverse. 入口例 station2000–3600 FL0–2300, panel0–2000/3600–8000, sign band FL2500–2900, head cap FL2900–3000、height limit unknown / 1参考部材（閉シャッター同入口参考、partitionとしては扱わない）。数値は完全に設計仮例であり貸主資料なし。
**Corner:** 8×12mで右辺/下辺がmall-front、右辺長12000/下辺8000、別edge IDs/別正面。角継ぎcapジョイントは未確認、隣接2面を単一展開として連結しない。共用領域は面積重複なしで境界だけ接触。両面選択の保存はprimary edgeのみ、生成結果は各明示edge。斜辺例37.125°、非整数mm長/逆方向。
- M2a pure tests: primary/explicit selection、null/foreign/non-front; normal outward（CW/CCW/斜辺）、station+normal forward/inverse誤差≤1e−6mm、0.1mmと斜辺長保持、edgeID安定、display mirror only、外側点n>0、paper view reverse DXF一致。明示入口/部材寸法/FL範囲、欠損・NaN/±∞・重複ID・微小越境、同一edgeのpartition overlapping開口拒否、accessory overlap可・認証不可。dimension chain合計L、入口W、sign H、補助線端点exact、constraint unknown保持。既存standalone JSON/FacadeDesign/assembly/wallElevation source結果が変わらないこと。ユーザーが入力したtenant geometryをproject.footprintにコピーしない。
- M2b実画面: 2D選択↔正面⇄3D exact same ID、Fit/zoom/Undo/resize、1440/1280/390/320、正面資料の小数/長ラベル/重複、SVG/PDF nativeベクタと独立CAD寸法確認。同じ区画の屋外外皮を無条件生成しない。実写・実レンダー/実機の区別。

## 実装スコープ
まず Frame + roundtrip + selection + tests（新規2path、UI・保存変更なし）を採用候補。次に要素/寸法 pure module、既存facadeAssemblyの安全な一面抽出と接続。最後に M2b UI/保存/正面出力。現在のM1構造を変更せず、HR/TRE/予約や現行standaloneに影響させない。正式JIS・貸主・法規適合/施工は未認証。
