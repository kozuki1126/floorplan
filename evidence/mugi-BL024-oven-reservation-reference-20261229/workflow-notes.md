# MUGIの実画質改善：焼成機未配置を先に正す
実4 keyframe source/geometry合格、全体HOLD。Frame18でmixer/proofer・作業台・焼成機の空白、frame12で製造窓の実幾何1732 rayは通るが緑/灰の反射・ノイズで設備識別が難しい。空白を偽CG什器で埋めない。
## 依存先
設備担当確認：4ME公称700×700×580、raw/visual HOLD、通常未登録、400×300板と現MBKH-4E 450×350・MBRC-620 600×400が不一致。4E/5E原資料の左右余幅差−70/−200、据付・熱・給排気・移動・荷重未認証。既存構成を原本として保全、価格/台数/未達要求を自動変更しない。BL039秤は別 source link+支持CAD/raw実験、オーブン充足とは無関係。
現行 docs/ASSET_PRIORITY_DE_MUGI_20261227.md, src/lib/mbco4eDimensionalPreview.ts, src/lib/mbco5eReservationComparison.ts, evidence/mbco4me-nominal-source-20261227/README.md のsource比較を再利用。新しい同型モデル制作はしない。
## 選択肢（原寸資料算術のみ）
- 原オーブン仮枠 x4950/y300 W1200 D1200。4E公称770×645×610、図左右200/300、後150、開扉前505。左右算術1270、後前を単純合算した保守枠D1300の比較（実合成クリアランス/扉掃引ではない）。4Eは既存ホイロ板規格一致するが既存カートと不一致・架台組合せ高さ差50mm・支持未確認。4MEや5Eへ無断置換しない。
- 将来の別レイアウト比較用にのみ x4880/y300 W1270 D1300 を作図上の参考枠、候補公称本体 x5080/y450 W770 D645。隣の既存ホイロ端4570・シンク開始6450、比較枠左右310/300 mm、元厨房横動線目安y1800まで200mm。上下/熱遮蔽/搬入/実可動/施工/排気・給排水、床支持、適合は不明。4E原図にない仮定禁止。
- 付属JSONはsource fixture floor axis-aligned nominal rectangle衝突の計算のみ、登録/移設/配置なし。元枠・原native source・実動画計画・既存HOLDを保持。数値比較のアプリ表示はMUGI独立source用read-onlyを別実装、既存7業態参照比較の原sourceゲートを緩めない。次に設備担当の承認済raw/寸法/機能別原図、架台/板規格/処理量/電源/熱/排気/水/工事条件・営業ルートを埋める。資料が揃わなければ未配置のまま。
## 実画質・動画の次ゲート
1. 原正本を維持した新source版で登録承認済個別設備（reference区分を明示）の実配置・CAD/JSON/CSV・AABB方向/寸法・near GLB raw ID、既存29位置/他source owner・通常価格の非対象exact。支持/設備実条件unknownが解消しない限り物理合格としない。カメラのsource SHAを新しく発行し、旧plan staleを意図的に拒否。
2. 同sourceの実窓/スタッフ keyframesを新規BVHで繰り返し、同眼高・レンズ・構図を維持できる場合のみ比較。窓の実pane rays、背景機器owner/識別、実geometry校正、オーブン本体の視認と未達要件表示。屋内照明OFF源/CG-only区別、壁/天井/床PBRと前後材質をsource別に確認。単なる後処理で空白・色を隠さない。
3. Whole-frameの画質は旧4枚の厳格HOLDを保全。次の静止優先は窓・製造側の源材質/可視性→売場の棚/レジの実機能と展示密度→同source720p以上の実Cycles出力。128spp等の物理sampleは同pose/rig/sourceの独立診断、既存denoise HOLDを覆さない。これらとUI素材ZIP受理を分ける。
4. 新source/実4ショットが技術的に合格しても、全体画質の承認を経ず動画量産しない。独立clipの全24frame実レンダーとframe journal、PTS4fps・6秒・音声なし・hard cut、補間や同じ画像copy不可。Temporal noise/ちらつき・glass/反射・occlusion・連続経路を別検証し、先の4fps診断を24fps完成動画と称さない。現在未実行。
