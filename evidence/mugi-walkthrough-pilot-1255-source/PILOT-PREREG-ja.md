# 麦ノ庭：設計→制作素材→実CGウォークスルー（研究パイロット）

## 現状と正本
現行1255の native D 1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858、canonical 33d820d1c4b36588f0524bd23adbcd36a45c2426347c28115373bd1b5db6dd54、私的出力GLB 8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a を固定。現行raw独立V2は29什器/830建築geometry合格、テクスチャ16枚中2枚最大1/2DN差あり。同一texture bytesや公開ブラウザ動画出力の証明ではない。48封包装は別CG-only、設計/棚在庫/価格に入れない。実sales C1は包装投影982→1606、checkout保持、全体画質HOLD。以前の2.5秒20frame/8fps無音診断は旧rawの独立実画像連続であり、現行アプリ動画機能を証明しない。

## 実際に保存した6秒計画
- 0–3秒（frame0–11）来客側→棚・checkoutを捉える移動。FL1620、24mm換算ではなく36mmセンサーの実焦点距離24mm、近clip50mm。
- 3–4.5秒（12–17）来客側から製造窓／26mm、FL1620 固定。
- 4.5–6秒（18–23）スタッフ側別カット／24mm、FL1620固定。窓や壁をカメラが通過する連結は禁止。
- 全24frameは現行カメラ数式で再現、独立pose SHA b0d8f2f74558813949ed8e45cef1348be8cbbfce6b81581a42590cecd87e7ee3。売場41サンプル/40区間最大49.149mm、保守的水平距離300mm、窓755.97mm、スタッフ330mm。各24frameの5本近傍raw三角形ray+包装AABB rayはclear。これは静的 source geometry診断のみ、実Blender BVH/見え方/安全/施工は未評価。
- 次の実行は source import exact digest 334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5、100902tri、固定照明15灯、包装を含める場合は元CG-only48個と支持条件を独立再現。実BVHで連続区間50mm以下、眼位置半径0.23m、near-ray全サンプル；景観各poseの棚/レジowner、窓を横断しない透過ray・実製造機器2owner以上、スタッフ側のmix/prooferと未設置oven予約空間を独立確認。物理通行や設備動作の認定ではない。
- まず frame0/11/12/18 640x360/32sppの実still。源入力/可視性/全体外観が承認されなければ動画段階へ進めない（現状HOLD）。次に同じ源の全24 native frame、320x180/4spp/CPU1/seed17、4fps/6秒、音声なし。固定カット内は実renderを個別に実施し複製や補間で水増ししない。FFmpeg/ffprobeで24画像、PTS、fps、6秒、音声なしを検証。これはdraft診断で720p/24fps完成作品ではない。最終は別720p以上の光/材料/時間的一貫性・画質審査を要する。

## アプリで不足する一点と最小統合
現行 WalkthroughSidecarPanel は3D/presentation/walkthroughのview tabで別JSONを読み込み・編集・保存、source link確認。再生・描画・衝突検証は未実装。既存 ExportPanel のCG GLB操作と計画は別。W5b legacy/stable v1/v2の旧公開経路は実環境HOLD、stable CG binary optionも現行1255に存在しない。private offline v3は過去固定sourceの出力契約であって live currentの証拠ではない。旧契約は変更しない。

提案は ExportPanel に折り畳んだ「制作素材ZIP（参考・標準白天井）」一操作。明示的なpassive選択、設計source hashに一致した受理済別計画、同一live requestのfresh CG Blobをひとつにまとめる。対象standalone白天井のみ、tenant/不明/対象なし/旧GLB再利用はHOLD。現行 ExportPanel CG request、App の排他出力/owner/context/gesture epoch を使い、view限定の別計画hookから export committed scope専用read-only snapshotを渡す（view保存callbackを流用しない）。各await前後、ZIP生成・ダウンロード直前のsource/record/owner/replacement/context/epoch/busy token再検証、切替/編集/同一ID再読込/キャンセルで即無効。ボタンと状態は44px、未受理／source変更／処理中／素材準備可だけ、動画完成の表示なし。

walkthroughPassiveHandoffV4.ts は source-only候補で App 未配線、未compile/未test。新規version4/profile live-passive-editorial-input-only、ZIP STORE/UTC固定、manifest.json/scene.cg.glb/source.canonical.floorplan.json/walkthrough.floorplan-walkthrough.json/README.txt。canonicalは表示/時刻中立化された照合用でnative backupではない。hashは各ファイルとGLB JSON/BIN。live callbackが同じrequestを返す厳密境界、metadataにNear登録asset、対象天井ID、geometry/source provenanceを確認するが独立raw parser/実downloadの検証を代替しない。直CG別操作の反復byte同一性は未検証、安定binary optionを勝手に付加しない。レンダリング、動画、collision、設計品質、在庫いずれもadmission=false。

## 事前固定の実装/E2E合格条件
1. 純粋型/TSCとunit: 正常MUGI当該source+受理plan、raw manifest同一SHA/size/chunk、白天井1ID、source fixture29件、5 exact entries、3TZ UTCヘッダ、source未書換。既存v1/v2/v3 schemaを非緩和。
2. 受理後source編集・Undo競合・same-ID replacement、tab/panel/gesture/level/owner変更、排他busy、対象なし/vanilla/tenant/unknown、wrong request/old GLB、corrupt/chunk/metadata欠損で出力ゼロ。最後のawait後もstale stop、partial ZIPなし。
3. actual public A0/B/A1 1440/390/320、keyboard/touch: current同sessionの受理plan→専用ボタン→独立download ZIP検査（raw bytesとnative exact照合、座標/寸法/登録ID/受理plan/ceiling emissionだけ）、設計原本未変更、通常各7/8 exportと普通CG各profileの従来挙動不変。対象source選択誤り/生成失敗ならHOLD。初回ゲート保持。公的実行未。
4. Blenderやvideo job acceptanceは次段階、独立raw/geometry/実ray/実stillのproofがなければ素材ZIPから自動開始しない。現時点はsource math/static geometry PASSのみ、画質・動画生成・JIS/施工・設備性能認証はHOLD。
