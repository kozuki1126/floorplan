# Round 10 実装・受入マトリクス

## 目的

Round 9の独立判定で残ったP1を、見た目だけでなく操作時間・保存正本・実成果物の三方向から縮小する。AAA停止条件（各軸8.5以上、総合9.0以上、P0/P1=0）は緩和しない。Round 10で未達の曲線、複雑外周建具、500空間p95、材質blind判別は次ループへ明示して継続する。

## 固定した受入基準

| 系統 | Round 10 gate |
|---|---|
| 現在階の外周・穴 | 外周/O、穴/H、閉路preview、自己交差等の確定前拒否、Enter/Backspace/Esc、Undo/Redo、他階不変、2D/3D/export正本一致 |
| 3D品質切替 | 押下/aria-busyを100ms以内に描画、最初の意味あるDetailed frameを1秒以内、enhancement settledを2秒以内。Fast sceneをcandidate成功まで保持 |
| HQ 3D | PBR階層、微細normal/roughness、反射、局所照明、接地を実画面で再採点。source-truth/staging除外契約を維持 |
| GLB/PNG | 拡張子でなくmagic/signatureを検査。GLB scene/node/mesh/accessorと有限値、PNG signature/IHDR/IDAT/IEND・寸法・hashを実byteでfail-closed監査 |
| 独立QA | 実装担当と別のCriticが最新build、実画面、実成果物だけを採点し、過去画像を視覚点へ流用しない |

## 実装担当の分離

| 担当 | 所有範囲 |
|---|---|
| 3D Fidelity / Performance | progressive Detailed、品質切替FSM、PBR・lighting・contact |
| Footprint / Integration | active-level outer/hole authoring、履歴、階別invalid化、2D/3D/export接続 |
| Artifact Reproducibility | 実GLB/PNG生成、構造監査、manifest、偽装拡張子拒否 |
| Independent AAA Critic | 実画面・操作時間・成果物を再現して辛口採点。実装は担当しない |

## 外周・穴の実装済み縦切り

- UIと独立した `authorFootprintRingForLevelV4` が1mm量子化とv4 topology正規化を一元化する。
- base継承階はcopy-on-write overrideを作成し、baseと他階をbyte-for-byte維持する。
- 外周と穴を別modeで作図し、始点/Enter確定、Backspace、Esc、妥当/不正preview、commit中busy、成功/取消/復旧文言を備える。
- 既存区画を新たに外周外・穴内へ出す候補は確定しない。
- 成功したモデルだけを1履歴transactionへ渡し、実際にresolved geometryが変わった階だけ建築を再計算する。

## 3D品質・切替の実装済み縦切り

- Detailedを`detailed-core`と`detailed-enhanced`へ分割し、coreではprocedural map、PMREM、影、GLB clone、装飾、高DPRを生成しない。
- Fastの表示中sceneを保持したまま候補rootを構築し、実WebGL frameが成功した時だけ原子的に交換する。失敗・世代不一致時は候補を破棄して旧sceneを復旧する。
- Headerの実クリック時刻を起点に単調増加generationを付け、`feedback-frame`、`core-ready`、`enhanced-ready`をcanvas datasetへ記録する。異なるmode・quality key・generationの値は混在させない。
- core成功後96ms以上の観測窓を置いてenhancementを解放し、GLB cloneとGPU/CPU資源はキャンセルを含む所有単位で破棄する。
- PBR profile、環境反射、局所照明、接地影、形状分割を独立Criticの実画像指摘に対して再調整し、SLAと視覚品質を同じループで再監査する。

## 実画面で確認済みの外周・穴操作

- 現在階へ2棟目の外周を4点で作図し、Enter確定後に領域数1→2、Undoで1、Redoで2、最後のUndoで元の正本へ復旧した。
- 既存ゾーン上で穴作図を3点まで進めてもentity選択へ流れず、Backspaceで2点、Escで取消、Undo/Redo履歴と正本は不変だった。
- 作図previewは独立した有効/不正色、始点close handle、busy、成功/取消/復旧文言を持つ。Round 10後半では辺長・角度・座標・拘束状態の図上注記を追加して再採点する。

## 監査で判明した証跡不整合

Round 9の `.png` 証跡は、少なくとも監査対象の全ファイルがPNG signatureではなくJPEG/JFIF signatureだった。Round 10ではこれを黙って許容せず、拡張子とmagic不一致をhard failureとして記録する。新規Round 10証跡は真のPNGと実GLBが監査を通るまで合格扱いにしない。

Round 10の監査はproduction `createGlbExportStaging -> exportGlbFromStaging -> GLTFExporter(binary)`を同一入力で2回実行してbyte一致を要求する。さらに既定飲食店の床・区画・壁・開口・什器を実`buildStackedStoreModel`から構築したsceneも2回監査し、GLB header/chunk/reference/accessor/finite値/到達mesh/演出除外と、PNG signature/IHDR/IDAT/IEND/CRC/zlib scanline/1600×900/hashをfail-closedで検証する。

## 最終判定

自動gate、実画面の性能値、実成果物の監査結果、独立Criticの点数を統合後に記入する。Round 10の一部改善だけをもってAAA達成とは宣言しない。
