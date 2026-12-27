# SITE1 — 架空カフェ CG用敷地参考（独立診断）
現行公開GLBは30 Native Near + 登録入口修正済みの W0 B そのまま。元の設計JSON、GLB、原価、寸法、JIS参考出力は一切変更しない。現行 ThreePreview.tsx の createArchitecturalSiteContext L1824〜には詳細表示用の道路・敷地・歩道・アプローチ等があるが helperRoot/exportExcluded のため通常 export は helper を dispose する（L21936〜）。この設計を別ファイルのCG用sidecarとして使用。新たな StoreProject.siteContext フィールドを付けず、設計図と混ざらない。現場測量・施工・道路幅員・境界・段差・排水・バリアフリーの適合は未確認。
- A0: 原本JSON SHA e95789f… + 修正W0 GLB SHA b24f5a73…、sidecarなし。
- B: 同じ完全byteのJSON + GLB と sidecar JSON（上記既存helperの6種類だけ、5 plane×2tri + 1 curb box×12tri=22tri、6材質）。
- A1: sidecarなし、A0と完全byte、元W1 camera/light/material/scene指紋及び同一設定の実画確認。
- 6 roles: ground276m square FL−205mm、apron19×20.5m FL−115mm、road39×6.4m FL−170mm、walk39×2.5m FL−45mm、approach3.06×2.85m FL−12mm、curb39×.2×.16m、6個の独立色/粗さ/金属度。既存helperにある人・植栽・ボラード・車線を意図的に除外。
- 座標はglTF世界X,Y,Z up=Y,outward=+Z とBlender X,-Z,Y。色は明示的にsRGB→linear、元のenvMapIntensityは出典メタデータでBlender照明値として転写しない。Plane法線+Y、Blender +Z。ファサード中心X=.55mの登録入口がアプローチのX±1.53mに収まる；位置を移動しない。
- 既存helperの配置上、apron終端Z9.60mがroad開始Z8.25mを1.35m越え、roadより上のFL−115mmにある。見切れ/道路の見え方は実画HOLD根拠になり得る。approach startZ5.495mは正面Z5.75mより255mm内に入るがFL−12mm。既存床下端・段差・ファサード根元との交差を実際のGLB三角形で調査する必要あり。未確認。既存helper値を勝手に修正しない。必要なら別のB2として幅や終端の根拠と数値を先に比べる。
## 実行前厳格ゲート
1. 既存fixture W0 raw PASS、正確な入口 host/operation/W1600/H2100、元GLB SHA。対象source JSON SHA、helper SHA、専用validator19静的チェック。tenantContext presence・非矩形・multi-level・door変更・材料/形状改変・追加/置換・古いGLB・helper hash不一致はHOLD。CEIL1は別source SHAで今回のsidecarをそのまま利用不可。
2. 新規Blender collection `SITE1_FICTIONAL_PRESENTATION_ONLY` に6独立材質・6メッシュ。既存オブジェクトをhide/delete/modifyしない。追加22tri・bounds・transform・色spaceを検査。材質共有で原本を変えない。副生成物はsidecarと別名.blend等、通常GLBへ統合しない。
3. 実画 A0/B/A1 同一camera/light/settings、元CGデータ指紋を source全objectで比較、A0=A1厳格復元。シーンに新規土地や道路をあたかも実測と見せない。固定マスクは地面背景と、事前幾何確認による接地近辺のみ提示。影・反射の変化は別観測、建物のマテリアルや開口の不自然な消失はHOLD。玄関、敷地境界の接触、車道と舗装の重なり、視界と浮き、全景収まりを実画超辛口レビュー。地面は影を受けるが、室内床上に露出する・壁や登録入口を覆うならHOLD。建物が浮いて見えなくなっただけでAAAとしない。
4. tenantContext は今回絶対非対応。商業施設共用通路は lease boundary/landlord/explicit front edgeに基づく別の表示参照。
## 実施結果
純粋Python19静的検査PASS。Blender/GLB新規書出し・実画未実行。source/GLB untouched。現行 helper full SHA 38a903d02c00028b0cb42da0fba139d68743442feabc26b23c6f2e0d1f5b23da。別途rootが採用/実画検証を判断。一般設計・法令/JIS適合を主張しない。
