# 非排気設備・引渡し資料の登録 UI 静的候補
基点 dev f8670119f6a3668be695e69186d0dd5fc892ed2f / tree2fcf57084b06a937f6091515d51ab3c0b7821d75、source1163 SHA b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545、build5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc。純粋stage1165 SHA610a705c96f7027d1b169c26eff2bcdf86909354ba27c192849989ba15dc2e74 は親実行25 tests/tsc PASS。UI差分のみをrootへ重ねる候補1169 SHA b54c941e6d4c807157159cd7a080fea807bb05ae938e9d20b453ff8617f87946。未テスト・未型検査・未ビルド・実画面未検証。
8 source Git:
- App.tsx 25f779f8dbb02d86df3fa3f5c2bcfb6ab3ec153e (base c9ae4caad5c214d20a43a6f59e3d1f9a66fd1129)
- TenantContextReference.tsx 767c708d53afc8b0ae9171e42fba87ee1243d1c1 (base12f3e3e07f8ed3a3b6b30b18d9f119e2b5514b8b)
- TenantUtilityReferenceAuthoring.tsx 6de0e0a42712fe73916ea75698f69af210efe709
- TenantUtilityReferenceAuthoring.css 6e1cd2c42665a2e1e6690e3b51c26af833d4fc78
- TenantUtilityReferenceAuthoring.test.tsx b14e3889880f004d4eccdcf32b45323f1bd8b0d2 (6)
- tenantUtilityReferenceCommitHistory.test.ts 15476adc7e08bef4871189bbaeb0138bf32e9090 (4)
- tenantUtilityReferenceAuthoringV1.ts 09f185bc5b9c703c5c26962267b10f2e33e56dd5
- tenantUtilityReferenceAuthoringV1.test.ts 99a790e4e23948e93634b4d64ba97cb1d08f6df6 (10)

## UIと取引
既存『設備引渡し参考(n)』ネイティブ開示内の新規ボタンのみ。閉時はdraft存在なし、他階/独立店舗はslotなし、閲覧/lock/出典未確認は無効・理由。電気・給水・排水・ガス・冷媒・通信の明示選択、位置状態と容量状態を独立選択。位置不明ならXY/局所階FLを表示しない、容量不明なら値・単位を表示しない。種類変更では旧位置・容量状態と全数値を消去、異なる種類の単位の引継ぎを防止。位置/容量状態を変更時も該当値を消去。資料名と番号は必須、日付任意。資料容量0は資料値表示、unknownは0・無制限ではない。確認previewは局所FLと建物datumを別表示、容量値・資料単位のみ、接続・容量評価・承認未確認。44px controls、幅が狭くても横スクロールなし。既存排気専用入力/一般還気を維持。所有・施工・供給能力の推定なし。
専用commitTenantUtilityReference full-history CAS、geometry signature guard、既存各receipt保持、1Undo/Redo、古い同presentへの戻りでもstale。receiptはHistoryのephemeral外側だけ、JSONに含めない。既存tenantVisible auto-OFFは維持し、現history・current level・実panel availability（右パネル表示、集中表示OFF、左drawer/inert・概念モードなし）だけで成功を外側に短く表示。close/reopen、focus、モード、level、tab、viewで古い通知消去。既存固定参照の通知寿命実証契約を再利用。普通出力・形状・価格を変えない。

## 事前合格ゲート
1. pure10+UI6+history4、関係する exhaust/context/fixed/height/service/leaseSVG/utility audit CSV/history/NKB receipt 等関連回帰、全tsc、build。変更なし基点A0、候補B、独立A1の各幅1440/390/320。
2. 合成電気の既知位置＋資料容量0（0は記録値）、給水の既知位置＋未知容量、排水の未知位置＋資料容量記録又は未知。現物fixtureの寸法・形状は保持。実資料に見せる推定値ではなく合成QAである。入力でkind/位置/容量未選択、kind切替で全旧数値消去、未知位置は3欄非表示、未知容量は2欄非表示、局所FL2000.1mmの正規値2.0001m、建物FL混同・外0.1mm・容量精度欠落/不正単位・source欠落を拒否。旧utility/return/exhaust同一位置はHOLD。
3. 確認・保存・取消・閉→再開・旧scope/別階戻りでdraft復活なし。記録後tenantVisible auto-OFF。正確な単一source rowのみ、既存リンク/排気・一般還気・固定/高さ・実設備・価格/BOMを保持。通知は現scopeのみ。モバイルは既存対応の native close→Header focus→reopen 経路、元の固定参照モバイル直shortcut HOLDは再分類しない。Undo/Redoでraw復元、保存成功通知再表示なし。lock/standalone/unknown context/wrong level不可。
4. 通常JSONは新source1件のみ。SVG/DXF/PNG/fixture CSV/spec CSV raw全バイト一致、A3 PDFは独立canonical document lineageの正確なID二値以外全同一（現行厳格契約）。参考SVGで位置knownの点・source mark・schedule rowのみ、unknownはschedule rowのみ（点もmarkも生成しない）、既存参照の値＋必要表順移動以外全一致。設備audit CSV既存全行同一＋1 source行（link0・owner not-in-schema・position/capacity state、記録値/unit、connection not-designed・capacity not-assessed・approval not-assessed）、実リンクなし。実geometry/価格/承認を生成しない。
5. 最初の真HOLD停止、raw/スクショ保全。full regression後devのみ。実接続・工事・電圧/供給量・法規・所有権・費用認証は範囲外。
