# Round 14 実装・受入チェックポイント

更新日: 2026-08-10  
判定: **AAA HOLD** — source/unitの既知P0=0・P1=0、P1相当の受入ブロッカー4件

## 結論

Round 14では、Round 13で残った3Dのcold build／shader負荷、建築ビジュアライゼーションの敷地・材質表現、390pxでの注記密度、34-zone出力時のmain-thread占有へ実装対策を行った。現行sourceは型検査、73 files / 974 tests、文書リンク37 indexes / 0 broken、本番単一HTML buildをすべて合格している。独立Criticも同じ結果とfixture契約を再確認し、source/unitで再現する既知P0/P1は0件と判定した。

ただし、AAA完成とは判定しない。現行build SHAのfresh実画面と正式性能測定を取得できず、3D視覚5軸、3 fresh cohort、390×844、34-zone実Worker／実A3 raster PDFの4セルが未証明だからである。改修済み、単体テスト済み、静的に妥当であることは、実ブラウザ受入の代替にしない。

## 現行固定版

| 項目 | 値 |
|---|---|
| 本番成果物 | `dist/index.html`、4,380,588 bytes、追加chunk 0 |
| SHA-256 | `8DB0D99136092D7FDEBA41944709BE0D70A32D151538F2C5C58F916F3F3FDB22` |
| `npm run lint` | PASS |
| `npm test` | 73 files / 974 tests PASS |
| 文書リンク | 37 indexes / 0 broken |
| `npm run build` | PASS、2,061 modules、単一HTML |
| 独立Critic | source/unitの既知P0=0・P1=0、最終受入はHOLD |

## 採点の扱い

現行SHAの視覚・性能・Worker実測が欠けるため、Round 14の総合点を新しく確定しない。最新の有効な独立総合点はRound 13の88/100であり、Round 14の実装量を理由に点を上乗せしない。

| 領域 | Round 14で証明済み | 現行SHAの最終判定 |
|---|---|---|
| JIS設計図面出力 | 既存A3実寸・尺度・lineage回帰、34-zone SVG正本契約 | 実Worker A3 raster PDFが未証明のためHOLD |
| 3D再現性 | candidate transaction、rollback、bounded program収束の回帰 | 3 fresh cohort未実施のためHOLD |
| 機能性・操作性 | 974回帰、検証ナビゲーション、Worker fail-closed契約 | 自動ゲートPASS |
| 設計モードUI | 390px注記LOD、入口強制表示、44px target、2段headerの回帰 | 修正後390×844実画面が未証明のためHOLD |
| レンダリング | Physical材質保持、shadow site、道路・アプローチ・植栽・人物を実装 | fresh 3 viewの5軸採点がないためHOLD |
| 検証品質 | lint、974 tests、docs、build、独立再実行PASS | ブラウザ受入4セルが未完了のためAAA判定HOLD |

## 完了した実装

### 1. 3D性能・再現性

- runtime PMREM遷移を、16px face／7 filter lobeの決定的なprefiltered CubeUV環境へ置換した。
- opaqueな`MeshPhysicalMaterial`をStandardへ潰さず、clearcoat、anisotropy、sheen、authored map、roughness、metalness、environment responseを保持した共通familyへ正規化した。
- shader代表をsource identityで束ね、renderer相当のobject keyへ簡約した。Golden代表数は24以下を回帰で拘束した。
- candidateのscene、level presentation、lighting、environmentをlive stateから分離し、初回fast非空frame、原子的detailed昇格、rollback再描画、busy終端を維持した。
- 開発診断ではenvironment resource buildが約1,005.6msから12.2ms、detailed buildが約1,648.6msから517.6msへ縮小した。ただしこれは現行SHAの正式3-cohort結果ではなく、合格証拠に使わない。

### 2. 建築ビジュアライゼーション

- authored Physical材質の層表現を保持し、helperを含む描画familyを揃えた。
- Presentation detailedへPBR shadow-receiving ground、road、sidewalk、curb、entrance approach、road markingを追加した。
- instanced bollard、planter／foliage、成人1.72mのscale cueを追加し、敷地文脈を暗色の無情報平面から構成要素のあるsiteへ変更した。
- これらはコードと回帰では確認済みだが、材質、接地影、局所照明、環境反射、敷地文脈を各8.5以上とする原寸画像は未取得である。

### 3. 390px設計UI

- 30px/m未満でannotation LODを切り替え、zone名を画面占有率18%予算と必須・選択優先度で制御した。
- ST／EVをcompact 2-lineへ移し、FACADE／道路注記を`FACADE · 8B · GL64%`、`▼ 道路側`、`12.0×16.0m`へ整理した。
- 必須入口はoverviewでも`入口`として強制表示し、全文source metadataを保持した。小入口のearly-returnを修正し、overview下限を32×28pxとした。
- 390px以下の操作targetを44px以上とし、headerを2段gridへ変更して編集／閲覧、履歴、snapshot、workspace、viewの導線を保持した。

### 4. 34-zone Worker出力

- `buildPlanSvg`を長寿命inline Workerへ移し、request correlation、structured-clone失敗、timeout、Worker再生成をfail-closedで扱う。
- A3設計図PDFは同じWorker内でSVG生成、`createImageBitmap`、OffscreenCanvas 2.4x raster、PNG、jsPDF assemblyまで実行する。
- `floorplan:export-performance`、`floorplan:plan-svg-performance`、`floorplan:drawing-pdf-performance`でbusy paint、worker build、raster、PDF、total、coordination、modeを観測可能にした。
- [`../evidence/round14/fixtures/round14-34-zone.floorplan.json`](../evidence/round14/fixtures/round14-34-zone.floorplan.json)はnative v4、34 unique zones、12,000×16,000mmで、SHA-256は`B796077186CCA606D0D5968A6F182A9ABBB0CA2370C0B877777193A28748D501`である。
- 同fixtureの同期SVG正本、34件の表、外形寸法、尺度、lineage、同入力byte一致は回帰で合格した。

## 受入ブロッカー

### A. 3D視覚5軸

現行SHAを1680×960、DPR 1、Presentation detailed、shadow ONでfresh起動し、同一fixtureのfront／oblique／cutawayを原寸保存する。材質識別、接地影、局所照明、環境反射、敷地文脈を各10点満点で独立採点し、**全軸8.5以上**を必須とする。

### B. 正式3D性能

同一build／document SHAでfresh processとunique profileを3 cohort用意し、cache、storage、Service Worker、GPU shader cacheを隔離する。presentation-cold、work-warm、presentation-warmの全9 sampleで次を同時に満たし、`invalid=false`、exactly-once、Long Tasks API supportedを確認する。

| 指標 | 閾値 |
|---|---:|
| feedback | ≤100ms |
| Core | ≤1,000ms |
| Enhanced | ≤2,000ms |
| 最大Long Task | ≤100ms |

欠測、1 cohort、observer不一致、build SHA不一致はPASSにしない。sandbox内で作成された[`../evidence/performance/round14-standardized-profile-1.json`](../evidence/performance/round14-standardized-profile-1.json)はCDP切断とLongTask未対応を含むため、アプリのPASS／FAILどちらにも採用しない。

### C. 390×844実画面

390×844、DPR 1でfull-buildingと1階、right drawer、footer、validationを確認する。室名、入口、EV、ST、FACADE、道路、外形寸法、検証導線についてclip 0、相互overlap 0、viewport外0、本文11px以上、操作target 44px以上、操作後focus保持を必須とする。

### D. 34-zone実Worker／実A3 PDF

fixtureをfresh importし、SVG図面とA3設計図PDFをそれぞれ最初のclickで出力する。busy paint≤100ms、総生成≤500ms、main-thread最大Long Task≤100msを満たし、SVG／PDFのzone数、外形寸法、尺度、project・level・profile・revision lineage、blob size、SHA-256を保存する。

`66f41a6642a23e129ddfcfeec94c893ffafe998193ce181f23aba852bbe56741`は1×1固定PNGを使ったjsPDF assembly／MediaBox／lineageのwrapper hashであり、34-zoneを実rasterしたA3 PDFの証拠ではない。

## 次の停止条件

- 上記A〜Dの全セルを同一build SHAのfresh証拠でPASSする。
- source/unit P0/P1=0を維持する。
- lint、全テスト、文書リンク、production build、hard reloadを再合格する。
- 独立Criticが全領域8.5以上、総合9.0以上、P0/P1=0を確認する。

Round 14は実装checkpointとして固定するが、実ブラウザ証拠が揃うまでAAA完成宣言は行わない。
