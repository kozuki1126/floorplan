# 開扉／正面給排気の方向依存アドバイザリー V1（非採用ソース候補）

目的：同じ原寸什器が壁を向いていたことを見逃すケースを、既知の製品資料だけで設計中に検出する。**自動回転・保存/配置変更・価格変更・安全/施工/放熱適合判定は一切行わない。** 普通の資産や未知型番へ方向や操作範囲を推測しない。

## 再利用する1504原本／候補の分離
- `src/lib/geometry.ts`：`fixturePolygon`（回転後形状）、`orientedFixtureFront`（前面−localY）、`polygonIntersectionArea`、`polygonArea`、`resolveProjectFootprintRegions2D`、`orientedSegmentRect`。製品側方図示は左右へ保守的に展開した**分割矩形**だけ追加。
- `src/lib/fixturePlacement.ts`：`fixturePlacementMode`、`mrs060Nominal`、`rts90Nominal`、`src/lib/verifiedImportRegistry.ts`：`verifiedNativeManifestForPreset`。選択の型番/shape/kind/原寸/明示floor/階/fixtureType/登録Near id・storageKey・SHA catalog・サイズの厳密一致を要求。これは登録元の識別でありライブGLBバイト/rendererの編成を認証しない。RT120原本の扉+Z raw role、ThreePreview VerifiedNativeFrontAlignment π（前面−localY）を既存実証から使用。
- `planExactFloorFixtureHeading` は将来ユーザーが別途手動回転を選ぶ入口であり、この候補は**importもcallもしない**。既定値を変更しない。既存 `InspectorDiagramMeasurementDisclosure` の native details/summary と Enter/Space の親伝播防止だけを踏襲する。
- `Inspector` propsにはproject/levels/assetsの全authorityがない。将来rootのApp側で選択1・計画表示・現在source整合を確認して結果を計算し、Inspectorにread-only propとして渡す。内部から欠けたデータを推定しない。
- 今は4つのファイル（純粋計算と focused test、単一disclosureと SSR test）のみ**evidence**に格納。通常App・Vite・既存Inspector・既存文書・台帳・モデル・価格に未接続。正式採用・公開なし。

## 対象3SKUの出典と区別

|SKU|閉時参照 D|開時全奥行・前方増分|側方|正面給排気資料|
|---|---:|---:|---:|---|
|MRS-060FWSR2-15|743.5mm|1262mm / 518.5mm|図示227mm|**数値なし**。背面吹出、前面吸込。背面図示50mmを最小要求扱いしない。|
|RT-120MNCG-ML|626mm|1007mm / 381mm|図示146mm|**数値なし**。背面・側面排気、前面機械部吸排気。|
|RTS-90STD|459mm（公称450mm）|**未評価**（引戸軌跡0と見なさない）|**未評価**|正面吸込・吹出500mm以上というメーカー説明書の別条件、登録閉時前面から全幅保守帯。|

- [MRS-060FWSR2-15メーカー図 2025-03-28](https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf)。既存実Native2店舗とNear712triの静的背面/開時証拠、`evidence/mrs060-oriented-sample-rear-clearance-audit-v1-20261230/`。
- [RT120 D22287 2023-05-21改訂](https://www.hoshizaki.co.jp/dimensions/RT-120MNCG-ML_D22287.PDF#page=1)。既存実East34の静的証拠、`evidence/east34-milk-p0-existing-rt120-orientation-gap-v1-20261230/`。
- [RTSシリーズ メーカー取扱・据付工事説明書 L1S105-03 / 2212、p27](https://pro-chubo.com/cps/manual/m/55201.pdf#page=27)：型式RTS-90STD、公称900×450×800mm。 [p32](https://pro-chubo.com/cps/manual/m/55201.pdf#page=32)：本体設置余裕約10mm、高湿時等の結露対策約50mmは状況別。 [p33](https://pro-chubo.com/cps/manual/m/55201.pdf#page=33)：正面機械部給排気確保の50cm以上というメーカー条件。原本の数値と用途を分離して記録、図像や本文を転載しない。このルールをMRSやRT120へ転用しない。既存Near閉時参考459mm（公称450+前方9）はアプリ原本、その前面から全幅で保守的な500mm帯比較。機械室の実開口位置・熱/換気挙動・据付条件は別途。
- **RTSの新しい実静的監査**：既存East34 Native SHA `a856a802…`、本体仮案[6900,250,900,459]／rotation180、正面給排気帯[6900,709,900,500]。実Native既存29床什器/3壁全ストロークとの正面積交差、床/厨房外面積全0。原候補未追加。標準Python読取専用 actual exit0 0.103s。 `rts90-front-band-actual.json` はactual原本、`rts90-front-band-audit.py` は同じ算術・source pinの再現ソース。既存milk要求未充足、追加機器採否未決。

## 受入仕様／試験（source-only、未実行）
1. exactモデル3つのみ判定。他SKU/欠損presetはnot-applicable（無表示/合格ではない）。同presetでも寸法やNear割当不一致、階不整合、回転がcardinal以外、調整/支持子、誤った型式/出典、重複ID/キーはnot-assessed（合格表示なし）。
2. 閉時本体、MRS/RT120資料開時前方余分、両側保守余分、RTS正面給排気の単独帯、Native fixtureType現入力の前面/左右帯を別比較。成分ごと床輪郭・全壁中心線厚矩形・他床什器・Obstacleへ実正面積。微小判定閾値0.01mm²、接触辺は面積にしない。帯/対象重複面積を足して全体安全値にしない。既定900/100や500を汎用入力として注入しない。未確認の開時/給排気はnull。旧例MRS LOCAL A開時壁残13mmだが現前面設計帯に警告／HIBIKI A開時壁交差168960mm²、床外118272mm²、B合格表示ではなくこの限定範囲で重なりなし。RT120 A開時床外195452mm²/前面帯780000mm²、Bなし。RTS B暫定帯0、同帯へ障害物を入れれば給排気参考旗、操作旗とは別。
3. 初回はv4単一矩形・穴なし、cardinal選択・床置、テナント共有部/階段等なし、256blocker上限に限定。床輪郭と壁を混同しない。開口を壁から差し引かない保守矩形を使用、壁継手/開口/高さ/弧/手足/実通行未確認。無効な位置・寸法・壁・帯・他条件でfalse cleanにしない。
4. One native details summaryのみ、警告または限定コメントと安全/施工未確認を折り畳み中も保持。展開時に出典、型番、方向、閉時/開時資料・RTS500・設計入力・個別要確認を表示。操作ボタンなし、0とunknown区別、44px、既存Tab/Enter/Space/Escape/画面フォーカス保持。SSRでdetails初期閉・1 summary・unknown非表示・HTML escape、実UI 320/390/1440別確認。
5. **未実行**：このTS候補/テストはソースレビューのみ。現在実行環境read-onlyかつMemAvailable約4.475M KiB（従来4.5Mゲート未達）。勝手なワークスペース書換え・全clone・Vite/ブラウザ・テスト再実行なし。将来root承認の別scopeでソースpin照合→対象focused/TS、既定A0/B/A1を同一authorityで比較、標準日常出力・通常GLB/ZIP/JSON/価格・Undo履歴が変わらないことを確認。No native heading API call in this advisory; real manual rotation is separate task.
