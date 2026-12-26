# P0 BL-047 次モデル優先判定（2026-12-26）
## 現在の対象
- 現採用ソース `mbco-adopted-view-layer-grid-current1059` の business-asset-backlog.csv / asset-ledger.csv（57 backlog /157 ledger）、assets/samples の重複除外28 scene を読み取り。CVS5案にゴンドラ連結/棚/エンドの未充足要求。mini-super4案にエンド要求（連結とは別、充足扱い不可）。`convenience-kz-pilot` は回転90°の4連列×3、BL001 H1200本体4、BL002 H1650本体8。現配置変更禁止。
- P0 BL047 61-651-4-1（次）、BL048 61-651-4-4（後続別SKU）。既存 `src/lib/kzLinkedReservationComparison.ts` は既に価格・W926+W900=1826／2本体1852差26を示す。再度計算UIを作らない。未制作の**非自立連結側原寸形状仮説**だけを追加候補とする。
- 4本体の列長3704→本体1+連結3なら3626（差78mm）、旧3列のレイアウトを勝手に入れ替えない。既存ソース価格基準でH1200本体25970+連結20380、差5590/台（3台16770）、H1650本体27960+連結21900差6060/台（3台18180）。参考税抜、送料・施工・数量設計・見積不変。本体単体と連結側の価格比較であり採用決定ではない。
## 公式資料・確度
- https://www.store-express.com/shop/g/g61-651-4-1/ ：現在公式SKU名、W900×D876×H1200、ネット50pitch、D400 stage両面、スチール粉体塗装。税抜表示20380。連結単独不可、5連結目安（床・精度で変動）。
- https://www.store-express.com/img/goods/D2/61-651-4_d2.jpg ：実視認した公式寸法表、連結W900、内W874、スリット芯888、内D423×2、外D876、独立本体W926。
- https://www.store-express.com/img/goods/D1/61-651-4_d1.jpg ：実視認した公式柱断面写真26×80、縦スリット16と間隔9（25pitch）、写真は白系断面で色の根拠にはしない。
- https://www.store-express.com/img/goods/D10/renketu.jpg : 実視認した連結イメージ、片側の柱共有、単独非自立。図は例示。
- https://www.store-express.com/img/goods/9/61-651-4_main.jpg ：実視認、黒い二連図＋ネット、片側共有柱、床stage両側。写真はW1200タイプと明記、BL047厳密現物画像とは扱わない。
- https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf p3–4（印刷3/4）：実視認したTateyama KZ基本図、上/下連結、両面脚、固定ピン、クリップ、床板・キック。現SKU固有の爪幅/係合深さ/板厚/ピン実寸/厳密な連結後包絡未公表。既存 sourceDossierBlob 04781b26d831d6bf7f0b4886202119517eb0ef30を重複書換しない。
## 次の試験（まだ実行していない）
原本 assets/pilots/storeexpress-61-651-3-1-black-net-double-v0.1.0-candidate.zip SHA256 02f20e37758a85a13394b4976e110703aefc119ca189f685d0b744500cdd8543。
- 近1376tri/3draw a836f6044fae49dd78e11647ebb0720b130848b0c57fb1616632eb7c499029dc
- 中664tri/3draw 3454788aff4002f1f75606b552e74517e731636ab5ef865de9100009c801af84
- 遠344tri/3draw 1be6c1381e76e40cc5a6d8fd0a0d8aa7ecccd7d0821ac71e8b685ff975e83542
- Original generator has upright centers ±450 (outer ±463), frame/feet/mesh material batches, stage widths inside posts, net 50pitch, 2 stages. Existing shape is static proxy, not slit/connector mechanical exact.
- Independent Blender candidate: retain canonical component material semantics & source-supported net/stage dimensions; only eliminate redundant shared upright/foot group and maintain 1 distal upright, 2 stages, net and top/bottom reference connectors. Explicit component local anchor and source width separate from actual proxy mesh bounds; no forced scaling or fake closed envelope. Pair offset900 is nominal geometry hypothesis, not source-verified attachment. Unit tests/test raw independent triangle counts, exact retained source vectors/material/normal, missing shared post/2feet, originally full body unchanged, actual positive intersections and coplanar seam inspection; if overlap, report HOLD rather than shave arbitrary geometry. Separate pair GLB studio reference only with 3 total uprights, gap transparency, expected conceptual bounds W1826 D876 H1200 if measured exact, stage x4, no duplicated joint. Per-source Far≤500tri; pair aggregate separately recorded, no budget bypass or live renderer registration. 
- Potential source-grounded future assembly work only with additional exact joint drawings. BL049 6mm-interference HOLD unchanged. BL048 after BL047 local technical proof, own 1650 geometry and exact source.
- User goals: meaningful shared layout coverage and repeat equipment sizing. No automatic completion, no cost/quantity change, no standalone linked fixture allowed, installation/load/stability not certified. 
## Alternatives
BL026 7 ramen gap impact high but SPF material HOLD/host/flow absent and existing source work; BL045 4 mini-super produce gaps but two existing visual HOLD candidates and source heights/material unclear. FS/MRS/USF cold-chain current queue; SC60/checkout excluded. BL047 is highest next distinct production-modeling hypothesis with substantial verified source constraints.
