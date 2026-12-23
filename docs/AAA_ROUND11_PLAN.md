# Round 11 実装・受入マトリクス

## 目的

Round 11 は、見た目の追加ではなく、複雑な建物外形と多層動線が同じ正本から2D、3D、検証、GLBへ再現されることを優先する。AAA停止条件（各軸8.5以上、総合9.0以上、P0/P1=0）は緩和しない。

## 監査で確定した開始時点

- `facadeDesign` はouterの一部だけを扱い、courtyard/hole境界を立面正本へ含めていなかった。
- `storefrontPlan2D` は単一ringのlegacy shellへ依存し、複数棟・中庭・階別overrideでは2D/SVG/3Dが別経路だった。
- 階段・EVは始点/終点だけを主に扱い、通過階と停止階、EVピット/オーバーラン/扉/敷居、階段の実FL差と頭上クリアランスを一つの施工正本にできていなかった。
- 既定2階プランの編集→高品質実測は feedback 121.7 ms、core 2,075.7 ms、enhanced 6,976.6 ms、可視renderable 919。非アクティブghost階にも全詳細・4K影を割り当てることが主要因だった。

## 固定受入基準

| 系統 | Round 11 gate |
|---|---|
| Facade v4 | 全outer/courtyard、階override、authored openingをset/region/ring/edgeの安定IDと整数mmで解決し、invalid v4はfail-closed |
| 立面再現 | 2D、SVG、3D、GLB extrasが同じ境界ID・開口・ベイ・材・サイン/庇契約を参照する |
| 階段 | 実FL差から段数・蹴上・踏面・フライト・踊場・勾配・頭上クリアランス・必要開口を導出し、通過階にも安全な到着を持つ |
| EV | 通過階と停止階を分離し、シャフト・かご・扉・敷居・ロビー・ピット・オーバーランを安定IDと整数mmで2D/3D/GLBへ反映する |
| 多層性能 | feedback 100 ms以内、core 1,000 ms以内、enhanced 2,000 ms以内。ghost階は構造・開口・垂直動線を保持し、詳細は全階表示/成果物で完全復元 |
| 独立QA | 実装担当とは別のCriticが最新buildの実画面、操作時間、複雑外形、多層出力だけを採点する |

## 実装分離

| 担当 | 所有範囲 |
|---|---|
| Facade v4 | footprint境界契約、storefront/assembly、2D/SVG/3D/GLB parity |
| Vertical Circulation | integer-mm設計カーネル、2D/3D、検証、旧保存互換 |
| 3D Performance | ghost context LOD、影予算、品質切替計測、成果物完全復元 |
| Independent AAA Critic | 実画面・成果物のP0/P1/P2判定。実装は禁止 |

## 証拠と停止条件

- 型検査、全テスト、本番build、hard reload、ブラウザconsole error 0。
- 複数outer、中庭hole、階別setback、1フライト/U字階段、中間停止なしEV/全階停止EVの回帰fixture。
- ghost、active-only、allの画面比較と、全階GLBの完全形状監査。
- 同一ブラウザ・同一データで品質切替のcold/warm値と可視renderable数を記録する。
- P0/P1が残る場合はRound 11完了としない。

## 状態

2026-08-09、外観・ファサード／多層階段・EV強化ステップを完了し、一時停止した。型検査、文書リンク、63 files・887 tests、本番build、成果物監査、実ブラウザconsole 0を確認済み。ファサード限定の独立再監査はP0=0／P1=0／P2=1。

アプリ全体のAAA達成判定は保留する。Work初回core／enhanced、Presentation初回のGPU準備、保存済み全館QA fixtureの到達性が固定gateを満たしていない。証跡、実測、未達項目、Round 12以降の計画は[Round 11 現状報告と開発ロードマップ](AAA_ROUND11_STATUS_AND_ROADMAP.md)を正本とする。

## 3D性能実装の証拠（独立再監査待ち）

- ライブviewportでは、ファサード組立、外周壁セル、什器の同材部品、階段・EVの同材部品を、立面／辺／所有ルート内で決定的にinstance/mergeする。
- instance/mergeには全source element ID、整数mm rect、部材metadataを保持し、boundsとsemantic ID集合を非集約モデルと照合する。
- GLB/PNG監査用sceneはviewport policyを渡さず、従来どおり全要素を個別nodeで構築する。ライブの薄板ガラスのみsingle-pass近似とし、GLBはauthored transmissionを保持する。
- canvas telemetryはvisible renderableと三角形をfacade/fixture/vertical/shell等に分類し、draw calls、shader programs、core/enhanced build/render時間を同時記録する。
- 同一2階fixtureの最終root実測では、Work初回はfeedback 10.3ms、core 1,336.1ms、enhanced 3,808.2ms、再表示はfeedback 15.0ms、core 717.8ms、enhanced 2,000.0ms。Presentation再切替はクリック復帰308ms、draw calls 838、triangles 512,782。初回GPU準備は未達のため、Round 12のP1として扱う。
