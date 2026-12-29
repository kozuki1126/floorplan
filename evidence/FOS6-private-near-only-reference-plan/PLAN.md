# FOS両面完成棚の生成済み→未登録→隔離参考モデルへの移行案

判定: **generated / not registered**, source dimensions/raw technical PASS, whole product visual/physical HOLD. 既存6台private正本のraw/CAD/CG証拠は本番登録証明ではない。元KZ 6台やBL027部品要求を自動充足しない。現行レイアウト/予算/台帳/コードは変更していない。

## 実軽量証明
V1 verifierはGLB全ノード数を描画メッシュ数と混同して入場HOLD。V2は同一原本の非描画親ノード1（五子ノード0..4、sourceSKU/nominal/config）、描画ノード5のexact構造と同じ5 material groupsを別に確認。5role/LOD、opaque double-sided、texture/vertex color/animationなし。3 LOD SHA/bytes/raw原本、実studio visual HOLD、既存registry/catalog/ledgerに候補なしを確認。Mid/Far 468/372triは証拠のみ。Near 492tri/5drawで新規モデリング不要。実runtime認証、Fast、通常出力、物理支持、実登録は未実施。
公式商品ページ W1200×D880×H1500、底板2・上段4・ブラケット8、60kg/段メーカー参考、税込価格のみ26900円。公式価格税抜推定を入力せずnull、数量・予算影響0。旧SKUは歴史資料＋別販売資料、現ページ本文のSKU字面未確認。実奥行/施工許容/取り付けFL/接続部材・荷重は未確認。参考FL100/650/1200は独自姿勢で可動機構なし。

## 先に実施する台帳ステップ
ledger-proposal-not-applied.csv は既存asset-ledger同一列、候補未登録と明記。新しいpreset IDを確定していない。正本台帳のIDと整合する時点で別gateを経て追加。business backlogには既存BL-003/BL-027/BL-049と別商品全体、未確定数量を新規要求候補として記録し、BL番号を先に予約しない。既存6台のprivate履歴は別。正式登録数を増やさない。
descriptor-data-not-runtime.json は既存W900/RCS612N FloorTrial契約に沿うデータ型候補、material name/tri/rgb/metal/roughの実GLB exact値。型検査は未実施。runtimeにimportしない、源寸法/近景SHAは確定値のまま。

## 具体的な隔離Near-only実装候補（後続、未実施）
既存 W900/RCS612N trial の **同一保証** を再利用できる。W900実装の詳細を省略した新しいshortcutを作らない。現在はsource-only、公開機能の追加なし。
- src/types.ts / storage.ts: 独立shapeKeyを追加する場合、v4のみ、raw pre-normalizerで無効なhost/support/child/adjustment/MIME/寸法・rotationを拒否。何もない旧型式のmigrationはしない。保存/Undo/Redo/旧正本全項目不変。六台private old IDsを暗黙移行しない。
- src/data/fixtureAssets.ts カタログ、src/lib/builtinAssets.ts + src/lib/verifiedImportRegistry.ts は別候補ID、原本Near bytes32204/SHA0745b291…、exact公称1200/880/1500、floor。元GLBのextras/nameを資格にせず実byte hash。Mid/Farは別実測後のみ。既存カタログ検索は「隔離参考・視覚HOLD・支持対象外」の明示ラベル、未認定品を通常builtin結果や通常積算に混ぜない。既存実装が全trialを「builtin」表示するため、別閲覧または専用明示フラグで出現する契約を先に設計する。普段の一覧・クリック即配置は変えない。
- src/lib/rcs612nTrialContract.ts exactTrialAdmission をreuse（実SHA/製造元/型式/sourceURL/shape/kind/nominal/raw座標/ownedLevel/一意ID/型/assetId+storage+MIME/actual authenticated Near/childなし）。
- src/lib/rcs612nTrialRoles.ts assertOpaqueTrialRoles をreuse（実5 material groups、MeshStandard opaque, 5draw、normal/色・rough-metal exact、texture/lightなし）。Near AABB x1.2 y1.5 z.88、底面0、uniformScaleMicrounits1,000,000。GLB envelopeの既存round-trip source実測以上を主張しない。
- src/lib/fixturePlacement.ts: refs候補判定で isSurfacePlaceable=false、仕込元fixtureSupportPlane=null、child/host/support両向き禁止。高さの変更は認証外。棚載置スナップや物理荷重を許可しない。物理支持の別検証が終わるまではCG-only propsのみ。
- src/components/ThreePreview.tsx: W900 Near-only隔離importと保存に沿い、Fast/自動LODをskip、誤同定時は一般proxyに切替しない、normal GLB/CG GLBの対象visible fixture render root one exact authenticated sourceであること、失敗時は候補出力HOLD。旧通常エクスポート挙動は変更なし。中景遠景は未統合。
- drawing/export: 既存Editor2D/planSvg/fixtureDrawingSvg/Dxfは片面FOS/黒KZのshapeに流用せず、必要なら寸法矩形＋参考labelのみ、両面2底板+4上段の存在と公称床面W/Dを別表示。図面から物理支持/組立認証を推定しない。正本SKU/六台位置/対象領域の差と通常PDF/PNG/ZIP/DXF exactを確認。
- price: display に税込源情報だけ。税抜金額null、quantity recommendationなし、費用自動計上なし。既存price ledgerの課税や発注ルートを触らない。
- UX採用 gate: isolated source unit/role/auth/negative cases、1 fixture先行実CAD/raw/normal（原本寸法等、独立実ファイル監査、改変1byte、偽manifest、wrong SKU/shape/LOD、scale/support/host/child/null height, asset absent, layer hidden, wrong fixture owner, storage restore, 旧普通出力同一）。次に未統合visual HOLD、Fast off、デスクトップ/mobile、full regressionがactual PASSするまで枝登録禁止。6台private比較は別fixture roster actual、同視点で両奥行/通路/天井/CAD/A0-A1復元検証；商用現場適合/見栄え認定なし。物理組み立て未確認のまま試す場合は隔離計画参考のみであり、正式完成モデル・一般ユーザーカタログへの提供とは区別する。

**最小次タスク**　既存原本の再生成ではなく、台帳候補の正式分類→隔離Near-only private trial契約のsource-only実装とテスト。現時点は台帳とdescriptorの提案だけ。元台帳・main・正本変更なし。
