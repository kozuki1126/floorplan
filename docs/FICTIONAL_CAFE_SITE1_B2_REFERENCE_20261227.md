# SITE1-B2 架空敷地CG専用・明示設計（独立実験）
B1（既存 ThreePreview helper そのままの6役割、Git 519463a4ec8c9e9416a8151aa8c50991348e28fd）は証拠として不変。B2は既存helperの敷地・車道の重なり1,350mmと入口の室内側への255mm張り出しを **別の架空設計** で解消する。実在敷地・法令/施工・実測・JIS適合・安全性を示さない。店舗単体限定。テナント共用通路には不適用。既存 ordinary JSON/GLB 原本は一切改変しない。
## 出典・境界
原本JSON e95789f…、修正済みW0 GLB b24f5a73…、B1 exact blob 519463a4… の3ピン限定。入口W1600/H2100、X中心550（開口−250〜1350mm）、床外端Z5750。B1の6色・粗さ・金属度を維持、envMapIntensityは出典値のみで Blenderの物理照度に転写しない。新規敷地はメートル系GLB X,Y,Z（Y上、+Z正面）のmm整数で定義し、Blender座標(X,-Z,Y)/1000に変換する。
- 地面 Plane276,000mm角 FL−205mm。
- apron W19,000×D16,650、Z−10900〜5750、FL−160mm（B1の奥端保持、正面外端に縮小）。底FL−205。既存Shell_Floor原始GLB AABB下端−159.9999982mmとの差0.000001788mm。これは浮動小数実装の差（物理精度/構造支持ではない）。既存床への正体積貫入0。
- 歩道 W39,000×D2,500、Z5750〜8250、FL−12mm、入口幅3,060を抜いた左右2区画。入口アプローチは X−980〜2080（center550）、同じZ5750〜8250とFL−12（面一、設計値）。既存床外端とのZ隙間/張出し0、FL0との12mm段差残存。入口H/W/葉/壁は変更しない。
- 縁石 W39,000×D200、Z8250〜8450、FL−12。道路 W39,000×D6400、Z8450〜14850、FL−170。道路と歩道は実際の使い方・段差・勾配・排水を未検討。縁石幅200のみCG意匠。車椅子・車両・歩行者動線を合格扱いしない。
- ground top接面に各舗装の底面FL−205を合わせた閉じた箱6部品。地面以外の正体積重複0、相接する箱間の共通側面や箱底/地面の接面は内部のため外観試験で面ちらつき/露出があればHOLD。6役割・6mesh（歩道2箱を1役割meshにする）・6材質・74tri（6箱×12＋1plane×2）。原本の物体を一切隠す・変更する・削除することはない。
## 独立静的実測
Python純粋読取り、GLB raw matrix/Accessor POSITION bounds を全階層変換し、1,223 nodes / 1,027 unique mesh resources / 1,081 mesh-bearing nodes の区別を明記（初期静的検査で resource数をnode数と取り違えたためHOLD。個数を実際のJSONで確認して訂正、実geometry/判定基準変更無し）。全6箱間15対の正体積重複0、全source mesh-bearing node AABB×6=6,486対で保守的な正体積貫入0。−1mm未満に達するsource meshはShell_Floorのみ。型外のdescriptor5変更＋source3pin破損のnegative8 PASS。実際のレンダリング・建物見え方・材質・光は未検証。このAABB検査はGLB宣言accessor boundsで保守的に確認したもので、独立頂点復号/接触物理試験ではない。
## 次の実画許可後
1. A0原本W0 GLB / 原本W1の正確な実画条件、B2同一GLBの専用Blender collection `SITE1_B2_FICTIONAL_CG_ONLY`、A1専用collection未読込みの新規scene。原本ハッシュ（geometry/material/UV/texture/transform/visibility/30 fixture+opening）不変。新規6mesh/6materials/74triをsidecar boundsに独立比較。座標・色管理は既存W1固定。全primitive raw位置と比べてAABBを再検証。普通GLBや本番床設計へ統合しない。公開GLBは元データ独立出力のまま。
2. 先に同じ固定外観カメラ・照明・露出・samplesで単画像A0/B2/A1の比較。A0=A1厳格再現。B2で店舗本体のmesh/material/textureの非編集を監査する。影・反射の変化は別評価。入口をCGで覆う、床上に舗装が出る、左端切れ、浮き、接面ちらつき、歩道と車道の重なり、屋外のスケール不自然、建物の外観劣化はHOLD。実画品質と技術PASSは別。地面の有無のみでAAAとはしない。
3. W2 lighting/CEIL1/entry-glazing/他のsource variantsは混ぜない。独立実画を先に評価。CEIL1はsource SHA変更なのでこのsidecarの検証を再実施後にのみ併用。
