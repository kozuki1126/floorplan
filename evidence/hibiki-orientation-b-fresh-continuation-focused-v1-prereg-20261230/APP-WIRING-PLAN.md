# HIBIKI B 続き表：隔離実証プリレジ + 既存私的出力への導入計画

**実装を採用していない。** V1 研究用表生成ソースを変更せず、B専用セッション試作を別ファイルに追加。A0/B/A1・旧V4・旧H1をSHAで固定し、正本Bは confirmed import の raw byte が一致する場合のみ認める。保存時刻は正本の値を保持。選択・所有者・履歴世代・レベル・モード・epoch は既存 ScopeV2 / App stillLive に依存し、各非同期境界で再確認。旧データ、旧H1、普通出力は変えない。

## 隔離実証の使い方
* この folder の7ファイル（plan.json、run.py、focused.config.mjs、actual.test.ts、independent.py、既存 wrapper の exact copy、追加 session）を、必要時、親の許可で未使用の /tmp のプリレジ専用ディレクトリへ blob SHA/計画SHAを確認して復元。
* read-only source dependencies の既存1504を使い、/tmp/hibiki-b-tables-focused-v1-actual を新規化して二つの source file のみ実体、他の src member を symlink。既存 stage や repo への書込み禁止。source fingerprint と input archives の pin を前後確認する。
* python -B run.py preflight は読み取りのみ（4,500,000KiB を下回ると exit HOLD）。実行許可・他の重処理休止・resource条件・workspace isolationが確認できた場合のみ python -B run.py --root-authorized。120秒・単一 Vitest worker・bwrap read-only root、fresh arm output/cache only。旧400MiB full-stage gateは変更しない。
* TS実証3件：（1）A0/B/A1普通のJIS HOLD、B以外拒否、旧V4+Bが旧H1で拒否、A0/A1 canonical exact；（2）実B専用V2表ZIP再生成2回 exact、source unchanged、actual source-B/ZIP/receiptを保存；（3）B private session eligibility、旧 source 拒否、disabled/duplicate/stale owner/epoch/live edit/cancel/invalidate no-save。セッションによる positive controller save は未実証のまま（helper positiveのみ）。
* independent.py は actual ZIP の exact4member/CRC/hash/size、A0/A1 exact、B単一回転、2SVG native row9/7・IDs/names/manifest/new B SHA+revision・old SHA不在、全表示セル文字列と model row extents を別実装で確認し、次に普通/施工/公開/JIS/complete flags falseを再確認する。
* Bのzone表示名は汎用V2のまま（native英日名称保持、旧A0のexact-sha限定日本語短縮は流用しない）。今回の model wrap/extent はフォント実描画・印刷合格ではない。別途固定フォント・SVG raster (実際のCairo/Ink等、解像度明記)、列セルと全glyph bounds・baseline、ページ枠と見切れを実測し、必要ならB専用表示修正とfresh new archive verificationへ。旧H1とは異なる reference profile なので全画素同一を期待しない。

## 最小App導入案（source-only plan）
1. **旧 V2/H1 は改変しない。** 現行 private table lane VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE の変換は、App.tsx の confirmed-import 前後を既に captureHibikiContinuationReferenceNativeSourceV2 に接続し、owner/presentOwner/history/replacement/level/mode/gesture/live visibility のガードを hookへ渡す。Bは同じ project/revision の正本 raw を保存できるが、既存A0 eligibility は old SHA を正しく拒否する。この separation を保持。
2. 新B用はこの実証後のみ、既存table V2 flag必須の versioned private modifierとして導入を検討。通常・他のprivate flagsとの混用を拒否。現行 H1/V4/linked V3 モードは変更せず、同時に有効化しない。旧 V2 hook/controller/control を source exact 保持し、V2変換後の App/ExportPanel import symbolsだけを exact anchor+inverse 検証で sibling oriented-table hook/controlに差し替える。旧 V2 flag単独の既存出力は変更なし。
3. Oriented sibling hook は既存scope/stillLive/confirmを受け、inspectHibikiOrientedTableEligibilityV1 の結果が current owner tuple と一致するまで disabled。confirmed-import B exact raw にのみ開く（初期 autosave/restore snapshot からの偽装Bを許さない）。B-specific caption は「方向修正・続き表ZIP（参考・本図未生成）」/ current candidate source hash, not H1 title. 44px existing control behavior + native focus return を再利用。別ページの通常メニューに増やさない。
4. 現行ExportPanel private continuation shared lease（busyRef/ordinaryOutputRef/sampleBusyRef/recovery.invalidate等）を同じ経路で使う。controller positive save、no same tick ordinary overlap、duplicate/owner stale/changed mode/epoch/dismiss/no-save を実ブラウザで確認。owner and source authentic check before confirmation と before save を再実証。全既存build modes、ordinary raw outputs、old H1 reference byte exact、default-off source/deploy unaffected を新modifierの採用前条件にする。

旧 native / H1 archive / branch / actual browser / rendering へ変更なし。現在 read-only resource hold のため実行なし、期待値を実出力としない。

