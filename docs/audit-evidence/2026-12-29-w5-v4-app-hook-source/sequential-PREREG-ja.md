# W5 V4 1287→1293 unit→1296 App hook 検証順
1287 base full4967/build/raw4 evidenceは変更しない。既存 source inventory 1287/cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012、前段純粋契約6追加 1293/f7a4646528535f2b49b68b54aa686bf4dd6ff1766e98727c8df4846a90d9a1f0、接続3置換＋3追加 1296/c2041baa4033ae9bb332b021a99487b6169c5d3c5a150f41c0d510dde4fda540。実行前後にこの全inventoryと各config/依存候補SHAを検査。1287 stageへ書き込まない。
## Rootのみの明示許可後
1. python -B /tmp/w5-v4-sequential-1287-prereg/run.py unit
fresh /tmp/w5-v4-unit-1293-actual、unit3＋既存plan/sidecar2 tests固定5、Vitest maxWorkers1、app-tsc、node-tscを順次。各exit/log SHA、source全post、元1287全inventoryの不変を記録。すべて合格して初めて W5_V4_UNIT_TARGET_TSC_PASS_ONLY。
2. 合格receipt SHA取得：sha256sum /tmp/w5-v4-unit-1293-actual/w5-v4-result.json
3. python -B /tmp/w5-v4-sequential-1287-prereg/run.py app --unit-receipt-sha <上記SHA>
fresh /tmp/w5-v4-app-1296-actual、過去unitのreceipt hash/terminal/全source/3 log exit+SHAが完全一致しなければ開始しない。単体6＋App候補6を元1287から新規再構築。固定target12（unit3・plan/sidecar2・新hook/ExportPanel2・既存ExportPanel3・CG contract・exporters）maxWorkers1、app-tsc・node-tsc。それぞれ最初の真HOLDで停止。source追加名/置換preimageと全インベントリ、元1287不変、普通route/exporter/ThreePreviewの実装源は同一。
fresh stageのsrc/scriptsは実copy、source hardlinkなし。public/docs/evidence/artifactsは既存の読取参照、node_modulesはstage専用dirに既存依存をsymlinkし .vite/.tmp/.cache をlocal化。既存dist/キャッシュをコピーしない。MEM≥4GiB・tmp≥120MiBを各step前に確認。VITE pilot flagsはunset。Rootは最新actual環境でメモリを再確認し、実際に起動する。現時点はAST/pins/inventory staticのみ、source stageをまだ作成していない。
## 保持と次段
普通出力の bytes/ordinary GLB/ZIP既存contractは変えず、target/TSCを実行した後でも公開UI・actual native/ordinary outputsの実A0/B/A1 regressionは独立HOLD。新素材出力は動画ではない。失敗ログ・部分source/receiptをそのまま保全、合格に読み替えたりpilot実行flagで経路変更しない。App接続が前段unitとroot最新sourceの両方で合格するまでは採用しない。ブラウザ実E2E、Vite build、実ダウンロード独立ZIP読戻し、ordinary7/8、実fixture/native/raw identityと動画品質は別許可。
