# 選択壁×貸主固定資料 A3参考図の寸法レイヤ改善案（静的・未実施）
実画像 W/restore-wall-detail/actual-proof/pillar-overlap.png を確認。現状は原寸・注記・色区別は読み取れる（独立110 PASS、5生成/5 HOLD）が、図形と離れた下段文字一覧しか寸法がなく、左の空白と右FL柱の数値追跡に視線移動が大きい。プロ図面品質はこの点HOLD。同じ1:20図面を維持し、通常図面/数量/施工認定への関与なし。
 
## 一変数: 既存図形に寸法を添付する後置の独立 overlay
変更予定 source は `src/lib/tenantWallWorkFixedReferenceSvg.ts` の末尾の組み立てのみ（exact基点63d4335b…または採用時のpinを再確認）、新しい小さな寸法候補 helper/test。既存source admission, polygon/centerline, px/py/fy, A3 viewBox, 1:20→1:50選択, source metadata, 50mm witness, 既存全テキスト、scope/guard/拒否を一切変更しない。後置グループ `data-role=wall-plan-dimension-overlay` と `data-role=wall-fl-dimension-overlay` のみを追加。寸法表は元のまま。狭い候補は両方を追加するが別ROI検証、他領域byte exact。色は既存中立 stroke #34464c、.22mm、数字3.2mm以上、extension line .18mm、ticks ±1.4mm、幅の狭い厚寸法は文字を外側へ。（従来風の寸法補助線・斜線tick、規格準拠認証なし）
 
### 平面：壁中心線の長さと壁厚（固定資料は任意polygonのため矩形性を推測しない）
- exact projected wall corners P0(start+n),P1(end+n),P2(end−n),P3(start−n) と中心線始点/終点を再利用。寸法線Lは長軸に平行、選んだ外側face角から単位法線方向へ8,14,20,26,32,38,44mmの候補。補助線はfaceから0.8mm離し、tick外1.4mmまで。候補の寸法線長さは必ず source length/scale。中心線始点・終点のstation面が同一であることをdata source attributesで保持。斜め壁は回転した寸法線に沿って文字を回し、文字逆さを避ける（角度正規化のみ、原点/図形を変更しない）。
- t は壁端の2角をexact anchorに長軸±8/14/20mm移動した平行線（片側ずつ探索）、寸法線自身はsource厚/scale。文字が厚み線間に入らない時は外側へ置き、横向きで「t120」等、短いleader/tickで明示。t120の紙6mm（1:20）または2.4mm（1:50）を無理に拡大しない。表示値は元 `mm()` と同じ精度/≈方針、無断丸めなし。
- pillar-overlap実データ: 1:20、中心線(18,91)→(118,91)、face y88/94、固定polygon x43–93/y66–116。下側face y94から+32mm→寸法線(18,126)→(118,126)、紙100mm実寸2000mm。補助線 x18,118 は柱外側、線は柱下、数字は y124。tは終端x118の角 y88/94 をx130に延長、紙6mm実寸120mm、右側の短い数字。提案位置は実数算術に基づく例で、実画像の計測結果ではない。
- 斜め/極細/大きな図形から得た回転text bbox含め、寸法候補の全path・tick・text保守bboxを [8,202]×[59,180] の余白内に限定。既存タイトル、図形ポリゴン/中心線、固定polygon、他寸法の線・文字との正面積重複を禁止。意図した元face角アンカーへの接触のみ例外。線分交差とpoint-in-polyで図形を避け、単なるAABB近似で安全と判定しない。文字bboxはフォント実寸の保守上限、文字寸法後の実rasterで独立確認。L→t の順に組合せ候補を限定探索、両方安全な組合せがなければ無理に寸法を描かず元一覧は全残存、空いている既定ラベル位置に「寸法は下表参照」と明示。元export gate変更なし（fallbackは描画改善のみのHOLD判定）。
 
### FL：各区間の端に真のFLラベル（断面でない）
- 既存bar left x258–275、right330–347、fy()は不変。wall top FL2600→y86、fixed top FL3200→y56; 寸法線/短tickはbar上端の外向き左/右に同じyで接続、leaderが必要ならanchortick yは固定してラベル側のみずらす。壁は左外側x252→246付近、ラベルright-align、固定は右外側x353→359ラベルleft-align（論理領域x218–255、348–410）。テキストは「FL 2600」「FL 3200」、紙font3.2mm以上。バー底がFL0の場合、既存共有FL0線で明示されるため同値重複ラベル不要。nonzero bottomも同一バー外側に短tick+数値を添え、2本のtext bboxは最低1mm gap/center5mm。実寸0.1mmは紙0.005mm（1:20）なので見えるよう線の高さを誇張しない。同値/近接の上端同士は左右の別laneで衝突させず正確な値を両方読む。FL0線は既存exact。
- 実beam 2,799.9／2800／2800.1mmの壁上端と固定FL底2800mmについて、左右に数値を別々に置き、相対FL関係・差は元表のまま。上下2ラベルが同laneで衝突する短い区間は候補ラベル中心を縦方向に5mm間隔調整し、tickは真のy、短折れleaderで対応、交差しない。幅超過・下端既存FL0や部材名/表/見出しとの重なりが避けられない場合は全FL値を元表に保持し「FL寸法は下表参照」fallback。寸法値の削落/片方のみ隠すことは禁止。FL区間は配置関係を示す横断面ではない、注記不変。

## 実測受入（純粋/独立/raster）
1. 旧5生成 + 5 HOLD、現在の target6 + independent110 不変。SVG新overlayをXMLから除去した結果が旧SVG node order/attributes/textと完全一致（SVG内部whitespaceのみcanonical化。元正本stage保存）、副作用無し。新scale/geometry/元normal exports変更無し。
2. 全生成の元紙図形/世界4点/FL棒/50mm witnessが独立audit identical。新dimension L paper length×scale == authored wall axis length <=0.1mm、t×scale==source thickness <=0.1mm、FL tick y == fy(source) <=0.1mm model、紙位置不移動。各寸法annotationの明示source anchor ID/axis/value exact。固定資料polygonの外形を長方形とみなさない。1:50長壁とbeam FL 0.1mm3case、追加斜め37.125°逆方向、極狭・長label・boundary近接・同値FL・short (top/bottom closeness) のactual pure synthetic controls。
3. ROI: 新寸法線・ラベルの厳密その合成bbox外で Inkscape同dpi 300のbefore/after pixel0（既存geometryの色・outline不変）。図形上pixel0（アンカー接点のstroke境界だけ測定別明示）。寸法文字実glyph bbox・線交差/重なり0、紙ページ内、font ≥3mm、視覚判定は数値/明示source/ref接続を確認。元左の空白は寸法補助線で自然に活かす、単に無駄な装飾を増やさない。狭い fallback は既存表の全値+明示文を保持し、非fallbackを主張しない。
4. 独立合成QA図、アプリ画面/正式JIS図面/施工許可ではない。今stageではAppやexport UIへの接続なし。

## 次の実装順
まず pure geometry candidate + deterministic tests を別 source stage、狭く壁長/厚/FL top-bottomだけ。実画像5生成に全て安全な候補が見つかることは要求せず、fallbackを明示して改良対象を隔離。pillarへの1:20長さ・厚さ・FL両値の完全集約をmust-pass。独立actual A/Bで可視化後に採用判断。source pins実採用確認後固定。
