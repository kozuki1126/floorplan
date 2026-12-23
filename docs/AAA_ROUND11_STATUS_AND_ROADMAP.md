# Round 11 現状報告と開発ロードマップ

更新日: 2026-08-09  
停止点: 外観・ファサード／多層階段・EV強化ステップの実装、回帰、限定視覚監査完了後

## 結論

今回の対象ステップは完了した。ファサードと垂直動線は同じ整数mmの設計正本から2D、3D、SVG、DXF、GLBへ再現され、致命的不整合は表示や出力を続行せず診断へ切り替わる。

ただし、アプリ全体を「業界最高峰・AAA達成」とはまだ判定しない。修正前の直近全体監査は7.9/10で、修正後はファサード限定の最終監査が **P0=0 / P1=0 / P2=1** まで改善した。全体点は再採点しておらず、プレゼン品質の初回GPU準備、全館検証fixture、素材・光・外構の写実性には継続課題がある。

## 最新スクリーンショット

### 全階・正面ファサード

![全階正面ファサード](../artifacts/round11-final-report/facade-all-floors-front.png)

- 基準階だけにSTOREサイン、入口庇、320mm巾木を表示。
- 上階はサイン、庇、巾木を抑止し、カーテンウォールのベイ割りとEVオーバーランを保持。

### 基準階・入口庇と外装帯

![基準階正面ファサード](../artifacts/round11-final-report/facade-base-floor-front.png)

- 入口庇はE01開口幅2,150mmより左右約250–300mm広い。
- 320mm淡色巾木と、その上の520mmウォーム色スパンドレルを別部材として生成。

### 上階・階別抑止

![上階正面ファサード](../artifacts/round11-final-report/facade-top-floor-front.png)

- 上階には入口庇、サイン、320mm巾木を生成しない。
- 残るP2は、下端の薄い構造スラブ縁が遠景では巾木にも見えること。

### 2階施工図・階段／EV

![2階施工図と垂直動線](../artifacts/round11-final-report/plan-2f-facade-vertical.png)

- 階段はST DN、EVはEV DNとして到着方向を明示。
- EV乗場、シャフト外形、階段フライト／踊場を実寸で描画し、上階ファサードに入口庇を混入させない。

## 今回完了した実装

| 領域 | 完了内容 |
|---|---|
| 外形正規化 | 全outer／courtyard／hole、階別override、安定したset・region・ring・edge ID、整数mm正規化 |
| 不正形状 | malformed v4をEditor、SVG、PNG、PDF、DXF、3Dでfail-closed化し、診断だけを出力 |
| ファサード | ベイ、方立、開口、材、ガラス、サイン、庇、巾木、スパンドレルを共有assemblyへ一本化 |
| 階別立面 | base／middle／topのstorey roleを共有し、上階のサイン・庇・巾木を全経路で一貫して抑止 |
| 階段 | 実FL差から段数、蹴上、踏面、勾配、フライト、踊場、頭上クリアランス、床開口を導出 |
| EV | 停止階と通過階を分離し、通過階はシャフト開口のみ、停止階は扉・敷居・かご・ロビーを生成 |
| EV上下端 | 最下階ピット上部開口、ピット、オーバーランを設計正本と3D／GLBへ反映 |
| 多層再現 | 階ごとに異なる中心・回転を階段3D／GLBへ反映し、2DのUP／DN表示と整合 |
| 操作性 | 閲覧モード、表示テンプレートの即時選択状態、Work向け段階描画、明示的な階選択を改善 |

## 検証結果

| Gate | 結果 |
|---|---:|
| TypeScript lint | 成功 |
| 文書リンク | 29 index、破損0 |
| 全回帰 | 63 files、887 / 887 tests |
| Production build | 成功、3,315.23kB、gzip 993.82kB |
| 成果物監査 | PASS、GLB reachable mesh 148 |
| 実ブラウザconsole | warning 0、error 0 |
| ファサード限定独立監査 | P0=0、P1=0、P2=1 |

## 3D実機計測

同一の2階飲食店プラン、3D全階モデル、開発ブラウザで計測した。値は端末・GPU・開発buildに依存するため、相対的な回帰指標として扱う。

| 経路 | feedback | core ready | enhanced ready | draw calls | triangles | programs |
|---|---:|---:|---:|---:|---:|---:|
| Work 初回 | 10.3ms | 1,336.1ms | 3,808.2ms | 363 | 154,120 | 64 |
| Work 再表示 | 15.0ms | 717.8ms | 2,000.0ms | 363 | 154,120 | 64 |
| Presentation 再切替 | クリック復帰308ms | Work coreを保持 | 既存段階を保持 | 838 | 512,782 | 83 |

Work再表示はcore gateを満たした。Work初回のcore／enhancedとPresentation初回は未達である。Presentation初回はtexture upload 12,979.5ms、shader compile 11,193.0msを観測し、画面は最終品質へ到達するものの初回切替中に検査コマンドのdispatch遅延が発生した。再切替ではupload 537.7ms、compile 274.1msまでキャッシュ効果を確認した。

## 未達・既知のリスク

### P1候補

1. Presentation初回のGPU upload／shader compileが長く、操作応答のAAA gateを満たさない。
2. 独立監査で使用した保存済み全館QAプランは、入口視線域のEVと厨房・バックヤード到達性により全館検証82/100だった。新規自動配置探索は高速化済みだが、保存済みfixtureの再配置／移行と95点以上のgolden fixtureが必要。

### P2

1. 上階下端の薄い構造スラブ縁が、遠景では巾木状に見える。
2. ガラス、環境光、接地影、地面、外構、素材の微細反応はフォトリアルAAAに未到達。
3. 2階の階段／EVは正しいが、3Dで寸法・断面・部材仕様を読む施工詳細ビューが不足。
4. 390px幅では長い垂直動線フォームとフッター情報密度に改善余地がある。
5. 「入口なし・全面庇」の別実画面ケースは数値テスト済みだが、今回の最終スクリーンショット監査対象外。

## 今後の開発ロードマップ

### Round 12 — P1閉鎖と再現性の固定

- Presentationのtexture生成をworker化し、GPU uploadをフレーム予算内で分割。
- shader／textureの永続キャッシュと先読み、品質切替の段階表示を実装。
- 入口視線域、避難、厨房／バックヤード到達を満たす2階以上の標準golden fixtureを固定。
- 外形、立面、階段、EVについて2D／SVG／DXF／GLB座標差1mm以内のcross-export golden testを追加。
- malformed、複数棟、中庭、setback、通過EVのproperty／fuzz testを追加。

受入: P0/P1=0、console error=0、Work cold/warm feedback≤100ms・core≤1,000ms・enhanced≤2,000ms、Presentation操作確認≤100ms、標準全館検証≥95。

### Round 13 — ファサード／外観の設計力

- 辺別・階別の直接編集、カーテンウォールgrid、目地、ルーバー、可動庇、入口タイプを追加。
- 屋根、パラペット、軒、雨樋、設備目隠し、塔屋、セットバック、外構、道路、隣棟を正本化。
- 方位、日時、緯度、天空、日射、日影、昼光率と外皮性能の解析を追加。
- 立面図、矩計、展開、建具表、仕上表、サイン詳細を同一モデルから出力。

受入: 4面＋中庭立面の編集／出力完全一致、階別overrideの手補正不要、視覚監査P2=0。

### Round 14 — 垂直動線の専門CAD化

- 地域別法規profile、用途／人数別の階段幅・避難・バリアフリー判定。
- 直階段、折返し、螺旋、屋外避難階段、スロープ、エスカレーターを共通kernelへ追加。
- EV群管理、複数car、機械室、非常用／サービスEV、待ち時間・輸送能力解析。
- 階段断面、詳細、手摺、ささら、踏板、EV shaft section、乗場／扉／ピット詳細を自動生成。
- 防火区画、排煙、MEP shaft、構造梁との干渉検査を追加。

受入: 任意FL構成で施工図と3Dの幾何差1mm以内、致命的不適合は全出力fail-closed。

### Round 15 — AAAレンダリングと物理

- HDRI／物理天空、面光源、contact shadow、反射probe、透過glass、material microdetailを統合。
- CPU texture生成とscene buildをworkerへ移し、GPU resourceを再利用。
- visibility／LOD／occlusion／instancingを成果物の意味論を壊さず強化。
- 時刻、天候、照明回路、扉開閉、歩行、衝突、エージェント避難を再現可能なsimulation stateとして保存。

受入: Presentation初回でも入力ブロックなし、基準端末で安定60fps、同一seed・同一buildでpixel／geometry差分を説明可能。

### Round 16 — プロ操作性・BIM・共同運用

- sticky／折畳み式プロパティ、command palette、constraint編集、selection set、比較ビューを追加。
- 390pxを含む全breakpointで44px target、横overflow 0、キーボード完結、WCAG 2.2 AA。
- IFC／DWG／Revit連携、分類・属性・数量・差分・衝突のround-trip。
- 組織、版管理、コメント、承認、権限、監査、クラウド成果物を実装。

受入: 実務者による代表シナリオ完遂、SUS 85以上、IFC round-tripの重要属性欠落0。

## 再開時の最初の作業

Round 12のPresentation初回性能と全館golden fixtureを同時に開始する。最初の停止判定は、上記P1候補2件を独立Criticが再現できなくなった時点とする。
