# 実製品モデリング優先台帳・S1後更新（2026-12-28 JST）
目的は**設計に使える原寸候補と、不足の理由を明確にすること**。アセット数、形状候補数、画像の数を充足率に置換しない。既存原本・台帳・登録・予算・配置・数量を変更していない。
## 現況（現行ファイル read-only）
S1採用実ファイル src1233 / dist index SHA256 3ee9cc50e2d7ecfd5f9aeef1abb66f996973adb50ccb9dcd015ea331ebeb5398（local Git HEADは旧、BOMの同一性をHEADから推定しない）。
- asset-ledger.csv 157 unique ID SHA256 000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369。全157 IDはfixtureAssets.tsに各1回、32行は独立source再検証なし、122行はsource-archive/LOD欄あり（欄ありを全実証と同一視しない）。release 129 not released、28 development-only。**157は実寸入力可能なプリセット数であって157完成・実像・施工認証モデルではない**。UIの追加ライブラリ全項目とは別分母。
- business-asset-backlog.csv 64行 P0=43/P1=21 SHA256 06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0。記載状態＝integrated_development30, blender_candidate_visual_hold17, blender_candidate6, component_candidate3, pending_source5, support_review3。価格空欄23（未確認、積算外）。旧記載は履歴の保存であり今日の全候補生成数ではない。実証アーカイブがあるがpending_sourceの例はRCS612N/MJK5C等を優先照合し、安易に新規生成しない。
- businessSampleLibrary.ts SHA256 1f14f46599f719d8b1d64c7a2722840bdfb5325c739fa4c1a7f9217677bccf80 → 22個実import JSON/27設計シーン、729配置reference instance（派生案重複含む）；164未配置要求（P0=96/P1=68、105図上矩形、59座標なし）。全placementState=unplaced。各scene×gap一意、BL ID共記は1件として扱う。業種・gap key・元矩形全値・BL集合をexact signatureでまとめると41別元要求パターン（実ビジネス需要個数とは違う）。元source案の複写が多数で、独立店舗数ではない。完全対応CSV Git a96bcc4e369a8876b7bb53e17660894025bf0bbd（164行、元scene/key/label/優先度/JSON名/全SHA/矩形・BL ID・signature・源台帳記載状態）。
|業態|設計案数|未配置件|うち元矩形|distinct exact pattern|
|---|---:|---:|---:|---:|
|カフェ|2|10|4|6|
|ラーメン|7|35|21|5|
|ベーカリー|7|54|37|10|
|CVS|4|17|9|5|
|アパレル|3|12|6|6|
|食品ミニスーパー|4|36|28|9|
|計|27|164|105|41|
## 次の8群（優先 = 影響度・業態横断性・資料確度・実装可用性。件数は独立しない派生群を明示）
1. **会計・提供・袋詰・券売** BL005/006/007/029/035：38件/11元pattern、全6業態（ramen14,mini8,bakery7,CVS4,apparel3,cafe2）。既登録1200カウンター・切欠き・VT-B20、W900/1800/1100/TEMPO/VT-T21Mは個別原本と外観HOLD。W600/1000不足、650券売枠は安定脚670で−20、ミニスーパー2800×800 vs企画R側D1150は−350。最優先は既存参考の実装と本体/作業面/POS支持/開扉・営業動線を分離したユーザー選択→実配置→Undo→原本/通常出力/税抜・税込・費用範囲の確認。机の横伸ばし/支持認証/量産不可。source確度高いSKUの寸法計画先、動作/支払は未認証。
2. **冷蔵・冷凍陳列/カフェ保冷** BL008/040/010/014：19件/6元pattern、mini12/CVS5/cafe2。SAR350既登録、SAR250/450,MRN/MRS/USF/FS等既存個別raw/visual HOLD、既存参考カードも別scope。8400×850、8500×950、4200×1000、3800×1000及び回転850×3400。商品ごとの nominal/closed/required install、開扉域、冷蔵性能/電源/放熱は別。D650→閉D743.5のSKU比較、SAR必要H1520（筐体H1500）。源幅の不足・選択→既存rawの光学光沢検証と参考配置が先、新SKU再生成なし。
3. **オーブン・ホイロ・架台** BL024/025：14件/3元pattern（bakery14）。7焼成1200×1200、4ホイロ1000×850、3組合せ無枠。4E/5E/MBKH原本・既存寸法readout実証、架台・支持／50mm組合せH差未解決、欧州450×350/600×400/400×300の違い。MUGIの焼成器/給排気と実販売容量未決。トレー規格先、既存 raw 4E/5E併用比較→構造支持資料を独立、4MEはsource-only（新型番の個別承認図未取得）で止める。旧器を縮尺化せず、支承/取付/熱離隔/施工は未認証。
4. **売場陳列** BL028：14件/2元pattern（bakery7案×bread1/2）、1400×650。既登録NKB-120選択/14preview・一部試験追加実証、元gapは全維持。NKT-123B W1265×600×1440 原寸3LOD PASS 812/620/492,5draw/41閉立体。前170/後250収納箱仮説、外観HOLD。木目局所A0/B/A1 10/16、RMS0.981/0.991<1、方向比1.155/1.123<1.25、背景pixel差のためHOLD。繰り返し調整せず原本を保持。NKBとNKT寸法差のみ（+200/+50 vs+135/+50）; 収納・数量・動線・衛生・荷重/車輪認証なし。次はMUGI既登録NKB実CG認識性/実レイアウトの設計需要、NKTは隔離参考に留める。
5. **ゆで・揚げ・スープ** BL022/023/036：18件/3元pattern（ramen14/CVS4）。7ゆで枠900×650、7保温・4フライヤー無枠。既登録CL06/MIHL/MGF、CL04/MREY-L06/MREY-06/SWD15A/MEWS既存資料・raw各姿勢/局所HOLD。ガス/電気、6籠/4籠/手動/自動、補助電源、源外形/開閉/取付差を表示。ガス側+200・後+150の資料条件とL06後50は個別で、部材/現場条件認証なし。新造形より能力・設備接続条件比較、既存src/材料の局所改善優先。
6. **販路のゴンドラ棚・エンド・連結** BL001/002/003/027：8件/2元pattern（mini4/CVS4、全無枠）。既登録/実証本体、BL047/048連結900増分・BL049水平棚W899D405T27は部品候補、現物互換・金具固定・荷重未確認。KZ既存視覚・配置実装の証跡を活用、部材単独置き/本体幅変更/自動接合不可。原本host型番とH1200/1650別で公式部材適合を確定→strict host admission。
7. **排気・給気/テナント設備** BL026：7件/1元pattern（ramen7、全無枠）。MUGIにも原本別hood需要あり canonical集計に加算しない。SPF120 D700/H850とD850/H700、SPF140/160は独立幅参考、FO/GV別機能。既存raw・読取統合を使い、設備配置→天井FL・host・幅余・処理開口は独立。可燃素材・風量・フィルタ/保守・ダクト・防災/荷重/施設引渡し未確認。新フードmeshより source-controlled ceiling/utility plan先。
8. **青果陳列＋対面秤** BL045/046：8件/2元pattern（mini4各2; 4×5700×3000陳列、qs4無枠）。既存TST-120K-1 raw/source conflict HOLD、SQ-15K raw visual HOLD/支持未決。独立別SKUのsource確度を改善し原寸・空棚/箱・傾斜/床位置・組合せを計画へ。次の本当の未生成候補は下記。青果量/重量/衛生/客動線未認証。
他の実元要求（mixer5、原料/秤7、搬入4、セキュリティ3、試着3、ラック3、浄水/菓子2ずつ、コーヒー支持各1など）は元CSVを失わず、既存AS25C/MS30、TB-SE/TO500、MJK5C、KGO/G36、TSR/MP02などを再生成しない。架台・support-onlyは模型追加では解決しない。
## 新規source候補：友屋 ナチュラル青果台 54419***（BL045関連、別SKU）
現公式 https://www.tomoya.org/product/p-13579.php （同個体写真 https://www.tomoya.org/files/products/product/12-54419XXX-M01.jpg / M02.jpg を閲覧、空例と商品例の同方向斜め写真であり別角度/承認図ではない）。公称本体1810×1200×1200、木BOX530×420×190を8個、φ75車輪4（ストッパー有無各2）、ヒバ/ツガ・塗装記載、50kg、負荷値はメーカー資料の記載のみ（図面・実荷重未認証）。箱のW530を4個横並びは2120>1810のため不成立、D420を4個横方向にすれば1680、W530を2列なら1060。写真の前4・後4は plausible だが向き/角度/高さ/固定の実寸承認なし。実最大占有、車輪突出・旋回、BOX取り外し高さ、支持・陳列現場条件は不明。公式の価格ページ直接リンク先 https://shops-assist.jp/category/select/pid/32688 （2026-12-28取得）業者表記 標準434,700税抜／販売298,857税抜、税込328,742表示；別販売店 https://www.shokubi.jp/shop/g/g101251497/ 税込328,743表示（丸め差、別seller、混同しない）。メーカー公式自体は価格なし、送料別、見積・購入・確定在庫ではない。
4 mini-super原案の元5700×3000枠、同一origin型1。公称矩形だけで横3台5430→残270、奥行2列2400→残600（客通路や動線保証ではない、2400+600=3000の結果）。単体回転90°なら1200×1810、出入口と周囲既存・通路は再計測必要。TST既存1200/30°source conflictとは構成/箱/木材が異なり互換や代替適合なし。今回 local repo exact alias 54419*** / 54419XXX / ナチュラル青果台 scan 5092 text / 2527 ZIP (41 unreadable) / 57495 ZIP entries /0 hit。未公開・分割・既名別aliasの証跡は不明であり絶対未生成とは断定しない。候補段階、図面取得と既存remote evidence再照合先。精度確保できない場合 source dimensional only HOLD、非正規化代理モデルを作らない。次のモデル制作は親の明示枠後。
## 3段階の実装ゴールとadmission
A. source/identity: exact SKU・版・複数元資料・W/D/H nominalとclosed actual/fixed protrusions・opening/maintenance・価格日付/税/送料。旧資料組合せ禁止。既存登録/過去raw/写真/新候補を同一台帳logical lineageへ。
B. 原寸の計画参考: source未確定部は仮説名/独立差分、FL0・回転/拘束・余寸・干渉・実source gaps/negative cases・actual GLB2D/JIS CAD・一つのUndo transaction。Near<=12k/Mid<=3k/Far<=500、<=5draw/material、<=1MiB、manifold等純math+独立actual raw、fixed source shape&visual review。source/raw/local appearance/whole visual/registration/operationを別カラム。未承認候補の通常placement/BOM/price/exportに混入なし。
C. 通常登録/AAA presentation: 原寸source+shape+visual+functional public verificationが明確なscopeのみadopt（既存全157の施工やAAA保証ではない）。 design fastとpresentation high PBR/Blenderを分離、外観HOLDは微調整反復せず原因と次の根拠・必要gateを保存。現場適合/施工/operational認証/数量満足の判断は別。価格不明はゼロではなく除外、採用後も不足要求は明示ユーザー判断まで残す。
