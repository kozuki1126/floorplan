# AAA Round 8 実装・受入マトリクス

## ゴール

単一の矩形または単一polygonを前提にしたv3外形から、複数棟、内庭・吹抜け、階別外形を無損失で扱えるv4 regionモデルへ移行する。同時に、大規模トポロジー計算をUI threadから分離し、建物外周を図面上で直接・安全に編集できるようにする。

## 受入原則

- 保存できることだけでなく、2D、3D、SVG、DXF、面積、ゾーン生成、壁・開口、経路解析が同じ有効領域を参照する。
- outer、hole、階別overrideは安定IDを持ち、頂点順序やring開始点を変えても論理同一性を維持する。
- 自己交差、holeの外形逸脱、outer同士の正面積重複、ring接触の曖昧性はcommit前にfail-closedする。
- v1〜v3文書は明示的にv4へ正規化し、従来の矩形・単一polygonの見た目と壁IDを維持する。
- Worker結果はrequest IDで管理し、古い計算結果が新しい編集状態へ適用されない。

## R8-A: v4 regionモデル

| ID | 実装 | 状態 | 受入条件 |
|---|---|---|---|
| V1 | 複数outer＋hole schema | **完了** | 1階に複数region、各regionに0個以上のhole、安定ring IDを保持 |
| V2 | 階別footprint override | **完了** | 指定階だけ外形を差し替え、未指定階はdefault footprintを継承 |
| V3 | canonical normalization | **完了** | winding、開始点、重複終点、近接重複点を決定論的に正規化 |
| V4 | 幾何validation | **完了** | self-cross、degenerate、hole outside/intersection、outer overlapを拒否 |
| V5 | v1〜v3 migration | **完了** | 既存矩形と`project.shellPolygon`を同一形状のv4 regionへ昇格 |
| V6 | v4 round-trip | **完了** | JSON読込→保存でID・階別外形・holeを無損失保持 |

## R8-B: 共通消費経路

| ID | 実装 | 状態 | 受入条件 |
|---|---|---|---|
| C1 | active-level footprint resolver | **完了** | Editor、3D、面積・検証、出力が同じ階別resolved regionを参照 |
| C2 | 2D even-odd表示 | **完了** | 中庭を床・grid・選択・exportから正しくくり抜く |
| C3 | 3D hole付き押出 | **部分完了** | 床とouter/hole周壁は実装。屋根・天井のregion一括追従は継続 |
| C4 | 建築・開口adapter | **部分完了** | 自動間仕切は全ringを使用。複雑外周上の直接建具編集は継続 |
| C5 | 面積・検証・経路 | **部分完了** | net面積・区画/什器/障害物内判定は実装。避難グリッドのhole対応は継続 |
| C6 | SVG/DXF/PDF/PNG | **完了** | SVG/PDF/PNGはeven-odd、DXFは`SHELL`/`SHELL_VOID`で階別出力 |

## R8-C: 応答性

| ID | 実装 | 状態 | 受入条件 |
|---|---|---|---|
| P1 | topology Worker | **完了** | heavy pathをUI thread外で実行しsync fallbackを保持 |
| P2 | stale/cancel制御 | **完了** | request ID、AbortSignal、物理terminateで最新requestだけを適用 |
| P3 | threshold policy | **完了** | 768辺未満は同期、大規模図面はWorkerへ決定論的に振分け |
| P4 | 5,000辺計測 | **条件付き合格** | warm main dispatch中央値1.0ms、総遅延中央値115.8ms。cold総遅延213.6msは継続改善 |
| P5 | 500空間編集 | 未着手 | パン・ズーム・選択p95 16.7ms、pointer応答p95 50ms以下 |

## R8-D: 外周編集UX

| ID | 実装 | 状態 | 受入条件 |
|---|---|---|---|
| U1 | 外周頂点drag | **完了** | 固定px表示、拡張hit target、Undo 1 transaction |
| U2 | 辺中央追加・Alt削除 | **完了** | 最低3点を保持し、無効ringは確定しない |
| U3 | 直交・平行・角度snap | **完了** | Shift直交、Ctrl/Cmd平行、併用15°、grid/axis snap |
| U4 | invalid rollback | **完了** | 自己交差・極短辺・面積0・区画逸脱を表示付きで元へ戻す |
| U5 | outer/hole選択 | 未着手 | 複数ringから編集対象を明示し、誤った棟・holeを変更しない |

## 独立QAゲート

- 実装担当と別のCriticが、中庭1棟、独立2棟、上階setback、L字＋斜辺、5,000辺負荷を検査する。
- 2Dの穴が3Dで床になる、別棟が壁で接続される、階別外形が全階へ波及する問題はP0。
- 古いWorker結果の反映、保存往復のring/ID欠損、画面と出力の外形不一致はP1。
- 最新ビルドの2D・3Dスクリーンショットを取得し、選択枠、扉、外形、hole、ラベル、描画密度を辛口採点する。
- lint、全テスト、本番build、文書リンク検査のいずれかが失敗した場合はチェックポイントを固定しない。

## 次稿

- 円弧・Bezier・NURBS境界と弧長station建具
- IFC/IndoorGML入出力、Space–Portal–Spaceのアクセスprofile
- 施工図／公開フロアガイドの表示レイヤー分離
- GPU picking、WebGL/Canvas編集レイヤー、タイル化・LOD

## Round 8 チェックポイント（2026-07-29）

- 自動ゲート: 47 test files / 610 tests、TypeScript、production build、文書リンク24/24が合格。
- build: 単一HTML 2,850.92kB、gzip 861.44kB。
- 5,000 authored edges: sync中央値63.6ms、Worker warm main-thread dispatch中央値1.0ms、warm総遅延中央値115.8ms。
- 合成視覚証跡: `evidence/round8/round8-complex-ground.png`、`round8-complex-upper.png`。
- 合成図は実在施設を転載せず、公式図面から抽出した複数棟、中庭、凹形、階別setback、建具記号を組み合わせた。VOID寸法・面積、下階外形差と辺別矢印寸法、内部壁、統一MARKの扉開き、実寸階段・EV、バリアフリートイレのφ1500回転空間も図面上へ明示した。
- 未完了ゲート: outer/holeを選んで新規作成・削除するUI、曲線外壁、複雑外周上の建具、避難解析のhole対応、500空間連続編集、最新3D実画面の独立視覚証拠。
