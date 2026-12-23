# AAA Round 7 実装・受入マトリクス

## ゴール

実在商業施設で一般的な凹形・斜辺・複数ボリュームを、見た目だけの色面ではなく、共有境界、物理壁、建具、接続、3Dまで一貫した建築データとして扱う。保存形式v3を保つ最初の縦切りと、穴・曲線・階別外形を正規化するv4計画を分離する。

## 調査ゲート

| ID | 項目 | 状態 | 受入証跡 |
|---|---|---|---|
| R1 | 公式商業施設図面を6件以上比較 | 完了 | 7施設。凹形、斜辺、曲線、複数棟、void、階別外形を抽出 |
| R2 | IFCの空間・境界モデルを確認 | 完了 | `IfcSpace` / `IfcRelSpaceBoundary` と物理・仮想境界を対応付け |
| R3 | IndoorGMLの空間・接続モデルを確認 | 完了 | `CellSpace` / `CellBoundary` / `Node` / `Edge` を対応付け |
| R4 | 現行コードの形状前提を監査 | 完了 | polygon区画が物理壁生成から除外されるP0、3D二重壁、単一外形制約を確認 |

詳細は [複雑形状・空間トポロジー設計書](13_複雑形状・空間トポロジー設計書.md) を参照する。

## R7-A: v3互換トポロジー

| ID | 実装 | 状態 | 受入条件 |
|---|---|---|---|
| T1 | zone polygonをグローバルmm整数へ量子化 | 完了 | 頂点開始点・向きに依存しないcanonical ringとgeometry keyを回帰固定 |
| T2 | atomic edge分割と共有境界統合 | 完了 | 交差・T字・部分重複を分割し、共有境界をowner付き1本へ統合 |
| T3 | Space / boundary / half-edge影モデル | 部分完了 | Space、無向boundary、正負法線側ownerを実装。永続next/prev/twinはv4へ継続 |
| T4 | Wall / Opening adapter | 完了 | L字・U字・台形・T字で実壁、閉室開口、到達性を回帰固定 |
| T5 | 斜辺扉の開き側 | 完了 | 96分割swing sectorと引戸駐車長を判定し、2D・3D・SVG・DXFを共通幾何化 |
| T6 | 既存矩形テンプレート互換 | 完了 | 全6業態で壁ID・W番号・扉ID/hostを等価polygon・無関係freeform追加後も維持 |

## R7-A: UI・3D

| ID | 実装 | 状態 | 受入条件 |
|---|---|---|---|
| U1 | U字・台形プリセット | 完了 | local polygonが区画範囲内、正面積、Undo可能 |
| U2 | 多角形共有壁の3D二重生成抑止 | 完了 | L字・台形・斜辺をshell＋za-wallで完全被覆した時だけfallbackを抑止 |
| U3 | 部分被覆時の安全なfallback | 完了 | 壁欠損を起こさず従来の区画壁を維持 |
| U4 | 頂点・辺の直接編集 | 縦切り完了 | 固定px頂点drag、辺中央追加、Alt削除、Undo、自己交差rollback。数値距離・角度・平行／直交拘束は次稿 |
| U5 | 任意直線外周のE01/R01 | 完了 | tangent/stationで水平・垂直・斜辺を分割し、2D・SVG・3Dで同じ物理gapを保持 |
| U6 | 編集同期とID安定性 | 完了 | polygon変更時に壁・建具をtransaction同期し、個別編集conflictと無効形状を確定前に拒否 |
| U7 | 建物外形UI | 縦切り完了 | U字・台形preset、active形状表示、blur/Enter確定の数値頂点追加・編集・削除、自己交差commit拒否。図面上dragは次稿 |
| U8 | shell-aware初期ゾーン生成 | 完了 | 全6業態×L/U/欠け/台形で全区画inside、自己交差0、必須区画・順序・決定論を維持 |

## R7-A: 性能・安全弁

| ID | 実装 | 状態 | 受入条件 |
|---|---|---|---|
| P1 | level-local segment spatial index | 完了 | uniform grid＋長辺AABB treeで全辺総当たりを除去し、pairを一度だけ評価 |
| P2 | complexity fail-closed | 完了 | candidate budget超過時は部分壁を返さず `complexity-limit` を通知 |
| P3 | Worker化と5,000境界p95 50ms | 次稿 | pointer-up後にWorker実行し、UI thread停止を50ms未満へ |

## R7-B以降

| ID | 項目 | 優先度 | 受入条件 |
|---|---|---:|---|
| V1 | v4 region schema | P0 | 階別外形、複数outer、hole、安定頂点・辺IDを無損失保存 |
| V2 | 中庭・吹抜 | P0 | even-odd 2D、穴付き3D押出、階間voidが一致 |
| V3 | 円弧・Bezier | P0 | 弧長station上の建具がSVG/DXF/3Dで一致 |
| V4 | Space–Portal–Space接続 | P0 | 客・従業員・車椅子・避難のアクセスprofileを分離 |
| V5 | 複数棟・連絡橋 | P0 | 1階に複数region、屋外通路を含む経路解析 |
| V6 | 施工／公開レイヤー | P1 | 搬入・管理を非表示にしても正本データは保持 |
| V7 | Canvas/WebGL編集描画 | P1 | 500空間でパン・ズームp95 16.7ms以内 |

## 独立QAゲート

- 実装担当と別のCriticがL字、U字、台形＋斜辺扉、3空間T字接合を検査する。
- 壁の欠落、共有壁二重化、扉の閉室外開き、扉のない閉室はP0。
- 2D、3D、SVG、DXFの境界・開口不一致はP1。
- lint、全テスト、本番buildのいずれかが不合格ならチェックポイントを固定しない。
- 最新コードの視覚証跡が取得できない場合、視覚点はHOLDとし、過去画像を最新証跡として扱わない。

## 実装証跡

- `npm run lint`: 合格
- `npm test`: 40ファイル / 547テスト合格、文書リンク23 index / 0 broken
- `npm run build`: 合格、2,038 modules、単一HTML 2,779.60kB / gzip 839.83kB
- 任意頂点UI: 7px visual / 20px hit、短辺のhit領域が重なる倍率では非表示
- 斜辺外周: 派生E01/R01、authored E01＋同host W01、lintel/sill、shell solid分割を回帰固定
- shell-aware生成: 標準presetは外形外・正面積重複・極小閉室・開口欠落0。成立不能条件はdiagnosticを返し既存stateを変更しない
- 独立Critic: topology/architecture 97、complex workflow 93、総合92/100。実装範囲P0/P1=0
- 視覚証跡: 最新コードはHOLD。過去Round 4/5画像を最新証跡へ流用しない
