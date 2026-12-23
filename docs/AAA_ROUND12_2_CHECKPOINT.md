# Round 12.2 安定チェックポイント

更新日: 2026-08-09  
停止点: 協調scene builder、決定論的CPU mip／ORM texture pipeline、cold stall原因分離、全回帰・production build・非正規診断の完了後

## 結論

Round 12.2の現在ステップは、途中実装を残さない安定checkpointまで完了した。詳細建物の同期一括生成を決定順の協調job graphへ分割し、全館複層の実画面監査では80 jobs、最大job 67.0ms、100ms budgetを通過した。procedural PBR textureは完全CPU mip chainと標準ORM packingへ移行し、live unique textureを31から27へ削減した。同期GPU mip生成も31から7へ減り、texture転送時間は13.8msから13.1msで悪化していない。

一方で、**AAA／リリース性能基準には未達**である。独立CDP／CPU／GPU profileにより、coldの10秒級停止はtexture uploadではなく、候補準備中の実frameが未完了shaderを使用し、Intel ANGLE driverのlink完了を同期的に待つことが主因と確定した。今回の1 cohort診断でもPresentation coldの最大Long Taskは9,341msであり、性能gateは明確に不合格である。

ユーザー指定に従い、新しいshader／PMREM改修には着手せず、ソース、回帰、build、診断証拠、再開順を一致させたこの地点で一時停止する。

## 現行の視覚ベースライン

今回の変更はbuilding geometry、ファサード設計値、階段／EV設計値を簡略化せず、生成の実行単位とtexture供給経路だけを変更した。変更後の実画面smokeでは`detailed-final`、`single-full-candidate-v1`、`camera-safe=true`、texture 27/27、warning／error 0を確認し、欠落・黒化texture、normal破綻、ファサードの目立つtile seamは検出されなかった。

現行のgolden構図と設計UIはRound 12.1の次の証拠を継承する。

### 全階ISO・ファサード・垂直動線

![Presentation全階ISO](../evidence/visual/round12-1/01-presentation-all-level-iso-panels-closed.jpg)

### 正面ファサード

![正面ファサード](../evidence/visual/round12-1/02-front-facade-panel-open.jpg)

### 階段／EV設計

![階段仕様](../evidence/visual/round12-1/03-front-stair-specs.jpg)

![EV仕様](../evidence/visual/round12-1/04-front-ev-specs.jpg)

## 今回完了した実装

### 1. 詳細sceneの協調job graph

- 詳細sceneを、垂直動線計画、階別入力分配、床材、床geometry、外皮、ファサード材料、立面geometry、batch、用途別staging、垂直動線geometryなどの安定した意味単位へ分割した。
- viewportは1 jobを1 event-loop taskで実行する。順序の入替え、再試行、低品質geometryへの代替は行わない。
- GLB／export／テストは同じjob列を同期実行し、viewportと成果物の生成規則を分岐させない。
- build-scoped texture sessionをjob間で維持し、完了、例外、取消のすべてで解放する。
- build中、finalize待ち、upload／compile中の候補所有権を分離し、取消済みcandidateがlive sceneへactivateされないようにした。
- `single-full-candidate-v1`、requested detailed geometry、実WebGL frameによるCore／Enhanced意味論を維持した。fast geometryをCoreとして計上していない。
- canvas telemetryへjob数、CPU／wall、最大job、最大job ID、上位profile、100ms budget判定を追加した。

全館複層の詳細scene実測は次のとおり。

| 指標 | 実測 | 判定 |
|---|---:|---|
| job数 | 80 | 決定順完走 |
| build CPU | 507.3ms | 記録済み |
| build wall | 550.6ms | warm実画面 |
| 最大job | 67.0ms | 100ms gate PASS |
| 最大job ID | floor material | 50ms目標には未達 |
| 垂直動線geometry | 49.5ms | 50ms内 |
| facade elevation | 49.3ms | 50ms内 |
| dining staging | 43.5ms | 50ms内 |
| facade materials | 41.1ms | 50ms内 |
| geometry | 294,446 triangles | 簡略化なし |
| draw call | 516 | 監査scene |

最大job 67.0msは固定の100ms受入値を満たすが、AAA内部目標の50msはまだ満たさない。次回、床材生成をさらに分離する。

### 2. 決定論的texture／mip／ORM pipeline

- level 0を含む完全CPU mip pyramidを生成し、driver側`gl.generateMipmap`への依存を除いた。
- albedoはsRGB値をlinear-lightへ戻して平均し、再符号化する。
- tangent-space normalは各levelでベクトル平均後に再正規化する。
- roughness／metalness等のdata mapは線形平均する。
- tileable mapは各mip levelで対辺を再封止する。
- PBR surfaceを標準ORMへpackingした。Rはwhite AO、Gはroughness、Bはmetalnessである。
- canonical texture setはalbedo、normal、packed surfaceの3 sourceを共有し、repeat等のwrapper状態はmaterialごとに独立させた。
- sibling sceneのdisposeで共有sourceを破壊しない所有権を維持した。
- callerが別々のroughness／metalness Sourceを渡すlegacy経路では4 wrapper fallbackを保持し、入力bytesをcanonical ORMへ勝手に置換しない。
- quiet terrazzo、legacy architectural maps、facade非周期roughnessにもmanual mipを適用した。

| 指標 | 変更前 | Round 12.2 | 差分 |
|---|---:|---:|---:|
| live unique texture | 31 | 27 | -4 |
| driver mip generation | 31 | 7 | -24 |
| `texSubImage2D` calls | 34 | 170 | full mip転送のため増加 |
| texture API転送時間 | 13.8ms | 13.1ms | -0.7ms |
| upload CPU | 17.2ms | 17.4ms | +0.2ms |
| 新build upload wall | — | 18.5ms | 問題なし |

API call数はmip level分だけ増えたが、転送時間とCPU時間に有意な悪化はない。残る7件のdriver mipと外部asset経路は後続のtexture audit対象とする。

## cold stallの原因訂正

Round 12.1では長いupload wall区間からtexture uploadを主因候補としていたが、Round 12.2の独立profileで否定した。wall区間はshader待機を包含しており、実texture API費用は十数msだった。

### 確定した証拠

- fresh CDP traceの11.056秒Long Taskは、1回の`requestAnimationFrame → WebGLRenderer.render`だった。
- CPU profileでは10.855秒がThree.jsの`gl.getProgramInfoLog` self timeだった。
- 同区間のGPU traceでは`GLES2Implementation::GetProgramiv`が680回、合計10.920秒だった。
- `texSubImage2D`は34回、合計13.8ms、`texImage2D`は合計0.2ms、`generateMipmap`はほぼ0msだった。
- 別の2.054秒Long Taskでは`PMREMGenerator.fromScene`が1.325秒、詳細model buildが約0.65秒だった。
- `getProgramInfoLog`だけをno-opにする因果A/Bでは最大Long Taskは10.678秒から10.145秒にしか改善せず、待機先が`getProgramParameter(ACTIVE_UNIFORMS/ATTRIBUTES)`へ移った。同APIは合計12.402秒を消費した。

従って、shader logを無効化するだけの修正は採用しない。未完了programを実frameが参照するscene lifecycleそのものを直す必要がある。

## Checkpoint診断

診断証拠は[`evidence/performance/round12-2-checkpoint-diagnostic.json`](../evidence/performance/round12-2-checkpoint-diagnostic.json)へ保存した。build、owned preview、配信documentは次のSHA-256で一致する。

`92a1eff9cf987aa53709dcd0cbb35c00821512f758b6ca78289711d439e5acf7`

これは停止前の傾向確認を目的とする**1 cohort diagnostic**であり、3 cohort必須のリリースgateには使用できない。`gateEligible=false / invalid=true`は意図した契約動作である。

| Scenario | Feedback | Core / Enhanced | 最大Long Task | 主なsubphase |
|---|---:|---:|---:|---|
| Presentation cold | 13.0ms | 14,102.2ms | 9,341ms | upload 22.2ms、compile 2,820.1ms、render待機を含むbuild wall 9,940.2ms |
| Work warm | 11.6ms | 1,987.8ms | 1,710ms | fast build wall 1,840.5ms |
| Presentation warm | 14.3ms | 605.7ms | 147ms | build 356.2ms、upload 9.7ms、compile 75.4ms、render 119.5ms |

- 全sampleでconsole warning／errorは0。
- Presentation coldのuploadはCPU 20.8ms、最大upload 7.5msで、9,341ms Long Taskの説明にはならない。
- `detailedBuildMs=9,940.2ms`は協調jobのCPU時間ではなく、job間のlive renderによるshader待機を含むwall値である。新しい`sceneBuildCpuMs / sceneBuildMaximumJobMs`を正しいbuilder指標として扱う。
- 現在のSHAに対する正規3 cohort gateはまだ実行していない。直前の正規gateもFAILであり、AAA性能認定は継続して保留する。

## 検証結果

| Gate | 結果 |
|---|---|
| 全回帰 | 69 files、931 / 931 tests PASS |
| ルート重点回帰 | 6 files、178 / 178 tests PASS |
| ThreePreview | 143 / 143 PASS |
| cooperative job graph | 順序、1 task 1 job、取消、例外停止をPASS |
| texture mip／ORM | filter、seam、packing、共有ownership、legacy fallbackをPASS |
| TypeScript lint | PASS |
| Production build | PASS |
| 文書リンク | 35 indexes、破損0 |
| 実画面smoke | detailed-final、camera-safe、texture 27/27、warning／error 0 |

## 再開ロードマップ

### P1 — shader lifecycleを閉じる

1. candidate準備中はrequested environment／lightingをlive旧sceneへ適用せず、旧sceneと旧resourceだけで画面を維持する。
2. candidate用lighting、shadow、environment、material stateをlive sceneから分離したtransactionとして構築する。
3. exact target render graphを`compileAsync`へ渡し、`KHR_parallel_shader_compile`の完了を待つ。
4. 完了後だけ`LINK_STATUS`をfail-closedで検査し、program／shader logは失敗時だけ取得する。
5. 検証済みprogram countとcandidate初回frame後のprogram count差を0にし、差分があればactivateを拒否する。
6. PMREMをruntime `fromScene`からbuild-time prefiltered environmentへ置換する。
7. 58 shader representatives、72–73 programsをuniform-driven variantへ統合する。
8. `buildWall / buildCpu / maxBuildSlice / interleavedRender`を性能証拠へ別々に収録する。
9. floor-material jobを50ms未満へ分解し、全jobの内部目標を50ms未満にする。
10. 同一SHAで正規3 cohorts／9 samplesを実行し、Feedback≤100ms、Core≤1,000ms、Enhanced≤2,000ms、最大Long Task≤100msをworst-of-allで同時に通す。

### Round 13A — 外観・ファサード強化

- 4面＋中庭の立面直接編集、階／辺／bay単位のgrid、方立、無目、腰壁、入口、サイン、庇、ルーバーをinteger-mm正本へ統合する。
- corner、端部、笠木、水切り、目地、開口周り、軒裏、基礎立上りを施工detailとして生成する。
- 屋根、パラペット、塔屋、雨樋、設備目隠し、バルコニー、セットバックを外皮modelへ追加する。
- 敷地、地盤、道路、歩道、隣棟、植栽、人物、車両、外構照明をLOD／instancing付きcontextとして追加する。
- 昼夜variant、ガラス反射、入口ヒエラルキー、sign可読性をgolden cameraとpixel差分で監査する。
- SVG／DXF／GLB／立面／矩計／建具表を同一stable IDから生成し、画面との幾何差1mm以内をgate化する。

### Round 13B — 多層階・階段・EV強化

- 階段／EV isolate、断面box、floor cutaway、route animationを追加し、全停止階と階間経路を連続監査できるようにする。
- 直階段、折返し、L字、螺旋、屋外避難階段、スロープ、エスカレーターを共通integer-mm kernelへ統合する。
- 段鼻、蹴込、階段裏、ささら、手摺接合、床開口、防火区画、頭上クリアランスを施工detail化する。
- EV群、複数car、非常用／サービスEV、shaft、三方枠、敷居、扉、かご、pit、overrun、機械／制御方式を設計対象にする。
- 避難、バリアフリー、輸送能力、待ち時間、構造梁／MEP shaft／防火区画との3D clashをfail-closedで検証する。

### Round 14以降 — AAA描画、物理、プロUI、BIM

- 物理天空／HDRI、reflection probe、面光源、contact shadow、透過／屈折glass、material microdetailを統合する。
- 太陽、日射、日影、昼光、外皮性能、扉、EV、歩行、衝突、群集避難をseed付きsimulation stateへ接続する。
- workspace priority、drawer、split、focus mode、command palette、完全keyboard操作、WCAG 2.2 AAを完成させる。
- IFC／DWG／Revit連携、数量、属性、clash、stable ID round-tripを実装する。

Round 13Aと13BはP1性能gateを維持したまま独立担当で並行実装し、別の超辛口Criticがvisual、寸法、成果物、性能、操作を各loopで監査する。

## 一時停止境界

- 進行中のコード編集、migration、生成処理はない。
- 全sub-agentは追加変更を停止し、担当結果を返却済みである。
- 現在のproduction buildは現行ソースと一致する。
- 未解決P1と最初の修正順は上記へ固定した。
- 再開時は「P1 — shader lifecycleを閉じる」の1から開始する。

このcheckpointで開発を一時停止する。
