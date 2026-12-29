# 7業態・図面指定対応範囲の実データ監査（read-only）
source1388の実在登録済みプリセット／実寸GLB・source1391で準備した9モデルに対する既存native JSONの静的監査。実ブラウザ、現地施工、実際の配置・描画・動作・CAD認証ではない。最新の選択した7源ファイルはGit/SHA照合済み。LOCAL MART XFX12 元nativeは既存実CAD原本ZIPの正確なメンバー、SHIORIは保存済み元native blobを読戻し。代替・FOS書換え版は使わない。

|業態|全記録|床置き|9対象に含まれる床置き|
|---|---:|---:|---:|
|朝灯珈琲 東面・外庭|34|29|2|
|夜凪麺房 YORU|24|24|1|
|麦ノ庭 BAKERY XFX OFF|29|17|7|
|ひびき市場|28|28|9|
|ATELIER 8.4 施設参照案|13|13|1|
|LOCAL MART XFX12 OFF|33|21|8|
|SHIORI|15|15|1|
|合計|176|147|29|

全176配置記録、床147・卓上2・天井27（OFF照明）。49種類の床置きSKU、52種類の全SKU。176/176は現在の優先Near登録メタデータ（ID・storageKey・byteLength）一致、52種類の実ファイルSHA/長さも照合済み。実際に存在する機器の寸法と現行preset値に差なし。配置済み原本がない、未登録、モデルリンク不一致という記録はこの母集団には0件。CGで視認できない／棚内容物がない／外観HOLD／使い方不足は別課題。元9対象は7種類が既に配置済み、BS1-096とFOS片面はこの7案には未配置（製作不足ではない）。現在の床置き登録候補のうち、寸法・設置モードが一致するNearメタデータは91種類、そのうち49配置・42未配置（未配置42には明示的隔離試験3 SKU含む、通常配置認定や必要機器の不足とは別）。他の非配置候補も運用／対応要求未確定。

**旧166との差**：旧166の7原本指紋が未確定のため、10件の新規増分とは断定しない。検証できた同7元版は、朝灯 café-original30→東面外庭34（床1・天井3追加）、麦ノ庭17→29（天井12追加）、LOCAL MART21→33（天井12追加）、いずれも元ID削除／同ID SKU交換なし。元版合計148→選択した現版176（+28、床1・天井27）。YORU B1・original・ramen証跡のID・SKU・W/D/Hは一致。旧166はこの再現可能な分母と混用不可。ユーザーへの掲載は176/147/29をこの明示した7原本に限る。

## 次の3候補（既存原本の再利用）
|SKU|床記録数・業態|現行登録原寸|次の扱い|
|---|---|---|---|
|IKEA SANDSBERG 806.054.30 椅子|24（朝灯16・YORU8）|390×470×770 mm, Near v0.1.3, 216456B SHA3be43f53…|最優先。普通カタログの既存 effective-floor の椅子。個別render profile未設定のため、現行V2のprofile必須条件をこの厳密SKUだけで監査付き例外化する。shapeKeyを捏造せず undefined を保持し、floorを明示。|
|Panasonic SAR-350TVC|8（HIBIKI2・LOCAL MART6）|890×600×1500 mm, Near v0.1.0, 66852B SHA69496f02…|既存 floor profile と exact native SHAをそのまま追加。前開放・両側ガラス・固定3棚参考。停止/空、冷却/電力/温度/衛生/換気/容量/連結/荷重/据付占有未認証。|
|IKEA SANDSBERG 094.203.94 テーブル|6（朝灯4・YORU2）|1100×670×750 mm, Near v0.1.0, 147788B SHA1cf0bf4f…|既存 floor table-light profile。椅子は別SKU、自動席数充足・下部支持や人の離席を認定しない。|

3 SKUで38床記録、既存29→最大67/147＝45.6%（19.7%→+25.9ポイント）。これは対応候補カバー率、実際の配置変更や成功率ではない。9対象→12対象。ただし各候補が実native/ブラウザゲートに通過することが条件。3候補すべて既に現在のsource nativeリンク完了。新規GLB制作0・通常登録追加0。

### 原本上の縮尺・クリアランス監査
対象38体すべて四半回転。現sourceの他床体との閉包絡AABB交差は0、接触も0（壁・通路・扉・人体・運用の検証ではない）。椅子/テーブル最短50mmは両店舗でテーブル／椅子同士、LOCAL MART SAR350隣接ケース間20mm、HIBIKI同ケース等598〜610mm。fixtureTypeのfront900mm/side100mmは設計入力参考でメーカー作動/離席条件ではない。小間隔を施工・安全・通路合格とは認めない。椅子引出・座る人体・席間/HACCP動線・冷蔵前方/背面サービス必要量未確認。床置き厳密ボディ包絡の確認と、物理適合は別。

## 次の小さな独立ソース改修（1391実ゲート後のみ）
現在のV2 modifierを既存狭い9ピン→12ピンに再資格化する別候補。前9ピン／V1／通常App・Editor・Reducer・Undo/Redoを変更しない。SAR350/TABLEは既存profile必須のままexact SHA/bytes/revision/W/D/Hを追加。椅子だけ明示的な `allowProfilelessChair` ピンとして、SKU完全一致、kind=chair、render profile不存在、catalogNativeManifestの既存effective-floor・実寸・SHA・byteLength・revision全部一致、shapeKey undefined・明示floor。別のprofilelessモデルまたは未登録/隔離モデルは一律拒否（一般化はしない）。`fixturePlacementMode` の既存effective-floor整合のみ利用、普通profile/registryに新しい定義を追加しない。既存0.1mm中心・4方向の閉包絡衝突、明示確定、history CAS・新規1 fixture/type・既存assetリンク・Undo/Redoを保持。9+3の全source rawピン、座標・回転、床外/壁/既存fixture/レベルlock/asset ID、候補変更・stale、どの3D source参照（FOS double/BL031/BL032）も誤追加しない負例。全既存フラグdefault byte parity、実ブラウザ別ゲート。ユーザーに現在実際に配置できるようになったとは未検証の時点で言わない。
