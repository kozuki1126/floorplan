# W5 V4 V3：V2実対象28 PASSからのappend-only 型検査
V1過去evidence混入HOLD、V2対象5/28実PASS（source1293完全一致、標準exclude evidence/**）、しかしMemAvailable4165904KiB<4GiBで型検査開始前HOLD。V2 receipt39e2eb7421c9569e3dca98b557b7ff451b87dcc80e323d99a2db5059e1c89496、target log ec427891c34788c6cdf0853b2782e44b18b67b0253c0355fd3dac383f3666fadを正確な既存証拠として保持。V2 result/steps/ログやV1を変更しない。根拠を「全テスト/型合格」に読み替えない。
## V3 Root実行のみ
python -B /tmp/w5-v4-sequential-1287-v3-prereg/run.py tsc
実V2 target command/source1293/exit0/count5/28/型検査ログなし/元1287 source全体とconfigsを検査後、既存隔離1293 sourceのみを読み込み、app/node TSC --noEmit を順次実行。新receipt/log出力は /tmp/w5-v4-unit-1293-v3-tsc-actual のみに記録、元V2結果やsourceは不変。各開始直前に元のMemAvailable≥4194304KiB/tmp≥120MiBを確認、最大90秒比率ではなく5秒間隔の待機のみ許可。最初のエラー/HOLDは停止。成功は W5_V4_UNIT_V2_TARGET_V3_TSC_JOINED_PASS_ONLY、元V2 target PASSと今回両TSC exit0の独立結合記録であり元V2 HOLDは存続。
python -B /tmp/w5-v4-sequential-1287-v3-prereg/run.py app --tsc-receipt-sha <上記V3 result.json sha>
V3 exact成功receipt/2 TSC logs+command/source実証とV2対象actual5/28+source/hashを両方確認してから、新fresh /tmp/w5-v4-app-1296-v3-actual を元1287＋unit6＋App6のexact sourceで生成。固定12対象ファイル、evidence archive除外、同じmemory、app/node TSC。V2/V3はsource/tarや判定基準を調整して成功にしていない。
現時点は実行前AST/source pinのみ。App未実行、公開ブラウザ未実行、Vite build、通常出力実E2E、renderer/動画/画質は別HOLD。rootが次の実行を許可するまでCPU処理は行わない。
