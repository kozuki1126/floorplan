# Round 12 現状報告と開発ロードマップ

更新日: 2026-08-09  
停止点: 全館golden、Presentation初期化、ファサード成果物再現性、レスポンシブUIの実装・全回帰・独立厳格監査完了後

## 結論

Round 12の対象ステップは、実装、成果物監査、全回帰、production build、実画面確認、独立Criticの再採点まで完了した。ユーザー指定の区切りとして、ここで開発を一時中断する。

全館基準案は検証 **82 → 100**、動線到達 **71% → 100%** となり、階間避難経路とアクセシブル経路も接続済みになった。複雑外形の全outer／courtyard辺はSVG・DXF・GLBへ安定IDと整数mmで再現され、同一入力2回のGLBはbyte単位で一致する。390pxの横溢れは0、1680pxの分割表示は左右2列になった。

一方、独立Criticの最終判定は **総合8.2/10、P0=0 / P1=1 / P2=3** である。fresh hard reloadのPresentationはCore 1,153.5ms、Enhanced 4,824.6msとなり、1秒／2秒gateを満たさない。外観も高品質CADの域にはあるが、ガラス、環境反射、接地、敷地、階段・EVの施工細部はAAA建築ビジュアライゼーションに達していない。したがって「業界最高峰・AAA達成」とは判定しない。

## 最新スクリーンショット

### 全館検証100・動線100

![全館検証100と到達性](../artifacts/round12-strict-audit/post/desktop-1280-reference-metrics-100-reachability.png)

- 2階構成、厨房、バックヤード、バリアフリートイレ、階段、EVを同じ全館検証で評価する。
- 全館検証100、動線到達100%、階間避難・アクセシブル経路接続済みを確認した。
- 既存の82点案は暗黙に置換せず、「保存して基準案を適用」から確認、復旧スナップショット、Undoを経て安全に移行する。

### 1680×960 2D／3D分割

![1680px左右分割](../artifacts/round12-strict-audit/post/final-desktop-1680x960-split-after-home-reset.png)

- 2Dと3Dをほぼ50/50で左右に配置し、縦セパレーターのpointer、keyboard、ARIA方向を一致させた。
- 階段・EV・ファサードを同時に読める一方、3D側は視点変更後に右端がクロップする場合があり、P2として残る。

### 正面ファサード

![正面ファサード](../artifacts/round12-strict-audit/post/final-desktop-1680x960-facade-front-after-home.png)

- 2層のカーテンウォール、方立、サイン帯、入口庇、開口、内部の階段・EVを共有設計正本から描画する。
- 設計意図は明確だが、ガラスの透過・反射、IBL、地面、周辺環境、接地影はAAA写実品質に未達である。

### 階段・EVアイソメ

![階段とEVのアイソメ](../artifacts/round12-strict-audit/post/final-desktop-1680x960-stair-ev-isometric.png)

- 全階モデル内の階段フライト、踊場、手摺、EVシャフト・かご・停止階を保持している。
- 段鼻、階段裏、手摺接合、EV扉枠、表示器、操作盤、照明などの施工・視覚ディテールは次工程で強化する。

### 390×844 全館検証

![390px全館検証](../artifacts/round12-strict-audit/post/mobile-390x844-full-building-validation-100.png)

- document、bodyともに `clientWidth = scrollWidth = 390`、横溢れ0。
- compact footerは階、面積、比率、検証状態、workspace状態を保持する。
- 全館検証100を狭幅drawerで操作できる。

### Presentation coldの最終到達画面

![Presentation cold最終到達](../artifacts/round12-strict-audit/post/final-desktop-1280-presentation-cold-ready-4825ms.png)

- 最終画面の破綻、console warning／errorはない。
- ただしfresh hard reloadからEnhanced readyまで4,824.6msであり、見た目の完成だけを性能合格とはしない。

## 今回完了した実装

| 領域 | 完了内容 |
|---|---|
| 全館golden | 決定的な2階レストラン基準案、required zone到達、入口視線、避難、バリアフリー、階段・EV接続を固定 |
| 安全な移行 | 既存保存案を自動上書きせず、明示CTA、影響確認、復旧snapshot、Undoを伴う置換経路を実装 |
| ファサード正本 | 全outer／courtyard、複数region、階別setbackの辺集合と整数mmを共通化 |
| DXF lineage | 長い日本語IDを含むset／region／ring／edge lineageをUTF-8 hex chunk V2でlossless保存 |
| GLB再現性 | node extras、mesh参照、matrix／TRSをcanonical semantic SHA化し、full GLB SHAと2回一致で固定 |
| GLTF互換材 | export staging内だけで非対応材を互換材へ近似し、live viewportの材質を変更せずwarningを0化 |
| Presentation準備 | CPU PBR prewarm、texture upload前倒し、program variant batch、telemetry reset、1K shadow policyを追加 |
| Responsive | 1560px以上で左右split、390px compact footer、separatorの軸・cursor・keyboard・ARIAを統一 |

視覚劣化を招いたfixture／facade影プロキシ案は採用せず、完全に撤回した。性能改善のために意匠品質や成果物意味論を落とす変更は残していない。

## 独立Criticの軸別評価

| 評価軸 | 点数 |
|---|---:|
| 図面正規化・寸法精度 | 9.2 |
| 検証・安全性・復旧性 | 9.3 |
| ファサード設計・機能性 | 8.7 |
| 多層階・階段・EV | 8.8 |
| 3D再現性・アセット整合 | 8.4 |
| UI・レスポンシブ・操作性 | 8.6 |
| マテリアル・照明・シェーディング | 7.2 |
| 物理的・空間的説得力 | 7.0 |
| 3D性能 | 6.8 |
| **総合** | **8.2** |

## 検証結果

| Gate | 結果 |
|---|---:|
| TypeScript lint | PASS |
| 全回帰 | 66 files、911 / 911 tests PASS |
| Production build | PASS、2,058 modules、3,338.83kB / gzip 1,001.20kB |
| 文書リンク | 追加報告書反映後に再検査し、破損0を要求 |
| `evidence:round10` | 2回連続PASS、GLTFExporter warning 0 |
| `test:artifacts` | 9 / 9 PASS |
| Authored GLB | reachable mesh 275、semantic node 261、ID 1,790、整数mm/Ppm 6,558、不正値0 |
| 実ブラウザ | 1280px／390px横溢れ0、fresh hard reload warning/error 0 |
| 最終重大度 | P0=0 / P1=1 / P2=3 |

## 3D性能の最終判定

同一buildでも、制御された内部telemetryと独立hard reloadのend-to-end値に差があった。停止判定にはキャッシュ効果や再試行で隠れない独立hard reloadの厳しい値を採用する。

| 条件 | Core | Enhanced | 判定 |
|---|---:|---:|---|
| Presentation cold・独立hard reload | 1,153.5ms | 4,824.6ms | Core／Enhancedとも未達 |
| Presentation warm・独立再表示 | 433.8ms | 1,796.6ms | 合格 |
| Work warm・独立再表示 | 815.4ms | 2,081.3ms | Enhancedが81.3ms超過 |

Presentation coldはshader compile 857.4ms、107 programs、993 draw calls、418,134 triangles。実装担当の制御telemetryではPresentation cold 2,306.6ms、Work cold worst 1,669.1ms、Work warm worst 1,287.0msまで短縮したが、fresh profileで再現できないため合格値には使わない。このばらつき自体をP1性能課題に含める。

## 成果物再現性

| 対象 | Full GLB SHA-256 | Semantic SHA-256 |
|---|---|---|
| Fixture | `3aaeefc936fe7d55045d26b5ad92e64f3c5652627d829c5dd6b7148fce9960db` | `15cf9eae6d641cba32c5f0842665b78584f0f19a23f1d691291d0f8c53b2e24d` |
| Authored | `dd2941b2ec24e4f535c697574fdcc0eb15d1f0a093740c00a9e569f62eaaee69` | `468bea3e49f2fe4e80ae6fcee2c125107cb673783bb295799114cc258ad63052` |

Semantic digestの範囲は「floorplan node extras、mesh参照、node matrix／TRS」で、mesh buffer payload自体はfull GLB SHAが保護する。semantic SHA単独の範囲に関する非blocking noteとして記録し、現行の2重gateでは同一性が担保されるためP2件数には加算しない。manifestの正本は [`../evidence/round10/artifact-manifest.json`](../evidence/round10/artifact-manifest.json)。Round 9の拡張子不一致PNG 19件は隔離し、現行証拠へ採用していない。

## 未達・既知の課題

### P1 — 3D cold性能

- Presentation coldのCoreが1秒、Enhancedが2秒を超える。
- Work warmもEnhancedが小幅超過する。
- core／enhancedでscene treeを重複構築する経路、shader variant、draw call 993、cold profileのばらつきを解消する必要がある。

### P2 — カメラ自動フレーミング

- 1680px splitと正面ファサード遷移で右側がクロップする場合がある。
- `data-camera-framed=true`でもHomeや一部視点切替で再fitされない。

### P2 — AAAレンダリング品質

- ガラスが灰色寄りで、透過、反射、屈折、環境光の反応が弱い。
- 物理天空／IBL、地面、道路、隣棟、植栽、接地影、外構照明が不足する。
- 高品質CADとしては良好だが、AAA建築ビジュアライゼーションではない。

### P2 — 階段・EVの施工ディテール

- 階段の段鼻、蹴込、階段裏、ささら、手摺接合、床開口納まりが不足する。
- EVの扉枠、三方枠、敷居、表示器、操作盤、照明、ピット／オーバーラン断面を画面から読み切れない。

## 今後の開発ロードマップ

### 再開直後 — Round 12.1 P1閉鎖

- core／enhancedの全scene二重構築を止め、final-capableな単一sceneへin-place enrichmentする。
- CPU texture生成をworker化し、GPU upload、shader compile、最初の最終frameを独立したframe budgetへ分割する。
- facade、fixture、vertical detailを意味論単位でbatch／instance化し、GLBの個別node正本はstagingで完全復元する。
- pipeline cacheとprecompile対象を決定的にし、hard reload 3回連続の同一手順で測定する。

受入: Presentation／Workのcold・warmすべてでfeedback 100ms以内、Core 1秒以内、Enhanced 2秒以内。console warning/error 0、視覚差分とGLB semantic差分0。

### Round 13 — ファサード／外観の専門設計

- 各辺・各階を直接編集できる立面エディタ、カーテンウォールgrid、方立・無目、目地、ルーバー、可動庇、入口タイプ、サインを追加する。
- 屋根、パラペット、軒、雨樋、設備目隠し、塔屋、バルコニー、セットバック、外構、道路、隣棟、ランドスケープを設計正本へ統合する。
- 方位、緯度、日時、天空、日射、日影、昼光、外皮性能、結露リスクを解析する。
- 4面＋中庭立面、断面、矩計、展開、建具表、仕上表、サイン詳細を同一モデルから出力する。

受入: 4面＋中庭の画面／SVG／DXF／GLBが安定ID・1mm以内で一致し、階別overrideの手補正0。カメラcropping 0、独立視覚監査でファサード関連全軸8.8以上。

### Round 14 — 階段・EV・垂直動線の専門CAD

- 直階段、折返し、L字、螺旋、屋外避難階段、スロープ、エスカレーターを共通integer-mm kernelへ追加する。
- 用途、人数、地域別法規profileから幅員、蹴上、踏面、踊場、手摺、頭上、避難、バリアフリーを判定する。
- EV群、複数car、非常用／サービスEV、機械室、待ち時間、輸送能力を設計・解析する。
- 階段断面・詳細、段鼻・ささら・手摺、EV shaft／扉／三方枠／ピット／オーバーラン詳細を自動生成する。
- 防火区画、排煙、構造梁、MEP shaftとの3D clashをfail-closed検査する。

受入: 任意FL・停止階構成で2D／断面／3D／GLBの幾何差1mm以内。致命的不適合は全出力fail-closed、代表建築タイプの施工詳細を独立Criticが8.8以上と評価。

### Round 15 — AAAレンダリング、シェーディング、物理

- HDRI／物理天空、reflection probe、面光源、contact shadow、透過・屈折glass、material microdetailを統合する。
- 地面、道路、隣棟、植栽、人、車、看板、外構照明をLOD／instancing付きcontext assetとして追加する。
- 時刻、天候、照明回路、扉、EV、歩行、衝突、群集避難をseed付きsimulation stateとして保存する。
- golden cameraとpixel／geometry差分をCIで再現し、性能最適化による視覚劣化を自動拒否する。

受入: 基準端末で入力ブロックなし・安定60fps、cold gate全合格、同一seed／buildのpixel差を説明可能。材質・光・物理・空間説得力の各軸8.8以上。

### Round 16 — プロ操作性、BIM、共同運用

- command palette、constraint編集、selection set、比較ビュー、版差分、レビュー注記を追加する。
- 全breakpointで44px target、横溢れ0、キーボード完結、WCAG 2.2 AAを固定する。
- IFC／DWG／Revit連携、分類、属性、数量、差分、clashのround-tripを実装する。
- 組織、権限、承認、コメント、監査、クラウド成果物を統合する。

受入: 実務者の代表シナリオ完遂、SUS 85以上、重要BIM属性欠落0、監査可能な変更履歴100%。

## 再開位置

最初の作業は、Presentation coldで観測した **4,824.6msの内訳を固定profileで再現し、scene二重構築と993 draw callsを削減すること**。次にcamera refitを閉じ、その後ファサード直接編集と階段・EV施工詳細へ進む。現時点の実装・テスト・証拠は保持し、ここで一時中断する。
