# 冷凍ケース正面修正：独立インポート用 sample candidate v1

既存2店舗のMRS-060FWSR2-15の正面が東外壁側を向いていた問題に対し、既存原寸/中心/全他什器を保持して角度90°→270°だけ変更した実Native出力です。元サンプル・アプリのカタログや正本は変更しません。以下のファイルは実検証で作られたB原本そのもの、通常floorplan形式（app floorplan、version4）で、現在の対応開発版の通常プロジェクトインポートへ手動で渡すための独立候補です。ブラウザでの新規インポート実操作は未検証。既存作業を別途保存してから、独立確認用に開いてください。同一project idを保持しているため、アプリ内の既存プロジェクトを別名・別idとして自動新規登録する機能を意味しません。ファイル名のみに `orientation-v1` を付け、内部project名称/ID・日時等は原本維持。

|ファイル|対象|実証|
|---|---|---|
|`local-mart-mrs060-orientation-v1.floorplan.json`|LOCAL MART 10.8・33什器|Native planner / 1履歴・Undo/Redo / JSON再読込・再保存byte一致 / 実JIS SVG / 原Near GLBの実単体export・再読込|
|`hibiki-mrs060-orientation-v1.floorplan.json`|ひびき市場・28什器|同Native/履歴/JSON / 実単体Near GLB / 旧JIS・fit図面出力保留の再確認。既存H1旧資料 A0/A1一致、新Bは厳密source-authorityによる不適格|

両案とも閉静止ケースの寸法・位置・他のfixture/model/assets/zones/壁/価格/数量/プロジェクト情報は不変です。実GLBは同一Near資産SHA c2494bf…、712tris/5roles、実単体GLB A0/A1 byte一致、Bのbinary geometry同一・対象rotation transformのみ。ガラス正面のworld X変位 +323.25mm→−323.25mm。全店CG・実ブラウザ・開扉軌跡・人/カート動線・物理据付/荷重/施工/電気/実運用は未承認。

**ひびき市場の既存JIS単一図面出力は修正されていません。** 現行A0、独立B、復元A1すべて「製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）」を返します。fit参考出力も同一HOLD。既存H1は旧原本専用で、新Bを旧資料として誤出力させないことを実確認しました。新しいBのH1対応には別途正本紐付け・続き図面検証が必要です。

`manifest.json` は exact worker B SHA、A0/A1、元正本、actual receipt、衝突しない履歴変更の証拠を索引します。LOCALの元正本ファイルSHA29fd…と実A0 serializer SHA9c04…は元JSON表現の違いでbyte不一致ですが、解析全データは完全一致、actual A0/A1はbyte完全一致です。HIBIKI元正本とactual A0/A1はすべてbyte完全一致。`verify.py` は既存の actual 原本を読み、対象rotation以外が変わっていないことを独立検証してバイト同一の候補を受領します。新たなBlender、browser、通常registry、App、正本書換え、価格変更、デプロイなし。

### 採用前の追加確認（2026-12-30）

[メーカー公式 MRS-060FWSR2-15 承認図（2025-03-28）](https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf) の側面図では、機械下部は正面から吸込・背面へ吹出。売場側へ正面を向ける反転候補では背面吹出が東外壁側を向く。平面図の背面側50mmは図示寸法であり、この候補の放熱適合・必須設置クリアランスを証明しない。背面下部の実際の壁・巾木・設備との距離、吸排気、配線・接地・手入れ、開扉中の通路を別判定し、メーカー設置条件および実施設計で確認すること。図の閉時包絡奥行743.5mmと開時1262mmの差518.5mmは同基準での図示比較であって、全店の通過幅や安全適合ではない。既存の回転・履歴・GLB・寸法の限定PASSは不変。実運用・施工・放熱適合はHOLD。
