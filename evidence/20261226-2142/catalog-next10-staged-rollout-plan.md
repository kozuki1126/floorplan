# サムネイル次10候補・段階的独立実装計画（2026-12-26 21:40）
現採用 ad2b3b9504b930c7f004dfb2c502b1df4c08a602、source1090 / dist879a730600dd0f2f4ccac0d2b80021ca65fd2c8e30e341d776c6b6e63034f01a。2SKU（白小天板レジ・HR-120BT）だけ採用済み。157プリセットとUI追加185項目は別分母。未配置・数量・価格・支持・施工・外観・実際機能の認証を増やさない。
既存 source-camera plan d6c170855fd642b9a673c530ebcd0b82c5a09189 および157段階計画213d933563aea3a163b4d3f91979831d15d946e2 を独立確認。**現在rootの全10件** Near rawファイルSHA/byte、制作元ZIPのSHA、ZIP内該当Near member SHAがそれぞれ一致、asset-ledger SHA000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369、verifiedImportRegistry SHA1612f579ee59bdd33879a7fa1958751eddec9a67b707e27e726237c39aef6b9a。元約27サンプル出現・配置は実店舗件数や不足充足ではない。
|順|範囲|型番|preset ID|登録参考mm|元案出現/既存配置|Near SHA先頭|状態|
|---:|---|---|---|---|---|---|---|
|1|Phase1追加候補|MGF-18K|maruzen-mgf18k-bg-chimney1015|430×600×1015|6/6|74ccb9defa08…|source/raw/ZIP照合一致・画像未生成|
|2|Phase1追加候補|RT-150MNCJ|hoshizaki-rt150mncj-handle626|1500×626×800|4/4|a657ed7806b8…|source/raw/ZIP照合一致・画像未生成|
|3|Phase1追加候補|BW-096|maruzen-bw096-bg950|900×600×950|4/4|67bef48c8036…|source/raw/ZIP照合一致・画像未生成|
|4|Phase1追加候補|61-838-6-1|storeexpress-61-838-6-1-black-flat-open-h910-reference|1200×600×910|3/6|dde04b95c22b…|source/raw/ZIP照合一致・画像未生成|
|5|Phase1追加候補|BS1-096|maruzen-bs1096-bg950|900×600×950|1/1|2f08ae2f5835…|source/raw/ZIP照合一致・画像未生成|
|6|Phase1追加候補|BS2-096|maruzen-bs2096-bg950|900×600×950|1/1|680cacf5dc6c…|source/raw/ZIP照合一致・画像未生成|
|7|Phase1追加候補|61-535-29-1|storeexpress-61-535-29-1-black-board-double|1226×876×1200|2/2|e59d895709fc…|source/raw/ZIP照合一致・画像未生成|
|8|予備・別判定|BW-156|maruzen-bw156-bg950|1500×600×950|4/4|e23f6a82caf4…|source/raw/ZIP照合一致・画像未生成|
|9|予備・別判定|61-26-5-1|storeexpress-61-26-5-1-white-board-single|926×478×1200|2/2|02516fa40faa…|source/raw/ZIP照合一致・画像未生成|
|10|予備・別判定|MRY-CL06|maruzen-mrycl06-fixed-lift1190|600×700×1190|3/3|d42920180d00…|source/raw/ZIP照合一致・画像未生成|
## 次の作業順（source／実画像／runtimeを分ける）
1. 既存TRE-WT-150NBは次10とは**別の第3候補**。旧共通20% alpha HOLD5c004f050…を維持したまま、独立S0 ade4081e…／S1 d160f242… source-mask 15/15・IoU99.785%が既にある。余計な再生成なし。登録済GLBの照合復習・48px実背景の識別性QA・new3SKU exact manifest admissionの最短経路候補だが、この計画で実装/採用しない。
2. 次10のsource生成優先：最初はMGF-18K（元6、厨房フライヤー）、RT-150MNCJ（元4、冷蔵作業台・縦型HRとの違い）、黒平台61-838-6-1（元3/配置6、既採用白小天板レジとの差）。3件は機能・業態・材質形状の識別が異なる。黒は実背景で十分な輪郭を独立確認。BW096は同じPhase1の次、原寸900・BG150を維持。BW156は予備で、比較時は個別カメラfitから実幅を推測せずUI原寸値保持。
3. Phase1残りBS1/BS2-096は同じ900×600×950だが1槽/2槽が識別できる必要あり、ペアのsource/visual gateを独立に通す。KZ黒両面は別に白片面の予備と混同せずD876/478、視認性を個別。予備のMRY-CL06は静止・閉葉/1 lifted profile参考、実加熱や六籠動作機能の証明なし。Phase1新7候補を無条件に全採用せず、3予備はsource優先を再評価してから。
4. 実画像はroot静かな枠許可後1SKUずつ。既存Near/ZIP source hash固定、制作済モデルのshape/material/LOD・scale・設置状態を変更しない。共通カメラ−Y Az30°/El20°、projected max span78%、透過背景、原256→128² lossless WebP、24KiB/枚、padding≥8、metadata除去、exact SHA/byte寸法/decoded independent。棚/脚/網/開口は旧面積閾値を緩めず、事前宣言したsource-conditioned maskで穴・輪郭を照合する別scope。source photoは元根拠だけ、再配布しない。同型番/色/幅の使い回し、見えない形状を塗って増やす、恣意的な照明・色補正は禁止。各SKU raw source→pixel QA→ actual 48px（dark/light・タイトル/仕様/警告と並ぶ）目視判定まで、全体 visual HOLDを画像採用で解除しない。
## Runtime rollout：3件目から段階的、全157へ一括拡張しない
- **現2SKU exact manifest/authored source/実A0/B/A1は不変**。次の実装は一件だけ受け入れる3SKU独立pilot（TREまたは上のfirst3から最初に完全合格した1件、root承認）。157−3=154非対象行を正確に比較。3枚最大24KiB×3=72KiB、現実は既存15,848B+24,576B≤40,424B。現128²×4×3=196,608Bの論理decoded upper boundを超えない（実ブラウザメモリの認証は別）。同時fetch最大1、初回0、open＋visible/focus only、same-origin external/filename fullhash tuple/byte quota/MIME/decode 128²、stale/abort/URL revocation、file fallback・画像失敗時元テキストを保持。既存画像/metadata/AX/選択・通常7 raw不変。48px表示、44px hit、全title/wrap保持、+≤12、320縮小は既存独立因果scope同等の具体測定条件なしではHOLD。新3SKUのrender source proofとUI candidate proofを別保存。
- **4件以上は今は設計だけ**：manifestの全pack外部容量とresident cache容量を分離する新実装を事前設計し、現72KiB decoded3/fetch1を増やさない。cache満杯なら未eligibleを即revoke、eligibleの超過は既存テキスト/延期として扱い不正転送と混同せず、focus優先・再open fresh、無限再取得なし。offscreen prefetchなし。Phase1の既存2+TRE+新7最大10枚≤240KiB external packであって、初期HTMLに画像を埋め込まない。外部manifest採用は別scopeで必要時取得/64KiB上限/full digest/zero startup/close cancellationを検証。157 whole registry一括絵付けは禁止。各拡張段階で変更した対象Nだけ、既存全行search/filter/readonly keyboard/tap/Undo、全3幅と普通7 actual raw、source delta・bundle予算・cache/memory・normal outputを独立gate。旧DWP50普通A3課題は解決と主張しない。
## 保存状態
本日はsource-only/read-only10件照合と運用計画のみ。画像0件新規生成、実装/branch/source/ledger変更0件、既存2SKU以外は未採用。Source camera evidence full Near digest/dims/ZIP/main authoring recipesは d6c17085…を正本とし、次10全件を作り直したり重複候補として台帳増殖しない。
