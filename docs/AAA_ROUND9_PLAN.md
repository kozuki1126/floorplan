# Round 9 実装・受入マトリクス

## 判定方針

Round 9は「見栄えの改善」ではなく、設計正本、表示正本、成果物正本を同じ入力から再現できることを優先する。実装担当と独立Criticを分離し、実画面・数値・成果物のいずれか一つでも未達ならAAA合格にしない。

- AAA停止条件: 各軸8.5以上、総合9.0以上、P0/P1が0件
- 最新独立判定: P0=0、総合約6.8/10、AAA FAIL
- 過去ラウンドの画像点は最新ビルドへ流用しない
- 施工・法適合を保証する製品ではない。基本計画用という境界は維持する

## 担当分離

| 担当 | 所有範囲 | Round 9の主成果 |
|---|---|---|
| Geometry / Accuracy | 正規化、トポロジー、スナップ | ±10km・1mm整数契約、複雑度上限、空間索引、active-level v4外形スナップ、決定的tie-break |
| 3D Fidelity | LOD、PBR、アセット、GPU資源 | Fast LODの黒潰れと前方cueを修正、周期テクスチャ、色空間・anisotropy・アセット妥当性・解放契約 |
| UI / UX | 情報設計、responsive、keyboard | 低い画面高では2D単独を既定化、panel drawer、library段階開示、roving focus、狭幅overflow解消 |
| Export / Reproducibility | JSON、CSV、SVG、PDF、ZIP、読込 | canonical finite JSON、永続ID付き1mm CSV、document時刻、同一環境の決定的ZIP、不正asset fail-soft、native v4 fail-closed |
| Integration | 2D Fit、canvas操作、全体gate | 描画済み注記union Fit、12px安全余白、canvas 1 tab stop、aria-activedescendant、N/P循環 |
| Independent AAA Critic | 実画面採点のみ | 1280/1024/880/375、2D/3D、性能、正本性を再現し、実装担当とは独立してFAILを維持 |

## 実装済み受入

### 幾何・正規化

- v4 footprintの全outer/holeと複数棟をスナップ対象にする
- 別階のzone、fixture、obstacle、wall、opening、ceilingをactive-level編集へ混入させない
- 入力順に依存しない決定的な同距離候補選択
- 非有限・範囲外座標、量子化で潰れる辺、10,000点超をfail-closed
- 128辺超の自己交差検査をsegment spatial indexへ切り替える

### 2D・操作

- 「全体表示」はfootprintだけでなく、表示中の全opening tag/leader、道路名、選択寸法の実描画外接範囲を反復計測する
- toolbar、status、footerから公開12px基準＋SVG文字計測reserveを確保する
- entityごとの順次Tab停止を廃止し、canvasを1停止に集約する
- `aria-activedescendant`で選択正本を示し、N/P、閲覧時の矢印で表示entityを循環する

### 3D・マテリアル

- Fast LODを黒い同一箱から、semantic color、輪郭、正しいlocal -Z前方cueを持つ3 draw-unit/階へ変更
- procedural baseColor/normal/roughness等の対向edgeを一致させ、tile seamを除去
- sRGB/linearの用途契約とGPU上限内anisotropyを固定
- GLBは有限・非退化・color-writing可能なgeometry/materialだけを採用し、不正時はfallbackを維持
- idle prewarmを分割し、low-memory/unmount時に所有resourceを解放する
- work/coordinationはauthored要素だけを表示し、presentation/walkthroughだけが非実体stagingを生成する
- staging全子孫へschedule/validation/export/raycast除外metadataを付与し、PNG captureでも一時非表示にする
- staging中は「演出レイヤー ON・非実体」badgeを常時表示する

### UI / responsive

- split既定を幅1280px超かつ高さ930px以上へ限定し、それ未満は2D単独を既定にする
- 左panelは1280px以下、右panelは1024px以下でmodal drawer化する
- drawerのbackground inert、初期focus、Escape、起点へのfocus復帰を実装する
- 73項目libraryを4群へ折り畳み、検索・カテゴリ・結果を各1 tab stopへ集約する
- 1280/1024/880/375でhorizontal overflowを0にする

### アプリ内ダイアログ

- 本番コードのnative `alert` / `confirm` / `prompt` 24箇所を共通promise APIへ置換する
- `role=dialog` / `aria-modal` / label / description、背景inert、focus trap、Escape、focus returnを実装する
- 破壊操作はキャンセルを初期focusとし、対象・影響・Undo可否または復旧方法を明示する
- React Strict Modeのsetup→cleanup→setupでもportalを確実にsettleできるmounted契約を回帰し、切断されるpopover起点はpersistent triggerへfocusを戻す

### 出力・再現性

- JSONをcanonical key orderで出力し、非有限数を`null`へ黙って変換しない
- zone/fixture CSVへ永続IDを追加し、座標をDXFと同じ1mm精度へ揃える
- SVG/PDF/ZIP/README/entry名の日時をdocument `updatedAt`へ固定する
- 保存metadataと実byteが不整合な下図・GLBを成果物からfail-soft除外する
- native v4の必須配列、日時、永続ID欠損をランダム補完せず拒否する

## 独立Criticの現行判定

| 軸 | 点 | 判定 |
|---|---:|---|
| Geometry / normalization | 7.4 | HOLD。曲線拘束、outer/hole作成UIが不足 |
| 2D drafting | 8.2 | Fitは全3幅で12px公開基準をPASS |
| 3D edit-fast | 6.2 | 黒潰れ・前方cueはPASS。type silhouetteは弱い |
| 3D high-quality | 5.8 | FAIL。procedural dollhouse域 |
| Material / shading | 5.6 | FAIL。材質blind識別と微細normalが不足 |
| Lighting / contact | 5.2 | FAIL。脚単位接地影と局所光が不足 |
| 2D↔3D source truth | 8.0 | 機能PASS。GLB/PNG実ファイルの独立解析のみHOLD |
| UI hierarchy | 7.3 | responsive改修後に改善 |
| Responsive / layout | 8.1 | 1280/1024/880/375のlayout・drawer・overflowをPASS |
| Interaction / performance | 5.4 | feedback意味契約はPASS、100ms/1秒/2秒gateはFAIL |
| Keyboard / accessibility | 8.3 | canvas循環とapp dialogを実ブラウザPASS |
| Evidence / reproducibility | 6.2 | manifest・GPU・全breakpoint証跡を本稿で固定する |

## 最終自動ゲート

- `npm test`: 48 files / 644 tests PASS
- documentation: 26 indexes / 0 broken
- `npm run lint`: PASS
- `npm run build`: 2,044 modules、single HTML 2,911.74kB / gzip 877.43kB
- production native dialog calls: 0
- 実ブラウザdialog: modal/inert、cancel初期focus、Shift+Tab/Tab trap、Escape/Cancel、trigger focus return、native browser dialog 0をPASS
- 画像・環境・SHA-256: [`../evidence/round9/README.md`](../evidence/round9/README.md)

## 次ループのP1

1. HQ hero/closeup/night/walkで床・壁・布・木・金属をblind 5/5識別できる実材質と接地影へ更新する。
2. 品質切替をpressed/aria-busy 100ms以内、first meaningful frame p95 1秒以内、settled 2秒以内へ分割する。
3. outer/hole authoring、曲線外壁、複雑外周建具、hole避難、500空間連続編集をproduction gateへ載せる。
4. Fitの描画後反復を1秒以内へ短縮し、品質切替と同じinteraction performance計測へ統合する。
5. NVDA/VoiceOver、Windows High Contrast、200% zoomでcanvas循環とapp dialogをsmoke testする。
6. 2560px、night、cutaway、walk、material closeupを追加し、build/browser/GPU/seed/viewport/hash manifestとGLB/PNG実ファイル構造解析をCI生成する。

Round 9中に、presentation stagingの正本分離とnative dialog全24箇所の置換は実装・実ブラウザ再監査まで完了した。

詳細な停止規則は [AAA品質改善ループ](AAA_QUALITY_LOOP.md)、採点履歴は [AAA Scorecard](AAA_SCORECARD.md) を参照する。
