# A3 ベクターPDF参考出力：監査と実装ロードマップ（source-only）

## 現行実装の事実
- drawingPdfBlob は通常の A3（420×297 mm、JIS尺度モード）出力。SVGを1400×990座標から2.4倍の3360×2376ラスタへ描き、jsPDFに全面画像を配置する。約203.2 dpi。画素だけでRGBA 31,933,440 B（30.45 MiB）、RGB 23,950,080 B（22.84 MiB）。Canvas・圧縮・PNG・PDFの一時バッファは別。通常A3回復経路・既存ZIP/PNG/JSON/DXFもそのまま保持する。
- drawingPdfVectorPreviewBlob／planPdfVectorDimensions.ts は限定された外形寸法線・縮尺バー・表題等のみネイティブ化するハイブリッド試作（その他の図形・テキストはラスタ）。全面ベクターPDFとは呼ばない。
- planSvgAsync と既存worker回復には所有者・時間切れ対策がある。新経路は別の一回限りworkerまたは明示的な独立出力とし、既存通常経路を置き換えない。
- jsPDF 4.2.1、svg-pathdataは既存依存。svg2pdf.jsは現在未導入。jsPDFのSVG画像化をベクター化と混同しない。既存SVG Canvas rendererは未知要素を読み飛ばすため、ネイティブ出力の検証器としてそのまま使用できない（純粋パーサのみ既知SHA入力の下で再利用）。
- tenantFrontageElevationPdf.ts、architecturalOpeningNativePdf.ts に既存の限定ネイティブ文字／図形ノウハウがある。新しい汎用PDFにコピーして既存挙動を修正しない。別のnative-only compilerで閉じた対応範囲を増やす。

## 実SVGの監査（現行実績、重いレンダリングなし）
| SVG | 物理寸法/尺度 | 図形の種類 | テキスト数 |
|---|---|---|---:|
| YORU native | A3・1:100 | path, polygon, rect, line, circle, ellipse, g, text/tspan, defs, clip/pattern | 64 |
| ATELIER native | A3・1:100 | 同上・天井ハッチpattern1実参照 | 77 |
| HIBIKI 改訂4本図候補 | A3・1:100 | 同上・exact source row7 corrected local reference | 63 |
| HIBIKI FP-01-Z01 | A3・NTS | rect 11, line 41, text 61, g | 61 |
| HIBIKI FP-01-O01 | A3・NTS | rect 9, line 73, text 97, g | 97 |

実際の本図3枚はM/L/H/V/Zのpath、rotate/translate、clip-path各2、stroke/fill opacity、stroke-linecap/join、stroke dash、paint-order stroke fill、中央及び回転文字、tspanを使用。定義markerは今回3枚で未使用、パターン実参照はATELIERの天井1種。SVG座標→紙面は x/yとも0.3mm/単位。図面上1:100の物理尺度なら1m=10mm=33.333333SVG単位。実SVGの表示線幅は値をそのまま0.3倍し、規格への推測で補正しない。実測3枚の明示最小stroke幅は0.21mm（既存一般実装コメントの0.13mmとは別）。

## 実践的な段階
1. 第一のベクター出力：HIBIKI 続き表2枚。本図を隠すのではなく、既存のV3/V4三枚のSVG ZIPを保持し、同じ二枚を別の参考PDFとして明示する。NTSのため本図の1:100を継承したと誤表示しない。a3ContinuationVectorReferenceV1.ts は正本のハッシュ固定された二枚だけ、閉じたrect/line/text/g grammar、9+7の行ID・記号、全テキストと物理座標0.3mm、線幅0.3mm既定を保持。未対応要素・未知入力・欠字・誤ったフォントはHOLD、一切ラスタフォールバックしない。native PDF出力前にセル文字の実font advance余白≥3 SVG、紙面420×297mm、源データID、ページ番号・NTSを検証。機械向け行ID一覧は参考PDFの添付manifestとして保持（閲覧可能な図面文字は元SVGと同一）。
2. 本図のネイティブ化。同じ正本SVGを、順序付き描画命令に変換する閉じたcompiler。第1次の正本3枚で使う rect/line/polygon/circle/ellipse/path M/L/H/V/Z、行列translate/rotate、PDF save/restore・clip（shell path）、GState stroke/fill alphaを実装。グループ透過の合成意味を推測しない。SVGの文字ベースライン、tspan位置、anchor、回転、stroke/fill paint-orderを独立実測。PDFの文字描画モードとアウトライン付文字が一致しない場合HOLD。使用patternだけ有限ネイティブハッチとして展開し、patternTransform・clip意味を保持。不明なmarker、SVG arc、underlay image等を見つけたら「全面ネイティブ」はHOLD（混在を別プロファイルとして明記する将来案）。図形・色・順序・IDを変更せず、既存正常SVG/PNG/PDF/DXFと並行。
3. 実際のPDF検証。独立Inkscapeから正本SVGのネイティブPDF参照を作る（アプリランタイムにはInkscape依存を入れない）。jsPDF出力との紙面・図形・文字・印刷座標を比較。先に一枚/末尾処理でメモリ上限を測り、その後本図＋続き二枚PDFを組み立てる。同一SHA正本を再利用し、ZIPや設計正本を改変しない。

## 日本語フォント（重要）
- 実5枚の文字コードポイント合計332、続き二枚は198。現在の限定tenant 587文字、equipment 600文字、opening 62文字、draft静的193文字の既存packはこの実テキストの複数文字を欠く。フォントがあるだけでは日本語出力を確認したことにならない。
- 既存のライセンス付きNoto Sans CJK JP Regular/BoldローカルTTCollectionの両cmapで全332コードポイントを確認（欠字0）。既存tenant font recipe同様、OFLの改名した独立TrueType派生、1 Unicode→1 glyph ID、メトリクス正本一致、両書体のハッシュを証跡化する。build-a3-vector-font-v1.py は実際のSVG・ローカルフォントSHAを検証し、明示的に指定された出力場所へ限定fontpackを生成するソースのみ（未実行）。フォントpack実測SHAを後で定数に固定するまでアプリ出力はHOLD。
- 実際のPDFで pdffonts embedded=yes、ToUnicode=yes、pdftotext の元日本語文字列・数値一致（改行・配置のみ明示的正規化）を確認。欠字、別字、代用書体、フォント非埋込、ラスタ画像化での回避は禁止。ユーザー任意名称に未対応文字が含まれる場合、正本を変えずPDFのみHOLD、必要文字の新しい明示packを追加する。

## 独立QAの事前基準（正式規格適合の代替ではない）
- pdfinfo/pypdf：MediaBox 1190.551181×841.889764 pt（420×297mm、許容0.01mm）、CropBoxが欠損しない、回転・UserUnit・意図しない縮小なし。NTS続き表/1:100本図を分離。
- pypdf/PyMuPDF：全ての図形にネイティブpath operator、PDF画像XObject数0（対象は画像なしの実SVGのみ）。尺度付き本図の1m=10mmなど二方向の実座標、寸法値、fixture/opening/zone ID＆個数をSVG/DXF正本と比較。PDF測定結果はCAD互換性・物理施工性の証明ではない。
- 日本語font埋込・Unicode復元・実文字のセル余白≥3 SVG、余白外/縮尺外テキスト無し。ネイティブadvanceを先に検証し、実PDFをInkscape/Popplerで読み、300dpi・同紙面の矩形/線/文字の輪郭・配置・重なりを独立監査する。文字アンチエイリアス差は固定した領域・幾何指標で評価し、一律ピクセル一致を捏造しない。元SVG画像参照は形状の独立QA比較のみ。
- 印刷プレビュー「実際のサイズ100%」の明示。校正用物理寸法バーを別参考テストとして用いる。実機プリンタの用紙設定・非印字余白は別実測。ベクター出力はCAD編集可能な設計正本ではないため、DXFはそのまま残す。
- 普通のA3ラスタPDF/ZIP/SVG/PNG/JSON/DXFは既存のA0/B/A1 raw完全一致と既存Dense HOLDを維持。初期は独立private flag OFF。ブラウザ実機確認前に公開や施工・申請/JIS適合の断定をしない。

## JISの根拠と制限
- 公式日本規格協会の規格情報（検索キャッシュ）：[JIS A 0150:1999](https://webdesk.jsa.or.jp/books/W11M0090/index/?bunsyo_id=JIS+A+0150%3A1999) は建築・建築構成材の基本製図に関する規格。店舗平面図の参照方向に適する。
- [JIS B 0001:2019](https://webdesk.jsa.or.jp/books/W11M0090/index/?bunsyo_id=JIS+B+0001%3A2019) は機械分野の部品・組立図を主対象とする。什器詳細等に別検討を要する。建築図面の一律適用根拠としない。
- 2026-12-29現在の公式ページ直接閲覧は[日本規格協会の年末年始停止告知](https://webdesk.jsa.or.jp/)へ転送、再開予定2027-01-04 09:00。検索キャッシュの概要以上を条文確認済みとはしない。また[公式B0001改正案公告](https://webdesk.jsa.or.jp/jis/W50M0070/?draft_no=647)は案であり施行済み規格ではない。最新版の確定と適用範囲、条文別チェックは公式閲覧復旧後に、法的に閲覧可能な版で行う。
- [JISCの規格説明](https://www.jisc.go.jp/jis-act/index.html)と[公式FAQ](https://www.jisc.go.jp/qa/)のとおり版・確認公示・法令引用を分けて扱う。本計画は設計出力技術の改善であり適合認証ではない。

**状態：source-only。新フォントpack・PDF生成・ブラウザ実機・CAD印刷試験は未実施。**
