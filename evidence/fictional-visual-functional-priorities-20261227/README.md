# 六業種の実画面からの高品質CG優先順位＋機能検証P0候補
現9b9840（source1163、build5fcec982…）を静的基準、観測実画面はf867時点に限定。六業種の3Dはいずれも全詳細Presentation未証明（焼菓子・ラーメンのみ8/8操作PASS、その他HOLD）。実画面の製品proxy、照明/光沢/看板の視認性、入口/側壁/テナントの表示境界、実装sourceを照合した。新CG/動画や実施設安全の認証なし。\n
## 視覚優先順位
1. W0 正本開口と提案ファサードの分離（既存entry authority lane）・全詳細GLB/テナント権威。\n
2. 反復CPU/GLB共有・描画costの根拠とカメラ状態の鮮度。現FAST cap12/384KiB/5000tri/100drawを単に増やさない。繰返し椅子/机、SAR350、KZ、NKB/ラックを優先。\n
3. 目的別カメラ、ゾーン別視覚仕上げ・PBR、演出照明、業種別看板、棚/商品表示代理の分離。客席/厨房/販売/テナント通路をそれぞれ検証する。\n
4. 正本に整合したsource sceneからオフライン高品質静止画/動画。既存W0–W5 roadmapと別役割。\n
具体9機能・6業種の原寸アセット/照明/材質/看板/視点・実画面hash・提案受入条件は visual-feature-backlog.json。\n
## P0 実装候補
既存validate.tsの元error発行条件は全保持し、exact source bodyの存在だけ誤認しない文言に差し替える2行。helper+testは独立新規2ファイル。容量・施工・運転・荷重・衛生・価格・充足は全未判定、score/severity/ruleId/targetId/order不変。レジ台はPOSでなく、KZ本体は追加棚を含まず、冷凍は冷蔵にしない。六実baseline A/B source virtual comparison203 assertions PASS; 143既存issue中12文言のみ変更。131非対象完全一致、全0点不変。新VitestはASTのみ、本番app build/actual未実施。\n
stage.pyは3ファイルを同directoryに復元後の明示apply用（default dry-run、現9b exact限定、後続採用時は再ピン）。実行なし。ユーザー原本・Git branch/main変更なし。

