# 麦ノ庭 BAKERY C1 — 現行source・camera-only実証
現行1255 private raw8d6ad1d2…、同一48架空密閉包装propと既存fixture、15 CG-only照明、640×36032spp・24mm・目高1620mm、固定sourceのA0/B/A1。元current stock B decoded RGBとA0/A1全画素一致。Bのみカメラをplan x950,y10150、FL1620、目標の下向角を調整。実source preflight8/8、whole-camera非劣化6/6。直視prop pixels 982→1606 (+63.54%)、visible identities28→27（個数増加ではなく画面サイズ増加）、既存checkout 5691→5435 pixels (95.5%), prop遮蔽0。primary source shelf projected box area ×1.8403、全B/C/checkout source boxes frame内、source nearest/near5確認。

Actual image local metrics: frame mean luma128.725→129.588DN、暗部0.203→0.237%、clip0、checkout mean161.243→157.368DN (97.6%)、天井highpass36.476→41.921 (1.149×)、床28.193→27.706、package boundary median30.56→31.68DN。Highpassはsource texture/geometryを含み、独立seedノイズ推定ではない。元現行source・カメラ以外 source unchanged。

**実画像の目視評価：構図は局所改善、店舗CG全体はHOLD。** 前景の木製棚が大きく、並んだ架空の密閉包装物は以前より認識しやすい。天井が大きく減って棚の面積が増える一方、広い空いた床が依然画面を占め、レジは白い箱状、窓/壁の繰返し、粒状ノイズ、商品の種類や店の意匠・照明・業務動線が弱い。カメラだけを変えてAAAという評価にはならない。次は陳列/レジの実用source・照明と面材・売場構成を独立改善する。

元独立audit V1は3 scalar floatの完全dict equalityでHOLD（原エラー/ソース保全）。独立のV2 inter-runtime診断は正確に特定した3 scalarだけ1ULP違い、他全metric・count・gate boolean完全一致、threshold/ROI変更なし、再描画なし。V1を再分類しない。品質、renderer/video、本番、食品/物理支持/商用設備の認定なし。
