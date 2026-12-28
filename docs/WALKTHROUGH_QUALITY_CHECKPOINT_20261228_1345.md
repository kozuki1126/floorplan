# 店舗CG・ウォークスルー開発チェックポイント 2026-12-28 13:45 JST

## 開発ブランチと採用済み範囲
- floorplan `work/aaa-foundation-20261223`。main `df08198d67ab6a6ad4c500c73d588d132a2ed4c3` は未変更。本番未変更。
- ViewPanel閲覧保護表示の2D・3D/分割統一の短文化を開発枝へ採用（`b7244fb13979850cf5bb6247afc7b78ccdfa61b3`）。4,753/4,753（460ファイル）、対象55、TSC、独立Vite合格。source1227 digest `460750abec3ea8c0d690cc6163589cb76d22d00d01cf062c0470e93c08a38373`、index `1f897bb9cffb0b42891f1b2178a3313b2e0d521457fb696652c6076b1cdc1a63`。実ブラウザは未確認、既往HOLD保持。
- offline contractも同時更新。現行sourceの4原本実GLB・receipt計8件が直前版とbyte exact、既定テスト対象460、opt-in1、純粋27、fresh same-layout runtime8ファイル完全一致。証跡 `evidence/offline-cg-view-1227/`。frozen1227旧sourceで生成した動画素材は別の履歴版で、最新と誤表示しない。

## 実画像に基づく店舗課題
LOCAL MART 10.8（架空コンビニ）、現行正本21什器/10SKU。旧3視点は全体視覚HOLD。冷蔵V2・会計V3実画像は同一原本・同一診断照明・32spp・構図のみ変更。六つの撮影構図を実BVHで160×90標本点の幾何投影マスクとして監査。
- 冷蔵V1：画面内の対象幾何視認98.529%、全対象凸包の画面内76.625%。V2：99.962%/100%。現物の下側通風グリル・棚・床が画像に収まる。一方、空棚・白一色・ノイズ、実店舗感HOLD。
- 会計V1：画面内視認100%でも全対象投影23.191%、見切れ重大。V2：全対象投影100%だが視認12.725%、補充通路間仕切り・閉じた扉等に遮蔽。V3：92.890%/100%、実画像で黒いOFF画面・台脚が見えるが間仕切り/ゴンドラに7.11%遮蔽。無地壁の占有が大きくCG全体HOLD。標本視認は材質透過・実画素・工事安全性と区別。
- CEIL1：FL2640～2700、103.68㎡。A0/A1 rawは歴史原本と完全一致、Bは登録天井1node/1mesh/12triのみ追加。初回Bは補助発光が実在してHOLD、既存の明示CG専用passive-registered-white設定でゼロへ。V4厳格照合は派生プロジェクト由来の1,169ファサードID参照を一つずつ独立再計算し、それ以外すべてのrawを完全一致確認。B actual raw SHA474a85fb…、正式設計/材料採用とは別。中央B-only still最初はBlender import自動連番によるfingerprint差で描画前HOLD。独立非描画実比較では1088 object名、geometry/UV/normal/transforms/parent/material属性/画像byteが一致し、原本に1mesh/1material/2image追加で派生した連番のみ変化。厳格な名前対応証明と再描画準備中。画像はまだ生成していない。
- アパレル照明：Panasonic DH0222の実原寸2000×33×19（片側17）mm、3LOD1980/1212/396tri、75実raw ray、下向きスロットと3穴。2視点技術PASS、近接の層や色は近似で外観/接続/電気HOLD。NTS00207B LE1の水平OFF独立灯具3LOD2312/1160/392、54ray実raw PASS（源資料ヘッドφ75×149）、配光・取付・通電は未確認。全体L3は未生成。

## 動画生成への実際の前進
- 旧live v2の実パッケージはstrict条件HOLD。形式を書き換えて成功扱いせず、別の凍結source diagnostic v3を実生成・再照合。30原寸什器/12資産、実CG raw 10,356,780B、13秒/24fps/312フレーム、外観0..119と内観120..311は閉扉により5秒でカット。実ZIP SHA8933e28cab98c12364cf8ab03af33b9520095f55af2753003ecbd8fc9ea905e5（10,365,688B、4構成）。5実sourceテスト合格。
- v3のみの事前検証、再照合、独立slot計算3/3 PASS。実sourceの空台帳作成とread-only frame120 handoffを実行、312 pending/0 verified、実画像0、初回選択の室内pose目線1.62m、26mm/36mm、 near0.05m。台帳・source/scene結合、途中中断/再開の変更拒否などテスト5/5（synthetic観測は実CGではない）。既存v2を変更しない。まだレンダー許可・動画・パッケージ正式採用なし。次は新規現在rawからの全312pose/520超経路・近視野実BVH再評価後、明示した一枚だけのBlender benchmark。
- カフェHS512 A：実512spp、1253秒、native19 float32、6+1厨房近傍60/63 source role exact、all unity max3.52e−7/691200 bad0。視覚上はノイズ減、依然暗く汎用的。比較Bを別枠で固定条件で実行中、結果未完。A archive64分割保存済み。
- カフェGLZ：実native probe 5,358本の対象ガラス表裏の同一owner照合、厚23.9987～24.0016mm、alpha.28/透過.84、共有30のうち一つだけcloneして元に戻し、他29完全一致9/9。光学改善実レンダーは未実施。

今の重要課題は高品質を名乗らず、空間としての意匠・天井・照明・什器/商品の欠落とカメラを並行改善し、実績画像で比較すること。設計の寸法、法令、施工・荷重、電気、実運用の安全とは区別する。
