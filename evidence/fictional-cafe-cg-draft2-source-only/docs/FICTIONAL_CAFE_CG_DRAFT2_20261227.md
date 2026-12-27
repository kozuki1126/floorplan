# CG13秒ウォークスルー 2fps 実描画ドラフト（独立事前登録）
今回は完成動画ではない。目標は24fps×13秒=312枚の実描画だが、初期診断は同一カメラ計画の12フレームごとの実描画26枚、2fps・320×180・Cycles CPU1・4spp・denoise OFF・seed17・AgX。補間・静止画の擬似アニメーション・AI画像生成・音声/音楽は一切用いない。低フレームレートのコマ送りとノイズは明示し、実画品質やAAAを主張しない。 
## 確定データ
現行採用CG CEIL1 include exact fallback: project6ecfe2f4bc02e9c2ccdaa4c9dc61aa6be6993cf356b8298d6a0e5c1d5685a602、GLB69eac289b80cdce7173dc4d00de07ac3fca9abe36b5c6edfd1f418e80fa50010、raw10d0d02ac53e564486650e1277824bad638d662ec29be8a68100631dedfada7c、historical actual CG still receipt f722725bd6daf8e4a37b121cee29135be30aced8a357a68c99eef1ba06bfd2b2（t5.4実際の画像）及びsource fingerprint c9053618…、既存9灯のexact lighting plan22e2989bcbc75ef4df2ac88b67c30b0a7dc5d85326af01e36e446e6c306b6fe8、既存 camera path d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c。Native Near30、3登録開口・明示天井FL2740、意味的ゾーン11葉のみ除外済みのCG品。物理床D等の新しいsourceが実証された場合は**別の新しいピンとraw/BVH/lighting継承を独立実証**してから使用する。silent auto substitution禁止。FRAME1/B2の別外部敷地/静止画の絵・形状を暗黙に組み合わせない。
## 時間
i=0..25、time=i/2秒、duration=.5秒。外観frame0..9、t0..4.5。内部frame10..25、t5..12.5。5秒に明示的hard cut（閉じた扉を透過しない）。切替は編集、移動や開扉実証ではない。24fps目標sampleのi×12と完全一致。終端13秒。元のW1経路なので外観の左端構図問題が残りうる（FRAME1は別静止画、今回未適用）、画質HOLDのまま初期動線診断のみ。 
## 強制ゲート・三枚優先
1. exact source/receipt+renderer Blender4.3.2+source fingerprint+明示天井/fixture raw、9灯実際scan一致。full path186966tri、520連続segment・2610 near-frustum probes、間隔≤.05m・眼球余裕≥.23m・center/corner近距離.35m無障害・near clip .05m、source geometry非表示/切除禁止、source UV/COLOR/packed texture/material追加fingerprintと原始fingerprintを描画前後に照合。実店舗安全、開扉、施工、法令は示さない。near plane clippingと構図上の画面端見切れは別。
2. benchmark indices[0,11,25]（t0,5.5,12.5）だけ real renderし、0/11/25の原本PNG、実秒数、preflight秒、SHA、静的画面統計を保存。既定の元経路 visual issue、暗さ/ノイズ/床・天井・家具・入口の見え方・欠落を実画像で確認、停止/継続の独立判定。3枚のみ完成動画扱いしない。推測速度は実測後[残外9×外観実秒 + 残内14×内観max]×1.2の概算、各再import/BVH overhead別。最終24fps1920×1080/64spp等の速度は別ベンチマークが必要。
3. 独立reviewが `PASS_DRAFT_SEQUENCE_TECHNICAL_NOT_AAA` の場合のみ、元source/frame/header/lighting/script hashesに結びついたbenchmark-review.jsonを保存。残23枚を最大8枚ずつfresh processで継続（例0–7,8–15,16–23,24–25）。既存3枚は完全一致確認して再利用、無記録画像・partial PNG・不正SHA・camera違いは即HOLD。各PNG temp→atomic rename、receipt temp→atomic rename、各chunkでGit証拠保存/復元。中断時は元ファイルを削除しない。実レビュー不通過の際は完全別の新しいsource/modeを再事前登録し、元HOLDを残す。
4. 26枚全部、完全順序/寸法/タイムスタンプ/actual receipt/原本SHA/非空画像を確認してから ffmpeg libx264 2fps/13秒/音声なしMP4。ffprobe 各frame PTS i*.5、duration .5、総26枚/13秒/2fps、video1のみ、raw RGB全frame decode+対応PNGのPSNR≥20dB（圧縮の完全一致ではない）。フレーム生成補間なし。実画担当による各カット・速度・表示のレビューは別。動画を本番/最終品質とはしない。
## コマンド（明示heavy grantのみ）
`P=/tmp/cafe-ceiling-source-variant/cafe-B-ceiling-reference.floorplan.json; G=/tmp/cg-CSV-ceil1-1440/B/cg-visible-include.glb; RAW=/tmp/cg-ceil1-studio-verified/verified-raw.json; H=/tmp/cg-ceil1-studio-verified/still/walkthrough-receipt.json; R=<new exact source directory>; O=/tmp/cg-draft2-actual`
`blender -b -t 1 --python-exit-code 23 --python "$R/draft2_render.py" -- "$P" "$G" "$RAW" "$O" "$H" benchmark`
`python "$R/draft2_audit.py" "$O" "$R/path.py" benchmark` → review templateはPENDING。実際のreviewerが承認後に保存する。
`blender -b -t 1 --python-exit-code 23 --python "$R/draft2_render.py" -- "$P" "$G" "$RAW" "$O" "$H" resume 0 7` 等。
`python "$R/draft2_audit.py" "$O" "$R/path.py" encode` only after all26.
元exact path.py/lighting-plan.json を同梱、AST PASS + schedule 26/312 exact subset PASS。actual Blender/ffmpeg未実行。
