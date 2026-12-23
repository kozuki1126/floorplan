# Round 15 実ブラウザ受入チェックポイント

更新日: 2026-09-27  
判定: **AAA HOLD** — Round 14の受入ブロッカー4件のうちC・Dを実ブラウザでPASS。Aは改善済みだが独立採点が未実施、Bは実測でFAIL

## 結論

Round 14で未証明だった4セルを、同一build SHAの隔離Chrome（新規process・空profile・HTTP cache無効・GPU shader disk cache無効）で初めて実測した。実測により、単体テストでは検出できない実不具合を4件発見・修正した。

- **A3設計図PDFは実ブラウザで常に失敗していた。** Chromiumは`image/svg+xml`を`createImageBitmap`でdecodeできない（Worker・main thread共通）。Worker内SVG→Canvas描画器を新設して修正し、さらにjsPDFのPNG再圧縮（約8.2秒）を回避して総生成を約0.4秒にした。
- **390pxでdrawer表示中のheaderが操作不能なのに操作可能に見えていた。** modal drawer中のheaderは`inert`だが、scrimがmainだけを覆っていたため「編集パネルを閉じる」が無反応でfocusも失われた。scrimを全画面化した。
- **390pxで9〜10.5pxの本文が複数残っていた。** header mode、shortcut keycap、status bar、catalog件数、rule tag、検証メタを11pxへ引き上げ、それによる折返しも修正した。
- **3Dの敷地文脈が店舗の裏側に生成されていた。** 入口とファサード正面は+z（平面下端、2Dの「道路側」、入口検証ルールと一致）なのに、道路、歩道、縁石、入口アプローチ、ボラード、1.72m人物を−zに配置していた。人物が既定視点で見えなかった原因でもある。+z側へ反転し、回帰テストで拘束した。

## 現行固定版

| 項目 | 値 |
|---|---|
| 本番成果物 | `dist/index.html`、4,160,209 bytes、追加chunk 0 |
| SHA-256 | `67778F85FD1DB2F83FE6BAFA28980B84007EF496EEBA61432BDB1B48D398FF52`（Round 15.3） |
| `npm run lint` | PASS |
| `npm test` | 76 files / 1001 tests PASS（Round 14比 +3 files / +27 tests） |
| 文書リンク | 38 indexes / 0 broken |
| 計測host | Intel Core i7-10510U / Intel UHD Graphics、Chrome 154、Windows 11 |

## 受入ブロッカーの判定

| セル | 判定 | 証拠 |
|---|---|---|
| A. 3D視覚5軸 | **改善済み・独立採点待ち**（自己評価で各軸約7〜8、8.5未達の軸あり） | [`visual-capture.json`](../evidence/round15/visual/visual-capture.json) |
| B. 正式3D性能 | **FAIL**（warm 2 scenarioはPASS、coldはcore 3.0秒・long task 182msで未達） | [`quality-gate-r15c.json`](../evidence/round15/performance/quality-gate-r15c.json) |
| C. 390×844実画面 | **PASS** | [`mobile-acceptance.json`](../evidence/round15/mobile/mobile-acceptance.json) |
| D. 34-zone実Worker／実A3 PDF | **PASS（5/5）** | [`export/runs/`](../evidence/round15/export/runs/run-1.json) |

### D. 34-zone実Worker SVG／A3 PDF

`node scripts/run-export-acceptance.mjs`がfixtureを隔離ブラウザへfresh importし、各出力を最初のclickで生成する。download blobを捕捉し、SVG属性とPDF内容を検査する。

| 出力 | busy paint | 総生成 | main-thread最大long task | 5回の結果 |
|---|---:|---:|---:|---|
| SVG図面 | 32–39 ms | 143–220 ms | 0 ms | 5/5 PASS |
| A3設計図PDF | 37–39 ms | 406–447 ms | 0 ms | 5/5 PASS |

- Round 15.1 SHA（`B7D8D3FF…`）での3回もすべてPASSした（SVG 131〜138 ms、A3 PDF 402 ms、long task 0）。`export/runs/`はこの3回の記録である。
- SVG: 34 schedule zones、外形12000／16000mm、JIS 1:100、project／level／profile／identity／revision lineageを確認。
- PDF: 1ページ、MediaBox 420×297mm、Keywords／Subjectにlineage、埋込raster 3360×2376 DeviceRGB。rasterはPNGへ復元し、34ゾーン、表、タイトルブロックを目視確認した。
- PDF内訳（代表値）: SVG build 約80、draw 約55〜70、rasterise 約95、RGB 約28、deflate 約115、PDF assembly 約12 ms。
- 直前SHA（`FF5C0AE7…`）の5回では1回が603 msになった。全phaseが一様に約40%遅く、host負荷による揺れと判断した。500 ms閾値への余裕は約10%に留まる。
- 出力のSHA-256はrunごとに異なる。import時に`updatedAt`が更新され、lineageのrevisionが変わるためである。同一文書からの出力が決定的であることは単体テストで拘束している。

### C. 390×844実画面

`node scripts/run-mobile-acceptance.mjs`（DPR 1、touch emulation）で10画面を検査した。対象は全体1階、拡大1階、右drawer（編集・表示・2階切替・検証）、検証指摘の表示移動、全体2階、footerである。

- 全画面で次を満たした: 横溢れ0、操作target 44px以上、本文11px以上、図面注記の11px以上・clip 0・遮蔽0・相互重なり0、短いラベルの折返し0。checkbox／radioはlabel全体をtargetとして測る。
- 必須注記（入口、EV、ST、FACADE、道路、外形寸法）の存在を確認した。
- 操作後のfocusは各操作対象に残る。header領域のtapでdrawerが閉じ、focusは「編集パネルを開く」へ戻る。console error／warningは0。
- 陰性対照: 修正前CSSを注入すると、折返し2件と11px未満の文字でFAILすることを確認した。

### A. 3D視覚（1680×960、閲覧・Presentation・detailed-final）

`node scripts/run-visual-capture.mjs`で斜め（iso）、正面、アクティブ階cutaway、上面を取得した。console issueは0。ユーザー承認を受け、照明と背景の見た目を次のとおり変更した。

- **敷地文脈の向きを修正**（上記の不具合）。道路、歩道、入口アプローチ、ボラード、人物が入口前に並ぶ。
- **太陽**: 方向を`(0.62, 0.82, 0.36)`（既定カメラと同じ右前・高度約55°）から`ARCHITECTURAL_SUN_DIRECTION = (-0.55, 0.62, 0.56)`（左前・高度約38°）へ変更した。正面を照らし、+x側面を陰にし、建物影を既定視点から見える地面へ落とす。
- **影濃度**: Presentation／walkthroughは`presentationShadowIntensity = 0.84`、work templateは従来の0.64を維持する。
- **空**: dusk studioの空とした。zenithを持ち上げ、地平線直上にglowを置き、地平線以下はfog色と一致させて継ぎ目を消した。site groundも持ち上げ、敷地が闇に浮いて見えないようにした。
- **反射環境**: prefiltered環境に地平線帯を加え、垂直ガラスが空と街路を映す方向成分を持つようにした。

変更前後の自己評価（10点満点、目標8.5。独立Criticによる採点ではない）は次のとおり。

| 軸 | 変更後の所見 | 前 | 後 |
|---|---|---:|---:|
| 材質識別 | 方立・パネル・ガラス・歩道・車道・植栽が陰影で分離する。ガラスはなお淡い | 約6.5 | 約7.5 |
| 接地影 | 建物、植栽、人物、ボラードの長い影が斜め、cutaway、正面の各視点で読める | 約3 | 約8.5 |
| 局所照明 | 室内の暖色照明が正面とcutawayで読める | 約6 | 約7 |
| 環境反射 | 地平線帯を追加したが、正対するガラスの反射は物理的に弱い（Fresnel約4%） | 約5 | 約6 |
| 敷地文脈 | 入口前に道路、区画線、歩道、アプローチ、ボラード、人物が並び、空と地平線が連続する | 約5.5 | 約8 |

環境反射と材質識別は8.5に届いていない。AAA判定には独立Criticによる採点が必要である。

### B. 正式3D性能（3 cohort、release gate、SHA `3D3FD839…`）

| scenario | 最悪feedback | 最悪core／enhanced | 最悪long task | 判定 |
|---|---:|---:|---:|---|
| presentation-cold | 13.5 ms | 5,996 ms | 243 ms | FAIL（core・enhanced・long task） |
| work-warm | 12.2 ms | 432 ms | 112 ms | FAIL（long task） |
| presentation-warm | 14.5 ms | 616 ms | 150 ms | FAIL（long task） |

閾値はfeedback ≤100 ms、core ≤1,000 ms、enhanced ≤2,000 ms、long task ≤100 msである。

- 3 cohortの値はよく揃っている（cold core 5.87〜6.00秒）。今回はINVALIDではない。
- cold: `enhancementCompileMs`が4.7〜4.9秒を占める。GPU shader disk cacheを無効にした状態での、Intel UHD上のprogram compileである。
- warm: coreは閾値内になった。末尾のlong task（97〜150 ms）だけが超過する。work-warmはfast scene再構築（fastBuild 135〜147 ms）を含む。
- 直前SHA（`FF5C0AE7…`）の実測では、cold core 7.6秒、warm core 約1.1秒、long task最大511 msでINVALIDだった。今回の変更は性能経路に触れていないため、差の大半はhost負荷の違いと判断する。改善として扱わない。

## 実装変更

- `src/lib/svgCanvasRenderer.ts`（新規）: planSvgの出力subsetをOffscreenCanvasへ描画する。対象はXML parser、transform、継承style、pattern、marker（auto-start-reverse）、clipPath、paint-order、tspan chunk anchor、下図image。
- `src/lib/planSvg.worker.ts`: Worker内でSVG解析と描画を行い、getImageData→RGB→`CompressionStream('deflate')`の順で処理する。`warmup` request（font／glyph cache）と`rasterPhasesMs` telemetryを追加した。
- `src/lib/planPdfWorker.ts`: jsPDFに`FLATERGB` image processorを登録し、既に圧縮済みのRGBをXObjectとして包むだけにした。
- `src/lib/planSvgAsync.ts`・`ExportPanel.tsx`: export panel表示時にidle callbackでWorkerを温める。warm-up失敗はWorkerを破棄しない。
- `src/styles.css`: modal scrimを`position: fixed`にし、480px以下で11px下限を設け、header modeラベルの折返しを防止した。
- `src/components/ThreePreview.tsx`: 敷地文脈を+z（入口）側へ反転した。`ARCHITECTURAL_SUN_DIRECTION`、`presentationShadowIntensity`、dusk atmosphere、地平線帯付きの反射環境を追加した。回帰テストで向き、太陽方位・高度、template別の影濃度を拘束した。
- `scripts/lib/browser-harness.mjs`、`run-export-acceptance.mjs`、`run-mobile-acceptance.mjs`、`run-visual-capture.mjs`（新規）: 受入証拠を再現可能にした。

## Round 15.1 CAD基盤・性能強化（見た目調整より優先）

ユーザー指示により、見た目の追加調整より先に、壁の接合、外皮の窓配置、什器・アセット配置、性能を強化した。対象SHAは`B7D8D3FF…`。

### 壁の接合（2D・SVG/PDF・3D共通）

- **不具合**: 壁は始点から終点までの単純な矩形として描画していた。L字の接点では外角に厚さ/2四方の欠け、内角に二重の重なりが生じていた。2Dエディタ（butt capの線）、SVG/PDF、3D（box）のすべてで同じ欠陥があった。
- **対応**: `src/lib/wallJoints2D.ts`の`resolveWallJoints`を新設した。L字は突き付け（id順に一方が相手の厚さ/2だけ延長し、他方は相手の面で止まる）、T字は通り壁の面で止める。一直線の継ぎ足しと12°未満の鋭角は変更しない。結果は入力順に依存しない。
- `splitWallAtOpenings`に`endTrim`を追加し、両端に接する実体区間だけを移動する。Editor2D、planSvg、3D `addAuthoredWalls`が同じ解決結果を使う。

### 外皮の角

- **不具合**: 各立面の外装パネルは辺の区間だけに張られ、壁芯から80〜196mm外側に置かれていた。そのため凸角ごとに階高分の溝が開き、内側のshell端面が見えていた。
- **対応**: `facadeCornerClosureFootprints`で凸角ごとに留め（miter）形状の閉じ材を生成し、パネル面（176mm）と巾木面（196mm）まで塞ぐ。凹角は元から重なるため対象外。live viewportの段階ビルドとGLB用の一括ビルドの両方に追加した。

### 壁一面の窓

- **不具合**: 側面・背面・中庭を含む全立面に、正面と同じ目標ガラス比（64%）と全高の方立を適用していた。
- **対応**: `FacadeEnvelopeRole`（storefront／side／rear／courtyard）を導入した。側面は最大20%、背面は最大10%、中庭は最大35%で、作図上の目標値を上限とする。全高方立は正面だけに生成する。側面・背面は外装パネルに窓が穿たれた外観になる。

### 什器・アセット配置

- **不具合**: 什器、実寸プリセット、複製は、ゾーン中心か計画中心へ固定位置で追加していた。連続追加で同じ位置に積み重なり、壁、階段・EV、柱、既存什器と重なり、L字・中庭では建物外に出ることもあった。GLBモデルは什器を選択していないとライブラリに保存されるだけで、図面に何も現れなかった。
- **対応**: `src/lib/fixtureAutoPlacement.ts`の`findFreeFixturePlacement`を新設した。優先点から外側へ格子探索し、階の外形内であること、壁・柱・階段／EV占有・同じ取付層の什器と重ならないことを確認する。床置きは通路0.9m（互いに0.45m）を優先し、満杯なら50mmで再試行する。90°回転も試す。選択ゾーンを最優先し、次に優先点が属するゾーン、その次に計画全体を探す。結果は50mm格子に揃え、決定的である。
- 階段・EVの占有は既存の配置エンジンの解決結果を`verticalConnectionOccupancyPolygons`として共用する。
- GLBを什器未選択で読み込んだ場合は、ファイル名の「その他」什器を空き位置に作り、モデルを割り当てる（ロック階ではライブラリ保存のみ）。
- 実アプリで「4人テーブル」を4回追加し、重なり0、客席内、通路確保を確認した。業態テンプレートの什器自動配置は6業態とも干渉指摘0だった（設備接続の情報指摘のみ）。

### 性能（3D品質遷移）

非圧縮buildのCPU profileで、warm遷移の主因を特定した。

- **`getProgramInfoLog`が遷移ごとに163〜244msを占めていた。** three.jsの`debug.checkShaderErrors`（既定ON）は、program初回使用時にinfo logを取得する。Chromiumではこれが同期GPU往復となり、非同期のshader linkを待つmain-thread stallになる。本番buildでは無効化し、開発時は維持する。
- **`RoundedBoxGeometry`のUV生成が最大117msを占めていた。** 形状ごとのtemplateを最大512件保持し、meshごとに頂点bufferを複製して渡す。破棄はmeshごとのままとした。
- 正式gate（3 cohort、SHA `B7D8D3FF…`）の結果は次のとおり。

| scenario | 最悪core | 最悪long task | 判定 | 変更前 |
|---|---:|---:|---|---|
| presentation-warm | 545 ms | 67 ms | **PASS**（初合格） | 616 ms／150 ms |
| work-warm | 517 ms | 109 ms（他2 cohortは52 msと50 ms） | FAIL（1 cohortのみ超過） | 432 ms／112 ms |
| presentation-cold | 6,281 ms | 251 ms | FAIL | 5,996 ms／243 ms |

- 残る主因はcoldのGPU shader compile（4.9〜5.4秒、prepared program 73件）である。program variantの統合で件数を削減し、準備を分割することが次の課題になる。診断には`scripts/profile-quality-transitions.mjs`を使う。

## Round 15.2 cold shader compileの削減

対象SHAは`3EFD1995…`。

- **調査**: 実WebGL program一覧をcache keyで分解した。lit programは約10件で、feature gate（anisotropy／sheen）を外してもcompile時間は変わらなかった（実験A）。VSMをPCFに替えても変わらなかった（実験C）。原因は**全lit shaderに組み込まれるRectAreaLight（LTC評価）**で、2灯を外すとcold compileが約4.7秒から2.0〜2.3秒に半減した（実験B）。PointLightで代替すると約3.0秒となり、差の約4割を失った（実験D）。
- **対応**: 照明rigの2灯と厨房practicalのRectAreaLightを廃止し、`maxAreaLights`を0にした。室内の暖色は環境mapの暖色lobe、発光practical、ペンダントのプールで保たれることを前後比較画像で確認した。LTCテーブルが不要になり、単一HTMLは約250KB小さくなった（4,409,288→4,159,457 bytes）。
- **正式gate**（3 cohort、[`quality-gate-r15c.json`](../evidence/round15/performance/quality-gate-r15c.json)）:

| scenario | 最悪core | 最悪long task | 判定 | Round 15.1 |
|---|---:|---:|---|---|
| presentation-cold | 3,071 ms | 182 ms | FAIL | 6,281 ms／251 ms |
| work-warm | 849 ms | 62 ms | **PASS** | 517 ms／109 ms（FAIL） |
| presentation-warm | 442 ms | 58 ms | **PASS** | 545 ms／67 ms |

- **cold遷移の残り**: 約3.0秒で、うちGPU compileは約2.2秒である。起動時activationに1件のlong task（約150〜180ms）が残る。原因は、three.jsがshadow pass（depth 2件、VSM blur 2件）のprogramを初回描画で同期生成し、`compileAsync`の対象外になっていることである。GL呼び出しのstack traceで特定した。解消には、three.js内部と同一keyのprogramを非同期に事前linkする必要があり、今回は見送った。
- 34-zone書き出しはこのSHAで5回中4回PASSした（A3 PDF 404〜470 ms、long task 0）。build直後の1回は全phaseが一様に数倍遅く（deflate 904 ms、main-thread 280 ms）、host負荷による外れ値と判断した。

## Round 15.3 2D編集の応答性

対象SHAは`67778F85…`。ユーザーから「2Dでも編集が重い」との指摘を受け、`scripts/profile-2d-drag.mjs`で実アプリのドラッグ（60 pointer move）をCPU profileとtraceで計測した。

| 原因（drag中に毎frame実行されていた処理） | 対応 |
|---|---|
| 動線到達解析`analyzeDesign`（`analyzeRoutes`／`wallBlocksRoute`／`pointInPolygon`、約300ms／drag）がmain threadで同期実行されていた。使用先は指標タブだけだった | 指標タブ表示時だけ計算し、入力が200ms安定してから実行する（`useSettledValue`）。検証タブの全館判定も同様にした |
| `formatMeters`／`formatYen`が呼出ごとに`Intl.NumberFormat`を生成していた（約64〜96ms） | formatterをmodule定数として1回だけ生成する |
| ゾーン移動のたびに2Dのfacade assemblyを再導出していた（約62〜97ms） | 外周開口intervalの内容をkeyにしてmemo化する |
| 分割表示では、ゾーン・壁・開口の変更ごとに3D形状を再構築していた（`RoundedBoxGeometry.getUv`約347ms） | 3Dへは入力が150ms安定してから渡す。什器は従来どおり即時のtransform更新とし、出力タブ表示中は即時値を渡す（GLB／3D PNGの正確性を保つ） |

- 結果（非圧縮buildの同条件比較）: 2Dゾーンdragの最悪frame間隔は354msから、drag中は21ms以下（p50 20.8ms）になった。上記4種のhotspotはprofileから消えた。
- 残り: 分割表示では、初回選択時の3D選択強調shaderのcompile（約125ms、1回だけ）がある。ゾーンdragの確定時には、2D planのGPU rasterが約160ms（1回だけ）かかる。main threadは約38msで、toolbarの`backdrop-filter`は原因ではないことをtraceで確認した。

## 次の停止条件

1. **B（性能）**: coldを1,000ms以内にするには、全compile完了前にcore表示する段階化（影なしcore→影付きenhanced）が必要である。shadow pass programの非同期事前linkで、activation時のlong taskも解消する。
2. **A（視覚）**: 独立Criticによる5軸採点を行う。未達軸（環境反射、材質識別）は、ガラスの斜入射反射、方立の材質差、接地AOで補強する。
3. **D余裕**: A3 PDFのrasterise／deflateを並列化するか、SVG build結果を再利用して、500ms閾値に安定した余裕を持たせる。
4. 2D図面の既存レイアウト課題: 縮尺バーとゾーン5ラベルの重なり、leader線とラベルの交差、FACADE注記の干渉。

A・Bが同一build SHAでPASSするまで、AAA完成宣言は行わない。
