# ATELIER 別仮定施設・既存XFX6照明源計画
現行灰色void正本を保存し、既存別facility正本464a7b… / raw044d20fd…（仮定3壁+FL2740天井）だけを使う。既存CG1衣類recipe 4着そのまま。同施設で旧3広域光源への中心ray12/12遮蔽（天井10、正面2）を独立確認済み。旧カメラ-only HOLDも保持。

## 実source-only native OFF案
candidate-private-native-v2.floorplan.json は別参照JSON、既存13 fixture/valueをそのまま、登録済みXFX 1250×230×50の同一Near追加6、asset1/type1、既存project/壁/天井/価格/レベル/view settingsを変えず、13→19。源ファイルに差分を戻せばbyte exact。元nativeは不変。Typeのfront0.9/side0.1は既存設計初期値の継承でメーカー取付/通路共通値と主張しない。天井表示設定も旧値のまま、actual private CG exportで explicit passive ceilingを指定する。中心候補6、発注/台数/予算影響0、未知電力/照度/配線/支持/施工未確認。
V1の中心上面接触rayは実原本内側灰socketの凹みFL2717.5に到達しHOLD。別V2ではraw白housingの源形状で接触面を厳格選択（x±450,y0、x0,y+35mm）、中心凹部は別診断のまま。閾値変更なし、V1を削除しない。Full天井矩形内/未知front height帯外、全6 footprint非重複・他source AABB0、原本天井30ray/白housing18ray/中央socket6ray。Near原本1392tri/3 roles/消灯emissionなし、実raw期待55,976tri（実出力未検証）。

## CG analytic計画は別データ
source actual役割のdiffuser W1210 D76に対応する下1mmの矩形俯向き白色area, 36 reference unit×6。既存LOCAL MARTの同じ光源/同じsize/reference unitから転用、物理IES/光束/消費電力/電気設備や検定された光量ではない。18 up source rayがその器具diffuser、18 down rayが床15/checkout3。fixture emissionは変えない。原本家具・天井/材質/在庫/価格は不変。
同施設既存実室内24mm cameraと同じ位置・照明設定3灯、source +6OFF+旧CG1で59,736tri期待。独立20×12源role gridは ceiling51、wall104、floor66、cloth6、OFF housing1、other12、unknown0。Camera変更なし、実画質未判定。

## 次の実験（source-only、実行は明示grant後）
1. 現在source1315 exactで独立A0 prior facility→B proposed private 19→A1 prior施設の本番source armを実ファイル確認。既存 atelierFacilityRaw.worker.ts SHA e78053bc… の source/receipt/fixture roster/geometry gateを現rootへ明示repinし、対象Bの新 asset identity/3 material/各1392tri/寸法・OFF状態・source ceiling top actual位置を追加。以前のsource1226 raw044d20fd…とのbyte exact照合は先行A0で必要。異なれば原因を別途診断、勝手な閾値や古いB aliasなし。通常旧13fixture/壁/床/天井/4開口/materialがraw source同一、Bのみ6光源の追加、actual raw triangles55,976、旧A0/A1 raw byte exact。旧原本・通常app source untouched。Separate CAD5 comparison with six fixture labels/dimensions and unchanged all old rows/budget. 第三者認証/物理 supportはなし。現 source worker未実装/未実行。
2. Raw/CAD actual strict PASSしたBのみを次の固定 render planの正本。A0 = 新native OFF6＋source CG1衣類4（全arm同一geometry、旧3外部光・same world）。B = analytic6 source-associated white areaだけ追加。A1 = actorのみ除去。新OFF modelと衣料source差があるため旧dark PNGとA0のpixel exactを要求しない。A1はfresh A0 decoded exact。実camera profile・ray support/up/down・geometry source fingerprints全arm同一、OFF emissionなし、不明施設外部/camera・照明 world変えない。今の暗い過去画像は別比較、同じsource基準とは称さない。
3. RENDER-PREREG.jsonに事前固定した source mask floor/壁/cloth各最低pixel、2px interior erosion。色変化はBの追加照明の目的なので全outside pixels unchangedを要求せず、source geometry/role masks exactとsource material unchanged、光学はrole別median luminance増加/B絶対暗さ/near-white上限で評価。Actual first genuine HOLDなら停止、gainやcameraをその場で調整しない。既存別camera/光学HOLDを保持。局所PASSでも全体の素材・空間表現は人手で別HOLD可能。

No new Blender actual execution, no procurement, no runtime integration. 不足するアクセント spot/track は別 source研究、実施工や照度設計は別。
