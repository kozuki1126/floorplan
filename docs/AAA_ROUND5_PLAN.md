# AAA Round 5 実装・受入マトリクス

Round 4の実ブラウザ固定版を基準に、3D視覚34/100と残存P1を同時に改善する。実装担当の自己テストは必要条件であり、合否は別担当が同一データ・同一画角で取得した画像と反例再実行で決める。

## 固定基準

- 2D基準: `evidence/round4/aaa-2d-export-final-r5.png`、9.5/10
- 3D基準: `evidence/round4/floorplan-auto-fixtures-3d-final2-r4.png`、34/100
- 機能基準: 6業態100/100、飲食店 zones 8 / fixtures 10 / 14席 / route 100%
- 回帰基準: 21 files / 240 tests、lint/build/HTTP 200
- Round 4固定成果物を上書きしない。Round 5画像は `evidence/round5/` に保存する。

## 受入マトリクス

| ID | 領域 | 実装要件 | 自動受入 | 実画面受入 |
|---|---|---|---|---|
| R5-V1 | 露出・色 | ACES出力で壁・床・背景を分離し、白飛びと灰色かぶりを抑える | tone mapping、exposure、color-space回帰 | 白壁の面差、床境界、厨房機器を同時判読 |
| R5-V2 | 光・影 | 太陽、fill、environment、接地影を物理的に整合。非推奨shadow設定を除去 | light intensity/bounds、shadow map、contact visibility | 家具全脚の接地、壁際AO、黒潰れなし |
| R5-V3 | 材質 | 壁、床、木、布、金属、ガラスをroughness/metalness/normal/色で識別 | PBR range、texture repeat、resource disposal | 5材質を縮小画面でも識別 |
| R5-V4 | 造形・構図 | テーブル、椅子、ソファ、レジ、厨房機器をブロックアウトから引き上げ、画面占有率を最適化 | geometry count、bounds、LOD/GLB/export回帰 | 主空間が画面55〜78%、用途関係が読める |
| R5-P1 | 検証性能 | 500/1000件の違反計数を空間index化し、raw件数と表示代表issueを分離 | 500件<300ms、1000件<800ms、代表issue上限、score一致 | main-thread長時間停止なし |
| R5-P2 | 障害物修復 | 冷設front障害後も暗黙外周壁へ干渉せず、需要に必要なレジ能力を保持 | convenience反例、wall collision 0、capacity issue 0 | 再配置結果が売場動線として読める |
| R5-D1 | 垂直接続 | 階段・EV等の明示接続を永続化し、全館routeを階間グラフ込みで判定 | 接続なし/正常/孤児/片方向/accessible | 全館scopeに接続状態と不成立理由を表示 |
| R5-U1 | 2D選択表示 | 変形済みSVGへブラウザ標準outline/filterを適用せず、選択線とkeyboard focusを画面px固定で描画 | 矩形/L字/任意poly、回転什器、複数選択、read-only回帰 | 選択2.4px、focus暗色5px＋明緑2.4px、遮蔽0、可視handle 8px / hit 24pxを全zoomで維持 |
| R5-Q1 | 独立QA | 実装担当と別の批評担当がP0/P1、各軸、before/afterを採点 | lint/test/build/docs/hash | 3D 8.5/10未満なら次ループへ戻す |

## 停止条件

- P0が1件でもあれば証跡固定を中止して同じ反例を担当へ戻す。
- 3Dはコード・unit testだけでは合格にしない。実ブラウザ画像がない軸はHOLD。
- 平均点で欠陥を相殺しない。3D露出、材質、影、造形、構図の各軸8.5/10以上を必要とする。
- 性能はissueを捨てて速くする実装を不合格とし、raw違反数とscoreを保持する。
- 多階routeは各階入口の複製を垂直接続の代用にしない。
- 2D選択表示はブラウザ標準の巨大focus ringを許容しない。画面上の合成外方幅8px超、ラベル・什器への不透明な遮蔽、倍率連動する線幅のいずれかがあれば不合格とする。

## 実施順

1. 3D、検証性能/自動配置、多階接続を非重複ファイルで並列実装する。
2. Rootが型、保存、UI、帳票、active/building scopeを統合する。
3. lint、全Vitest、build、HTTP、hard reloadを直列で固定する。
4. 同一飲食店データで2D、split、3D、captureをRound 5名で取得する。
5. AAA CriticがRound 4画像と並べて採点し、P0/P1を反例付きで返す。
6. 各軸8.5未満またはP1残存ならRound 5内で再実装する。

## 2026-07-29 checkpoint

- R5-U1: 独立監査96/100、P0=0 / P1=0。巨大focus ringを解消し、全6 entity kindと低倍率handle抑止を合格。
- R5-P1/P2/D1: strict性能、障害物修復、全館scope、垂直接続、危険なFL変更拒否を合格。
- R5-V1–V4: draft 9の厳格側監査82.8/100、P0=0 / P1=5 / P2=3で継続。Art Directorの境界合格より低い判定を停止判断に採用。
- 次ループ: 原寸接地影、材質channel/HDR反射、局所照明、asset細部、hero構図を再実装し、全軸8.5以上かつP0/P1=0を再要求する。
