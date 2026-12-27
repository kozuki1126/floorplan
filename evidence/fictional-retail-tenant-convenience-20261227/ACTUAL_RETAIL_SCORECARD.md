# 架空小売2店舗 実画面・機能監査　1440×900
現行f8670119f6a3668be695e69186d0dd5fc892ed2f / source1163 b2e0c386… / build545384…。素材は本人のデザイン計画と実画面の比較。数値評価の演出、未採取画像、実施設・JIS/施工/営業法令・GPU認証・実物動作の判定をしない。静的AABB・native metadata原本の一致は既に34件確認したが実描画ではない。
## 結果の境界
|領域|ATELIER 8.4 / 2F架空商業テナント|LOCAL MART 10.8 / 架空独立店舗|
|---|---|---|
|実取込|13 fixture、27 editor entities、input diff updatedAtのみ|21 fixture、40 editor entities、input diff updatedAtのみ|
|設計2D|**PLAN_WORKFLOW_PASS 15/15**。X250→260mm、幅1200/奥行450/高さ2100mm。Undo/Redo、再読込通常6出力生バイト一致、A3 PDF419.99958×297.00008mm。|**HOLD 7 true/1 false**。X1650→1660mmその他幅1500/奥行600/高さ1850表示確認。保存値だけ1.6600000000000001（期待1.66）。以後Undo/Redo/再読込/出力比較未実施。|
|横スクロール/ブラウザ|1440/1440、uncaught 0（限定試験）|1440/1440、uncaught 0（限定試験）|
|3D|**HOLD**：最初の3Dスクリーンショット12秒timeout。軽量・GPU未認証、実寸プロキシ2件の画面確認のみ。新規確定フレームなし。|**HOLD**：2画角ともretained-previous-frame/failed、realFrame=false。fast native ready11、proxy budget skipped10、failed0 (21 metadata)。独立フレーム成立せず、全詳細描画/正面レビュー合格ではない。|
|景観/意匠|2Dのゾーン構成は明確、しかし3D現在通常外観画面は外周連続窓/庇・道路側表示、施設内参照とは違う。|2D常温棚/冷蔵/冷凍/レジ/搬入分離は明確。 retained frame内の単調な灰色箱/外周窓/正面不透明両扉、店舗の透明性・商品密度・夜間視認性は未評価。|
## 超辛口UI/業務レビューと優先順位
### P0 - 次の実装/検証を止める問題
1. 両店舗 fresh 3D gate。ATELIER timeoutはbrowser/SW GPU負荷等原因の確証なし。LOCAL MARTはfailed/retainedが確定。2画角でcanvas hash相違はあっても新scene lease未確定のため合格にしない。21中fast ready11/skip10は限定subset、sceneBuild wall2468ms/step budget passでも最終描画がfailed。visibleTriangleProfile facade29568/total visible約45k、rendered total48162/48174、外装比率が重い診断手掛かり。要因断定はせず、既存軽量→詳細のstate/compile/upload/cancelと実用camera、反復大量同型assetの差分キャッシュ/LODを分離して検証。実用の領域全体/目線/新フレームが通るまで3D外観採用不可。
2. LOCAL X direct naked mm保存値の微小IEEE表記差。raw baseline c4ffdf8f…/edited d03992ab…を独立比較、fixture[1] xのみ1.65→1.6600000000000001、その他JSON差0。実物0.1mmずれではないが厳格CAD/JSON roundtrip契約不一致。Inspector L1338→LengthInput resolve→units.parseLengthExpression末尾value*.001→corner patch L309→App applyFixturePatch spread。Node 1660*.001 !=1660/1000(=1.66)。候補は正規化された単一符号付き10進裸値mmのみ整数1000除算、一般式・明示単位・m-mode・全既存座標に変更なし。global roundingなし。別source-only candidate b6ed527f…をstrict tests後に再検証、旧HOLD preserve。
3. テナント通常ビューと施設内設計の違い。ATELIERの主入口W2400/左右ガラス/共用通路とe2 sharedは架空設計シナリオ。普通3D画面は既定外壁窓/庇、ordinary 2Dの前面に『道路・入口側』『FACADE・10BAY・GL68%』。登録済の概念レイアウト自体が描画されたとは証明なし。現App L831-834はtenantConceptIntent+viewMode=three+現context/layout identity/edgeを要す独立選択。新テナント特有の明示入口/現在階/source ready/HOLDを主表示に出し、普通外装参照との混同防止。次の実機は同一V2 unknown owner対照（owner-unconfirmed HOLD）とV2-concept sharedの明示正面辺選択→概念view ready/明示HOLD。common corridor/landlord未知・工事権利未確認、両側窓の生成なしを検証。ordinary standalone O(0)変更。普通3D画面を直ちにconcept実装バグと断定しない。
### P1 - AAA業務操作性/可読性
4. 2Dラベルと控えの優先順位。ATELIER試着ゾーンは『試着2室・鏡』だけ、売場は大きい白札が空間を占拠、LOCAL『POS・会計仮配置』はゾーン左外に張り出し、『搬入・バックヤード』も大きい。目的は設計時の視認、fixture寸法/警告を隠さず短い見出し、scale連動/小ゾーンは監査用詳細折り畳み、最小12px等事前可読性基準。現在geometry/labels実際表示は保持して個別UIテスト。図面縮尺・面積・設備ラベルの情報を削らない。
5. Inspectorは選択枠・実寸列・単位/座標基準と正確な値が実機で読める点を維持。上段『原寸モデルの登録参照条件一致』等長い証拠文と詳細、投影外形、単位/基準の説明で基本座標欄が下へ押される。ATELIER X250等とLOCAL X1650等を画面内に確実に出す compact default＋上部選択/実寸/警告の短い固定サマリ、必要説明は既存native disclosureへ。320/390/1440、keyboard/44px、全測量・警告・undo不変を条件。
6. 出力画面の業態サンプルselector両店とも既定『カフェ・コンパクト』が見え、現在文書の店舗仕様と別のロード選択であることが初心者には分かりにくい。現在文書タイトルと『別サンプルで置換』を分離、ロード警告・全履歴消失は保持。両店の下部計画検証スコア0、上部issue数5/4が実際表示。静的AABB0とは別の採点規則（validate raw penalty等）であり不具合と断定しないが、用途/対象位置/実資料unknown/優先修正/点数理由を明示し、件数と点数を理解可能にする。今回validation詳細タブの独立採取未実施。
### P1/P2 モデル・設計業務の不足（業態別）
- ATELIER：13実寸fixtureのうち衣服・ハンガー・防犯タグゲート/試着カーテン/小天板の実動作不足。試着前1000mm/スタッフ横連絡1100mm/中央2400mmは静的箱区間のみ、商品突出・扉・車椅子回転/客動作は未評価。貸主柱仮450mm、正面高さ・電気引渡しunknownは真正条件として残す。現単枚A3協議図容量HOLDも別ゲート。商品/素材/ライト・共用側視点のnative確認を行う。
- LOCAL：21 native metadataの実寸モデルは現在閉状態のみ参照。冷凍扉と補充・商品/棚連結/レジ台・温蔵/廃棄/清掃/従業員設備の不足。W1700×D650レジ台は仮場所で実品なし、POSと会計台を誤合算しない。冷蔵6台、両面棚6台、閉扉冷凍と島什器の冷媒/電源/熱・商品容量/搬入は認証なし。開扉軌跡とスタッフ動線の干渉、仮モデルと実品の機能対応を別検証。
## Evidence（raw既存・このscorecardは追加静的記録のみ）
- /tmp/floorplan-fictional-atelier-plan-1440/report.json SHA 1d9ce02ad7c039501cedf9ec2dee8b90c036aa601255067b73877148945f6968 ; /tmp/floorplan-fictional-atelier-3d-1440/report.json db1916fcaa97135316d50f9cab48326a64a7a6df35b59970a256b88dce1ca6eb.
- /tmp/floorplan-fictional-convenience-plan-1440/report.json SHA 7b7ea7755b0d4fb36e6fb163954955e6c1921060f38749d2f178266972eff387 ; /tmp/floorplan-fictional-convenience-3d-1440/report.json f5f6f13e2123ea9d64c083e7072e0b0dd8de3fa25dfea40e078b4e0401aa9d82.
- 実画面は各reportのcapturesに記録SHA一致；2D選択寸法/入力/JSON、retain frameとHOLDは成功画像に混在させない。JSのoperator差は独立再現、source static候補のみ。実画面再検証なし。
