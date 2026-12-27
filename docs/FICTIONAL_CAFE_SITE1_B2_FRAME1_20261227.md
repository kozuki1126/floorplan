# SITE1-B2 FRAME1：外観全体を収める独立カメラ改善（静的）
SITE1-B2固定W1比較の技術PASS、画質HOLD（左切れ、汎用外観、灰色背景、扉の不自然さ、ノイズ等）を消さない。実写代替は作らず、実店舗原本GLB+専用6役割敷地をそのまま使用。今回の変更はカメラ構図だけ。照明/材質/サイト/GLB/JSON/画素設定/seed/samplesは実B2固定と完全一致、色や光・天井・開口などを同時変更しない。
- W1の26mm広角から40mmへ。水平FOV69.390°→48.4555°。目高1.62m維持。正面平行視点。Blender camera (0,−19.0,1.62)、target (0,−5.75,1.62)、水平36mm sensor、clip.05-1000m、960×540。カメラ pitch0/roll0で垂直線収束を避ける。建物の見付け左/右完全収容。物理実測のレンズ歪み補正はしていない。
- カメラは架空道路端Z14.85mからさらに4.15m離れた背景ground上にあるCG仮想視点。実在道路や歩行位置安全を示さない。
- 既存source 1,081 mesh-bearing nodeの全8,648 conservative world AABB cornersを射影検査した。screen bounds [96.2811,172.2585,863.7189,413.2956] px（上原点）で全sourceを収容。最小余白10.029%（規定9%以上）、地面素材は範囲外で可。sourceの表示非表示・伸縮・トリミング無し。全source+6役割siteの最小保守AABB距離1825mm、near-frustum350mmより十分。実際のBlender visibility/BVH/画質は未実行。
## 将来のactual
A0=実SITE1-B2のW1 exterior camera、B=このFRAME1 camera、A1=A0 camera; fresh separate processes with exact same context. 独立driver variantを使用し、以前のSITE1-B2の固定比較を上書きしない。A0 historical B2 image decoded RGB0（actual image SHA11b0aea1…）必須、A0/A1 decoded RGB0。元source及びcontext geometry/material/visibility/transform/mesh74 or all source fingerprint一致。他の設定は実W1 B2 receiptと比較し、差分はcamera location/target/lens/H,VFOVのみ。新視点は単一stillなので以前の連続pathの実行とは別、実BVHで位置余裕≥.23m、center+near-frustum4corner5rays（各.35m）無障害、固定96×54 primary-rayで原本source不正遮蔽0（既知FL<0 Shell_Floorの接地遮蔽のみ許容）。実Blenderカメラで全source AABB projection≥9%確認、exterior near clip/pixel scene silhouette/full frame見切れを独立実画で確認。PNGの意味ある差分>0。 
## 実画の判断
正面図的になり過ぎて奥行きが読みにくくならないか、庇/入口/窓/看板が全体とともに分かるか、上余白が過度でないか、舗装の分断/影が自然か、材質・ガラスのノイズは以前のままかを検査する。左切れ解消は重要だが品質全体PASSではない。この1候補だけ先に別ゲートで実画確認、次の角度や光を同時変更しない。写真・実サイト・施工・法令適合・AAAを主張しない。静的検査PASS、actual render未実行。
