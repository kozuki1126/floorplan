import type {CatalogEntry,AxisTuple} from './nativeCatalogRelease';
import {floorNativeEnvelope} from './nativeCatalogRelease';
import type {AssetModel,Fixture,FixtureTypeDefinition} from '../types';
type QualifiedPin=Readonly<{id:string;revision:string;manufacturer:string;model:string;label:string;min:AxisTuple;max:AxisTuple;sha:string;bytes:number;warning?:string;planningMaxHeightMm?:number}>;
/** Isolated explicit first-three allowlist. Geometry-only reference, not real installation or load. */
const pins:readonly QualifiedPin[]=Object.freeze([
 {id:'native-168-bka-bcy103s',revision:'1',manufacturer:'三洋スーパースタンド',model:'BKA-BCY103S',label:'三洋スーパースタンド BKA-BCY103S 書店中央両面斜面棚',min:[-450,0,-335],max:[450,1500,335],sha:'f006f248f13342e4faa463ad0242425086083d84ac61b194eae20071b17dda14',bytes:32620},
 {id:'native-170-bkh-ns103',revision:'1',manufacturer:'三洋スーパースタンド',model:'BKH-NS103',label:'三洋スーパースタンド BKH-NS103 書店中置平台ストッカー',min:[-450,0,-550],max:[450,470,550],sha:'9c88505f8019e019e9255385be83f5706005eb3a5b49b6a4d5116466bc32e471',bytes:14200},
 {id:'native-173-61-834-90-1',revision:'1',manufacturer:'ストア・エキスプレス',model:'61-834-90-1',label:'ストア・エキスプレス 61-834-90-1 ラテラルロコ灰木天板3棚完成',min:[-402,0,-209.5],max:[402,1350,209.5],sha:'6f5055212db1f04742fa69f7b64020de9e026f89f2cec20ce9480dc11f100902',bytes:38068},
 {id:'native-020-tsu-790-n1wcf2',revision:'1',manufacturer:'東芝テック',model:'TSU-790-N1WCF2',label:'東芝テック TSU-790-N1WCF2 サッカー台',min:[-932.5,0,-225],max:[932.5,680,225],sha:'fa021e53529e56667ff7bb016a5c172cdf8a03a21feee3b21dbd7a8ebbf71134',bytes:44908,warning:'補助天板は左側の参考姿勢。奥行の内訳・接合部・引出し動作は未認証。'},
 {id:'native-132-bhd-126n',revision:'1',manufacturer:'マルゼン',model:'BHD-126N',label:'マルゼン BHD-126N 引出し引違戸付調理台 BGなし',min:[-600,0,-300],max:[600,800,300],sha:'e8913a9ffc9c42198fc8e5d48d7f817d0ffc6ea2b4ebe81dd05c4adeb9c029a4',bytes:151760,warning:'公称FL800・脚調整は未反映（−5〜+30mm）。階・天井の高さ検査は830mmを使用。閉状態のみ。台上支持・引出し動作・衛生は未認証。'},
 {id:'native-185-rfmus-12bk',revision:'1',manufacturer:'RFヤマカワ',model:'RFMUS-12BK',label:'ミーツ傘立て 12本',min:[-210,0,-110],max:[210,550,110],sha:'48a0e2c9ef2fab08c1a249b4ca8bc32762894dcbfcb9165e342dcf5175c82be9',bytes:185088,warning:'空の固定静止参考。傘の突出・排水・受皿取外し・転倒は未認証。'},
 {id:'native-187-rftc-5073na',revision:'1',manufacturer:'RFヤマカワ',model:'RFTC-5073NA',label:'コンパクト電話機台',min:[-250,0,-175],max:[250,730,175],sha:'022e5350c858df981e4a03a9f341bdbd6e3ac45d5d1e817a7f83ee8d0c152bf0',bytes:32764,warning:'空の固定脚参考。対称開放の前向き+Zは説明座標。台上支持・耐荷重・脚調整は未認証。'},
 {id:'native-189-sy-45',revision:'1',manufacturer:'豊國工業',model:'SY-45',label:'掃除用具ロッカー',min:[-227.5,0,-257.5],max:[227.5,1790,257.5],sha:'da98a0d14d69f34200e35ec4e20e15bcb5af78e0713a34b57c2bd39439bfe670',bytes:54076,warning:'空・閉扉姿勢のみ。転倒防止固定・開扉/作業余裕・内部収納・換気は未認証。実設置使用不可。'},
 {id:"native-009-rcd-d120nh",revision:"1",manufacturer:"三洋スーパースタンド",model:"RCD-D120NH",label:"三洋 RCD-D120NH 袋詰台",min:[-600.0, 0.0, -300.0],max:[600.0, 800.0, 300.0],sha:"99c27a5ddb41196132fbc39028efd96b370dddc1909639740493c858f8939c13",bytes:55084,warning:"公称W1200/D600/H800、閉状態・樹脂くず入れ1個は参考形状。引戸・ごみ箱着脱・脚調整・廃棄処理は未認証。"},
 {id:"native-014-cvr-60",revision:"1",manufacturer:"三洋スーパースタンド",model:"CVR-60",label:"三洋 CVR-60 コンパクトレジ台",min:[-300.0, 0.0, -275.0],max:[300.0, 820.0, 275.0],sha:"f98bc288d615dea966b26fc4cd5d5931fedb273907bb53bcda15774116ea5eb3",bytes:32368,warning:"単独標準W600/D550/H820、閉引出しのみ。連結専用天板・D600オプション・引出し動作・POS搭載は未認証。"},
 {id:"native-091-rch-120",revision:"1",manufacturer:"愛知ディスプレイ",model:"RCH-120",label:"愛知ディスプレイ RCH-120 袋詰め作業台",min:[-600.0, 0.0, -250.0],max:[600.0, 750.0, 250.0],sha:"bd59aee671209d9930cb29560e7ebd1883c43f66edbb5d2945365bb9a27134a8",bytes:62448,warning:"公称W1200/D500/H750、パイン塗装の片面スルー参考。+Zは客側パネル、作業側は−Z。棚内寸・アジャスター調整・支持は未認証。"},
 {id:"native-191-rftlc-8059wh-mh",revision:"1",manufacturer:"RFヤマカワ",model:"RFTLC-8059WH-MH",label:"TEMPO 幕板ハーフ低カウンター",min:[-400, 0, -298],max:[400, 720, 298],sha:"522e7627b13976548334e039b2e767d064a5964f9d9a808e6a22d2f89168c3f1",bytes:22100,warning:"公称W800/D596/H720、PPアジャスターの静止参考。中央幕板のため+Zは説明上の客側。配線・連結・耐荷重・脚調整・車椅子適合は未認証。"},
 {id:"native-195-61-801-79-2",revision:"1",manufacturer:"ストア・エキスプレス",model:"61-801-79-2",label:"背付き1人用ロビーベンチ 黒",min:[-300, 0, -285],max:[300, 680, 285],sha:"e2465ca392cbeb73d5f500bb5ba2fd06cec71f32e9242d83305968cec9ff0274",bytes:39996,warning:"空の固定脚参考。公称座高400mm。着座・足元/離席余裕・荷重・防炎・連結は未認証。"},
 {id:"native-196-bwd-096n",revision:"1",manufacturer:"マルゼン",model:"BWD-096N",label:"引出し付き調理・盛付け台 BGなし",min:[-450, 0, -300],max:[450, 800, 300],sha:"dc6b5d5b01184d564ed36872f75f0c20f546b6891a28ea2947c45e338fc7bc79",bytes:171596,warning:"公称FL800固定姿勢のみ。アジャスター調整後最大高未確認。閉引出し・下棚形状参考、荷重・支持・作業余裕・衛生は未認証。"},
 {id:"native-094-rfhc-1200nj",revision:"1",manufacturer:"R.F.ヤマカワ",model:"RFHC-1200NJ",label:"R.F.ヤマカワ RFHC-1200NJ ハイカウンター",min:[-600.0, 0.0, -225.0],max:[600.0, 1000.0, 225.0],sha:"d5c81f50ec8c8e04dce3ed7f3545afb4267b03e8032dc311cbd39ceacff95e7f",bytes:41408,warning:"公称W1200/D450/H1000固定調整脚の静止参考。+Z客側、−Z内側開放。別売棚・連結・荷重・脚調整・在庫は未確認。"},
 {id:"native-115-61-801-80-2",revision:"1",manufacturer:"ストア・エキスプレス",model:"61-801-80-2",label:"ストア・エキスプレス 61-801-80-2 黒ロビーベンチ",min:[-600.0, 0.0, -200.0],max:[600.0, 400.0, 200.0],sha:"53419fa71a3d2d601292ce6e27cb8e3594281abcbdd06e4d1b88522fa683c999",bytes:34976,warning:"空の背なし固定脚ベンチ。両側対称の+Zは説明座標。着座・離席・荷重・防炎は未認証。"},
 {id:"native-147-rsd-60nh",revision:"1",manufacturer:"三洋スーパースタンド",model:"RSD-60NH",label:"三洋スーパースタンド RSD-60NH くず入れ付レジ台",min:[-300.0, 0.0, -300.0],max:[300.0, 800.0, 300.0],sha:"26d6f56168beaab51d965243ca0a5095cc981038ff121769ad6fda945d4eebbd",bytes:60056,warning:"公称W600/D600/H800の固定脚本体、内部のくず入れのみ車輪付き収納姿勢。引出し・くず入れ取外し・手入れ・脚調整は未認証。"},
 {id:"native-193-tlk-s2-tw",revision:"1",manufacturer:"豊國工業",model:"TLK-S2-TW",label:"スタッフ2人用スリムロッカー",min:[-304, 0, -257.5],max:[304, 1790, 257.5],sha:"4d387dffb696a407c8e82386025c888625ebf0232acee9feab4a0435cd0fb41f",bytes:337144,warning:"空・閉扉参考。内装付属物・実換気穴は省略、鍵は形状参考。転倒防止固定・開扉・収納・搬入は未認証。"},
 {id:"native-043-61-828-52-1",revision:"1",manufacturer:"ストア・エキスプレス",model:"61-828-52-1",label:"ストア・エキスプレス 61-828-52-1 低型ショーテーブル",min:[-540.0, 0.0, -225.0],max:[540.0, 574.0, 225.0],sha:"686cb9ebfd56c3700b11e15701839d42c2d69d9a9b8b169b03fc105f6320b288",bytes:25124,warning:"単独・空の固定脚参考。公称W1080/D450/H574、天板24mm。+Zは両側対称の説明座標。荷重・脚調整・重ね配置は未認証。"},
 {id:"native-045-61-656-85-1",revision:"1",manufacturer:"ストア・エキスプレス",model:"61-656-85-1",label:"ストア・エキスプレス 61-656-85-1 A4両面サインスタンド",min:[-135.0, 0.0, -135.0],max:[135.0, 1350.0, 135.0],sha:"78f1d694614f754f2a8a050c7971c3fa8ec3b6d685027cc5e6bb4df278ed3b40",bytes:28672,warning:"固定角の両面・空、屋内寸法参考。ベース270角/H1350。掲示物/パンフレット差しは別。転倒・屋外使用・作業余裕未認証。"},
 {id:"native-050-64098-06",revision:"1",manufacturer:"友屋",model:"64098-06",label:"友屋 64098-06 レジ袋什器",min:[-200.0, 0.0, -165.0],max:[200.0, 1350.0, 165.0],sha:"d382206155add8dd77a66b35920c2bdc136fd537fa42d1e15859c77426ce5191",bytes:74176,warning:"固定平板・空、袋押さえフレーム2段静止参考。取付高さ・追加部材・他什器下への差込み・転倒/荷重は未認証。"},
 {id:"native-057-tre-wt-120",revision:"1",manufacturer:"タニコー",model:"TRE-WT-120",label:"タニコー TRE-WT-120 BG付き作業台",min:[-600.0, 0.0, -300.0],max:[600.0, 1000.0, 300.0],sha:"ef4806befdce104c84aa309a642cbc08676382ab6fcc049584687c2b4cc7f8e9",bytes:85268,warning:"公称天板FL850＋BG150=全高1000固定姿勢。脚調整後最大高未確認、壁接続・衛生・スノコ脱着・天板支持は未認証。"},
 {id:"native-137-61-797-72-12",revision:"1",manufacturer:"ストア・エキスプレス",model:"61-797-72-12",label:"ストア・エキスプレス 61-797-72-12 レジ袋スタンド",min:[-200.0, 0.0, -165.0],max:[200.0, 1350.0, 165.0],sha:"6ca0dd57e8e18a0a46ce04e7b46af4ca02bbcfbadc81840d89b51cb3f7ff912c",bytes:121920,warning:"固定平板・空、フレーム2＋ネットカゴ1参考。取付高さ・他什器下への差込み・追加部材・荷重/転倒は未認証。"},
 {id:"native-058-bds-126g",revision:"1",manufacturer:"マルゼン",model:"BDS-126G",label:"マルゼン BDS-126G 食器戸棚",min:[-600.0, 0.0, -300.0],max:[600.0, 1800.0, 300.0],sha:"a53feaff9c540d31a85983ea8292e74fcf896496cde5cd1e55aa4c5fde38a539",bytes:75780,warning:"公称FL1800の固定脚・閉引戸参考。脚調整後最大高未確認、転倒防止固定・ガラス・棚荷重・衛生・扉動作は未認証。"},
 {id:"native-107-ds-189-700-7",revision:"1",manufacturer:"テラモト",model:"DS-189-700-7",label:"テラモト DS-189-700-7 飲み残し回収FT",min:[-160.0, 0.0, -230.0],max:[160.0, 950.0, 230.0],sha:"47a3199b391d61820ff354200c563c8286099fc56caee18aa2034961dc47b360",bytes:199496,warning:"本体固定アジャスター・閉扉、内部ペール台のみキャスター。中缶形状参考、回収・着脱/洗浄・脚調整・衛生は未認証。"},
 {id:"native-197-ds-248-330-7",revision:"1",manufacturer:"テラモト",model:"DS-248-330-7",label:"SRダスティL 分別回収ボックス",min:[-340, 0, -170],max:[340, 794, 170],sha:"b46e9d89fefdb769084e0cb6b30c756b369a7206eab176e08d9bcae05639d7a7",bytes:113372,warning:"屋内・空、両側投入口、+Z鍵扉。中缶寸法資料差、回収動作/引出余裕、調整・容量/衛生は未認証。"},
 {id:"native-198-bpr-126",revision:"1",manufacturer:"マルゼン",model:"BPR-126",label:"固定脚4段パンラック",min:[-600, 0, -300],max:[600, 1800, 300],sha:"6629c809f29a2ea0134085cbf5e12a2db51f942d52c6d8c79f1450da5b6a94f6",bytes:311284,warning:"空の4段固定アジャスト参考、+Zは対称棚の説明座標。公称FL1800、調整後最大高・転倒固定・棚荷重・収納適合は未認証。"},
 {id:"native-199-bwg-126n",revision:"1",manufacturer:"マルゼン",model:"BWG-126N",label:"低位固定脚ガスコンロ台 BGなし",min:[-600, 0, -300],max:[600, 650, 300],sha:"6c591482ae3b659dbad8ac8e861af549cab18a48d9f652588434a5db8c69096c",bytes:122180,warning:"低位台単体・公称FL650。コンロ本体は含まない。脚調整・天板支持/器具適合・ガス/熱/排気・衛生は未認証。"},
 {id:"native-200-chxz20rf0022",revision:"1",manufacturer:"RFヤマカワ",model:"CHXZ20RF0022",label:"BARSTOOL PLUS ライトグレー",min:[-227, 0, -240.5],max:[227, 1005, 240.5],sha:"987f3c84bcbb2e2c25748c0b7afd8b2065c912b03f66a51b4037b28e78ad6c33",bytes:50680,warning:"空の固定脚・公称座高775mm。着座/離席・転倒・荷重・防炎・カウンター高さ適合は未認証。"},
 {id:"native-047-su-660-510-7",revision:"1",manufacturer:"テラモト",model:"SU-660-510-7",label:"テラモト SU-660-510-7 ベルトパーテーション",min:[-180.0, 0.0, -180.0],max:[180.0, 906.0, 180.0],sha:"f3d8dbbe0f3716b180ae7f45bdbb4186f0fb77fe06b7bd882be73a14f7e42731",bytes:32516,warning:"屋内・ベルト収納の単体静止参考。1.7mベルト展開・相手機器との接続・誘導/避難動線・転倒は未認証。"},
 {id:"native-074-bdw-096",revision:"1",manufacturer:"マルゼン",model:"BDW-096",label:"マルゼン BDW-096 ダストテーブル",min:[-450.0, 0.0, -300.0],max:[450.0, 950.0, 300.0],sha:"8208067ee253f9a6a7223e8c415e606910966f3b1f05198580b2637d14381582",bytes:384552,warning:"公称天板FL800＋BG150=950の固定脚空台。脚調整後最大高・下置き容器/穴適合・廃棄・衛生・壁接続は未認証。"},
 {id:"native-149-cvp-b90",revision:"1",manufacturer:"三洋スーパースタンド",model:"CVP-B90",label:"三洋スーパースタンド CVP-B90 CVSポイント台",min:[-462.5, 0.0, -275.0],max:[462.5, 820.0, 275.0],sha:"c5615d187a6242a9378d132deb38a010726f00d0e955c5af139c9e9b067a2c7c",bytes:651216,warning:"単体ポイント台、公称W925/D550/H820。+Z客前バスケット3段/−Zスタッフ棚2段。連結・棚付け・荷重・付属品や側板取付は未認証。"},
 {id:"native-156-aol1844-4",revision:"1",manufacturer:"三洋スーパースタンド",model:"AOL1844-4",label:"三洋スーパースタンド AOL1844-4 軽量ボルト式バックヤードラック",min:[-600.0, 0.0, -225.0],max:[600.0, 1800.0, 225.0],sha:"bf1653c6f0b3bbba72cf2b06b598d91ad6b81b840b575bc53ada96bffa2b3d1c",bytes:375984,warning:"空の軽量ボルト式4段固定脚、+Zは対称棚の説明座標。公称H1800、組立/転倒固定・棚荷重・積載と調整は未認証。メーカー安全注意遵守は別。"},
 {id:"native-201-rfps-8011nb",revision:"1",manufacturer:"RFヤマカワ",model:"RFPS-8011NB",label:"プラン木製3段ローシェルフ",min:[-400, 0, -195],max:[400, 1141, 195],sha:"364b03df0237f0b063fe6557fd5bb8642763cbe97f41d8e6f42217e980af6bdb",bytes:184036,warning:"空の調整脚付き単独ローシェルフ、公称H1141。可動棚2枚は固定参考位置、連結・棚荷重・転倒防止・脚調整は未認証。"},
 {id:"native-202-msw-066x",revision:"1",manufacturer:"マルゼン",model:"MSW-066X",label:"固定脚水切台 BG付き",min:[-300, 0, -300],max:[300, 950, 300],sha:"6d7beba059bf590b22e0e10674a9e0a73efb0cee51374957d46d614aff4be8c6",bytes:163032,warning:"空・未接続の水切台。公称天板FL800＋BG150=950、排水ホース省略。調整後最大高・排水/配管/勾配・衛生・天板支持は未認証。"},
 {id:"native-106-61-801-71-1",revision:"1",manufacturer:"ストア・エキスプレス",model:"61-801-71-1",label:"ストア・エキスプレス 61-801-71-1 白 間仕切り鏡・ハンガーラック",min:[-300.0,0.0,-235.0],max:[300.0,1810.0,235.0],sha:"059b9351409aa4de1c0a46d4628eb3d572a5cf49184db745fb74ab0e41d1c1cf",bytes:122580,warning:"空の固定脚・棚/ハンガー姿勢参考。+Z収納側、−Z鏡側。両面利用空間・脚調整・荷重・転倒・鏡反射は未認証。"},
 {id:"native-114-swa-600",revision:"1",manufacturer:"テラモト",model:"SWA-600",label:"テラモト SWA-600（CE-497-060-0）清掃用具収納庫",min:[-300.0,0.0,-200.0],max:[300.0,1790.0,200.0],sha:"7d652339b0eb060729f074fcc76edfadbd514158adbd18824cd229d88982990c",bytes:180908,warning:"公称約W600/D400/H1790・空の閉扉参考。開扉/清掃用具/薬剤分離・転倒防止固定は未認証。"},
 {id:"native-144-hw-60kcwp",revision:"1",manufacturer:"A&D",model:"HW-60KCWP",label:"A&D HW-60KCWP 防塵防水台はかり",min:[-165.0,0.0,-308.0],max:[165.0,752.0,308.0],sha:"48778a4bd25626a6f7b4c077e7494184c79dadad4ad25643e998f5bad58cc74a",bytes:197028,warning:"無荷重・電源OFFの固定脚姿勢参考。表示角度・脚調整・電源コード・計量/校正・取引証明は未認証。"},
 {id:"native-203-rfpsh-1240dm-bl",revision:"1",manufacturer:"RFヤマカワ",model:"RFPSH-1240DM-BL",label:"プラン棚付きサイドハイテーブル",min:[-600,0,-200],max:[600,1085,200],sha:"88fe1ab628b666c3446a74e3e09444affdbfd31c5b345af1e5b5a360b6c6e3ee",bytes:20500,warning:"空の固定棚FL720・右フック姿勢参考。左フック別姿勢/机との接合・脚調整・荷重・転倒防止は未認証。"},
 {id:"native-079-bsg2-126r",revision:"1",manufacturer:"マルゼン",model:"BSG2-126R",label:"マルゼン BSG2-126R 右残渣受け付き二槽シンク",min:[-600.0,0.0,-300.0],max:[600.0,950.0,300.0],sha:"17c0618d7c0a42ed001335c3fd3f7dbf42f239a2b9e2851aa4d81d83d0afb59c",bytes:1145032,warning:"公称FL800＋BG150、右ゴミ受け・空の乾燥静止姿勢。50A排水×3未接続、蛇口/ホース・衛生・脚調整・支持は未認証。"},
 {id:"native-080-e7-913",revision:"1",manufacturer:"愛知ディスプレイ",model:"E7-913",label:"愛知ディスプレイ E7-913 片面完成棚",min:[-462.5,0.0,-275.0],max:[462.5,1350.0,275.0],sha:"191bbbc34689d6ca284ee19c9abeceb6607391558a3853730ef3dfe45a25db26",bytes:87208,warning:"D550片面・単独アジャスター仕様、空棚4枚＋地板の静止参考。D610/キャスター/連結別仕様、棚取付・荷重・脚調整は未認証。"},
 {id:"native-205-rfdbc-1040nb-op",revision:"1",manufacturer:"RFヤマカワ",model:"RFDBC-1040NB-OP",label:"Stazione オープン収納カウンター",min:[-500,0,-200],max:[500,1000,200],sha:"4acbc824e628296424cac2497b94bc2e90cb498e36e61a07f34727672befcc20",bytes:32284,warning:"空のオープン収納・棚4枚の固定姿勢。配線切欠きは参考形状。台上機器支持・配線・棚位置変更・脚調整・荷重は未認証。"},
 {id:"native-206-bw-t096n",revision:"1",manufacturer:"マルゼン",model:"BW-T096N",label:"三方枠調理台 BGなし",min:[-450,0,-300],max:[450,800,300],sha:"1b8f19f672169c051c9f9437b630ad4da56f77f2768ea53526f12c5bd57e185a",bytes:87212,warning:"公称FL800、空の三方枠固定脚台・前桟/下棚なし。台上支持・下部差込機器・脚調整・荷重・衛生は未認証。"},
 {id:"native-062-mef-18e",revision:"1",manufacturer:"マルゼン",model:"MEF-18E",label:"マルゼン MEF-18E 電気フライヤー",min:[-225.0,0.0,-300.0],max:[225.0,910.0,300.0],sha:"a0bb6345fef409edc0927ca8e85554513ddfde7fcc0208f371b11d72205bb914",bytes:277548,warning:"空油槽・電源OFF・ヒータ下降時のみ、公称H800＋箱H110参考。油・通電・放熱/防火・電源・油缶着脱・脚調整未認証。"},
 {id:"native-108-61-427-35-1",revision:"1",manufacturer:"ストア・エキスプレス",model:"61-427-35-1",label:"ストア・エキスプレス 61-427-35-1 白木製試着室W1170",min:[-585.0,0.0,-450.0],max:[585.0,2100.0,450.0],sha:"5401a533925e66510a907a2b462e5c0fde1381563d24652fbe1e44434e4a2a5b",bytes:28640,warning:"空の開放試着室外形のみ。カーテン別売・天井板なし、直接日光設置不可。鏡反射・段差・電気・固定・脚調整・プライバシー未認証。"},
 {id:"native-207-rfcfc-1155na",revision:"1",manufacturer:"RFヤマカワ",model:"RFCFC-1155NA",label:"カフェステーションカウンター",min:[-550,0,-278],max:[550,1000,278],sha:"170ae0cfa85154c2dbb33aeb08c0dd660ccb842da74515cfe676ee3105ee435d",bytes:30432,warning:"客側幕板・浅棚FL800、空の固定姿勢。屋根/連結/天板棚入替・台上機器支持・脚調整・荷重・配線未認証。"},
 {id:"native-064-rft-120mncj",revision:"1",manufacturer:"ホシザキ",model:"RFT-120MNCJ",label:"ホシザキ RFT-120MNCJ 台下冷凍冷蔵庫",min:[-600.0,0.0,-313.0],max:[600.0,800.0,313.0],sha:"afbec4c514538d641f949c5ae8b0515df18d2bdee415e4de4882dcf5d923d803",bytes:85216,warning:"旧図面D38342の公称D600＋固定取手26mm、閉扉OFF静止のみ。現行図再読取得不可、脚調整・放熱/冷媒・開扉・電源・排水・台上荷重未認証。"},
 {id:"native-142-mrw-d7",revision:"1",manufacturer:"マルゼン",model:"MRW-D7",label:"マルゼン MRW-D7 ドラフト式水圧洗米機",min:[-200.0,0.0,-217.5],max:[200.0,1010.0,217.5],sha:"c965955d9097a3486572638630e720fa4df146fe033a36f5952a16cd2da370f7",bytes:305104,warning:"公称ザル受けFL660・管頂FL1010、空の固定脚/給排水未接続姿勢。ザル無し。洗米・圧力・給排水・衛生・脚調整・支持未認証。"},
 {id:"native-209-rfdbc-1040nb-db",revision:"1",manufacturer:"RFヤマカワ",model:"RFDBC-1040NB-DB",label:"ゴミ分別収納カウンター",min:[-500,0,-200],max:[500,1000,200],sha:"42dfe75748fadcb3342184ad290d93961c679b092eca306d7400daeb486c5b85",bytes:54252,warning:"2投入口と閉扉の空静止参考、ごみ箱2個は別途・未搭載。投入口/収容・開扉・台上支持・配線・脚調整・衛生未認証。"},
 {id:"native-022-ss-n1c",revision:"1",manufacturer:"東芝テック",model:"SS-N1C",label:"東芝テック SS-N1C キャッシュレスセルフレジ",min:[-517.5,0.0,-345.0],max:[517.5,2137.0,345.0],sha:"7e4a5ff08dd772cf83db0a8b9cdaaf88eddce778f041447915d93de2d2cc3aca",bytes:62592,warning:"カゴ台/プリンタ/灯含むキャッシュレス専用、閉カバー・電源OFF静止のみ。台座は参考形状、実固定/支持・配線通信・会計・操作余裕未認証。"},
 {id:"native-025-ss-n1g",revision:"1",manufacturer:"東芝テック",model:"SS-N1G",label:"東芝テック SS-N1G 現金対応セルフレジ",min:[-649.0,0.0,-396.0],max:[649.0,2137.0,396.0],sha:"ee7e5b9bc27be0b08736d369227dbec0b20f2b963ce6b4ebe0d474cd78886fd2",bytes:80780,warning:"カゴ台/硬貨出金口突起/灯込み、現金対応の閉カバー・OFF静止のみ。D690本体別。固定/支持・電源通信・会計補充・操作余裕未認証。"},
 {id:"native-211-ds-194-445-0",revision:"1",manufacturer:"テラモト",model:"DS-194-445-0",label:"エコ分別カラーペールW45本体",min:[-144,0,-212.5],max:[144,520,212.5],sha:"e0664f927b454d6dbbd1491b7cf52bef3a23accc7334be390729665309ac5de0",bytes:26424,warning:"本体のみW288/D425/H520・蓋/袋なし空状態。セットH686別。キャビネット内自動嵌め込み/容量実測・袋保持・回収/衛生未認証。"},
 {id:"native-034-jwe-580uc",revision:"1",manufacturer:"ホシザキ",model:"JWE-580UC",label:"ホシザキ JWE-580UC ドア型食洗機",min:[-320.0,0.0,-327.5],max:[320.0,1432.0,327.5],sha:"c996fa39e6913ae21d080859fd6bb94440cc7284044045becd1b3ac9c4346118",bytes:211224,warning:"公称H1432、脚調整1422–1462mm。高さ計画のみ上限1462mmを検査、GLB原寸不変。空・閉フードOFF。開閉軌跡/熱・給排水/電源・支持未認証。",planningMaxHeightMm:1462},
 {id:"native-088-qxf-005sclt",revision:"1",manufacturer:"フクシマガリレイ",model:"QXF-005SCLT",label:"フクシマガリレイ QXF-005SCLT 小型ブラストチラー",min:[-375.0,0.0,-330.0],max:[375.0,850.0,330.0],sha:"b516f049c2c68696f0c03c4adc92d8703b28d4b3db6c5bcb63dc53dbe697ebd0",bytes:209692,warning:"公称D600＋取手60、脚66mm基準H850・上限脚80→計画H864。空・閉扉OFF。扉95°/作業・放熱/電源・排水・上載せ支持禁止、未認証。",planningMaxHeightMm:864},
 {id:"native-213-rfrct-1575oa",revision:"1",manufacturer:"RFヤマカワ",model:"RFRCT-1575OA",label:"リスタ2本脚カフェテーブル",min:[-750,0,-375],max:[750,720,375],sha:"097f05047920f7229b80eca21897ae85f53bb1bbf4ec5c73d4c7d52d713a05c4",bytes:66808,warning:"空の丸角天板R50・固定2本脚、+Zは対称長辺の説明向き。着席人数/椅子引き・荷重・転倒・台上機器支持は未認証。"},
 {id:"native-145-61-813-48-1",revision:"1",manufacturer:"ストア・エキスプレス",model:"61-813-48-1",label:"ストア・エキスプレス 61-813-48-1 カート収納庫D1200",min:[-360.0,0.0,-600.0],max:[360.0,570.0,600.0],sha:"08a5a7a61a982ea062e48ab5809d0dd42603bee5de1334d2c418840895c5fd13",bytes:96272,warning:"空の本体全外接矩形のみ。入口+Z/後止め−Z、内部W620参考、カート挿入・連結・通路使用・転倒/床固定・荷重は未認証。"},
 {id:"native-215-rfc-fobk",revision:"1",manufacturer:"RFヤマカワ",model:"RFC-FOBK",label:"フォリオループ脚チェア 黒",min:[-267.5,0,-280],max:[267.5,750,280],sha:"b366409160b31df05ff43143e921df74dca27c2a21caae56c7ab35304565a0c0",bytes:36916,warning:"単体・空の固定ループ脚、座高450mm。積重ね・着席/引き出し余裕・荷重・転倒・防炎は未認証。"},
 {id:"native-217-rfrct-h7560wh", revision:"1", manufacturer:"RFヤマカワ", model:"RFRCT-H7560WH", label:"リスタ カフェハイテーブル", min:[-375,0,-300], max:[375,1000,300], sha:"bfc2d63e53f774e66e43ce5cc15d6b4e9a81c77daea7086558df60a72d500f61", bytes:17156, warning:"空の固定1本脚・角ベース単体のみ。対称長辺+Zを参照向きとする。着席/ハイチェア組合せ、台上支持・荷重・転倒・据付は未認証。"},
 {id:"native-220-rf21508e-l8258", revision:"1", manufacturer:"RFヤマカワ", model:"RF21508E-L8258", label:"Dハイチェア ベージュ銀脚", min:[-210,0,-215], max:[210,830,215], sha:"c735ed38a69807d1d605f9f8213b0186542934ba1af967fe847b2fc1a4f1b730", bytes:89348, warning:"空の固定脚単体のみ、座高730mm・前/後足掛け275/240mm参考。着席/引き出し余裕・高卓組合せ・荷重・転倒・実据付は未認証。"},
 {id:"native-222-rftrc-11wh", revision:"1", manufacturer:"RFヤマカワ", model:"RFTRC-11WH", label:"テンポ W1100 レジカウンター", min:[-550,0,-309], max:[550,1000,309], sha:"659d28be20768a820805ba93d38c2811b59ac81edb96bf0056d619b93a0a064e", bytes:47684, warning:"空・閉引出・内向き小天板の単体のみ。客側+Z/スタッフ側−Z、本体D500/荷物台込D618。脚調整幅・連結/開引出・機器支持・配線・操作余裕・荷重/据付未認証。"},
 {id:"native-223-rftrc-60oa", revision:"1", manufacturer:"RFヤマカワ", model:"RFTRC-60OA", label:"テンポ W600 レジカウンター", min:[-300,0,-309], max:[300,1000,309], sha:"354f47b622b93adeab4bf987ddc3c3d8a9d52eea0a40c16e2c36fa8898772e27", bytes:39280, warning:"空・閉引出・内向き小天板のW600単体のみ。客側+Z/スタッフ側−Z、本体D500/荷物台込D618。脚調整幅・連結/開引出・機器支持・配線・操作余裕・荷重/据付未認証。"},
 {id:"native-226-00000018270", revision:"1", manufacturer:"KANTEC", model:"00000018270", label:"袋スタンド H1100", min:[-217,0,-150], max:[217,1100,150], sha:"7ae78a18405219da8b6ca61054010a1125ed64c8310300a5db6b92b682312f5a", bytes:35064, warning:"H1100・空の2段4クリップ静止単体のみ。客側+Z、固定平板ベース参考。袋/POP/トレー別、クリップ移動・保持・取り出し余裕・転倒/固定・荷重未認証。"},
 {id:"native-227-megm-5ftb", revision:"1", manufacturer:"マルゼン", model:"MEGM-5FTB", label:"MEGM専用架台", min:[-270,0,-287.5], max:[270,515,287.5], sha:"4cf98365b6c8acc975ca37946c4a200da2cccf8f6a6d7ea7a1aa0ee99421e217", bytes:93712, warning:"空の専用架台・標準固定4脚のみ。天板FL500/ストッパー込H515、ロング脚+50別。機器自動支持/積載・ストッパー内部/接合・耐震/固定・荷重・据付未認証。"},
 {id:"native-233-rfkd-9060whh", revision:"1", manufacturer:"アール・エフ・ヤマカワ", model:"RFKD-9060WHH", label:"記載台 ハイ ホワイト", min:[-450,0,-300], max:[450,1330,300], sha:"91b2d79723cc334694d0c59a8e5150942fc9b3233321b811e5a496e94fbf8a4f", bytes:56856, warning:"空・固定アジャスター脚のハイ記載台単体のみ、記載側+Z/背−Z、天板FL950・下棚FL750。脚調整幅・台上支持・記載/利用余裕・荷重・転倒/据付未認証。"},
 {id:"native-237-rfkd-9060whl", revision:"1", manufacturer:"アール・エフ・ヤマカワ", model:"RFKD-9060WHL", label:"記載台 ロー ホワイト", min:[-450,0,-300], max:[450,1130,300], sha:"9301cc9695066ed239b2edd40efd5173c1c5af7e3dcb356b510b424448f850be", bytes:56892, warning:"空・固定調整脚のロー記載台単体のみ、記載側+Z/背−Z。天板FL750/下棚なし/下部開口幅864×高732×奥行450参考。車いす適合/記載余裕・支持/荷重・脚調整幅・転倒/据付未認証。"},
 {id:"native-239-61-115-3-2", revision:"1", manufacturer:"ストア・エキスプレス", model:"61-115-3-2", label:"木製ボックススタンド4段", min:[-300,0,-200], max:[300,1615,200], sha:"08bb9de580f5a6e442fe4041f54381feb8ec5a6f13d11c2941a6b1c860ad6c62", bytes:57812, warning:"空・静止木製4段単体のみ、低い前板+Z／高い後板−Z、下台座非収納。箱内570×370・前70/後153mm、棚高/結合は推定。載荷・支持・転倒/固定・施工未認証。"},
 {id:"native-249-rfsgd-1275", revision:"1", manufacturer:"アール・エフ・ヤマカワ", model:"RFSGD-1275", label:"乾式作業台 W1200", min:[-600,0,-375], max:[600,740,375], sha:"866a6bd829a4a01635cd6f2e3424ee06b55ebab2b539a6925d3ad74a84959b91", bytes:44056, warning:"空・乾式作業台単体、固定4調整脚の公称姿勢FL740。長辺対称の説明前方+Z、別売下棚なし。調整幅・機器支持/載荷・熱/湿潤作業・作業余裕・組立/据付未認証。"},
 {id:"native-251-rfgst-1212nabk", revision:"1", manufacturer:"アール・エフ・ヤマカワ", model:"RFGST-1212NABK", label:"収納付テーブル ナチュラル×ブラック", min:[-600,0,-600], max:[600,720,600], sha:"e0b90731d12281c3d866d4bd1efe593ee5a324ee30813c79804f9d0fd64e5b33", bytes:53624, warning:"空・収納付き基本単体の閉扉静止姿勢。公称FL720、前後扉の+Zは説明方向。配線蓋・中央収納参考、コンセントなし。扉開閉/収納・増連・機器支持/載荷・脚調整幅・配線・据付未認証。"},
 {id:"native-259-rsh-180nl", revision:"1", manufacturer:"三洋スーパースタンド", model:"RSH-180NL", label:"H型対面サッカー台", min:[-900,0,-300], max:[900,700,300], sha:"b56a58a27fb8af64df4ac8ac6ecefd177b6ef3cbae4c9c359d2b008e450d4d1f", bytes:39948, warning:"空・H型対面台単体の静止参考、基部1760×410mm、+Zは対称長辺の説明方向。別売ゴミ箱/椅子なし、板厚/脚形状推定。対面利用・人体/通路・機器支持/荷重・脚調整・据付未認証。"},
 {id:"native-261-rsh-150nl", revision:"1", manufacturer:"三洋スーパースタンド", model:"RSH-150NL", label:"H型対面サッカー台 W1500", min:[-750,0,-300], max:[750,700,300], sha:"87d7b3459d6a3f74914fdff8b796831a94cd47c545e5108bbd9cb26d1ffbcf91", bytes:39508, warning:"空・H型対面台単体の静止参考、W1500基部1460×410mm、+Zは対称長辺の説明方向。別売ゴミ箱/椅子なし、板厚/脚形状推定。対面利用・人体/通路・機器支持/荷重・脚調整・据付未認証。"},
 {"id":"native-275-aichi-bak-b90","revision":"1","manufacturer":"愛知ディスプレイ","model":"BAK-B90","label":"バックカウンター","min":[-450,0,-225],"max":[450,1000,225],"sha":"865443b1b14edef460eca0533ad18b883fd34e07fd08f43ac918602235d40870","bytes":44772,"warning":"公称900×450×1000、空・閉引戸の固定静止参考。+Z作業・引戸側、FL700作業天板/上棚D250は歴史資料・参考形状。アジャスター調整後最大高、耐荷重、引戸動作、用途・作業余裕、取付・衛生・価格未確認。台上支持・自動普通配置不可。"},
 {"id":"native-298-maruzen-bw044n","revision":"1","manufacturer":"マルゼン","model":"BW-044N","label":"小型業務用作業台","min":[-225,0,-225],"max":[225,800,225],"sha":"e02a79039ac75c7a976e251a09f9c8a30b2e539654ddf0c09458a96ddda504c5","bytes":56892,"warning":"公称450×450×800、空・静止・BGなしの原寸参考。+Zは正面R5・前脚D30側、下棚FL200。脚アジャスター調整幅/最大高未確認、現モデルは公称姿勢のみ。耐荷重・機器支持・熱・衛生・清掃・据付・価格未認証。台上支持・自動普通配置不可。"},
 {id:"native-legacy-hoshizaki-jwe-400tuc",revision:"1",manufacturer:"ホシザキ",model:"JWE-400TUC",label:"小型アンダーカウンター食器洗浄機",min:[-300,0,-300],max:[300,800,300],sha:"6f879338d6cb64a7c34ed696c1abe8caa5260fe32d5df75576f8f49738c78214",bytes:105980,warning:"公称600×600×800、閉OFFの固定静止参考。脚50〜70mm・調整後上限820mmを高さ計画にのみ使用。扉開前方391mm・開口540×370mmは別途、給排水・電源・ラック適合・支持/据付・衛生・価格未認証。台上支持・実運用不可。",planningMaxHeightMm:820},
]);
const same=(a:AxisTuple,b:AxisTuple)=>a.every((v,i)=>v===b[i]);
export const NATIVE_FLOOR_REFERENCE_WARNING='寸法計画用の静止床置参考。実据付・固定・耐荷重・転倒・作業・価格は未認証。';
/** Exact source-qualified maximum adjusted height is only a conservative geometry screening value.
 * It never changes authored nominal dimensions, its model transform, or the source asset identity. */
export const nativeFloorPlanningHeight=(f:Fixture)=>{
 if(f.assetPresetId==='native-132-bhd-126n')return Math.max(f.height??0,.83);
 const p=pins.find(q=>q.id===f.assetPresetId);
 if(p?.planningMaxHeightMm===undefined)return f.height;
 // Candidate and move commit independently require the exact immutable Near SHA/type/asset identity.
 if(f.manufacturer!==p.manufacturer||f.model!==p.model||f.height!==p.max[1]/1000||f.width!==(p.max[0]-p.min[0])/1000||f.depth!==(p.max[2]-p.min[2])/1000)return Infinity;
 return Math.max(f.height,p.planningMaxHeightMm/1000);
};
export const nativeFloorExtraWarning=(id:unknown)=>pins.find(p=>p.id===id)?.warning;
export const isNativeFloorReferenceId=(id:unknown)=>typeof id==='string'&&pins.some(p=>p.id===id);
export function resolveNativeFloorQualification(entry:CatalogEntry):CatalogEntry|null{
 const p=pins.find(q=>q.id===entry.id);
 if(!p||entry.frontAxis==='negative-z'||entry.revision!==p.revision||entry.manufacturer!==p.manufacturer||entry.model!==p.model||entry.label!==p.label||entry.physicalMode!=='floor'||!same(entry.modeledMinMm,p.min)||!same(entry.modeledMaxMm,p.max)||entry.lods.near.sha256!==p.sha||entry.lods.near.bytes!==p.bytes)return null;
 // Canonical authored +Z model-facing side; BKA is symmetric two-sided,
 // this selects a plan datum only, not a manufacturer's unique front.
 const out={...entry,admission:'floor-static-reference' as const,floorDatum:'center-xz-base-y0' as const,frontAxis:'positive-z' as const,warning:NATIVE_FLOOR_REFERENCE_WARNING+(p.warning??'')};
 return floorNativeEnvelope(out)?out:null;
}
export function nativeFloorAssetMetadata(entry:CatalogEntry):AssetModel|null{
 const e=resolveNativeFloorQualification(entry);if(!e)return null;
 // Deterministic, immutable IDB key; no per-instance blob copies or arbitrary overwrites.
 const id='native-floor-v1:'+e.id+':'+e.revision+':'+e.lods.near.sha256;
 return {id,name:e.label+'（床置参考）',mimeType:'model/gltf-binary',storageKey:id,byteLength:e.lods.near.bytes,updatedAt:'2027-01-02T00:00:00.000Z'};
}
export function sameNativeFloorAsset(a:AssetModel,b:AssetModel):boolean{
 return a.id===b.id&&a.storageKey===b.storageKey&&a.byteLength===b.byteLength&&a.mimeType===b.mimeType&&a.updatedAt===b.updatedAt&&a.name===b.name;
}
export function nativeFloorFixtureIdentity(entry:CatalogEntry,f:Fixture,type:FixtureTypeDefinition,asset:AssetModel):boolean{
 const e=resolveNativeFloorQualification(entry),a=nativeFloorAssetMetadata(entry);if(!e||!a)return false;const dims=floorNativeEnvelope(e);if(!dims)return false;
 return f.assetPresetId===e.id&&f.manufacturer===e.manufacturer&&f.model===e.model&&f.kind==='custom'&&f.shapeKey===undefined&&f.placementMode==='floor'&&f.supportFixtureId===undefined&&f.phase!=='demolish'&&f.width===dims.width&&f.depth===dims.depth&&f.height===dims.height&&Number.isFinite(f.x)&&Number.isFinite(f.y)&&Number.isInteger(f.rotation)&&f.rotation>=0&&f.rotation<360&&f.unitCostYen===undefined&&f.fixtureTypeId===type.id&&type.manufacturer===f.manufacturer&&type.model===f.model&&type.width===f.width&&type.depth===f.depth&&type.height===f.height&&type.unitCostYen===undefined&&type.assetModelId===asset.id&&sameNativeFloorAsset(a,asset);
}
/** Main local plan forward is negative Y / world -Z. Source +Z requires half-turn,
 * never recenter or scale manufacturer envelope to a mismatched design box. */
export function nativeFloorFrontAlignmentRadians(entry:CatalogEntry):number|null{
 const e=resolveNativeFloorQualification(entry);return e?.frontAxis==='positive-z'?Math.PI:null;
}

/** Lightweight exact persisted identity pins. Never import the entire catalog into storage workers. */
function persistedEntry(p:QualifiedPin):CatalogEntry{
 return {id:p.id,revision:p.revision,manufacturer:p.manufacturer,model:p.model,label:p.label,physicalMode:'floor',admission:'reference-only',modeledMinMm:p.min,modeledMaxMm:p.max,frontAxis:'unknown',lods:{near:{sha256:p.sha,bytes:p.bytes}},warning:NATIVE_FLOOR_REFERENCE_WARNING};
}
const reserved=(v:unknown)=>typeof v==='string'&&v.startsWith('native-floor-v1:');
const objects=(v:unknown)=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)) as Record<string,unknown>[]:[];
/** Check unsanitized native rows before ordinary coercion, which could turn malformed identity/angles into plausible data.
 * Ordinary non-native rows retain the historical parser path. */
export function hasPersistedNativeFloorRows(fixtures:unknown,types:unknown,assets:unknown):boolean{
 return objects(fixtures).some(f=>isNativeFloorReferenceId(f.assetPresetId))||objects(types).some(t=>reserved(t.assetModelId))||objects(assets).some(a=>reserved(a.id)||reserved(a.storageKey));
}
export function containsNativeFloorStorageToken(raw:string):boolean{
 return raw.includes('native-floor-v1:')||pins.some(p=>raw.includes(p.id));
}
export function validatePersistedNativeFloorRows(fixtures:unknown,types:unknown,assets:unknown,levels:unknown):boolean{
 const fs=objects(fixtures),ts=objects(types),as=objects(assets),ls=objects(levels);
 if(!fs.some(f=>isNativeFloorReferenceId(f.assetPresetId))&&!ts.some(t=>reserved(t.assetModelId))&&!as.some(a=>reserved(a.id)||reserved(a.storageKey)))return true;
 const byKey=new Map(pins.map(p=>{const e=persistedEntry(p),m=nativeFloorAssetMetadata(e)!;return [m.id,{e,m}] as const}));
 for(const a of as.filter(a=>reserved(a.id)||reserved(a.storageKey))){
  const match=byKey.get(a.id as string);if(!match||!sameNativeFloorAsset(a as unknown as AssetModel,match.m)||as.filter(x=>x.id===a.id||x.storageKey===a.storageKey).length!==1)return false;
 }
 for(const t of ts.filter(t=>reserved(t.assetModelId))){
  const match=byKey.get(t.assetModelId as string),dims=match&&floorNativeEnvelope(resolveNativeFloorQualification(match.e)!);
  if(!match||!dims||typeof t.id!=='string'||!t.id.startsWith('type_')||t.manufacturer!==match.e.manufacturer||t.model!==match.e.model||t.width!==dims.width||t.depth!==dims.depth||t.height!==dims.height||t.unitCostYen!==undefined||as.filter(a=>a.id===t.assetModelId).length!==1)return false;
 }
 for(const f of fs){
  const t=ts.find(t=>t.id===f.fixtureTypeId);
  if(!isNativeFloorReferenceId(f.assetPresetId)&&!reserved(t?.assetModelId))continue;
  const p=pins.find(p=>p.id===f.assetPresetId),a=as.find(a=>a.id===t?.assetModelId);
  if(!p||!t||!a||typeof f.id!=='string'||!f.id||f.fixtureTypeId!=='type_'+f.id||typeof f.levelId!=='string'||!f.levelId||ls.filter(l=>l.id===f.levelId).length!==1||typeof f.locked!=='boolean'||!['new','existing'].includes(f.phase as string)||typeof f.x!=='number'||typeof f.y!=='number'||Math.abs(f.x)>500||Math.abs(f.y)>500||fs.filter(x=>x.id===f.id).length!==1||ts.filter(x=>x.id===t.id).length!==1||fs.some(x=>x.supportFixtureId===f.id))return false;
  if(!nativeFloorFixtureIdentity(persistedEntry(p),f as unknown as Fixture,t as unknown as FixtureTypeDefinition,a as unknown as AssetModel))return false;
 }
 return true;
}
