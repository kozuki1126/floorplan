# 商業施設テナント・ファサード設計への拡張ロードマップ（調査時点 2026-12-25）

## 目的・結論
独立店舗を維持しながら、ショッピングモール・駅ビル等の貸区画内装と共用通路側のテナント正面設計を同じ原寸モデルから作成する。既存ファサードを捨てず、建物の外皮と借区画の境界・前面を別概念にすることが最優先。貸主条件の未確認・法規・施工は「要確認」と表示する。JIS適合・建築法令適合・工事承認は本計画では認証しない。

## 調査済み実装（TRE統合時点、read-only）
- `src/types.ts:109,213,229,249,480,520,561,579`: Level FL/高さ/lock、壁の端点・厚さ・高さ・baseOffset・phase、壁hostの開口offset/W/H/sill/建具方向、Ceilingのポリゴン・FL・厚み、什器の床/壁/天井/載置、障害物のcolumn/shaft/equipment/blocked。ProjectFootprintV4は複数region、hole、階別override、永続ID、メートル座標。現状の外形を借区画と建物両方に流用すると誤認が起きる。
- `src/types.ts:273,298`: UtilityRequirement（power/water/drain/gas/exhaust/refrigerant/data）は什器タイプの必要仕様、Underlayは配置/スケール/ロック資料。実際の貸主引込位置・許容量・系統・承認者とは別。障害物は平面矩形で高さ/権限/出典なし、開口/天井/障害物に壁と同等のphaseは現状なし。
- `src/lib/facadeDesign.ts`: facadeSpec、安定edge/elevation ID、orientation/station、bay/方立、glazing、sign band、awning、腰壁、開口投影、検証issue。`facadeAssembly.ts:109,212` は開口を昇降mm座標へ、モジュール面から実開口を除き、庇の干渉を検査。`facadeMaterialProfiles.ts` 既存材プロファイル。
- `Sidebar.tsx:256` 外観・ファサードの意匠設定、`ViewPanel.tsx:257` 主edge選択・ベイ/方立/ガラス/庇・サインfit、`Editor2D.tsx:1358` assembly平面、`ThreePreview.tsx:9482,10233` facade shell切り・assemblyメッシュ/バッチ/安定ID。既存は道路側/外皮向けのため内部モール区画では全周外皮生成・屋外環境・庇の共用部突出を明示抑制する必要。
- `src/lib/planSvg.ts` 同一assemblyに基づく平面; `exporters.ts:641,711,873` DXF R12平面 FACADE/FACADE_BAY/FACADE_AWNINGとUTF8HEX境界lineage; `wallElevationSvg.ts` A3壁面展開の壁/開口/壁付け設備寸法; `wallElevationVectors.ts` native线/rect/ラベル分割; `exporters.ts:1953,1967,1973` 壁面SVG ZIP/PDF。**ファサードの平面出力と一般壁面展開は既にあるが、テナント正面の専用立面DXFと借区画の貸主制約一式は別追加が必要。**
- `fixtureAutoPlacement.ts:123–128` 外形内包/ゾーン内包/衝突の既存ガードを利用。貸主境界はゾーン（利用分類）や仮想壁（物理要素）ではないので既存自由配置の意味を変えない。

## 不足をモデルとして分離する
1. **敷地階/借区画**: optional project tenantContext（standalone default / commercialTenant explicit）、施設参照資料ID・階ID・区画ID、賃貸境界polygon（外皮Regionと別、平面原点既存m）、共用通路polygon/隣接区画は参照だけ。賃貸面積・内法利用面積・共用面積を混同しない。
2. **境界セグメント**: stable id、端点/向き、role（mall-front/service/party-wall/exterior/unknown）、参照権限（landlord/tenant/shared/unknown）、固定条件、資料出典・確認日。寸法指示は著者値/資料値/推定を区別。施工用壁とは独立し、実壁host一致時のみ連携。
3. **ベースビル制約**: fixed column/shaft/beam/ceiling/partition、設備引込位置 xyz、utility種別/契約許容量/単位/資料、最小必要条件との比較（不明は不明）。高さ制限（slab/suspended ceiling/beam/no-build box・floor elevation）、水平突出・看板帯の上限。初期値なしで勝手に制限値生成しない。
4. **現況と工事範囲**: base-building/tenant-owned、existing/new/demolish、read-only reference lockとユーザー編集lockは別、貸主構造は解除して消す操作を許さない。フェーズ図面/撤去/新設数量・見積は後段。
5. **店舗正面**: 明示 front segment id と向き、front datum・FL、開口host/station/W/H/sill、ガラス/入口/防火シャッター等は許可条件・固定範囲が分かる場合のみ入力。貸主前面制限内に sign/door swing/庇/什器、共用通路への侵入は検出・警告/新規配置拒否。避難・防火・防煙・耐荷重・施工は専門家確認。

## M1：テナント区画モード・参照境界（最小安全実装）
- standalone従来のJSON/2D/3D/出力指紋を維持。新規テナントテンプレ（矩形とL字の2例）、optional tenantContext with stable ID/level and polygon/closed segment IDs/roles/locked source references、既存v4外形幾何バリデータ再利用、狭義: 一階一借区画、隣接共用ポリゴンのみ。悪形状・自己交差・nonfinite・重複ID・非同階・越境は拒否して直前状態保持。旧ファイルは従来状態のまま。
- 2D：借区画外線、共用通路の薄灰ハッチ/貸主柱・シャフトの固定レイヤ、専用境界Inspectorに座標/距離/向き（mm, 0.1mm）・面積・資料/状態。不明資料を緑合格にしない。共用部は計画対象外。建物外皮を勝手に生成しない。reference-onlyのクリックは選択・情報確認のみ、編集権限と別。テナントモード明示切替は1 Undo。
- 既存の手動・ドラッグ・追加・コピー・自動配置・回転・nudge全経路を同じ判定器へ接続。入力済越境は読み込みを失敗にせず診断して修正可能（壊れた境界定義だけ拒否）、新規越境は拒否。この段階で賃貸面積値≠売場面積、共用は面積/積算対象外。
- 保存/出力：JSON往復、SVG共用背景/境界のdata ID、DXF TENANT_BOUNDARY / COMMON_REFERENCE / LANDLORD_FIXEDのASCIIレイヤ+XDATA安定ID/units、R12実寸1m、既存建築層に混ぜない。A3平面に境界の意味/未確認注記。

## M2：明示テナント正面・正面展開正本
- M1で確認した mall-front segment を選び、segment局所station (0→L) とFLを正本に拡張。入口は実開口を参照、共用通路側の見え方（方向反転）を明示。既存ファサード純関数/assemblyのbay/方立/sign band/ガラス/パネルを指定edge一面に再利用。通常外装用の全周展開/屋外背景/庇を無条件で使わない。庇・サイン・扉スイングは出幅制約がなければ未確認。壁厚・柱・開口・機器を重複生成しない。
- 立面編集UI：正面選択、0.1mm入力/ベイ寸法/ジョイント/サイン帯/開口寸法/材料、既存現況と新設切替、未確認ラベル。2D平面⇄3D正面視点⇄展開図の同一stable IDによる選択同期。描画上の寸法丸めと内部値を混同しない。
- A3 1:20/1:50の独立テナント正面SVG・PDF・DXFを同じstation/FLから作成、W/H/開口/サイン帯/総高/GL/FL/貸主参照線/部材数量。ベクタ文字と線、DXF水平stationと立面高さを1:1m (Y up), XDATA id/role/source、壁面展開とファサード専用出力を混同しない。SVG mm紙上縮尺、CAD変換後も元寸法復元可能。平面のFACADE layer/3D metadataも同一edge ID。共用部の通路幅・正面線越境診断は設計参考。

## M3〜M5（M1/M2のQA後）
- M3：貸主仕様台帳・柱梁/ダクト禁域・部分天井/設備引込 xyz・容量と必要量（不明状態含む）、既存新設撤去、参考クリアランス。点検アクセス・接続は未認証。
- M4：モール正面レンダーモード（共用部背景、正対と斜め、室内光、隣接テナントは参照形状のみ）、Blender実材/建具/什器、正面近景ファサード三LOD、設計/レンダリングの寸法同一性。
- M5：計画図/天井伏/設備引込表/正面展開/建具表/仕上表/工事区分/数量・予算・貸主確認事項を一式ZIP、版管理/原価出典/変更履歴。必要な規格を個別に合法参照し、適合判定を主張しない。

## QAと採用条件（M1/M2）
- 既存standalone正対/斜め/2D/GLB/DXF/JSONの回帰、施設テンプレ2件・不整形/回転37.125°・全幅7000.5mm・サイン高550.5mmなどを含むクロス出力原寸。辺を逆向きにしても同じ物理位置・正面表示が合う。共用側に1mm食い出し、穴/固定柱、開口out-of-edge、duplicate ID/foreign level、不明FL、未設定制約、閉じないポリゴンを対照テスト。
- 実画面1440/1280/390/320、編集⇄閲覧、fit/margins、拡大・pan、Undo/Redo/JSON再読込、ロック操作拒否。既存選択に影響なし、2D/3D/正面の選択ID一致と幾何差分、寸法ラベル精度。スクショは実画面、GPU条件明示。
- SVGのmm属性と寸法、紙A3 420×297、縮尺1:20/1:50物理校正、テキスト可読/重なり0、DXF R12独立監査・resave、station/FLを全点照合、許容誤差は出力形式の量子化以下・CAD監査≤0.5mmを目標。既存プラン座標系(X右/Y下)と立面(X右/Z上)を明記。
- 幾何合格と貸主/法規の確認は別。承認資料なし・メーカー/規格の未検証事項は explicit HOLD/要確認、実験UIを本番承認のように表示しない。

## 並列担当案
A=domain/validation/JSON/placement、B=2D/3D facade adapter/視覚QA、C=SVG/DXF/PDF正本/独立CAD監査。最初はM1 scopeを小さく保持し、既存実装の動作を壊す可能性がある修正は既存HR/TRE統合と分離。仕様/差分/実画面を別枝で保存、main/deploy未承認。
