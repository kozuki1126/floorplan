# floorplan 出力仕様書（v3）

## 共通原則

- 直接出力は現在の `activeLevelId`、ZIPは全階を対象にする。
- 画面と成果物は同じ `FloorplanDocument` を入力にし、対象階ごとの要素数・位置・工事区分を一致させる。
- 正本モデルの座標単位はm、図面寸法の表示単位はmm、文字コードはUTF-8。ファイル名にはサニタイズ済みのプロジェクト名・階名を使う。
- 成果物内の生成時刻、PDF metadata、ZIP内entry時刻とZIPルート日付は `FloorplanDocument.updatedAt` を正本にする。同一ドキュメントと同一renderer出力から壁時計に依存しない同一byte列を再生成する。
- 全出力は初期検討用であり、施工・申請・法規適合用の最終成果物ではない。
- 建築図面の一次参照は `JIS A 0150:1999`、横断参照は `JIS Z 8310:2010`、`JIS Z 8311:1998`、`JIS Z 8317-1:2008` とする。`JIS B 0001:2019` は機械製図の適用範囲に限る補足参照であり、本アプリはJIS認証・完全適合を標榜しない。各規格の版と有効性はリリース監査時に再確認する。

## SVG

- `width="420mm" height="297mm" viewBox="0 0 1400 990"` のA3横・編集可能なベクター平面図。紙面物理寸法とviewBoxの縦横比を一致させる。
- 外形、グリッド、ゾーン、実厚壁、壁芯、工事区分、新設/既存/撤去、扉スイング、窓、通路、天井、什器、障害物、可視下図、寸法、縮尺バー、ゾーン表、建築要素集計、対象階、タイトルブロックを含む。
- A3設計図は1:50から始まる1-2-5系列の標準尺度を自動選択し、タイトルブロックとmachine-readable metadataへ尺度、mm単位、規格参照、非認証であることを記録する。表示尺度はA3へ100%で印刷したときだけ成立する。A4帳票へ任意縮小した参考図は `NTS` とし、縮尺バーで判断する。
- SVG rootと`drawing-output-contract` metadataへ`projectId`、`levelId`、人間向け`drawingNumber`、schema version、`updatedAt` revision、drawing profileを記録する。階配列の並びで変わり得る`FP-01`等の図番とは別に、`projectId + levelId + drawing profile`からなる`stableIdentity`を保持し、機械連携は後者を正本とする。
- 外形・離隔・建具の寸法値は整数mmで表示し、単位はタイトルブロックへ明示する。
- 印刷時の最小文字、注記レーン、スケジュール継続行、クリップ範囲を固定し、文字重なりを回帰画像で検査する。入口側外周では、外形寸法、ファサード概要、材料・サイン仕様、道路側表示を別レーンへ置き、隣接baselineを22 SVG unit（A3上6.6mm）以上離す。庇投影が大きい場合は標準尺度を保ったまま上方へ再配置し、収まらなければ次の1-2-5系列尺度へ下げる。
- ブラウザでのSVG文字列構築は長寿命のinline Web Workerで行い、`svgBlob`、PNG、A3/A4 PDF、ZIPの既存Promise/Blob APIを変えない。Workerは同じ`buildPlanSvg`と入力を使用してbyte-identicalな決定性、尺度、lineage、表の全文を維持する。Worker非対応またはCSP/実行失敗時はmain-thread同期生成へ黙って退行せず書き出しをfail-closedにし、`worker-unavailable`または`worker-failure` telemetryとUIエラーを返す。SSR/単体テストだけは`synchronous-test-fallback`を明示する。応答clone失敗または15秒の安全timeoutでは当該Workerをterminateし、全pending requestを明示的にrejectして次回要求で新規Workerへ復旧する。

## PNG

- 上記SVGをCanvasへ描画し、既定 `1960×1372px` で出力する。
- SVGと同じ対象階、可視要素、色、注記、タイトルブロックを保持する。

## PDF

- `A3設計図PDF` はA3横420×297mm、標準尺度、mm寸法、タイトルブロックを持ち、A3へ100%で印刷する図面出力。SVGを約203dpiでラスタライズして固定紙面へ配置するため、編集可能なベクター正本はSVGとする。
- A3設計図PDFのrasterは同じexport Worker内で完結する。Chromiumは`image/svg+xml`を`createImageBitmap`でdecodeできない（Worker・main thread共通）ため、Workerは`buildPlanSvg`の出力を`svgCanvasRenderer`で直接OffscreenCanvas（alpha無し、CPU backing）へ描画し、RGBを`CompressionStream('deflate')`でFlateDecode化して`FLATERGB`としてjsPDFへ渡す。jsPDFのPNG再decode／再圧縮（A3 2.4xで約8秒）は通らない。描画対象はplanSvgが出力するsvg/g/rect/line/circle/ellipse/polygon/polyline/path/text/tspan/image、pattern、marker、clipPath、transform、paint-orderに限る。
- export panel表示時にidle callbackでWorkerを起動し、図面fontのmeasure／glyph rasterを事前に温める（`warmup` request）。warm-up失敗はそのrequestだけをrejectし、Workerを破棄しない。PDF telemetryは`rasterPhasesMs`（draw／rasterise／rgb／deflate）を併記する。
- `PDFレポート` と階別 `plan.pdf` はSVG平面図を基にしたA4縦の初期検討・検証帳票。帳票内参考図は任意縮小のため `NTS` とする。
- PDFのFile IDはcanonical documentに`projectId + levelId + drawing profile`を加えて決定的に生成する。同じ入力・同じscopeは同じID、別階またはA3設計図／A4検証帳票は異なるIDとし、Title・Subject・Keywordsにも同じproject／level／profile／revision lineageを保持する。全館帳票は`levelId=building`、`drawing profile=a4-building-report`とする。
- 日本語はブラウザ描画結果を利用し、環境依存フォントの埋込み差による崩れを避ける。
- 対象階と建築要素集計を明示する。直接出力はUIの検証表示切替に依存せず現在階だけを再検証し、ZIP内の階別PDFも各階を独立再検証する。
- `project/report.pdf` は全館サマリー表紙と全階の階別ページからなる統合PDF。現在の3D画面は階スコープを特定できないため統合PDFへ誤添付せず、`views/3d-preview.png` に独立収録する。

## DXF

- AutoCAD R12相当のASCII DXF。
- モデル空間はm単位・1:1（`$INSUNITS=6`、`$MEASUREMENT=1`）とし、座標を原則0.001m（1mm）精度へ正規化する。登録什器W/Dが小数mmの場合のみ、当該什器外形LINEの座標を0.000001m精度とし、登録寸法のmm値も保持する（従来AGVの精度は維持）。建築・建具・投影寸法の正規化は変更しない。寸法注記はmm表示。`DRAWING_PROFILE` コメントへJIS整合の建築初期検討図・非認証であることを記録する。
- 主レイヤー: `SHELL`、`ZONE`、`FIXTURE`、`OBSTACLE`、`TEXT`、`DIMENSION`、`CEILING`、`WALL_EXISTING`、`WALL_NEW`、`WALL_DEMOLISH`、`WALL_CENTER`、`OPENING_DOOR`、`OPENING_WINDOW`、`OPENING_PASSAGE`。
- 壁は実厚の両側線と壁芯を工事区分別に出力し、扉・窓・通路の各開口幅では両側線と壁芯を分断する。開口端の方立てと扉スイング／引戸記号／窓三線は開口種別レイヤーに分ける。
- `DIMENSION` には外形の間口・奥行の補助線、寸法線、端部ティック、数値注記を実体として出力する。天井の名称とFLも注記する。
- R12 ASCII互換を優先し、DXF内の非ASCII名称は安全なASCII代替ラベルへ正規化する。元の日本語名称はSVG・PNG・PDF・CSV・JSONに保持する。
- group code 999の`DRAWING_LINEAGE_V1`へproject ID、level ID、drawing profile、revisionをUTF-8 hex chunkでlossless収録する。短いASCII summaryも併記し、Unicodeまたは長いIDでも160文字制約による同一性欠落を起こさない。
- `FACADE`は主ファサードだけでなく、有効階の全outer／courtyard辺を1mm座標で収録する。各辺はgroup code 999の`FACADE_BOUNDARY`／`FACADE_BOUNDARY_LINEAGE`／`FACADE_BOUNDARY_MM`コメントに立面ID、edge ID、set／region／ring lineage、role、edge index、始終点・長さの整数mmを保持する。160文字を超えるIDまたはUnicode IDは短いboundary REFに結び、`FACADE_BOUNDARY_LINEAGE_V2`のUTF-8 hex chunkと`FACADE_BOUNDARY_MM_V2`でlossless復元する。

## GLB

- Three.js `GLTFExporter` によるglTF 2.0 Binary、単位m。
- 床、ゾーン、壁、開口、天井、柱・障害物、什器、読み込みGLBを現在の3Dワールド位置で出力する。
- グリッド、選択輪郭、接地影、照明、カメラなどの補助ノードは除外する。
- 同一GLBのキャッシュ/pivotラッパーにより表示ノードを二重出力しない。
- GLB実バイト監査はnode `extras`の安定ID、階、ファサード／垂直動線role、整数mmに、当該nodeのmesh参照とmatrix／TRSを結合し、非数値／非整数mm・単位不一致・transform改変をhard failureにする。canonical semantic geometry SHA-256とfull GLB SHA-256を同一入力2回で一致させ、意味論＋配置とmesh bufferを別々に拘束する。GLTFExporter warningは0件を必須とし、非対応材はexport staging内だけで意味論付きのGLTF互換材へ変換する。

## CSV / JSON

- 面積表・什器表はUTF-8 BOM付きCSV。各行に永続 `ゾーンID` / `什器ID`、`階ID`、`階名` を含め、直接出力は現在階、ZIP同梱版は全階を収録する。面積表のm座標・寸法・面積は従来の小数3桁、登録什器のW/D/Hは入力精度を保持するmm表記（最大小数6桁、整数は従来どおり）とする。建築・建具寸法、SVG・DXFの座標と投影寸法の既存精度契約は変更しない。
- 什器表のみ、入力XY座標（m）は最小3桁／最大小数6桁、回転後の平面投影4列（mm）は最大小数3桁で表す（いずれも最小表示単位0.001mm、不要な末尾ゼロは省略）。整数mmの既存表現は維持する。数値表現の丸めであり、実物・測定精度やDXF精度とは別。列名・列順・単位・登録寸法・元JSONは変更しない。固定3桁の文字列を前提にした外部処理は小数可変桁へ対応が必要。
- 値が空白文字の後を含め `=`、`+`、`-`、`@` で始まる場合は先頭へアポストロフィを付け、表計算ソフトの数式注入を防ぐ。
- JSONは `app: 'floorplan'`、`version: 4` と正規化済み `project.footprint` を持つ完全なドキュメント。object keyを辞書順へcanonical化し、負のゼロを0へ統一する。NaN/Infinityを`null`へ黙って変換せず出力をfail-closedにし、読込→出力の往復で参照・階所属・永続形状ID・有限数が変化しないことを保証する。

## ZIP

```text
<project>/
  project/
    floorplan.json
    zones.csv
    fixtures.csv
    summary.md
    report.pdf
  drawings/
    levels/
      <NN_safe-level-name>/
        plan.svg
        plan.png
        plan-a3.pdf
        plan.pdf
        plan.dxf
  views/
    3d-preview.png
  models/
    scene.glb
  assets/
    underlays/<asset-id>_<safe-file-name>
  README.txt
```

- 単層を含む全階を `01_...` から始まる階別ディレクトリへ保存し、SVG・PNG・A3設計図PDF・A4検証レポートPDF・DXFの各図面にはその階の要素と下図だけを含める。ルート直下の重複図面は作らない。
- `project/zones.csv` と `project/fixtures.csv` は全階表、`project/report.pdf` は全館表紙＋全階ページ、`summary.md` は階列を含む全館概要。いずれも全館を再検証する。階別PDFは各階だけを再検証した平面図レポートとし、別階の指摘を混入させない。
- `views/3d-preview.png` は非空入力、`models/scene.glb` はGLB 2.0構造検査に合格した入力がある場合だけ同梱する。破損GLBは「未収録」として2D成果物を継続する。
- `README.txt` は実際に同梱した3D成果物だけをパス付きで列挙する。画像またはGLBが未生成の場合は、それぞれを「未収録」と明示し、3D初期化・生成失敗時も2D成果物のZIP生成を継続したことを示す。
- ドキュメントの下図から参照中で、取得できた画像アセットだけを `assets/underlays/` に同梱する。格納key、正のmetadata byteLength、実blob長、実バイトから判定したPNG/JPEG/SVG MIMEがすべて一致しない下図は、SVG/PDF/ZIPからfail-softで除外する。履歴だけが参照するblobの回収はZIP生成とは分離する。
- ZIP内容、全階構造、ファイル名、CRC、全ファイルの非空、各形式の階混入、下図アセット同梱を自動テストする。

## リリースゲート

- SVG/PNG/PDFの視覚比較、DXFレイヤー/要素数、GLBノード/境界、JSON往復、ZIP全階構成が合格すること。
- active階を切り替えた直接出力で、別階要素が混入しないこと。
- 文字重なり、欠落、空ファイル、0-byteアセット、未処理例外がないこと。
- SVGの紙面寸法・縦横比・尺度metadata、A3 PDFページ寸法、A4参考図のNTS、DXFのmモデル空間1:1とmm寸法注記を機械検査すること。
- 2階以上のZIPで、階別A3／A4 PDFのFile ID・Title・Subjectが階／profileごとに非衝突で、同一入力の再生成では一致すること。SVG stable identityが階配列順序から独立し、DXF lineageからproject／level IDをlossless復元できること。
- 34ゾーン相当のfresh SVG書き出しで、busy表示完了をクリック後100ms以内、main-thread最大long taskを100ms以下、総生成を500ms以内とする。`floorplan:export-performance`でbusy paint/完了、`floorplan:plan-svg-performance`でworker build/total/coordination/modeを採取し、SVGのzone数・外形寸法・尺度・lineageが同期正本と一致することを確認する。single-file buildはWorkerをinline化し、`dist`へ追加chunkを残さない。
- 再現入力は `evidence/round14/fixtures/round14-34-zone.floorplan.json`（native v4、34ゾーン、12,000×16,000mm、project/level/revision固定）を使う。`round14ExportContract.test.ts`はimport往復、同期正本とのSVG一致、34件の全文表、外形寸法、lineageをbrowser-independentに拘束する。PDFについては固定1pixel FlateDecode RGBを渡すWorker共通assembly境界のMediaBox／File ID／metadata／DeviceRGB image／決定的SHA-256を検査するが、34ゾーンSVGを実rasterしたA3 PDF content hashの代替とはしない。実ブラウザのbusy first paint／PerformanceObserver long task、実Worker raster PDFの内容とhashは`node scripts/run-export-acceptance.mjs`で別途合格させる。

## 開口符号＋建具表（検索可能PDF・試作、独立任意出力）

- 出力タブの既存建具表開示内に任意操作「開口符号＋建具表PDFを保存（試作）」を追加する。選択中の階、正本SVG、実開口識別、尺度、資料入場条件を照合し、建具表と開口符号の指定文字列だけを検索可能なPDF本文として出力する。対象外の図形・表示、通常A3、旧建具表PDF、既存JSON/SVG/DXF/CSV/GLBは別の既存出力として維持する。新規PDFは `*_A3_opening_marks_searchable_preview.pdf`、独立の試作用profile `architectural-A3-opening-marks-native-diagnostic-v1` とし、既存出力へ暗黙代替しない。
- 1:50/1:100の登録開口D01/W01/P01（各3符号＋6建具表runs）、派生E01（1符号＋2表runs）の現行公開操作を、A0/B/A1で355/356/356=1067項目検証。新出力の文字抽出、ToUnicode・原図座標とjambの対応、原本画像の対象外raw/300dpi差0、旧AOP2再出力と通常7原本byte exactを独立確認。旧AOP2／通常出力と新profileの識別を保持。古い全worker起動数ゼロ判定HOLD、旧standalone font audit HOLDは別記録とし、現在の実Appでは個別ビルドscript SHAと生成URLにより既存起動の検証/通常図面準備workerと開口専用workerの役割を確認した。開示または起動のみで開口用フォントの取得／専用workerの起動をしない。
- 390/320px代表DWP50の候補B-only各161、計322項目合格。Desktop Bと通常7・両native PDF raw一致、UI操作・44px/横方向溢れ、独立文字/非対象画像mask合格。ただし全縮尺・全端末・mobile A0/B/A1の保証ではない。無効資料4ケース、遅延pack中の閉鎖、実Undoによる元正本復帰、同サイズ破損fontの拒否、file://の共有ローカルpack選択（未選択/破損拒否/正規選択）を独立検証。旧Undo selector誤条件HOLDは別記録とし、実ユーザー経路で再検証。候補独立の負条件/オフライン832項目合格。全2221実項目、無断fallback/別profile/不審worker・font取得なし。ローカルフォント／OSの未確認互換性は未認証。
- JIS A 0150等を参考にした設計資料であり正式な規格適合、施工・申請・現場の正確性は認証しない。通常A3の現行公開操作検証は独立した別スコープ（旧ペーパー比較のHOLDを改称しない）。
- 別枠の現行通常A3 DWP50代表1440px quiet A0/B/A1は225項目PASS。現行通常PDF/JSON raw before/after/cross全一致、PDF SHA95743a83d2f6c2e1333a5f70bfbf8930f15c38767817c803a4bb69654fc7b17e、両 trailer ID 1413AFC7169688F68958AE57BE0D1358、419.9996×297.0001mm・3360×2376 raster1枚、native通常worker返信1761/1150/1034ms（≤15s）、click+save 1.872/1.238/1.110s。現行raw比較のみで歴史独立比較は使用せず、古い通常UI HOLDを別保存。新出力2221項目と通常A3代表225項目を合わせて、異なるスコープの2446項目合格。
- 対象13ファイル77テスト・型検査・Vite合格。全426 suites／4,421 tests PASS（348.04秒、Git190cff24f33f5af0e9fca472a9a5537f69afc005）、docs317/0。現行実証、過去のHOLD、役割識別の独立試験、現行通常A3と歴史独立比較を区分して `evidence/aop3-public-20261227/` に原本・復元マニフェストを保存。各原本のローカル復元、分割のSHA256とGit object SHAを照合。開発版への任意出力追加であり本番公開とは別。
