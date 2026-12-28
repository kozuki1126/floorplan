# W5代表フレーム48　厳格な視覚検証（事前方針）
対象は麦ノ庭の実W5 package、job be74d646…、frame48 identity8e4f46e0…、t2秒の静止sales shot。source probe c6a68f90…/configuration ff62cd64…、1280×720/96spp seed17、旧15灯。現時点はsource probe実PASSだけ、描画なし。フレーム数144は台帳上の予定枠で動画や実歩行ではない。以下は新しい視覚screenであり規格認証でなく、旧HOLDは保持する。

|区分|先に固定する判定|未達時|
|---|---|---|
|出自・技術|fresh permit/guard、old actual probe再現、actual GLB SHA c8c44ef8…、source graph81ebc4ea…/102162tri、actual camera/設定一致、全921600 owner mask bytes exact、独立PNG構造監査。無加工のraw PNGとlog/receipt/mask保存。|停止・別原因記録、画質を勝手に下げない|
|視点/構図|実B/C棚各≥1600px・cash≥1600、eye≥.23m、near5/.35m全clear（既存gate）。実probe39020/16223/22742、製造窓27776。1440等の画面でなく原寸720pおよび全画面縮小の両方で、人が棚2台/会計/見学窓の位置と材質を識別でき、歪み/切断/異様な巨大空床がないか独立レビュー。窓一部切れは現actualに明示し全見学視界と称さない。|source gateとvisualを別々にHOLD。カメラを勝手に変更しない|
|ノイズ|原寸で天井・広い壁面・床・棚影・ガラス/明部の粒状、firefly、暗部斑点を点検。既存owner mask ceiling164215、partition141527/匿名建築505104（匿名には床/壁等が混在、単一材料とみなさない）。各ownerの中央値、暗<20、全RGB≥250のfraction、3×3 high-pass等は診断記録のみ。旧640×36032sppと解像度/サンプルが異なるため単一画像からノイズ量の改善/収束を認定しない、同解像度/同source/同条件別seedが必要。|原寸でgrainが面材/形状/光を覆えばwhole HOLD、no denoise。比較は別実験|
|物性・光学|NKB木質/面・角、白レジ表面、concrete床、白壁、天井、ガラス色/映り込みを識別可能か。均一な平面色、硬い反射/浮き、不自然な強調、照明方向の矛盾を質的 fail 指摘。ネイティブ照明OFF＋CG15灯、real photometry/lux/電気・構造を主張しない。窓越し視認や透明材の物理的検証はprimary ownersと別。|材質/照明の問題とgrainを分離、局所PASSを全体へ外挿しない|
|商品・業態|現在W5 rawはBREAD propsを含まない、視覚上の空棚を真正なsource欠落として明記し、架空商品を実在SKUと表示しない。製造窓・レジ、来客導線、パン店として伝わるか。旧staff空隙はオーブン未配置要件、仮モデルで埋めない。|空棚のままでは業態/演出品質HOLD、商品/設備は別source variant|
|全体/配布|視点/視認、形状/材質、光/ノイズ、業態、設計出自を各PASS/HOLD/未判定で記録。ひとつでもHOLDならwhole HOLD。映像は全フレームまたは明示的編集hold設計・別動画検証/承認まで未完成。|renderer/quality/ledger/frame count/video admissionなし|

## 実画像根拠の辛口レビュー
- 現source同じ旧RIMG 640/32 A0 f12946aa…：床面が広すぎ、木棚2台は薄い枠/空、白い会計が無特徴、壁と窓の切れが単調。天井・床・壁・棚全部にgrain。
- 旧4-keyframe frame11 f6a629cb…：近づき棚が大きくなるが包装の判別が弱い、同様に空床・grain。frame12 ebfa71ee…：製造見学窓の色・反射が機器を覆う、直線rayは光学的視認を保証しない。frame18 311c597a…：メーカー機種寸法/姿勢を出せてもmixer/prooferと作業場が汎用箱状、未設置ovenの空白、暗い青灰壁。実画像を見て判断、旧source-only PASSを変更しない。
- BREAD1 V2 A0/B/A1 actual B a5890d05…：32手続きCG-only原創パン、28可視/972 direct pixels/230400=.422%、288 support rays、local optical5/5 & source11/11。見た目は小さな茶色の塊、上棚はほぼ空、whole HOLD、既存W5には未含。さらに1個のパンだけ微調整するより、建築空白と店舗アイデンティティを大きく改善する。

## 次の唯一の局所候補（別source CG-only）
MUGI SIGN-WALL1: 本来外装用の正本 signText「MUGI NO NIWA」及びpalette frame#24322f/panel#ddd8cc/accent#b9874eを、別の架空内装グラフィック提案として製造/売場間仕切の白壁面のみ再構成。正本外看板は維持、内装に既設とは称さない。物理看板/照明/固定部は追加しない。ワールド座標2Dマスクで非発光平面着色（単独material派生、shared source slot他面に伝播させない）、商用ブランドや外部写真なし。実native wall x0–9.6m/y5.3/thickness.14/H3m、窓境界x1.1–4.1、補充開口x7.25–8.65。候補x4.35–6.95/FL2.42–2.88、nominal sales-face y5.37。窓250mm/補充300mm/天井120mm余裕。現slot48実maskへ投影quad (175..446,111..199)、14,626中心pixel全て既存partition（一切窓/棚/cash/天井owner侵入なし）、1.587%全画面。これはnominal faceと既存ray mapの静的証明のみ。候補採用前に実Blender wall面exact orientation/world coord/材料枝/マスク、支持面、既存材・全fixture/開口/天井/source fingerprint、glyph配置と英字10字＋空白2字/輪郭の自己所有rayを事前固定。実顔位置が違えばHOLD、座標値を後から合わせない。

次の別A0/B/A1は実slot48 720p96spp同じsource/camera/rig/seed/AgX、Bは壁面material inkだけ。正本/GLB/寸法/費用/fixture/operations不変。A0/A1 decoded exact、候補マスク100%該当wall、source non-target material graph/geometry/owner exact、非対象3 subject mask median abs RGB≤1/mean≤3DN、glyph ink/backgroundの明暗差median≥20DN・全glyph読解、各独立glyph body mask変化≥20DN画素割合80%以上を事前定義。強い色/clip増加・窓や主動線を隠す・本物らしいサインに見えない場合は局所HOLD。間接光によるoutside変化は測定・記録し、画素全体不変と称さない。製品本体、商品・棚・配置不足、光学/ノイズ、外装/動画の問題は別。source-only probe未実行のため候補のactual品質は未判定。

## V2 monitor/permit restore
- /tmp/w5-slot48-memory-guard-v2-source をそのまま復元（guard.py b759504b55300fbe0f8ced0ba1a4cdb763e38e17; run.sh fcd08ab278fbeccaa0a407f7e87e39ac9bc27bb4; pins.txt795a5730950ab7e65fdb0bc48ec863653a49ef2e; PREREG-ja.md44c8a1ff177eb6088a815c15870dc7da63f9bb24; test_guard.py72c19bde0f9e3b463274135d6f291885e75cf327; test_exit_race.py652be67f09a8dfc93e93630e57205e71cd1348e0; actual_exit_witness.py f2342fa0c40806f9e833ba84a2487e274ff27f17）。V1 /tmp/w5-slot48-memory-guard-source のguard/test/log pinも既存まま。
- Root-only V2 run.sh witness、同じ開始available4194304KiB/tmp262144KiB。実0.35s固定 childのみ、別実証HOLD原本 tiny-child-witness-actual.log a59facd857b8501f0a2ec1a43c18349902564a69（3012460KiB、不起動）。先行22 tests実PASS。新witnessのstdoutはfresh logに保存。
- /tmp/w5-v4-slot48-probe-proof/probe-readback.py Git15211c92a890f61ee9e15c679fde277034f2c44d。別明示root grant後、python -B ... probe-readback.py permit > /tmp/w5-v4-slot48-private-permit.json、SHA固定（既存raw/probe/archived original byte readback）。V2 run.sh preflight再確認→ run.sh watch /tmp/w5-v4-slot48-private-permit.json <sha>。実render fresh /tmp/w5-v4-slot48-render-actual、monitor fresh /tmp/w5-v4-slot48-memory-guard-v2-actual、2GiB host reserve + 2GiB own aggregate soft limit, CPU1, .25s, 1200s. 既存実runner /tmp/w5-v4-slot48-benchmark-source/run.sh cd57bd0f3732df4241635177368b29a6959de8f0、actual.py5c7bfd52a6e3eaadc0cb860ca241d41f4827f846、audit.py74e77a0ea28f71aa76374c8b07252eb638dddb73。別実構造監査と上記visualの後のみ結果報告。No arbitrary command/permit generation/cgroup write.
