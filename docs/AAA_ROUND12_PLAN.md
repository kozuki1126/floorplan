# Round 12 実装・受入マトリクス

## 目的

Round 12は、Round 11後に残ったP1を先に閉鎖し、設計正本から成果物・実画面までの再現性を自動証明する。見た目だけの合格、階別スコアだけの合格、warm cacheだけの性能合格は認めない。

## 独立Baseline

2026-08-09のhard reload監査は総合7.3/10、P0=0、P1=2、P2=4。

| 指標 | Baseline |
|---|---:|
| 全館検証 | 82/100 |
| 動線到達 | 71% |
| Presentation cold | feedback 11.8ms / core 701.4ms / enhanced 2,873.1ms |
| Presentation warm | feedback 15.5ms / core 493.8ms / enhanced 1,679.7ms |
| Presentation scene | draw 838 / triangles 512,782 / programs 86 |
| Work | core 776ms / enhanced 1,623ms / draw 363 / triangles 154,120 |

P1は、入口正面EV、厨房・バックヤード到達不能、バリアフリー未接続と、Presentation cold enhancedの2,000ms超過。P2は写実性、390px footer、1680px splitの空間効率、階段・EV施工ディテール。

## Workstreamと固定Gate

| Workstream | 実装 | 受入証拠 |
|---|---|---|
| P1-A 全館golden | 決定的2階レストラン、入口視線、required zone到達、避難、バリアフリー、垂直接続 | 全館95点以上、P0/P1 issue 0、意図的破壊negative test |
| P1-B Presentation | CPU prewarm slice、GPU upload frame budget、shader compile batch、telemetry reset | cold/warm feedback≤100ms、core≤1,000ms、enhanced≤2,000ms、入力dispatch timeout 0 |
| Export parity | 全outer/courtyard DXF、edge lineage、GLB semantic extras digest | SVG/DXF/3D/GLB安定ID・整数mm一致、semantic SHA一致 |
| Responsive UX | compact mobile footer、wide side-by-side split | 390px横overflow 0、1680px両canvas高さ利用、separator keyboard/ARIA一致 |
| Independent Critic | 実装担当と別sessionでhard reload cold/warm・全館・390/768/1680 | P0/P1=0、console error=0、証跡PNGと再現手順 |

## 既に反映した再現性強化

- DXF `FACADE`を主辺1本から有効階の全outer／courtyard辺へ拡張。
- `FACADE_BOUNDARY`、`FACADE_BOUNDARY_LINEAGE`、`FACADE_BOUNDARY_MM`で安定IDと整数mmを保持し、160文字を超えるUnicode IDはUTF-8 hex chunkのV2 lineageでlossless復元。
- 複数棟、中庭、階別setbackでSVGとDXFの辺集合・座標を突合。
- GLB node extras、mesh参照、node matrix／TRSのfloorplan semantic node、識別子、整数mmをcanonical SHA-256化。mesh buffer本体はfull GLB SHAで拘束する。
- 非数値／非整数mm、単位不一致、同一入力間semantic geometry digest不一致をhard failure化。
- GLTFExporterの全warningを成果物監査のhard failureにし、viewport固有材はexport stagingだけでGLTF互換材へ正規化。
- 390px footerを3要約へ圧縮し、常時横スクロールを除去。
- 1680級のsplitを上下積みから左右2列へ変更し、両canvasで全高を利用。

## 停止条件

1. 全回帰、lint、production build、文書リンク、成果物監査がgreen。
2. 新規goldenと既存未編集案の明示repair経路を実画面で確認。
3. Presentation cold/warm gateを同一build・同一fixtureで3回連続合格。
4. 390px footer、1680px split、全館検証、3D facade／verticalのpost-change PNGを保存。
5. 独立CriticがP0/P1=0を判定し、残るP2を次Roundへ具体化。

## 最終チェックポイント

2026-08-09、実装、66 files・911 tests、lint、production build、成果物2回監査、実ブラウザ、独立Critic再採点まで完了し、ユーザー指定の区切りで一時停止した。

- 全館検証82→100、動線到達71%→100%、避難・アクセシブル経路接続済み。
- SVG／DXF／GLBの全outer／courtyard lineage、整数mm、semantic／full SHA再現性を固定。
- 390px横溢れ0、1680px左右split、console warning／error 0。
- 独立Criticは総合8.2/10、P0=0／P1=1／P2=3。
- Presentation cold hard reloadはCore 1,153.5ms／Enhanced 4,824.6msで、停止条件3・5は未達。

よってRound 12対象ステップは区切るが、AAA完了とは判定しない。証跡、スクリーンショット、未達理由、再開位置は[Round 12 現状報告と開発ロードマップ](AAA_ROUND12_STATUS_AND_ROADMAP.md)を正本とする。
