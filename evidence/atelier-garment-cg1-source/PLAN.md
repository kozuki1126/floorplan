# ATELIER衣料陳列（既存ラックは再生成しない）
2026-12-29の既存実raw1255・固定室内画像を再利用。13台内5台正式登録61-818-91-2 (W1250×D470×H1160, bar clear1180, Near5088tri each) は原本にもactual rawにも存在する。未リンクでなく衣類・ハンガー自体がない。裸ラックの原因。新規ラックは作らない。

- 生成済み未登録: BL043別SKU61-827-8-3 W900×D400×H1500、3LOD/独立rawとstudio visual HOLD archive exact。現行5台の置換や衣類在庫充足はしない。幅/高さ/実支持不明。
- 登録済み未配置: 61-778-61-2 3段黒バスケット320×345×900、原本置場・商品用途・支持未確認。新規配置なし。
- 登録済み・配置済み・裸: 61-818-91-2 5台、全実登録source asset存在。CG-only衣料データ自体は未供給。次優先はこの1件。現時点の実原本画面には黒い空ラックが見え、商品/店舗性の不足は明確。業務在庫/価格や実物商品を生成しない。

## ソースの独立範囲
left2ラックを固定、原本47,576tri・13台不変。実raw bar FL1145mm中心、φ18、32角断面、node93/source owner。4着の独立オリジナル匿名布形状（短袖/長袖/短ジャケット/長袖）とhook+2肩 hangerの純mesh recipe16閉mesh3750超、実3760tri。別GLB/fixture登録/商品SKUなし。体積物理・耐荷重未認証。静的source AABB他物0、16原本bar rays exact、source断面との交差最大1.0567e−18 m²（≤1e−12）、4hook最接点距離0。固定カメラ4×25候補実shape first-hit13/16/15/22。全12 static source+geometry gate PASS。生成済みなのはオフラインmesh recipeだけであり、新しいBlender/画像/動画ではない。

## 実行はrootのみ明示grant後
Render wrapper source root-run CLI:
blender -b -t 1 --python-exit-code 23 --python /tmp/atelier-garment-cg1-source/render.py -- --glb /tmp/atelier-offline-raw-industry-b-1255/offline-diagnostic.glb --native /workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json --raw /tmp/atelier-offline-raw-industry-b-1255/receipt.json --static /tmp/atelier-v2-authority-B-diagnostic-source/static-receipt.json --targets /tmp/atelier-v2-authority-B-diagnostic-source/targets-receipt.json --base /tmp/W5-camera-static-lineage/static-bvh-probe.py --out /tmp/atelier-garment-cg1-actual
Exact prior current1255 actual interior-side-and-sales 24mm/640×36032spp CPU1/seed17/AgX, denoise OFF,3灯・world不変。A0/A1歴史PNG decoded exact、Bのみ16 mesh。Actual imported raw owner16 support witness、actual camera role mask4非ゼロ/各200以上/総1500以上、固定raw images source identity。Non-target median1DN/mean3DN、target各 median≥3DN または20DN差≥30%。独立python -B independent.py <out> only after renderer rc0. Strict first HOLD保全、無断リトライや閾値変更なし。

全体外観HOLD：未知施設側壁・天井・共用区域は作り足さない。原本屋内正本とCG-only cloth presentationを分離。物理布/荷重/フック脱落/販売/衣類SKU/在庫/価格/図面/通常GLB/動画 admissionなし。既存正本保全、現場設備認定なし。実画像品質は次段階実測後に評価する。
