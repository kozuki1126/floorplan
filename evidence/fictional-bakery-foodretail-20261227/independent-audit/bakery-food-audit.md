# 架空2店舗・独立実画面/制作過程監査（f867）
元private projectは変更しない。両店1440計画操作14/14 PASS、A3 PDF各1枚420×297mm、通常6出力保存再読込byte exact。実器具/価格/正本sourceの確認範囲はaudit.json。全体AAA採点はHOLD。
- 実validator（現在階）score0両店: bakery error8,warn12,info3; foodretail error7,warn19,info6。raw画面のbadge8/7と一致。以前のanalyzeDesign 100%到達は別指標、検証合格ではない。
- 設計側：ゾーン重複/出口判定/什器区画/未配置オーブン・作業・追加棚などを解決。原本V2保持、次V3は別案。ルールや安全閾値を緩めない。
- アプリ側P0：既登録製品をgeneric寸法/カテゴリのみで「未配置」と誤読する場合あり。候補 functionalRequirementReference.ts は11 exact source SKU・現registry metadata/sourceNote/identity/寸法/level/phase/zone containmentを照合。direct body/partial body/different source role/identity holdを出すだけ。sink body≠給排水認証、counter≠POS、KZ床板≠上段棚、MRS/JCMC冷凍≠冷蔵。legacy validate/scoreデータ不変。直接軽量86 assertions PASS、実baseline readout保持、Vitest候補はASTのみ。後続にsource evidence UIとscore判定を別gateで検討、必要容量/設備未確認を隠さない。
- CSV別候補：実MRS rotation90で登録 D743.5保持、XY 11.72075→11.721/6.22925→6.229、投影W743.5→744と表現丸め。独立 formatterは真の原データを一切変えずm最小3最大6桁/mm最大3桁、整数legacy表現保持、DXF不変。13直接assert PASS/AST、実exporter未接続。実出力phaseで別gate。
- 3D bakeryは4実frame/12 native fast metadata confirmed/5proxy/SwiftShader、Presentation budget fail。foodretailは12秒screenshot HOLD、保存HOLD画像17proxy badgeのみ、正常frameなし。未確定sideガラスの視覚区別、密な文字・次行動、個別SKU視認・接地・商業商品の不足を優先。独立レビュー所見と次acceptanceはaudit.json。
全ファイルsource/evidence-only、アプリ変更/再実行/新描画なし。画像・PDF実原本はroot側の保存を参照。
