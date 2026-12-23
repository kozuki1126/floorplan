# Round 5 checkpoint evidence

固定日: 2026-07-29 01:41 JST

## 2D選択表示

- `floorplan-selection-ring-before-r5.png`: 変形済みSVGへブラウザ標準focus outline/filterが適用され、選択客席の外接面積4.65倍まで黒白リングが膨張した再現。
- `floorplan-selection-ring-after-r5.png`: native outline/filterを除去し、選択2.4px・keyboard focus 2.6pxを非拡大化した同一狭幅の第1修正。
- `floorplan-selection-ring-after-r5b.png`: 背景非依存の暗色5px backdrop＋明緑2.4px foregroundを追加した最終修正。
- `floorplan-selection-ring-metrics-r5.json` / `floorplan-selection-ring-metrics-r5b.json`: computed style、zoom、bbox、低倍率handle抑止、密度コスト。

独立Critic最終判定は96/100、P0=0、P1=0、P2=2。最大外方張り出し2.5px、二層自己コントラスト16.01:1、全6 entity kind、矩形/L字/任意polygon、回転什器、複数選択を合格とした。P2は低倍率ライブ画像不足と、500要素時に常設focus nodeが+1,000となる点。

## 3D draft 9

- `floorplan-3d-visual-r5-draft9-final-overview.png`: 固定飲食店の最終isometric全景。
- `floorplan-3d-visual-r5-draft9-selected.png`: カウンター選択。材質色を変えず、silhouetteとfloor footprintだけで選択を提示。
- `floorplan-3d-visual-r5-draft9-material-closeup.png`: テーブル、椅子、ソファ、厨房、建具、照明の材質・細部接写。
- `floorplan-3d-visual-r5-draft9-low-angle.png`: 75° FOVのwalk低視点。上部暗域と左右clipを再構成。
- `floorplan-3d-visual-r5-draft9-metrics.png`: 14席と指標パネル、footerの zones 8 / fixtures 10 / score 100 / 1F を同時固定。

draft 6以降、neutral/warm/coolの照明分離、VSM 4096、floor/PBR map、脚別contact patch、建具金物、POS部品、選択時の材質不変、walk camera、1mm zone decalまで反復した。Art Director監査は平均8.59、P0=0 / P1=0の境界合格だったが、より厳しいFunctional Criticの判定を採用し、82.8/100、P0=0 / P1=5 / P2=3でAAA不合格とした。軸別は色/露出8.4、光/影8.1、PBR7.8、形状/細部8.4、構図/可読性8.4、選択8.6。

selection wash、ヒンジ/POS、low-angle暗域、cursor、固定データは解消。残るP1は、原寸で読める脚単位接地影、材質channel/HDR反射差、IES的局所照明、家具・厨房のasset細部、端切れのないhero/closeup構図。low-angle暗域はcritic計測21.9%、全5 PNGのcursor混入は0。

Round 5全体のAAA達成とは判定しない。

## 機能・性能

- 全館/active-level検証scope、垂直接続（階段・EV）、危険なFL変更のcommit前拒否を実装。
- 24 test files / 288 tests、documentation 19 indexes / 0 broken。
- TypeScript lint、production build、HTTP `127.0.0.1:5175` = 200。
- production build: 2,024 modules、単一HTML 2,631.33kB / gzip 793.67kB。
- strict performance: dense 500 = 111.1 / 48.2 / 35.9ms、dense 1000 = 119.7ms、obstacle 100×100 / ×500 / ×1000 = 7.8 / 34.1 / 39.7ms。

## SHA-256

- `dist/index.html`: `6E42B3AAB448699B6D141C874C8C02D2F39C9C69B98F35D015FF880417E600BC`
- selection before: `9AF5CBB4C0530A734A9ED5EA983E98F9253E23357CD906C8C5A6B849BA9D8765`
- selection after r5: `35DA480D6F1B8D6F35F3283251057DC0DB65C5E7587A5155773E4D14FD6B6838`
- selection after r5b: `CF61A95A59B696BB5A886C4A2F0F436113797AB8E0CA9C2FA6F1913DF48B9CF2`
- 3D draft9 overview: `174A35B5CCE1E619320AE5FBC106549ECD2C1118894FEE9AB63E48E011B4B66B`
- 3D draft9 selected: `50A7C89ADEDEE1814432A1E2A454059994F9EA574AC5DA5FED3138887FA1F2D8`
- 3D draft9 material closeup: `2EE6E9809CAED2C9DA86273B7B637D34F273358E6A4523A0940A241A8EA8AD1D`
- 3D draft9 low-angle: `17E35BD95F467666353B66CF2062DC2ED2B398A2D093CC71097EF7D17527D741`
- 3D draft9 metrics: `39AD12DA373082260834782E561863510CFDF71008A1C24C43638D6D08B08FBB`
