# 概算什器価格表：数値の改行解消（BL007実画像に基づく独立静的監査）
## 確認済み問題
実画像: /tmp/bl007-next/actual/core2d-v1/apparel-cutaway-checkout-price.png（1440×900）。幅約300pxの右指標欄で製品名が長く、50,000円 が50,0／00円、120,000円 が120,／000／円、合計95万円 が95万／円へ分割。金額の桁の視認を妨げる。計算そのものは誤りではない。
実receipt: /tmp/bl007-next/actual/core2d-v1/browser-receipt.json。17件の登録概算各行、数量17・総額950000円（従来表示95万円）、切欠きレジ1件120000円、公式税抜参考価格92000円（資料一致1・メーカー価格未確認16・条件外0、登録概算とは別）。これらは変更禁止。
原因: MetricPanelの概算什器表は幅100% 4列自動table、長い商品名、styles.css .cost-table td.fixture-cost-exact { overflow-wrap:anywhere; }。右狭panelでは価格列の実幅不足。単にnowrapを全cost-tableへ付けると、大金額や長いSKUで横overflow/価格切れを起こす。メーカー参考表は既に別の製品全幅＋数値行のCSSあり。現候補は混同しない。
## 推奨1案（未実装）
概算什器表のみに専用classを付け、右panel狭幅に最適な2段式の明細行にする。table/row/cell/headerと既存data-role、aria-label、順序、計算は保持（CSS display変更でAT意味が失われる場合は明示roleで担保し、実ARIA tree確認）。商品名は1段目全幅、full wrap（省略なし、特に型番・最低高/白黒など実仕様を維持）。2段目は「数」「単価」「小計」の短いラベルと値を一体に並べる。数値は右揃え、white-space:nowrap、font-variant-numeric:tabular-nums、min-inline-size:max-content、overflow-wrap:normal。例:
    61-818-91-2 スマートエルボーハンガーラック（黒・最低高固定）
    数 1       単価 50,000円       小計 50,000円
数値群はflex-wrap、各群は flex:1 1 0/min-content/max-content制約で揃え、狭幅/極端な値では群丸ごと次段に移す。数値文字列の途中では絶対改行しない。名称のwrap、金額群のwrap、単価/小計の明確なラベルにより横overflowを回避する。ラベルは短く、視覚用ならaria-hiddenと既存正式aria-labelを保持、数値value要素にはraw文字列を保持。余計な説明を足さず、補助ラベル11px以上・数値12px前後、色は現token・整列による明確さ。tableヘッダは意味保持し、重複する視覚ヘッダは必要に応じsr-only（AT検証）。合計は現在の数量/formatYenを同じ文字列でnowrap表示（集計丸め方針の変更は禁止）。メーカー参考予算の税抜/根拠/送料施工値引等の警告、建築仕上げ表は既存UIを維持して比較対象外をpixel/DOM確認。
## 受入ゲート
1. baseline/candidate同一BL007 loaded.json、1440/390/320実画面。17行×単価/小計＋数量/合計の文字列完全一致。既存formatFixtureCostYenExact（無丸め）/formatYen（従来集計）/analysis/manufacturerReferenceBudget/CSV/JSONに変更なし。旧検証の直接td.innerTextが視覚ラベル追加で変わる場合、raw値spanまたは既存aria-labelを厳密に読むようoracleのみ更新し、金額を正規表現で丸めたり桁を削ったりしない。数量17、概算950000、参考92000、資料一致1/未知16、出典URL/課金範囲/警告exact。通常図面と出力bytes・価格・Undo不変。
2. 実DOM Rangeによる各数値valueのline count=1（数量も含む）、文字列が要素内に収まり横overflow0（tbody/表/右panel/viewport全階層）。表示文字切れ・ellipsis・フォント縮小禁止。各SKU名称全表示、同一価格桁を縦比較しやすい整列。普通行3群が同段、極端長い数値は群単位で折返し、ラベル値の対応が明確。右スクロール/keyboard focus/メーカー出典リンク44px対象の既存動作維持。
3. 独立stress入力で1,000,000,000円・12.34567円・0円・1e-7円・複数台subtotal・長ASCII/JP名を作り、既存formatの出力文字列と数量/合計の値をexact照合。大きい単価/小計が同段に収まらないときも横overflow0・数値行1・群ラベルを失わない。NaNは純testで「—」既存挙動（native input sanitizedなら実機仮装しない）。manufacturer表は別の出典明細・税単価ラベル・数が既存どおり。
4. 右panelの可視データ行高さはA/B実測し、一律減少を成功としない。名称全幅化で通常行の改行を減らし、桁の読み違いゼロを最優先。スクロール総高/表示行数が悪化する場合は見た目レビューと理由を記録、情報隠し・計算/数値短縮は不可。既存通常出力・参考価格・他cost tableスクリーンの意図外変化なし。
静的監査のみ（build/browser/source変更なし）。実ブラウザ検証・実端末/Windows/IME・正式アクセシビリティ認証は未実施。
