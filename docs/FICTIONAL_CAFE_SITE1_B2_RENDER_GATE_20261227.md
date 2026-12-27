# SITE1-B2 独立Blender実画診断（実行準備）
## 実行前提
元のW1実画と全く同一の修正W0 GLB (b24f5a73…) / e95789f… JSON / raw receipt ee4bc13… でのみ実行。元のW1実際のスクリプト SHA361402d…、path SHA d0737368…、W1 receipt5bde3dc1…、外観PNG751940b2…、Blender4.3.2、denoise OFF、Cycles CPU1thread 24spp 960×540、frame index0、元の26mmカメラ・AgX/exposure0/gamma1、3 area灯2600/1800/1100W及びworld .45を維持。A0/B/A1はそれぞれ新規プロセス。W1元ファイルは一切変更しない。コードは単一のW1ソースに5箇所の完全一致検証付きフックをruntimeで入れるだけ。W1 headerのcameraBvh以外の全キー及びframe cameraを厳格比較。旧sourceFingerprint 7f3f6f…（W1実際値）必須。CEIL1、W2、door appearanceは混用しない。
## 独立現行geometry/material/visibility
Bのみ明示架空 CG collection SITE1_B2_FICTIONAL_CG_ONLY を追加し、6メッシュ、6材質、74tri、source sidecar整数mm→Blender座標、ground法線+Z、source material sRGB→linear。envMapIntensityは出典メタデータのみ。source全オブジェクトgeometry/world transform/hidden/parent/material node socket/link/UV/color loops/packed image SHAを追加指紋化、W1歴史fingerprintとの両方を追加前/後/描画前/後で一致。B source object を隠さない、透明化しない、移動しない。実GLB通常出力には統合しない。
元B2 raw descriptor geometry・negative8静的検査は維持。実Blender world verticesからのAABB・全site box pairs/全source mesh×6、数値接面0.01mm（限定した Shell_Floorとの既知接面の丸めのみ、signed raw gapも記録。その他の正体積貫入は一律HOLD）、同一高さ歩道の面ちらつきは実画HOLD。PBR readback、面法線、shadow visibility を検査。
同じ全W1経路の連続BVH検査520segments、2610 near-frustum rays、最小眼球余裕≥.23m、元シーン186,976tri、Bは+74=187050tri。別途外観カメラ96×54 cell-center primary ray gridにて元sourceとcontextを比較し、contextが元物体を覆うことを禁止（床スラブFL<0に限って物理的な舗装接面による部分遮蔽は記録して許可。入場・実人体安全の証明ではない）。Bが背景に実際に入ること、元sourceのprimary occlusion禁止0。影・反射は実画の独立視覚レビューでのみ判断。影が見えるだけで品質合格としない。
## Actual CLI
1. このディレクトリに3ファイルと前回B1/B2/validatorのexact blobを展開、原本W1・path・GLB・JSON・raw・hist receiptをピン。
2. `blender -b -t 1 --python-exit-code 23 --python site1_b2_render.py -- A0 /tmp/cafe-walkthrough-corrected/walkthrough-denoise-off.py W/fictional-cafe-ramen-1842/native-output/cafe.floorplan.json /tmp/fictional-entry-glb-triplet-1926/B/exported.glb /tmp/fictional-entry-glb-triplet-1926/B/raw-receipt.json site1-sidecar.json site1-b2-sidecar.json site1_b2_descriptor.py /tmp/cafe-walkthrough-corrected/stills/walkthrough-receipt.json /tmp/site1-b2-actual/A0`（Wは実作業rootに置換する）。
3. `python site1_b2_compare.py /tmp/cafe-walkthrough-corrected/stills/frame-000000.png /tmp/site1-b2-actual/A0` にて歴史 A0 とdecoded RGB exact 0。失敗は別HOLD保持しBを実行しない。A0/B/A1の画像/receipt/source hashを同一ディレクトリで保存、W1原本へ上書き禁止。
4. BとA1はMODE/OUTのみ変更。B後のcompareはA0とBを引数に、最終はA0 B A1と全指定。A0=A1 decoded RGB 0、A0/Bは差分>0（新地面）。原本と同じ全source supplementary fingerprint。途中の真のHOLDで停止。W1の元PNG/receipt・部分結果/ログ/各実画を保持。
5. 先に外観1枚だけのA0/B/A1。見える接地、入口床と外部舗装、道路/歩道境界、影、元建物・窓・入口・構図の保持、材質、ノイズを実画超辛口レビュー。既存W1の左切れ/木目/閉扉問題は今回別変数として保留。敷地だけでAAA/設計・施工・法令適合を主張しない。
静的状況: driver AST + 5 exact splices + composite AST PASS。No Blender actual/render yet. 
