# Round 3 Evidence Manifest

## 固定版

| 項目 | 値 |
|---|---|
| 固定日時 | 2026-07-28 16:28 JST |
| アプリ版 | floorplan 3.0.0 / schema v3 |
| ビルド成果物 | `floorplan-r3.html` |
| ビルドSHA-256 | `55FDF18AC5F77218439392243E397FBEBE338A099C35876090203D6C54065383` |
| 2D PNG SHA-256 | `2CCB414A16551C0F732B5CB7E1ABDA8197A780FFF5F0F4DA9C36D5AA0738732D` |
| 2D SVG SHA-256 | `34E8FF90E108B59690883D1BEAE22001FBFED411F5B6C7E8D2EEAD16F676BF42` |
| データseed | `AOYAMA FLAGSHIP RESTAURANT`、対象階 `1階 (FL +0.00m)` |
| 2D証跡サイズ | 3500×2450 RGBA |
| 独立批評担当 | AAA Critic（実装編集なし） |

このworkspaceはGit管理外のためcommit SHAは存在しない。代わりに単一HTMLビルド本体を保存し、SHA-256で固定した。Round 4以降の `dist/index.html` 上書きはこの保存済み成果物へ影響しない。

## 自動ゲート

| ゲート | 結果 |
|---|---|
| `npm run lint` | PASS、TypeScript error 0 |
| `npm test` | PASS、11 files / 50 tests |
| docs link checker | PASS、2 indexes / 0 broken |
| `npm run build` | PASS、2,394.44 kB / gzip 721.03 kB |
| HTTP起動 | PASS、`127.0.0.1:5175` → 200 |
| LocalStorage SecurityError | PASS、既定ドキュメントで起動 |

## 実行環境

| 項目 | 値 |
|---|---|
| OS | Windows 11 Home 10.0.26200 64-bit |
| CPU | Intel Core i7-10510U、4 cores / 8 logical |
| GPU | Intel UHD Graphics / NVIDIA GeForce MX230 2GB |
| RAM | 15.8GB |
| Node / npm | v22.14.0 / 11.3.0 |
| Browser実画面 | Backend unavailable。HTTPと静的監査のみ |

Browser backendが利用不能だったため、Desktop/QHD/MobileのUI操作証跡と最新3D画像は取得できていない。この制約を点数で推測補完せず、UIは暫定、3DはHOLDとした。旧3D画像（1088×969）はRound 1以前の状態であり、Round 3評価へ使用していない。

## 証跡

- [`aaa-2d-export-final-r3.png`](aaa-2d-export-final-r3.png): 対象階の壁、工事区分、開口、天井、什器、寸法、縮尺、ゾーン表、建築集計、タイトルブロック
- [`aaa-2d-export-final-r3.svg`](aaa-2d-export-final-r3.svg): PNGと同一入力のベクター原本
- [`floorplan-r3.html`](floorplan-r3.html): テスト通過時点の単一HTML本番ビルド

## 独立採点

| 品質軸 | 評価 | 証跡状態 |
|---|---:|---|
| 2D | 8.0/10 | 固定PNG/SVGで採点 |
| 3D | HOLD | 最新画像なし |
| UI/UX | 7.8/10 暫定 | 静的コード監査、実画面なし |
| 操作性 | HOLD | E2E操作証跡なし |
| 可読性 | 8.0/10相当 | 2D成果物に限定 |
| 材質 | HOLD | 最新材質接写なし |
| 照明 | HOLD | 最新3D画像なし |
| 物理/動線 | 6.6/10のデータ評価に内包 | 意味的P1あり |
| 性能 | HOLD | 250/500什器の計測なし |
| 成果物整合性 | 7.4/10 | active階配線は合格、DXF/ZIP/CSV P1あり |
| データ/多層 | 6.6/10 | P0=0、P1残存 |
| Docs/工程 | 5.5/10 | 本台帳作成前の採点 |

## 未解決ゲート

- 明示的な階間接続を持たない上階の動線を到達済みにしない
- 支持什器の種別・包含・回転/縮小後の再検証
- active階と全館の検証・概算・PDFを明示分離
- 実効的な階ロックと階別低階高検証
- 開口で分割したDXF、式安全な階識別CSV、ZIP実展開テスト
- 3D active階ghost/solo、非什器選択、pointercancel復旧
- 標準画角の3D/材質/多層/mobile画像、UI E2E、250/500什器性能値

判定: P0は確認範囲で0件。P1とHOLDが残るためAAA不合格。Round 4へ継続する。
