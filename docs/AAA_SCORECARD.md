# AAA Scorecard

採点は実装担当とは別のAAA Criticが行う。最新画像がない項目は、コード改善があっても視覚点を確定しない。

| ラウンド | 2D | 3D | UI | 主な判定 |
|---|---:|---:|---:|---|
| Baseline | 4.0 | 2.8 | 5.0 | 高機能プロトタイプ。PBR、光、CAD表現、物理、多層がP0 |
| Round 1 | 5.3 | 4.4 | 5.0 | スマートガイド、平面記号、PBR基盤、衝突/影を改善。出力文字衝突と白飛びが残存 |
| Round 2 | 7.2（出力） | 6.2（静的暫定） | 7.4 | 2D旧P0解消。UI狭幅P0解消。3D最新画像がなく視覚合格保留 |
| Round 3 | 8.0（成果物） | HOLD | 7.8（静的暫定） | P0=0。Data 6.6 / Export 7.4 / Docs 5.5。意味的P1と3D/UI実画面証跡不足でAAA不合格 |
| Round 4 checkpoint | 9.5（成果物） | 3.4（実画面） | 8.8（静的） | 対象スコープP0=0。自動什器6業態100点、実ブラウザ100点。3D材質・光・造形と性能/多階P1でAAA HOLD |
| Round 5 checkpoint | 9.5 / 選択9.6 | 8.28（実画面） | HOLD | 2D巨大focus ringはP0/P1=0。性能・全館scope・垂直接続も解消。3Dは34→82.8、選択軸のみ8.5超で残るP1を継続 |
| Round 6 checkpoint | 9.4（実画面・施工図） | 8.28（前回証跡） | 9.4（mode） | 建具タグ本体の交差0、巨大選択枠なし、24外形でE01 gap合格。P0=0 / P1=1 / P2=3。派生外周建具の直接編集がP1 |
| Round 7 checkpoint | 9.7（幾何・施工） | HOLD（最新視覚なし） | 9.3（複雑形状workflow） | 単純多角形scopeのP0/P1=0、総合92/100。穴・複数棟・曲線・階別外形と5,000辺50msは次稿 |
| Round 8 checkpoint | 9.7（v4正本） | HOLD（最新視覚なし） | HOLD | 複数outer、hole、階別overrideを2D/3D/DXF/検証へ統合。自動gateは合格したが最新実画面がなくAAA HOLD |
| Round 9 checkpoint | 8.2（実画面・厳格再採点） | 5.8（HQ実画面） | 8.1（responsive） | 総合約6.8/10、P0=0。Fit・canvas focus・dialog・source-truth機能はPASS、HQ・切替性能・作成UI・成果物実体証跡がP1/HOLD |
| Round 13 checkpoint | 9.5（JIS/A3実成果物） | 8.9（再現性） / 7.2（render） | 9.0（設計UI） | 総合8.8、P0=0 / P1=1 / P2=3。3D白紙・busy・図面欠落は解消。strict-cold性能とAAA建築vizでHOLD |
| Round 14 implementation checkpoint | HOLD（Worker実受入待ち） | HOLD（現行SHAの視覚・性能待ち） | HOLD（修正後390px待ち） | source/unit既知P0/P1=0。73 files / 974 tests、lint、docs、buildは合格。fresh browser受入4セル未証明のため総合点を更新せずAAA HOLD |

## Round 2で解消したP0

- SVG下端の「間口」と「道路・入口側」の文字重なり
- 什器によるゾーン注記の判読不能
- 狭幅で左右パネルが同時に重なり、作業領域を隠す問題
- 3Dエラーがアプリ全体を白画面にする問題

## Round 3の合格条件

- SVG、PNG、PDF、DXF、ZIP図面に壁、開口、天井が含まれる
- 画面上の要素数と成果物上の要素数が対象階ごとに一致する
- 旧v3データの全要素が既定階へ移行し、欠落しない
- 2Dで階を切り替えると別階の要素を誤選択しない
- 3Dで各階が正しいFLへ積層される
- 別階の同一XY要素を干渉・載置・動線衝突として扱わない
- lint、全テスト、本番ビルド、hard reloadが合格する

## Round 3最終証跡

- 固定版: 2026-07-28 16:28 JST
- `npm run lint`: 合格
- `npm test`: 11ファイル / 50テスト合格、docs link 0 broken
- `npm run build`: 合格、gzip 721.03kB
- HTTP: `127.0.0.1:5175` で200
- 2D PNG SHA-256: `2CCB414A16551C0F732B5CB7E1ABDA8197A780FFF5F0F4DA9C36D5AA0738732D`
- 2D SVG SHA-256: `34E8FF90E108B59690883D1BEAE22001FBFED411F5B6C7E8D2EEAD16F676BF42`
- 単一HTML SHA-256: `55FDF18AC5F77218439392243E397FBEBE338A099C35876090203D6C54065383`
- 詳細: [`../evidence/round3/README.md`](../evidence/round3/README.md)

独立批評ではP0を0件と判定したが、上階動線、支持物理、階ロック、active/全館分析、DXF/ZIP/CSV、および最新3D/UI/性能証跡にP1またはHOLDが残った。Round 4で継続する。

## Round 4チェックポイント

- 固定版: 2026-07-28 21:35 JST
- `npm run lint`: 合格
- `npm test`: 21ファイル / 240テスト合格、docs link 17 index / 0 broken
- `npm run build`: 合格、2,023 modules、単一HTML 2,545.83kB / gzip 768.67kB
- HTTP: `127.0.0.1:5175` で200
- 2D PNG SHA-256: `364EA349ECCD6499DEEC9833B4387057C4A6B81AE728B65F903B01274F749380`
- 2D SVG SHA-256: `72A035D6CCAA4E8E6B35A5AD0C13C5462F3A15E0F97A313CAA0DC80BD98CE718`
- 単一HTML SHA-256: `0ADDA034067CF6BFC282D33D56BC67E2F3265E30F05CD94392D13BF95B9A1785`
- 自動什器既定6業態: 100/100、非info指摘0、動線到達100%、決定論的配置
- 実ブラウザ飲食店: ゾーン8、什器10、14席、検証100/100、JS error 0
- 3D実画像: 34/100。白飛び、PBR材質差、接地影、家具造形、空間密度がP1
- 詳細: [`../evidence/round4/README.md`](../evidence/round4/README.md)

対象スコープの既知P0は0。ただし大量什器検証のO(n²)負荷、障害物後の冷設外周干渉・レジ処理能力、多階垂直接続、3D視覚品質がP1のためAAA達成とは判定しない。

## Round 5チェックポイント

- 固定版: 2026-07-29 01:41 JST
- `npm run lint`: 合格
- `npm test`: 24ファイル / 288テスト合格、docs link 19 index / 0 broken
- `npm run build`: 合格、2,024 modules、単一HTML 2,631.33kB / gzip 793.67kB
- HTTP: `127.0.0.1:5175` で200
- 2D選択表示: 独立評価96/100、P0=0 / P1=0 / P2=2。選択2.4px、二層focus 5px+2.4px、最大外方2.5px、低倍率handle抑止
- strict performance: dense 500最大111.1ms、dense 1000=119.7ms、obstacle 100×1000=39.7ms
- 全館/active-level scopeと階段・EVの垂直接続を実装し、危険なFL変更をcommit前に拒否
- 3D draft 9: 厳格側Critic 82.8/100、P0=0 / P1=5 / P2=3。色/露出8.4、光/影8.1、PBR7.8、形状/細部8.4、構図/可読性8.4、選択8.6
- 別Art Directorは平均8.59で境界合格としたが、停止判定には低い方を採用。選択wash、建具/POS、low-angle暗域、cursor、固定データは解消
- 詳細: [`../evidence/round5/README.md`](../evidence/round5/README.md)

Round 5全体のAAA達成とは判定しない。3Dは原寸で読める脚単位接地影、材質channel/HDR反射差、IES的局所照明、家具・厨房の微細部品、端切れのないhero/closeup構図へ継続する。

## 継続中の視覚ゲート

draft 9の最新3D画像で次を再判定し、各軸8.5以上へ引き上げる必要がある。

- neutral key、暖色実照明、冷色ambientは成立。壁面を均一面光にしない局所pool/IESを追加
- 木、布、厨房金属、陶器、床のnormal/roughness/specular差を原寸画面で判読可能にする
- 椅子・ソファの各脚で3–5px読めるcontact core/penumbraと壁際AO
- 家具・厨房・建具の縫製、金物、継ぎ目、小部品をhero距離で判読可能にする
- 選択表現8.6を維持し、X/Z gizmoの重なりを解消
- 端切れのない材質接写/low-angle hero、夜、cutawayの追加証跡

証跡と停止条件は [`AAA_QUALITY_LOOP.md`](AAA_QUALITY_LOOP.md) を参照する。

## Round 6チェックポイント

- 固定版: 2026-07-29
- `npm run lint`: 合格
- `npm test`: 32ファイル / 393テスト合格、docs link 21 index / 0 broken
- `npm run build`: 合格、2,032 modules、単一HTML 2,720.54kB / gzip 820.65kB
- 独立2D/UI採点: 94/100、P0=0 / P1=1 / P2=3
- 飲食店19px/m・37px/m、スーパー19px/mで、D/P/E/Rタグ本体とタグ、室名、選択寸法、道路注記の交差面積は全組合せ0.00px²
- 6業態×矩形/L字/左右欠けの24組合せでE01、1.2m以上の主入口、外周実gapが合格。外周接触時のスーパーR01も合格
- 巨大選択枠は再発なし。編集／軽量と閲覧／高品質の識別・編集保護も合格
- P1: E01/R01が派生要素で、独立した永続建具として直接選択・編集できない
- P2: 一部のleaderが寸法・道路注記・別タグを横切る、低倍率でleaderが長い、閲覧寸法に画面上の明示的なmm表記がない

Round 6は施工図可読性のP0を解消したが、P1が1件残るためAAA達成とは判定しない。Round 7では複雑形状の共有境界トポロジーと併せて、外周Portalの永続モデル化へ進む。

## Round 7チェックポイント

- 固定版: 2026-07-29
- `npm run lint`: 合格
- `npm test`: 40ファイル / 547テスト合格、docs link 23 index / 0 broken
- `npm run build`: 合格、2,038 modules、単一HTML 2,779.60kB / gzip 839.83kB
- 独立採点: topology/architecture 97、complex workflow 93、総合92/100
- P0=0、今回の単純多角形実装範囲P1=0
- 矩形、L字、U字、左右欠け、台形、任意直線polygon、T字・部分共有辺をatomic boundaryへ統合
- 区画頂点drag／追加／削除、建物外形preset／数値頂点、自己交差・退化のcommit拒否
- 全6業態のshell-aware生成は外形外・正面積重複・極小閉室・通行可能開口欠落を許さず、成立不能時は既存設計を保持してfail-closed
- 水平・垂直・斜辺のE01/R01を2D・SVG・3Dへ物理分割し、DXFを含む建具幾何を共通化
- stableな自動壁上の手動窓・扉を保持し、重複、壁高超過、host消滅だけを同期conflictにする
- 全体P1: v4を要するhole／中庭、複数outer／複数棟、円弧・Bezier、階別外形は未実装。5,000辺は129–198msでp95 50ms未達
- P2: shell-aware packは標準最悪約0.52秒の同期処理。建物外形のcanvas drag、直交・平行・寸法拘束は未実装
- 最新UI/3Dの視覚証跡がないため視覚評価とAAA最終承認はHOLD。過去画像は最新採点に流用しない

## Round 8チェックポイント

- 固定版: 2026-08-07監査時のRound 8成果物
- `npm test`: 47ファイル / 610テスト合格、docs link 24 index / 0 broken
- `npm run lint`、`npm run build`: 合格
- 複数棟、中庭・吹抜け、階別setbackをv4 footprint正本へ統合
- 2Dはeven-odd compound path、3Dはslab＋hole押出、DXFは`SHELL`/`SHELL_VOID`、面積・区画外判定・自動壁開口も同じactive-level setを参照
- 5,000辺Worker warm main-thread dispatch中央値1.0ms、総遅延中央値115.8ms
- outer/hole新規作成UI、曲線外壁、複雑外周建具、hole避難、500空間連続編集は未達
- 最新3D/UI画像がなかったため、Round 7までの視覚点は継承せずHOLD

## Round 9チェックポイント

- 固定版: 2026-08-07 JST
- 独立Critic最終: geometry 7.4、2D 8.2、3D fast 6.2、3D HQ 5.8、material 5.6、lighting/contact 5.2、source truth 8.0、UI 7.3、responsive 8.1、performance 5.4、a11y 8.3、evidence 6.2、総合約6.8
- P0=0。Fast LODの黒潰れ、front cue逆向き、1280/1024レイアウト、2D Fitのfooter越境を解消
- 2D Fit独立再測定: 1280/880でtools上14.837px・status下14.945px、375で左右12.828/14.180px・上下22.862/23.094px。全幅7/7 extent、overflow 0、warn/error 0
- canvas a11y独立再測定: 1280/880/375で順次Tab停止1、30/30 entityは`tabIndex=-1`、N/Pと閲覧時矢印で`aria-activedescendant`を循環しfocusをcanvasへ保持
- responsive独立再測定: 1280×720 workspace 968×640、1024×720 workspace 1024×640。drawerのmodal/inert/focus/Escape復帰を確認
- 3D品質切替の最終再測定: click完了2,921ms、busy初回観測2,952ms、detailed ready 4,167msで、100ms/1秒/2秒gateは未達
- source truth: workはauthored-only、presentationは黄色badge付き非実体layer、work復帰で除去を実画面PASS。GLB/PNG実ファイルの独立解析はHOLD
- app dialog: 破壊的置換でmodal/inert、影響・Undo復旧、focus trap、Escape/Cancel、起点focus復帰、browser-native dialog 0を実画面PASS
- HQは認識可能だが、材質分離、微細normal、反射、脚単位接地影、局所照明、造形密度が5.2–5.8でP1
- Fitは12px公開基準を満たす一方、独立環境で安定まで約4.5秒を要したため収束時間はP2/performance backlog
- 詳細: [Round 9 実装・受入マトリクス](AAA_ROUND9_PLAN.md) / [`../evidence/round9/README.md`](../evidence/round9/README.md)

Round 9はP0を0件に保ち、設計正本・出力再現性・狭幅操作性を前進させた。ただし全軸8.5・総合9.0・P1=0の停止条件に達していないためAAA達成とは判定しない。

## Round 12チェックポイント

- 固定版: 2026-08-09 JST
- `npm run lint`: 合格
- `npm test`: 66 files / 911 tests合格
- `npm run build`: 合格、2,058 modules、単一HTML 3,338.83kB / gzip 1,001.20kB
- 全館検証82→100、動線到達71%→100%、階間避難・アクセシブル経路接続済み
- GLB同一入力2回のfull／semantic SHA一致、GLTFExporter warning 0、reachable mesh 275、不正整数mm/Ppm 0
- 390×844横溢れ0、1680×960左右split、fresh hard reload warning/error 0
- 独立Critic: 図面正規化9.2、検証9.3、ファサード8.7、多層階段・EV8.8、3D再現8.4、UI8.6、材質・照明7.2、物理・空間7.0、3D性能6.8、総合8.2/10
- 最終重大度: P0=0 / P1=1 / P2=3
- P1: Presentation cold Core 1,153.5ms／Enhanced 4,824.6ms。P2: camera framing、AAAレンダリング、階段・EV施工細部
- 詳細: [Round 12 現状報告と開発ロードマップ](AAA_ROUND12_STATUS_AND_ROADMAP.md)

Round 12は正規化、全館安全性、成果物再現性、レスポンシブを大きく改善したが、cold性能と写実・物理品質が停止条件に達していない。AAA達成とは判定しない。

## Round 13チェックポイント

- 固定版: 2026-08-10 JST
- `npm run lint`: 合格
- `npm test`: 71 files / 953 tests合格、docs link 36 indexes / 0 broken
- `npm run build`: 合格、2,060 modules、単一HTML 3,385.40kB / gzip 1,016.03kB
- 独立Critic訂正版: JIS出力9.5、3D再現性8.9、機能性・操作性9.3、設計UI9.0、レンダリング7.2、検証品質8.6、総合8.8/10
- P0=0 / P1=1 / P2=3
- 3Dは初回fast非空frame、candidate/live state分離、rollback同期再描画、bounded shader収束を実装。freshでfast/detailedともprogram監査PASS、最終`detailed-final`、`aria-busy=false`
- A3 PDFは420×297mm、1:100、mm寸法、施工表全文、階・profile別lineageとdeterministic IDを実成果物で確認。A4はNTSとして分離
- 設備検証5種を対象什器・階へ移動可能にし、level-onlyとtarget navigation、現在位置を分離
- P1: 正式3D性能gate未合格。1-cohort診断は契約上`INVALID`であり、同時にcold Core/Enhanced 7,738.5ms、最大Long Task 1,032msを観測
- P2: AAA材質・接地影・内外光分離、390px注記密度、34-zone同期SVG生成
- 詳細: [Round 13 安定チェックポイント](AAA_ROUND13_CHECKPOINT.md)

Round 13は機能・再現性・成果物の重大欠陥を解消した安定checkpointである。ただし性能契約と建築ビジュアライゼーションが停止条件を満たさないため、AAA達成とは判定しない。

## Round 14実装・受入チェックポイント

- 固定版: 2026-08-10 JST、単一`dist/index.html` 4,380,588 bytes、SHA-256 `8DB0D99136092D7FDEBA41944709BE0D70A32D151538F2C5C58F916F3F3FDB22`
- `npm run lint`: 合格
- `npm test`: 73 files / 974 tests合格、docs link 37 indexes / 0 broken
- `npm run build`: 合格、2,061 modules、追加chunk 0
- source/unitの既知P0=0 / P1=0。Physical材質保持、PBR site、390px注記LOD／44px target／2段header、inline Worker SVG／A3 pipelineを実装
- 34-zone fixtureはnative v4、34 unique zones、12,000×16,000mm。同期SVG正本、表、寸法、尺度、lineageを合格
- 現行SHAの3D視覚5軸、3 fresh性能cohort、修正後390×844、実Worker／実A3 raster PDFは未証明。P1相当の受入ブロッカー4件としてHOLD
- Round 14の新総合点は確定しない。Round 13の88/100を、実装だけを根拠に上方更新しない
- 詳細: [Round 14 実装・受入チェックポイント](AAA_ROUND14_CHECKPOINT.md)

Round 14は自動品質と実装契約を大きく前進させたが、fresh browser証拠がないセルを合格扱いしない。全セルPASS、全領域8.5以上、総合9.0以上、P0/P1=0までAAA達成とは判定しない。
