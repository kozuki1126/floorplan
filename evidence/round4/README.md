# Round 4 checkpoint evidence

固定時刻: 2026-07-28 21:35 JST

## 判定

- 対象スコープの既知P0: 0
- 2D R5: 9.5/10、P0/P1/P2=0
- 既定6業態の自動什器: 各100/100、非info指摘0、動線到達100%、決定論的
- 実ブラウザ飲食店: ゾーン8、什器10、14席、100/100、エラー0、警告0、情報6
- 3D実画面: 34/100。機能は生存するが、白飛び、材質差、接地影、家具造形、空間密度がAAA未達
- 総合: AAA HOLD。P1は検証性能、局所障害後の冷設/レジ能力、多階垂直接続、3D視覚品質

## 品質ゲート

- `npm run lint`: pass
- `npm test`: 21 files / 240 tests pass
- docs link: 17 indexes / 0 broken
- `npm run build`: pass、2,023 modules
- `dist/index.html`: 2,545.83kB、gzip 768.67kB
- HTTP `127.0.0.1:5175`: 200
- 実ブラウザconsole: error 0、Three.js `PCFSoftShadowMap` deprecated warning 1

## 主証跡

| ファイル | bytes | SHA-256 | 内容 |
|---|---:|---|---|
| [`aaa-2d-export-final-r5.png`](aaa-2d-export-final-r5.png) | 577274 | `364EA349ECCD6499DEEC9833B4387057C4A6B81AE728B65F903B01274F749380` | 独立採点済み2D PNG |
| [`aaa-2d-export-final-r5.svg`](aaa-2d-export-final-r5.svg) | 50440 | `72A035D6CCAA4E8E6B35A5AD0C13C5462F3A15E0F97A313CAA0DC80BD98CE718` | 2D SVG原本 |
| [`floorplan-auto-fixtures-validated-final2-r4.png`](floorplan-auto-fixtures-validated-final2-r4.png) | 154321 | `6B7E84707AB0066FF821E0BF9572C7730E83F9344ED63ED12AAF4C4EA227A4D2` | 最新生成器、100/100、レジ270° |
| [`floorplan-auto-fixtures-3d-final2-r4.png`](floorplan-auto-fixtures-3d-final2-r4.png) | 136405 | `AF6F3C75FE3240D4E2F326DAD22EF824EE0D91E29550553FACF3291D3D2EC19F` | 同一データの実3D画面 |
| [`floorplan-r4.html`](floorplan-r4.html) | 2545831 | `0ADDA034067CF6BFC282D33D56BC67E2F3265E30F05CD94392D13BF95B9A1785` | 単一HTML本番成果物 |

## 失敗から修正までの固定証跡

| 状態 | ファイル | SHA-256 |
|---|---|---|
| StrictMode後の空3D・修正前 | [`floorplan-3d-empty-p0-r4.png`](floorplan-3d-empty-p0-r4.png) | `1B3DB11F3D01D3FE3FDA1AF1C76A74C39F19DDB2523BB17E025BD5609275D63A` |
| 3D再構築後 | [`floorplan-3d-capture-rebuilt-r4.png`](floorplan-3d-capture-rebuilt-r4.png) | `420ED0A05728B65D36248A2B4FE0D9C67340CF39BE83F1D7325551481B4DEF95` |
| 自動什器の偽合格修正前・score 0 | [`floorplan-auto-fixtures-failed-r4.png`](floorplan-auto-fixtures-failed-r4.png) | `D5AC783D6ADB2939E8099ECB6647013065349B424AB0553DAD8BCF9F644399BE` |
| 自動什器の最終修正後・score 100 | [`floorplan-auto-fixtures-validated-final2-r4.png`](floorplan-auto-fixtures-validated-final2-r4.png) | `6B7E84707AB0066FF821E0BF9572C7730E83F9344ED63ED12AAF4C4EA227A4D2` |

失敗画像は回帰過程の証跡であり、現行品質の主画像ではない。Round 3の証跡は上書きしていない。
