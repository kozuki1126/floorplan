# Round 13 安定チェックポイント

更新日: 2026-08-10  
判定: **AAA HOLD** — P0=0 / P1=1 / P2=3 / 独立Critic 88/100

## 結論

Round 13では、初回3D表示の白紙化、品質切替後のbusy残留、候補sceneによる表示状態汚染、JIS系A3図面の施工仕様欠落、階別成果物lineage衝突、設備指摘から対象へ移動できない問題を解消した。型検査、71 files / 953 tests、文書リンク35件、本番単一HTML buildはすべて合格している。

ただし、AAA達成とは判定しない。正式な3D性能契約はfeedback 100ms、Core 1,000ms、Enhanced 2,000ms、最大Long Task 100msを3 fresh cohortすべてで満たすことを要求する。現行診断は1 cohortのため`INVALID`であり、同時に観測したPresentation coldはCore/Enhanced 7,738.5ms、最大Long Task 1,032msだった。さらに最終HQ画面は機能的に安定した一方、材質微細差、家具・階段の接地影、内外光と環境反射、敷地文脈の分離がAAA建築ビジュアライゼーション水準へ届いていない。

機能・データ・成果物のP0は0件になった。次ループはstrict-cold性能P1を最優先とし、視覚P2とmobile/export P2を並列改善する。

## 独立採点

| 領域 | 点 | 判定 |
|---|---:|---|
| JIS設計図面出力 | 95 | A3実寸、標準尺度、mm寸法、施工表、lineageを実成果物で合格 |
| 3D再現性 | 89 | fast非空frame、原子的HQ昇格、rollback復旧、program監査は合格。strict-coldが未達 |
| 機能性・操作性 | 93 | 指摘から対象・階へ移動、破壊操作説明、focus復帰を実画面合格 |
| 設計モードUI | 90 | desktop/mobileの主要導線は合格。390pxの注記密度は改善余地あり |
| レンダリング | 72 | 白紙化は解消。材質、接地影、局所照明、環境・敷地文脈はAAA未達 |
| 検証品質 | 86 | 953回帰と実画面追試は合格。正式3-cohort性能証拠が欠ける |
| 総合 | **88** | **AAA HOLD** |

## 完了した改善

### 1. JIS-aligned建築図面出力

- 建築製図の主参照を[JIS A 0150:1999](https://webdesk.jsa.or.jp/books/W11M0090/index/?bunsyo_id=JIS+A+0150%3A1999)、横断基盤を[JIS Z 8310:2010](https://webdesk.jsa.or.jp/books/W11M0090/index/?bunsyo_id=JIS+Z+8310%3A2010)、[Z 8311:1998](https://webdesk.jsa.or.jp/books/W11M0090/index/?bunsyo_id=JIS+Z+8311%3A1998)、[Z 8317-1:2008](https://webdesk.jsa.or.jp/books/W11M0090/index/?bunsyo_id=JIS+Z+8317-1%3A2008)として明示した。[JIS B 0001:2019](https://webdesk.jsa.or.jp/books/W11M0090/index/?bunsyo_id=JIS+B+0001%3A2019)は機械製図scopeの補助参照に限定した。
- `jis-aligned`は認証・完全準拠の主張ではない。SVG metadata、表題欄、UIに`not-certified`と施工・申請用途不可を保持した。
- A3横420×297mm、A3 100%、1:100、単位mmを実PDFで確認した。A4レポートはNTSとして分離した。
- ST01/EV02施工仕様を3行へ決定的に折り返し、最大右端1276 < safeRight 1290、次表との衝突0を確認した。
- SVG/PDF/DXFへproject、level、profile、revision、schema、stable identityを保持した。PDF IDは同入力で再現し、別階・別profileで非衝突となる。
- 34-zone図面生成は約329–429msへ短縮した。出力開始前にdouble-`requestAnimationFrame`でbusy表示をpaintするが、同期生成自体はP2として残る。

![Round 13 A3 PDF](../artifacts/jis-a3-final/floorplan-a3-pdf-current.png)

### 2. 3D品質遷移と再現性

- candidate専用のlevel presentation、lighting、environment、shadow資源を持ち、build/probe中にlive sceneを汚染しないtransactionへ変更した。
- 初回3Dはfastの非空frameを確定してからdetailedへ昇格する。candidate失敗・generation不一致・render例外は旧sceneを同期再描画し、invalidateとbusy終端を保証する。
- Intel ANGLEで遅延生成されるshader programを、最大6 frame / 3秒、2 frame連続delta 0で収束監査する。program履歴をcanvas datasetへ保存し、未取得・不一致はfail-closedとした。
- 独立fresh追試ではfast `36→41→41→41 pass`、detailed `80→83→83→83 pass`、`detailed-final`、`aria-busy=false`、draw calls 376、triangles 166,076を確認した。
- rootの最終実画面でも`viewing:detailed:presentation`、program validation PASS、draw calls 516、triangles 294,446を確認した。

![Round 13 HQ実画面](../artifacts/round13-final-hq.png)

### 3. 検証・操作導線

- 給水、排水、電源、ガス、排気の指摘へfixture target、階、source selection、関連IDを付与した。既定図面は情報7件中6件が移動可能になった。
- targetありは「位置を表示」、階のみは「1階を開く」、表示後は「表示中」と`aria-current=location`で区別した。
- 破壊的スナップショット操作へ影響と復旧方法を読み上げ、popover閉鎖、Escape、起点focus復帰を実画面で確認した。
- 390×844のdocument/panel横溢れは0。注記とwhite knockoutが図面より強く見える密度問題はP2として残す。

## 自動・実成果物ゲート

| Gate | 結果 |
|---|---|
| `npm run lint` | PASS |
| `npm test` | 71 files / 953 tests PASS |
| 文書リンク | 36 indexes / 0 broken |
| `npm run build` | PASS、2,060 modules、単一HTML 3,385.40kB / gzip 1,016.03kB |
| A3 PDF | 1 page、420×297mm、1:100、lineage metadata / deterministic ID PASS |
| 3D lifecycle | fast非空→detailed-final、program監査、rollback、busy終端 PASS |
| 正式3D性能gate | **HOLD**。3 cohort未実施、現行1-cohort診断は`INVALID`かつ閾値超過 |

## 残存課題

### P1 — strict-cold 3D性能

性能契約は閾値を緩和しない。現行1-cohort診断はrelease PASSとして無効だが、次の実測超過を含むためP1を閉じられない。

| Scenario | Core / Enhanced | 最大Long Task | 判定 |
|---|---:|---:|---|
| Presentation cold | 7,738.5 / 7,738.5ms | 1,032ms | Core、Enhanced、Long Task FAIL |
| Work warm | 580.2 / 580.2ms | 121ms | Long Task FAIL |
| Presentation warm | 737.0 / 737.0ms | 203ms | Long Task FAIL |

次はshader variant削減、compile/probeのmain-thread占有分割、cold cache非依存のprefiltered environmentを進め、同一build SHAで3 fresh cohortを連続合格させる。

### P2 — 視覚・狭幅・同期出力

1. PBR、環境反射、contact shadow、area lightは実装済みだが、現在のHQは白系素材の識別、家具・階段の接地、内外光の階調、敷地文脈が弱い。材質接写、目線高、低角度、昼夜、cutawayの固定証跡で再受入する。
2. 390px幅では約15px/mまで縮小し、zone/EV/FACADE注記がgeometryを視覚支配する。注記LOD、画面内優先度、canvas利用率を改善する。
3. 34-zone SVG生成はmain thread同期処理を残す。Worker化または段階生成し、busy first paintだけでなく操作継続性をgate化する。

## 次ループの停止条件

- 同一build SHAの3 fresh cohortすべてでfeedback≤100ms、Core≤1,000ms、Enhanced≤2,000ms、最大Long Task≤100ms。
- 材質、照明、接地影、物理、性能を各8.5/10以上とする固定視覚証跡。
- 390×844で図面占有率と注記密度を改善し、横溢れ0を維持する。
- 34-zone出力中の最大main-thread taskを100ms以下へ分割する。
- P0/P1=0、全回帰、lint、build、hard reload、成果物目視を再合格する。

Round 13は安定checkpointとして採用するが、AAA完成宣言は行わない。
