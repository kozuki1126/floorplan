# Apparel BL007 計画検証監査／次期の実証順
2026-12-25 JST. 静的監査・開発候補のみ。現リポ、既存サンプル、スコア計算を変更していない。
## 証拠
実画面 report.png SHA256 387e1ff6d0bd631a9a8043cbf402f633ede5bb1fbcf69f7c106663309809ef52; actual loaded.json SHA256 87f9accc7254828699f53f12ea80b68793f24a6c0eb69a5df79f7944aca8172a. validate.ts 7941dcc5f65819f93dd15eab81dfa7f6007c3684d4b41c3796c6fff38781ebfd; roomConnectivity.ts 756d05edbb5e941d2b429a8bba209c64692076c0272f5f097bb0dae5c58bb9a4; businessSampleDocument.ts b9b2ff4f22d9e990d297bd213a38eb776d9e1d801ea70b5a4b59511b9841ceb3; analysis.ts 26ed5ac74b2d6c92d7d1f96657bed376e58935b91324046b731855a4c69489a9.
## 現状の問題
6 errors×16=96、さらに少なくとも2 warnings×6で0/100。隠れた行の完全再現／実validateは未実施。点数を目標にしない。
* 真不足: レジ台BL007のみで電子POS未配置、支持未検証。収納8㎡/120=6.67%（ガイド8%=9.6㎡）、収納/試着室の実壁・開口0、入口奥行1m（旋回参考1.5m）、KALLAX壁固定未確認、鏡・看板ゾーン外、ペア間隔収納0.15<0.75m、試着0.13<0.6m、鏡対ラック0.445<0.6m。実際の施工・避難・荷重・プライバシー等を保証しない。
* 誤判定候補: z1には正規1.2×.45×2.1m棚と.765×.39×1.465m KALLAXがあるがgeneric shelf minimum W1.35 D.45 H.9m未満。z5には.954×.419×1.8mガラスケース。z4には9本の1.25×.47×1.16m garment rack (kind custom)。現行 floor genericの75%W/D・60%H・kind whitelistでは存在が未配置扱い。generic閾値は維持。
## 優先1: 独立の機能分類診断
小さいpure diagnostic: allowlist exact preset/shape/maker/model/source URL/寸法/床条件/用途、既知asset id/assigned metadata SHA256/bytes/revision全一致。workerでheavy GLBをimportしない。metadata照合はバイト認証ではない。assets不在、改変寸法/誤SKU/誤shape/外部asset/unknown用途は従来fallback。grade/点数変更禁止、最初は診断・実配置信頼性を独立レビュー。荷重/作動/取付未確認警告は維持。
- storage reference presence: okamura-63y6am-za75, shelf-open; near224940B rev0.1.2 SHA563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8
- sales rack presence: storeexpress-61-818-91-2-black-min1160, garment-rack-h-base-min1160; near138252B rev0.1.2 SHA848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6
- display reference presence: storeexpress-lateral-showcase-90-180, lateral-glass-showcase-closed; near299048B rev0.1.2 SHA4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2
- KALLAXは壁固定未知なので第一pilot operational適合から除外。asset pipelineが AnalysisInput/useValidation/worker/validateDesignScope にないため optional typed data/legacy fallbackから設計。generic設備の警告やユーザー設定、kind/価格/図面を変更しない。
## 優先2: 独立の業態改善variant
旧apparel16、BL00517、BL00717一切変更しない。次は別17fixture試験。
mm座標：KALLAX x2200,y250（stockと750）；fit1 x7400,y250、fit2 x8870,y250（600間隔）；鏡x7800,y4600；看板x2150,y10100；BL007 x4200,y1000（スタッフ1m、客側1m；正当な作業動線認証ではない）。
z1 x0,y0,W3900,D2500=9.75㎡(8.125%)；z3 x4000,y0,W2200,D2600；z6 x3600,y10500,W2800,D1500。他のzone＋routes [3200,3000,1350,6600],[6050,3000,1350,6600]保持。総zone98.7㎡、customer88.95/120=74.125%。静的AABB計測は17/17 zone内、fixture/zone/route正面積重複0、現行pair gap閾値下回り0（epsilon1e-8、壁・開口追加前のみ）。予約元履歴保持、残600×600を[5400,1000,600,600]に明示し非充足。BOM/調達/価格の追加なし。
## 優先3: 真の部屋/アクセス
z1 south y2500 door center x2500 W900/H2100 conceptual sliding、z2 south y2400 center x7950 W900/H2100 conceptual、外装entry y12000 x3700 W2600（entryMm既存manifest未消費）。明示wall + hosted openingを実際の図面・2D/3Dへ。passable opening app threshold W>=600/H>=1800/sill<=50mmは法適合判定ではない。敷居・壁厚・戸の移動領域・既存route・扉前クリアランス実再検証。仮壁/自動扉の推測追加や不可逆変更なし。
## 優先4: POSを本当に配置可能にする
Web3800P参考360×368×332、BL007高天板上の概念XY4325,1116、左右125/125、前後116/116の参考余白、H1232。BL007の支持未確認なので自動配置/数量/BOM/適合不可。台の実支持面/荷重・配線、メーカー組合せ資料、操作/客向きが判明後に明示的support。床置きWebSpeezaSL-S 1700×450×1380は別用途で600枠に入らず、generic register depth525にも届かないため機能分類問題と分離。
## QA
既存3種apparelのJSON/図面/価格/配置完全一致、旧genericの未配置警告維持。正規SKU/near metadata・寸法・用途厳密一致、false-positive fixture edit・foreign SKU・missing asset negatives、隔離validation-only proof→独立actual layout plan/3D/A3 PDF/DXF/CSV（壁/開口、寸法、残予約、警告表示）→全回帰。score結果は報告し、最高得点への調整禁止。実施工/JIS認定・荷重/固定・アクセシビリティは不明。既存source、ref変更なし。
