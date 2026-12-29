# BL040 冷凍リーチイン USF-120AT3：既生成実寸と現在の冷凍売場設計を再利用する計画
68行正式backlog（Git ab67776977bf74f5e44256f1f5b2ade55ad69fb0 SHA5ef0c66e… を接続先からbase64 exact fetch）・157正式asset ledger検証。BL040 P0 current USF-120AT3 は生成済未登録で重複制作不要。BL054 MRS-060FWSR2-15 は現在LOCAL MART33/HIBIKI28双方1台登録済配置。BL055 FS-63BT3 は別SKUで生成済未登録。BL040 旧仮予約6/25（CVS4、mini-super2）は現在2店舗の実配置数と独立、現在の冷凍能力必要量・品種・台数不明。現在のサンプルを旧予約への自動充足に変更しない。

## 既生成原本再検証
既存ZIP Git4d6999e8c934958373913c305ab74237eb9a6691 SHAedd0c193e9107cfb04b235e49bd9668e83a398f188316eff25840a6fd4c47df7 23 members CRC全、原PASSチェックサム20/20完全一致。Python標準ライブラリで実GLB BINの座標・indexを独立読出し、5 child/5 material/5 primitive、3LOD actual Near5452 279432B / Mid2332 130528B / Far488 31708B、外形W1200.00005×D734.99998×H1945.00005、GLTF座標X±600, vertical0–1945, Z−350～385（前取手+35）、原pass SHA完全一致、images/textures/外部資源なし。原先行測定誤りHOLD・別視覚HOLD・元blend/metadata保存、同じgeometryを作り直さない。Near19de81c854d25ee4f95e26ec0ae2dd494fae48507170d57a759c7947d645b9b7。これは実座標/triangle/identity再確認であり、完全な新独立 ray QA や実画面 loader PASS と称さない。

## 公式資料再確認（転載なし）
メーカー https://www.hoshizaki.co.jp/p/rs/usf-120t3/ と寸法承認図 D20135 2018.02.28 https://www.hoshizaki.co.jp/dimensions/USF-120AT3_D20135.PDF を今回実図視認。公称1200×700×1945（650+後50）、閉静止参考D735（前取手35）、開扉参考1246（650+後50+前546）、側11各、H1945–1975、8棚網+2底スノコ、定格内容積546L (メーカー値)、200kg、単相100V・三相200V二電源、庫内温度−20℃以下条件、アイスクリームは専用庫指示。設置スペース約10mm程度余裕の図面注記は筐体基準のみ、配管・排熱・配線・電源・作業・荷重・サービスを認証しない。元A0は単面視覚ガラスproxyで実複層/冷却とは別。別機MRS exact official https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf 図面表 exact型番、2025-03-28、公称600(602)×650×1500、閉D743.5、開110° D1262・側227、205Lメーカー値、単相100V。PDF検索表示の表題R1だが実図表R2-15。能力/必要量は閉モデルから算定せず、電源仕様・質量・容量・構成相違により相互置換承認なし。価格は台帳メーカー参考のまま、予算計上なし。

## 現行の向きと静的包絡（native actual read-only）
LOCAL MART33 SHA29fd6955…、HIBIKI28 SHA4f75a0c…。正本1504 `mrs060DrawingReference.ts` と `planSvg.test.ts` でapp front=−localY、frontNormal=(sinθ,−cosθ)、ThreePreviewの原native source +Z→app−Z の `VerifiedNativeFrontAlignment` 180° wrapperも確認。両方のMRS現行rotation90はapp正面+X東外壁方向。意図した売場内向きと相反する可能性。現在閉静止AABBから東壁内側まで前面残 LOCAL531.5/HIBIKI326.5、資料開D1262を同じ後端基準の直線包絡に置くと残 LOCAL13/HIBIKI−192mm（壁侵入）。扉開きの正確な連続軌跡/横側方向/操作実測は未検証。これは予約未充足とは別問題で、CG装飾では直らない。現行3D視覚の印象とは区別。180°反転で正面−X、閉AABB不変、開D1262かつ両端側227の保守的対称試験矩形に全現行床置fixture/wall positive overlap 0、LOCALの冷凍zone外97174mm²、HIBIKI dairy zone外0。ただし作業前方空間/人とカート通過は未評価。優先は既登録MRS向き再設計独立案で、追加モデルより確実。

USF独立レイアウト比較（既存MRS1台だけ算術除外。実配置・削除なし）:
- LOCAL MART target frozen [8100,5650,2500,2700]。closed [9865,5670,735,1200] 回転270、正面−X、source-open bounding [9354,5659,1246,1222]。他20床置fixture・全6壁・zone outside 正面積0。rear東壁内側距離125mm算術。
- HIBIKI target dairy [8800,6000,3700,5600]。closed [11765,6020,735,1200] 回転270、source-open bounding [11254,6009,1246,1222]。他27床置fixture・全5壁・zone outside 正面積0。rear東壁内側220mm算術。
- 既存閉centerそのままはLOCALでzone外109515mm²（開199360）、HIBIKI開12460。上記独立案は20mm zone始端余白を設定し、モデル＋図面開矩形とも収めた。ただし zone is not route; 人/台車アクセス、全高見切り、垂直天井/照明／荷重、線・配管、冷却能力・品種条件・価格は別HOLD。原MRSと全他fixture現行のまま、既存SKUの自動置換/色/数量確定はなし。旧CVS D850/mini-super D1000は閉D735に横向け残115/265、開D1246に−396/−246、別旧設計条件として未充足継続。

## 最小次段階（未実行）
まず既存MRS in-place270の独立 native sample copy/Undo・2D/3D same-source front ownership gate、閉原寸保持・非対象ID/位置/価格同一、opening sweepはメーカー資料のみ別レイヤー、客動線検証は別。次にUSFが必要な場合のみ既存A0 exact GLBをprivate reference viewer or dedicated near-only placement referenceに再利用。現行原本に`registrationApproved:false`、authoritative app registry不存在。一律通常登録しない。3LOD source SHA/auth、閉735≠公称700、Y origin−17.5を再中心化してもfront source +Z→app−Z wrapperで寸法・向き検証、5 roles/drawsと厳密buffer hash、単位scale1/FL0、同じカメラの実loaderでglass/wire visible、no-selection ordinary exports byte exact、support/price/functional exclusion、unverified label。Far budget488 raw・glass two double sided runtime passes別計測。既存private contractに合わなければ原本単体比較で止める。今は重いBlender/ブラウザー/build/branch更新なし。
