# MUGI BREAD WALK-COMP1 — カメラのみによる業態/建築構成の確認
現行RIMG raw c8c44e…、BREAD1 V2実画像a5890d…、実receipt aac04d…、元設計fbc1456…固定。15 proxy灯と32パン類CG参照・登録什器・原設計・価格・在庫不変、32spp640×360/AgX/seed17。元B画像は空床/白レジ/窓と天井の低品質が残る。既往C1 (x.95,y10.15) とは別の三点構成、個別の小構造調整ではない。実行前コード内の固定条件そのものを保存。画角20/24mm、eye1620mm、設計座標 x,y、内側入口から開始し閉じた扉越え無し。
- 入口側：eye(4.85,11.85) aim(4.9,7.5,1.32), 24mm。左右木棚B/Cと製造見学窓を見せる。入口は背後であって入口を写すとは称さない。
- 売場中央対角：eye(2.30,10.60) aim(5.25,8.46,1.31),20mm。3対象全体（B/C/レジ）とパン源形状を同時に見せる。
- 会計→入口返し：eye(4.60,9.30) aim(7.0,11.65,1.32),24mm。レジと入口の建築関係を示す。
固定判定: 576 raw camera center rays/view, hero 3対象各6本以上かつ投影2.5%余白、旧床ray188から15%以上削減、旧27個のCG source-clear centroid以上、返しレジ/入口各6ray以上。経路100mm以下分割、目高1620、fixture actual raw horizontal AABBとnominal wall clearance≥230mm、near5 350mm、旧親画像やsource maskに後付け変更なし。ここではsource AO/props相互遮蔽は未評価、actual combined BVH、camera lens actual frustum、cloth/real optics/marks未確認。

## 実source static terminal: HOLD / 5 of 7
実 raw center rays: 旧 B21/C13/cash13/床188; 入口 B33/C30/製造窓42/床138/props27; hero B48/C10/cash16/床141/props23; return cash50/entry100/床52。全経路30+28 samples near5/fixture/wall条件合格。hero B棚投影 min(-.01866,-.06951), cash maxX1.03796、両方clippedで全対象fullの固定条件不達。hero visible prop centroid23<27。全7中2失敗は正当なHOLD。返しはレジの下端も切れるため、レジ全体の物証ではない。実レンダリング禁止、旧HOLDの読み替えなし。

## 別方式への設計判断
全対象1枚を無理に近接広角へ詰めると家具の端と画角が切れ、周辺歪みも増える。別の三ショット構成で、入口の比較的対称な二棚+製造窓（床ray26.6%減、source-clear centroid不減）、既に実BREAD1で認めた旧売場対角1枚を橋渡し、会計と入口を独立の正面/やや引いた24mm poseで撮影するのが自然。最後の姿勢はレジ全体が5%marginを持つ新事前検証を別に行う。failed heroの同一ID再測定も閾値緩和もしない。先行静的視認だけでは採否不明、actual combined BVH (source+32props) /continuous camera path/actual clipping/光学検証後、新keyframesのみ。動画生成は別、音/補間無し、既存sourceとfixture/price等不変。製造設備/陳列容量・衛生・動線など物理認証なし。今後高優先は実寸登録した会計台/POS/商品陳列支援、厨房設備欠損（oven）、建築壁面窓/看板の源データ、次に質感と照明、単なるカメラ編集で隠さない。
