# Round 12.1 現状報告と開発ロードマップ

更新日: 2026-08-09  
停止点: 3D scene lifecycle、カメラ再フレーム、再現可能な性能ゲート、独立visual QAの実装・検証完了後

## 結論

Round 12.1の現在ステップは完了した。最終ソース、production build、配信document、性能証拠のSHA-256を一致させ、全回帰と独立visual QAまで実施したため、指定どおりここで開発を一時中断する。

今回、詳細3D sceneの二重構築を廃止し、ファサードの可視renderableを95から34へ、Presentationのdraw callを993から811へ削減した。カメラは分割幅、右panel開閉、全幅、全階、ISO、front、Home、PNG capture後のすべてで実投影boundsを再監査し、既知のcropを解消した。

ただし、**AAA／業界最高峰には未達**である。厳格な3-cohort性能ゲートは契約上有効な`FAIL`で、Presentation coldは最悪15,474.0ms、最大long taskは10,686ms。独立Criticのvisual-only評価も **6.6/10、P0=0 / P1=5 / P2=4** だった。特に外観の材質・照明・敷地コンテキストと、階段・EVを3D上で連続監査する表現が次の重点となる。

## 最新スクリーンショット

独立Criticは1680×1050 CSS viewportでfresh hard reloadを行った。撮影backendの自然画像幅は1248px上限だが、camera telemetryとresponsive判定は1680px CSS viewportの実値である。

### Presentation・全階ISO

![Presentation全階ISO](../evidence/visual/round12-1/01-presentation-all-level-iso-panels-closed.jpg)

- `framed=true`、`safe=true`、水平余白0.0865、垂直余白0.0820。
- 2層ファサード、内部階段、EV、室内fixtureを同じ共有設計データから描画する。
- 屋根、地面、道路、天空、周辺建物、植栽、接地影がなく、Presentationとしては建物が暗い無限空間に浮いて見える。

### 正面ファサードと立面編集情報

![正面ファサード](../evidence/visual/round12-1/02-front-facade-panel-open.jpg)

- panel開閉後も`framed=true / safe=true`。正面閉panelは水平0.1256／垂直0.1076、開panelは水平0.1059／垂直0.3125。
- facade set、辺、bay、方立、目標glass率、庇、外装材、サイン、照明を設計値として保持する。
- ガラス、反射、影、サインのコントラスト、入口ヒエラルキー、bayごとの納まりはAAAに未達。

### 階段仕様と正面3D

![階段仕様](../evidence/visual/round12-1/03-front-stair-specs.jpg)

- 1階→2階、FL差4000mm、RC壁掛け、24段、蹴上0.167m、踏面0.28m、有効幅1.2mを編集・検証できる。
- 数値設計は良好だが、正面外観からフライト、踊場、床開口、手摺接合、避難経路を連続して読み切れない。

### EV仕様と正面3D

![EV仕様](../evidence/visual/round12-1/04-front-ev-specs.jpg)

- 停止階、shaft、car、扉、pit、overrunの設計値を保持し、実寸設計OKを表示する。
- 三方枠、敷居、操作盤、表示器、かご内装、機械／制御方式、断面監査の視覚表現が不足する。

### Work・2D／3D分割UI

![Work分割UI](../evidence/visual/round12-1/05-work-split-ui.jpg)

- 2D図面と3D外観の対応、階段・EVラベル、全館検証100を同時に確認できる。
- 1248px付近では条件drawerが作業面を広く遮蔽し、split時の実作業幅も狭い。responsiveの情報優先順位とdrawer方式は再設計が必要。

追加のカメラgoldenは[分割・正面](../artifacts/round12-strict-audit/post/round121-camera-split-front-fixed.png)、[全幅・正面・全階](../artifacts/round12-strict-audit/post/round121-camera-full-front-all-levels-fixed.png)、[全幅・ISO・全階](../artifacts/round12-strict-audit/post/round121-camera-full-iso-all-levels-fixed.png)に保存した。

## 今回完了した実装

| 領域 | 完了内容 |
|---|---|
| 単一scene lifecycle | 通常desktopの詳細表示を`single-full-candidate-v1`へ変更。詳細candidateを1回だけ構築し、upload／compile後の最初の実WebGL frameでCore／Enhancedを同時記録 |
| 品質telemetry | fast sceneを画面連続性専用とし、詳細Coreへ誤計上しない。pipeline variant、build、upload、compile、renderの非重複phaseを明示 |
| ファサードbatching | live viewportだけをmaterial・立面単位で統合。GLB/export stagingでは個別node、安定ID、意味論を保持 |
| カメラ契約 | 自動memoryはpresetだけ維持して現viewport／boundsへrefit。user-adjusted cameraだけposition、quaternion、target、zoom、viewOffsetを完全復元 |
| 実投影監査 | safe NDC 0.92、`cameraFramed`、`cameraFrameSafe`、余白、reason、userAdjustedをlive telemetry化 |
| capture復元 | PNG capture用cameraがlive canvasのframing値を汚染しないよう、finallyでlive cameraを再record／publish |
| ISO安全化 | 固定lens shiftを実投影headroomで動的clamp。全幅全階ISOの上端cropを垂直余白-0.2680から+0.0820へ修正 |
| 性能ゲート | build＋owned preview＋fresh browser process／空profile×3、cache／storage／SW削除、cold→warm順固定、再試行なしの正規ゲートを実装 |
| fail-closed契約 | 欠測、null→0化、process／profile再利用、observer skew、variant／stage不一致、0埋めphase、long task>100msを拒否 |
| console衛生 | favicon 404とCanvas2D readback警告を解消。既知の純X4122 GPU compiler advisoryだけを全文・GPU metadata付きで別記録 |

## scene最適化の実測

大規模な全階Presentation監査projectで、三角形と意匠を落とさず描画単位を削減した。

| 指標 | Round 12 | Round 12.1 | 差分 |
|---|---:|---:|---:|
| 可視renderable | 240 | 179 | -61 |
| ファサードrenderable | 95 | 34 | -61 |
| Presentation draw call | 993 | 811 | -182 |
| direct-cold shader program | 107 | 68 | -39 |
| 三角形 | 418,134 | 418,134 | 変更なし |

## カメラ回帰結果

| 条件 | 結果 |
|---|---|
| split front | safe=true、水平0.1000、垂直0.5546、reason=preset |
| full front | safe=true、水平0.1002、垂直0.1000、reason=viewport-resize |
| full ISO all-level | safe=true、水平0.1238、垂直0.0820、reason=preset |
| drawer 1088→1400→1088 | 全状態safe=true、reason=viewport-resize |
| split 50→40→50 | 全状態safe=true、reason=viewport-resize |
| user操作後resize | 構図を保持、reason=viewport-resize-preserved、userAdjusted=true |
| Home | 自動fitへ復帰、reason=home、userAdjusted=false、safe=true |
| PNG capture後 | live camera telemetryへ復帰、reason=capture-restored |

## 正規性能ゲート

正本は[`evidence/performance/round12-1-quality-gate.json`](../evidence/performance/round12-1-quality-gate.json)、契約は[`docs/14_3D性能測定契約.md`](14_3D性能測定契約.md)。build、served document、現在の`dist/index.html`はすべて次のSHA-256で一致する。

`f63a1d33afe730e329a1a4689db662883e42a2fdc075ba3906319d62ea60d78b`

| Scenario・worst-of-3 | Feedback | Core | Enhanced | 最大long task | 判定 |
|---|---:|---:|---:|---:|---|
| Presentation cold | 25.1ms | 15,474.0ms | 15,474.0ms | 10,686ms | FAIL |
| Work warm | 14.7ms | 612.4ms | 612.4ms | 372ms | FAIL |
| Presentation warm | 15.7ms | 1,167.9ms | 1,167.9ms | 386ms | FAIL |
| Gate | ≤100ms | ≤1,000ms | ≤2,000ms | ≤100ms | `pass=false / invalid=false` |

- 3 cohorts／9 samplesはすべてcomplete、各slotはattempt 1のみ。
- browser PIDとprofileは全cohortで固有、profileは3/3削除済み。
- bootstrapと全sampleのconsole warning／errorは0。
- 純X4122 GPU advisoryは各cohort 1件、計3件。混在／別文言なら通常warningとしてgateを失敗させる。
- coldの主因はGPU側を含むtexture upload stall、shader compile、同期build／render。入力feedbackだけの速さで合格とはしない。

## 独立Criticの判定

### visual-only軸別

| 軸 | 点数 |
|---|---:|
| カメラ／framing | 9.4 |
| ファサード構成 | 6.2 |
| 材質・照明 | 5.0 |
| 垂直動線データ | 8.6 |
| 垂直動線3D可読性 | 6.4 |
| UI | 7.3 |
| responsive（今回の1248px監査条件） | 3.0 |
| **visual-only総合** | **6.6** |

### P1

1. fresh Presentationで20秒級の実操作停止が起きる。
2. ガラス、PBR、反射、照明、影が平板である。
3. 屋根、敷地、天空、接地影がなく、外観が空間に浮く。
4. `ATELIER TABLE`サインのコントラストと入口ヒエラルキーが弱い。
5. 階段・EVは数値設計できるが、3Dで階間経路、踊場、停止階を連続監査しにくい。

### P2

- facade bayの反復感が強く、隅部、端部、笠木、見付、目地、開口周りの納まりが不足する。
- presetによっては安全枠内でも上下余白が過大で、建築プレゼンテーションとして密度が低い。
- Work splitで2D／3D双方の実作業幅が狭い。
- 1248px付近で条件drawerが作業面をblur付きで広く遮蔽する。

## 検証結果

| Gate | 結果 |
|---|---|
| 全回帰 | 67 files、923 / 923 tests PASS |
| ThreePreview回帰 | 143 / 143 PASS |
| TypeScript lint | PASS |
| Production build | PASS、2,058 modules、3,343.50kB / gzip 1,002.76kB |
| 文書リンク | 34 indexes、破損0 |
| 成果物監査回帰 | 9 / 9 PASS |
| 性能runner／contract構文 | PASS |
| 正規性能証拠 | SHA一致、3 cohorts／9 samples complete、契約上有効なFAIL |
| 実ブラウザ | console warning／error 0、対象camera条件すべてframed／safe |

## 今後の開発ロードマップ

### 再開直後 — Round 12.2 P1: cold GPU／main-thread閉鎖

- 詳細model builderを決定的なjob graphへ分解し、1 task 50ms未満、最大long task 100ms未満にする。
- procedural texture生成をworker／OffscreenCanvasへ移し、decode、upload、mipmap、最初のsampleをframe budget付きで分割する。
- coldで10秒超となるGPU upload stallを、texture単位のwall／CPU／GPU fence telemetryで特定し、31 textureの初回実体化を段階化する。
- shader representative 58とmaterial／shadow variantを削減し、必要variantだけを決定的にcompileする。
- fast／detailedで共有できるgeometry、texture、materialを再利用し、mode復帰時のbuildとrenderを再発生させない。
- 3 cohortのworst-of-allでFeedback≤100ms、Core≤1,000ms、Enhanced≤2,000ms、最大long task≤100msを同時に通す。

### Round 13A — 外観・ファサード専門設計

- 4面＋中庭の立面エディタを追加し、各辺／階／bayのgrid、方立、無目、腰壁、開口、入口、サイン、庇、ルーバーを直接編集する。
- corner／端部／expansion joint／目地／笠木／水切り／軒裏／基礎立上りの納まりをinteger-mm正本へ追加する。
- 屋根、パラペット、塔屋、雨樋、設備目隠し、バルコニー、セットバックを外皮modelへ統合する。
- 敷地、地盤、道路、歩道、隣棟、植栽、外構照明、人物／車両をLOD・instancing付きcontextとして追加する。
- facade signの可読性、入口ヒエラルキー、昼夜variantを設計ruleとgolden cameraで監査する。
- SVG／DXF／GLB／立面／矩計／建具表を同じstable IDから生成し、画面との幾何差を1mm以内にする。

### Round 13B — 多層階・階段・EV専門設計

- 階段／EV isolate、断面box、floor cutaway、route animationを追加し、階間経路を正面・断面・3Dで連続監査できるようにする。
- 直階段、折返し、L字、螺旋、屋外避難階段、スロープ、エスカレーターを共通integer-mm kernelへ統合する。
- 段鼻、蹴込、階段裏、ささら、手摺接合、床開口、防火区画、頭上クリアランスを施工詳細として生成する。
- EV群、複数car、非常用／サービスEV、shaft、三方枠、敷居、扉、かご、pit、overrun、機械／制御方式を設計する。
- 人数・用途・地域別profileから避難、バリアフリー、待ち時間、輸送能力をfail-closed検証する。
- 構造梁、MEP shaft、防火区画、排煙との3D clashを全階で検査する。

Round 13Aと13Bは独立担当で並行実装し、別のCriticが各loopでvisual、寸法、成果物、操作を再監査する。

### Round 14 — AAA材質・光・物理

- 物理天空／HDRI、reflection probe、面光源、contact shadow、透過・屈折glass、material microdetailを統合する。
- 太陽方位、緯度、日時、日射、日影、昼光、外皮性能を同じscene stateから解析する。
- 扉、EV、歩行、衝突、群集避難、天候、照明回路をseed付きsimulation stateとして保存する。
- golden cameraのpixel／geometry差分をCI化し、性能改善による視覚劣化を自動拒否する。

### Round 15 — プロUI・BIM・共同運用

- desktop／tablet／mobileのworkspace priority、drawer、split、focus modeを再設計する。
- command palette、constraint編集、selection set、比較view、版差分、レビュー注記、完全keyboard操作を追加する。
- IFC／DWG／Revit連携、分類、属性、数量、clash、stable IDのround-tripを実装する。
- SUS 85以上、WCAG 2.2 AA、横overflow 0、重要BIM属性欠落0を受入条件とする。

## 再開位置

最初に`presentation-cold`のtexture upload stallと10,686ms long taskを閉じる。そのgateを維持したまま、**Round 13Aの外観／ファサード**と**Round 13Bの階段／EV／垂直動線**を並行開始する。現時点の実装、証拠、スクリーンショットは保存済みであり、ここで一時中断する。
