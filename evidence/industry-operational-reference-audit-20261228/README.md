# 業態別 Operational Reference V1 初回適用
## 結果
rootでVitest10/TSC合格した exact source1196 4b9111c3… の純粋モジュールを、原本JSONと既存の明示ルート資料から、オフライン・メモリ内で実行。元LOCAL MARTは再監査しない。原本/台帳/アプリ/配置を一切編集していない。メーカー原寸、既存route、台数を変更しない。0は閉AABBと指定投影の既知侵入0だけ。実扉、荷物、動線有効幅、同時作業、法令、安全、実UI/CAD/GLB/施工/冷却を評価していない。

|業態・対象|根拠の入口・route|投影範囲 mm|既知侵入|
|---|---|---|---|
|麦ノ庭 MUGI 製造補充|製造補充開口W1400、壁心Y5300厚140、負法線、元kitchen-to-sales x7250–8650/y3000–5300|x7250–8650 / y3000–5230、深2230|17閉什器、0㎡（complete-reference）|
|ひびき市場 HIBIKI 補充|補充開口W1200、壁心Y4400厚140、負法線、元back-to-floor x900–2100/y2850–4400|x900–2100 / y2850–4330、深1480|28閉什器、0㎡（complete-reference）|
|ひびき市場 HIBIKI 日配補充|日配開口W1400、同壁、元cold-back-to-floor x10100–11500/y2850–4400|x10100–11500 / y2850–4330、深1480|28閉什器、0㎡（complete-reference）|
|既存アパレル収納東扉・派生案|原本native archive、明示stock-inner/outer link、扉W900、壁心X3900厚100、各深900|室内側x2950–3850、室外側x3950–4850が資料内対象|**HOLD**: 古いnative引戸leafCountなし。既定値推測せず両query not-assessed; 面積未評価|

MUGI/HIBIKIは各routeが扉壁心まで明示されているので内壁面で切り、元route内だけを評価。旧アパレル派生は現行27テンプレートではない。正本のroute tagや予約を更新しない。

## 個別HOLD（元route外挿なし）
- MUGI側搬入口から製造横断route：左壁面X80からroute開始X250まで170mm未指定。製造補充開口の販売側も壁面Y5370から補充route開始Y5550まで180mm未指定。
- HIBIKI側搬入口：壁面からrouteまで170mm、名目開口y1450–3050に対しroute y1650–2850で名目切欠き全幅のうち400mmを含まない。両補充開口の販売側も壁面Y4470→横断route Y4650の180mm未指定。
- ATELIER在庫口の既存routeは壁面Y2560→開始2600の40mm未指定。面積の0判定をしない。
- カフェ/ラーメン原案は顧客の正面入口/窓だけ。service/receivingのnative開口なし。
- 現行27業態テンプレートの元manifestを実source `businessSampleLibrary.ts` から列挙（22ファイル→27件）。walls/openings/roomAccessTrialなし、entryMm/routeのみではnative host openingと同じに扱わない。関係のない27案を再生成しない。

## 作業帯は非対向=未評価
原本登録型番・source metadata一致の前面参照を明示したMUGI HR-120BT / MBKH-4E（双方rotation0）、HIBIKI MRS-060FWSR2-15 / SAR-350TVC（双方rotation90）のペアはモジュール結果not-assessed/not-opposing-faces。0㎡の結果ではない。MUGIのworktableとNKB間は壁を挟み、単一作業frontが未確認。HIBIKIの両面ゴンドラ・島型ケース・開放背面NKBも単一作業frontを推定しない。アパレル旧派生には確認された対向単一frontペアなし。

## 次のP0（台帳優先提案、正本未編集）
|優先|source定量根拠|次gate・関連台帳|
|---|---|---|
|P0-1 冷却什器の向き/実作業側|HIBIKI原本MRS060閉外形の前面+X→右内壁326.5mm。2025公式図示110°の同一後タブdatum差518.5なら壁内面を192mm越える参考（実開扉軌跡や確定物理干渉ではない）。SAR350×2前面+X→壁370mm、元冷陳列前routeは背面側150/250mm余。元LOCAL MARTでも同種の方向課題、別独立sourceで再現。|BL054・BL008は既登録。新規モデルを増やさず、front/host/route方向の設計監査を先に。実冷却、熱、電気、搬入、扉/商品、使用有効幅、施工・防火未確認。MRS候補の同datum寸法根拠は既存LOCAL MART MRS independent receipt参照。|
|P0-2 製造機器の前面向き|MUGI原本HR-120BT・MBKH-4Eの前面−Y→後内壁270mm、type一般front900との差630mm（実機必要幅ではない）。|BL011・BL025関連既登録。原本製造/補充区画の方向参照を別検証。オーブンBL024、排気BL026も元不足、これらを変更/充足扱いしない。扉・引出・支持・保守・熱源実操作は未確認。|
|P0-3 ルート出典連続性|MUGI/ HIBIKIの170・180mm、HIBIKI開口幅未被覆400、ATELIER40mm。|UI将来の明示route-entry linkとface datum/投影depth確認。空き領域を安全と補完しない。旧アパレルleafCountと27元native opening不在も別HOLD。|
|P1 generic作業帯相互利用|今回は明示対向ペア結果なし（not-assessed）。|未確認単一frontを勝手に明示しない。運用帯の定義・実荷物/人・作業時間・商品突出を確定後に選択比較。|

本表は新規の設計検証課題提案（台帳正本や既存BL IDを上書きしない）。現行157資産/既存候補の重複生成なし。実有効開口はsource nominal widthではなく枠/戸/把手/開放軌跡・段差等の別確認が必要。

## 再現・保全
`python prepare.py <repo-root> <exact-source-stage>` は元原本SHA、route資料SHA、source1196/module SHAを照合し、source route接続/不足を整数mmで確定、明示queryとHOLDを標準出力。`cd <exact-source-stage> && python ... | node --input-type=module -e "$(cat <evidence>/query.mjs)"` は actual pure source moduleを read-only in-memory生成して実行。元docをfreezeし実行前後JSON文字列が同一と確認、結果は標準出力のみ。receipt.json はUTF-8安全なstdin連結後の正確なstdout（前回とJSON object一致）。実画面/レンダリング/実操作/法令認定ではない。LG/LOCAL MART等の他sourceを書換えない。
