# 次期M5: テナント壁工事区分・貸主条件 接触照合（参考）
2026-12-26、現採用系 source W/detail-section-manufacturer-reference-compact-current（価格候補の採用確定を別途確認）。静的設計提案のみ、未実装・未試験。

## 実務上の穴（重複しない）
- Roadmap M3/M5 は現況/新設/撤去と貸主区分、工事範囲を独立して照合する構想。現在の通常A3は壁phase色・凡例・数量を持つ。別のlease参考A3は借区画/共用/貸主固定/高さ/引渡し資料を描き、設備取り合いCSVは引渡しと保存済リンクを照合する。M11入口A3は登録開口と壁厚の正確な部分図。
- しかし inspectTenantLayoutAgainstLease は **authored-fixture-footprints-and-fl-only**、撤去什器を除外し、walls は取付FL/支持参照に使われる。登録済み壁自体の新設・撤去範囲と貸主固定参照の接触は判定しない。壁の phase は作業区分、locked は編集保護であって実所有/工事可否ではない。
- 新設/撤去壁が借区画を横切る、共用領域に入る、貸主柱・梁・シャフト・天井・間仕切参照と平面/高さで一致するかを、施工前に図面と照合して協議できるようにする。これはスコア修正や法規判定ではなく、元配置の根拠確認。不足資料を隠さない。

## 最小第1段階（純粋監査、出力/UI後続）
独立の `inspectTenantWallWorkAgainstReferences(scene)` を tenantConstraintAuditV1.ts に追加する候補。既存fixture audit の private pairTopology, refPair, segmentDistance, overlapMeasure を同じファイルで再利用し、既存関数本文を触らない。新テスト別ファイル。壁範囲の独立入力型 {context, activeLevelId, levels, walls}; 開口/fixture/床は対象外。処理上限を現行と同等（最大512対象、全4096、wallCount×edgeTotal×4≤250000）。0.1mmの authored 値を維持、計算上の浮動小数は現行 EPS1e-9m だけ。原寸 polygon は start/end 中心線の端点から単位法線 n を求め ±thickness/2。端点 butt、壁交差の仕口/端面延長は未表現。斜め wall は原寸計算、座標の各点を0.1mm格子へ再丸めしない。非有限/短すぎる軸/厚さ非正/FL不正/重複IDをHOLDまたは明確な未確認行; 旧・異階壁は別件数保持。元配列順/id、phase, locked、正本座標を保持。constructor/phase 未知は未確認（existing/new/demolish以外の推測禁止）。
 
直方体は `baseOffset..baseOffset+height` のFL区間。これは **工事申告壁の全包絡**（開口穴を差引かず、壁の撤去/新設領域を保守的に比較、施工/実材積/設備支持/物理干渉ではない）。包絡の内側に資料柱があっても空隙や開口の有無から実接触・構造柱撤去を断定しない。「包絡交差・要協議」とする。現在のM11入口開口を新規実体化しない。隣接固定参照の高さが null なら平面交差＋高さ未確認、立体交差として分類しない。接触のみと正面積重なり/正FL区間の差を保持。
 
結果 keys: levelId, contextId, scope='authored-wall-work-envelopes-only', rows [{wallId,phase,locked,owner:'unrecorded',footprintM,baseFlMm,topFlMm,leaseRelation,leaseOutsideMm2, boundaryContacts:[edgeId, owner, role, evidenceState], common:[referenceId,relation,areaMm2,distanceMm,sourceState], landlordFixed:[referenceId,relation,areaMm2,distanceMm,verticalRelation,overlapFlMm,bottom/topFL,sourceState], heightLimits:... optional second stage, status:'review-required'|'envelope-intersection-reference'|'no-envelope-intersection-reference', reasons[], approval:'not-assessed'}], otherLevelWallIds. existing壁は現況照合として別state（変更計画ではない）、new/demolishは工事協議対象として区別。固定資料所有 landlord は資料の属性のみ。壁所有は常に未記録、lock は権限に変換しない。資料未知／owner未知／contact等を明示。高さ制限は初回出力に未含と明示し別段階。全件、承認・許可・防火・避難・構造耐力・操作の認証なし。JSON更新、score、配置、3D、BOM、工事数量/価格には一切接続しない。

## 独立テスト
合成同階 lease [0,0]→[8,12]、e2共用側 y=12、x=8貸主境界、common y12..16、固定柱 [4,5]×[2,3] FL0..3200、別梁 [1,2]×[6,7] FL2800..3200、FL未知シャフト [6,7]×[8,9]。借区画辺の owner/evidence は意図的混在。level elevation=4250.5mm と FL を混同しない。壁100/120/300mm、方向反転37.125度・斜め・負の座標を含む。
- existing wall interior, new wall entirely inside, demolish fixed pillar region: phase保持、正の包絡面積×FLのみ交差、所有未記録、approved無し。
- 120mm wall x=7.94 centerline→外面8.0m exactly touch、7.9401→0.1mm出、7.9399→0.1mm内。共用側も同様。lease境界接触と越境面積を分離、owner貸主/共用/未知の資料差。完全外部壁は outside、内側が欠けたL字で中心線のみinsideでも包絡外判定。
- 梁FL2800と壁上端2799.9、2800、2800.1mm → separated/touching/overlap；平面接触のみは体積交差なし。FL null は unknown、0扱いしない。裏側参考資料を上書きしない。
- 反転 start/end で幾何同値・計測同値、row identity維持。負値は入力正当なら保持。源壁の厚さ/高さ変更で即座にfresh result。別階、standalone、source invalid、重複ID、NaN、巨大上限、未知phase、zero-length。新規配列/元scene JSON 不変。旧 tenantConstraintAuditV1.test.ts 全件 exact pass + old fixture audit output baseline exact。
- A/B pure source receipt JSON、独立 Python polygon clipping (convex analytical fixtures) / axis interval exact 0.1mm audit。境界判定は面積近似から逆推定しない。plan scale/exportはまだ変更しない。

## 第2段階（純粋検証PASS後のみ）
現 lease参考A3と通常図面はそのまま。選択された1壁の「壁工事範囲・貸主条件照合図（SVG・参考）」1:20又は1:50の別sheetを検討。1箇所の交差を位置/座標/FL面断面・壁t・phase・ID・資料IDで描く（全件一覧は別CSVを増やす前にUI表で保持）。既存full planを着色変更するのではなく、元wall+関連固定polygon+lease/common sourceを原寸で別sheetへ。壁全包絡に開口がある場合 explicit 注記、断面は envelope FL区間のみ。関連資料の外形が用紙に収まらない/同時ラベル衝突/0.1mmの物理差が印刷分解能以下なら座標・FL表で補うかHOLD、実描画値を拡大して誤認させない。紙A3 landscape420×297・100%印刷、50mm校正バー、全ラベル≥3mm、物理変換誤差≤0.1mm model（画素/印刷機は別）、 source full ID/座標/出典/FL exact。既存出力/JSON/予算byte exact、実画面1440/320・読取専用・選択明示、クリックのみ再計算、noWebGL、source stale/foreign拒否。未判定につき設計図正本やJIS適合・施工可否を主張しない。

## Source pins（read-only snapshot）
- docs/TENANT_FACADE_ROADMAP_20261225.md 26aa5e5a755774fc740f3c9e2201621caf7c02e32b0ad0ce7e47d542cdacbfcf
- src/lib/tenantConstraintAuditV1.ts d85b3947a2d3f954a367cbfcf8099ae385575ad66df2dfba443ef1e5c0ccf2a8
- src/lib/tenantConstraintAuditV1.test.ts b9759f1661685c3594a6a79d02d52b81e43ba639b24d1f9d03345da124dbe918
- src/lib/tenantLeaseReferenceSvg.ts 6dc5af936f99defab9e14abee28770d4ef2d41301ad3f7b01a710df166a3d31f
- src/types.ts 81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551
- src/App.tsx de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d
