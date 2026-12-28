# ATELIER のテナント店頭：source付きの意匠提案
既存の架空施設source variant 464a7b04... / private raw044d20fd... は6壁/1天井/13什器、47,624tri。先の1255未知境界版と異なる明示fictional別案。元実施設、共用通路実床、電気、正面上部最大高さ、貸主承認、施工は不明のまま。以前の実source/rig（3 CGライトとneutral world、CPU1 32spp 640×360/AgX/seed17/OFF denoise）を固定し、店内の箱を勝手に新造しない。
## A. 先の共用床source HOLD
FIC-A-02の共用通路参考 polygon 8.4m×3.2m、2F FL4.2m、床と同じ目安厚160mmの別CG volume 12tri、実正本には未追加。新カメラはこの参考範囲に置く。source static gateは near5・positive volume overlapなし・entry/right window/sign margin5％・floor visible PASS。960rayでcontext141（world125）しかしnative Shell_Floorの前小口、16ray z4.0455–4.1751mが隠れるため **HOLD**。FL4.2の自然な接地面で物理的に隠れるが、最初のno-native-occlusion gateを緩和しない。段差を設けて見せたり源面を消したりしない。A案は未レンダーで保存。
## B. Separate SIGN1：ブランドの顔を源意匠から復元する
既存source FIC-A-04 のsign concept 2400×320mm（station3000..5400/FL2380..2700）、外向き壁セル[3000,2250,10740,5400,2800,10860]の実raw形状を照合。source generic signText ATELIER 8.4・letter高さ420mm・haloは存在するが420mmが320mm枠より大きい矛盾。新案は原本に手を加えず、**明示的CG-only unlit matte lettering、font height200mm（−220mm差）、枠内**の別提案。Bfontの原創タイプ、source textのみ、他ブランド/写真なし。壁外側1mm以上、最外30mm未満、接着・重量・電気・光源・施工・承認は主張しない。共用床A案は含めない。
カメラ新固定：plan x1600/y13600、FL1620→x3650/y10800/FL1350、19mm/36mm sensor/near50mm。共用参考polygon内だが実床なし。入口、右側の窓全体、sign conceptが全て5%margin、左窓は意図的画面外、8.4m全幅/実モールの誤認を避ける。入口方向を示す近接斜視実stillの研究。旧正面部分PNGとのpixel equalityは要求しない（異なるpose）。同新pose A0/B/A1はsource geometry/rig/material/seed全てexact。Bのみ独立CG text mesh。
実Blender probe（レンダーなし）：旧exact import/47,624tri/6 walls/1 ceiling/13 owner再検査、source/rig digest、camera clearance≥.23m/near5 .35m、raw projection2e-5内。Bfont実mesh bbox/高さ±.02mm、最大12k tris、全letter vertexのsource fascia ray、source sign region内のみのfirst-hit/実≥250px、右窓≥500、室内source owner≥100px、他native occlusion0。source未知の破棄・隠し・材料変更なし。最初HOLDなら停止。
実レンダーは別許可・probe receipt exactSHAと実mask/全source probe replay同一で開始。3実画像 A0（新視点blank wall）／B（signのみ）／A1（除去）を同プロファイルで描画。A0/A1 decoded RGB完全一致。B glyph median luma暗化≥25DN、≥200pxが20DN以上、右窓/室内control mean abs component≤2/median≤1DN。独立目視で文字判読・入口/窓の連続性、source境界未知/灰色余白とgrainが残るか評価。局所PASSでも全体AAA/HQ video/実物件承認なし。A0/ B/ A1を異なるカメラや合成画像で比較しない。
## 実行許可
probe: bash /tmp/atelier-corridor-reference-composition-v1/run.sh probe
render（probe strict PASS後のみ）: bash /tmp/atelier-corridor-reference-composition-v1/run.sh render <probe receipt sha256>
MEM≥4096MiB、/tmp≥80MiB、一つのBlender CPU1。現時点では未実行。source/pins/既存HOLD保存のみ。
