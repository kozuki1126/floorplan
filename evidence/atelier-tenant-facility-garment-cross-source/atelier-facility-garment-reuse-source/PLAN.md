# ATELIER 別の施設仮定正本＋既存衣料CG1再利用計画
現行CG1正本/native c7090c33… / raw c0774209… は未知施設面を省略した設計参照。今回のcamera-only実静的HOLD 8/9（unknown-world 134→123/240）を保持、再試行なし。新規CGは実行せず、**既に存在する別の架空facility-fitout正本** を明示的な設計コンセプトとして比較する。現行正本の自動置換・実施設情報の偽装はしない。

既存別native464a7b04… / raw044d20fd… / actual raw compare9178fcbf…、明示的背/東/西の3壁（厚120、高2800、架空設計仮定）、天井FL2740厚60（設計仮定）、原本鏡だけX−120mmの差。他12台・開口4・床exact。天井規制・共同施設・電気引渡し/容量unknownのまま、実施工・賃借契約や消防の認定なし。

## 衣料CGの再利用可否
V1 helperが必要とする source props 未供給で実軽量HOLD（保全）。V2は継承propsを正しく渡すだけ（source数値・門限不変）。
- 5ラック全て native fixture identity + raw full subtrees exact。left2同一1136tri bar batch, transformed triangle positions exact、既存4衣料16 source bar rays同一点。4 hook接点と断面以前の原本proof適用可能（物理荷重は不明）。
- 既存CG1の16 mesh source bboxに対し別施設rawの他source AABB交差0。新たに衣料を複製・移動・再造形せずsource replay可能の範囲。実Blender import/actual render/whole aestheticは未検証。

## 照明品質の一因と次の別計画
既存別facility実画像 interior-side-and-sales.png は灰色voidが減った一方、暗い茶色室内と粒状ノイズが顕著（過去actual。今回renderではない）。旧外部広域3灯の中心への12 source ray（衣料4中心×3灯）は12/12先行遮蔽：天井10・前面2。全面積光輸送・照度/電力量の証明ではなく、仮定天井の存在で照明設計を旧外部3灯のまま転用できない根拠。

現在の照明カテゴリの既存登録は天井直付XFX450DEN LE9一般照明OFFの参考1250×230×50のみ。別現場設計として一般ベース6中心候補を仮置計画（台数推奨なし、発注/予算/正本変更0）。主売場4中心(2300,4300)/(6100,4300)/(2300,6100)/(6100,6100)、前側2中心(1500,8700)/(6900,8700)mm。未知正面高さ帯y9900以降には入れない。モデル下面FL2690/上端FL2740、6/6実原本天井owner中心rayがFL2740裏面に到達。これは中心位置の幾何証拠だけで、器具全外形・取り付け・支持・配線/電気容量・照度・消防/施設承認の証明ではない。現時点では設計図・台帳に追加しない。
アクセント照明/レール/スポットの適合製品は現登録候補で未確認。実商品源資料・取付枠/角度・配光IES/材色・LED OFF模型・光束/照度の区別を別調査し、商品面の上下輝度・色再現/影/グレアと視線を独立検証。源の天井と既存fixture位置を変更する場合は別native案として検証。実施設値を取得できない場合、明示計画仮定の照明だけ、実電気/施工/荷重の主張なし。

次の実験の順序 (未実施): (i) 別factory source exact＋衣料既存recipe replay単独で原本保持証拠/A0/A1、現sourceへの混入なし、(ii) 照明・取付方式と源資料精査/独立native plan、(iii) 同source近景光学と資料出力のA/B/whole human review、(iv) 実際のwalkthroughは採用した視点/経路の物理不明条件を保全、外部は別場面。現在HOLD、実レンダリングも新規器具配置も行っていない。
