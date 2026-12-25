# Apparel BL007 新規独立A/B設計比較（静的、未実装）
2026-12-25 JST. source: assets/samples/apparel-cutaway-checkout.json SHA256 e48025c6805d1660712685e26a1334e0f66bf512faa904890c2f9098999c1d16. 既存apparel16、BL00517、BL00717を完全保持。新規案の登録・ビルド・ブラウザ・実機・スコア変更は未実施。設計仮定の幾何チェックであり法規/避難/アクセス/施工/荷重を認定しない。
## 基準、共通データ
W10000×D12000、H2800、120㎡、entry [3700,12000,2600]既存資料値（高さ/所有/実通路不明）。BL007元17件＋4 gaps、使用SKU、寸法、回転、価格、旧案保持。A/Bいずれも独立17件・4未充足。新規ID提案 A: apparel-cutaway-room-south-trial、B: apparel-cutaway-room-east-trial（未登録）。
共通移動mm：kallax(2200,250)、fit1(7400,250)、fit2(8870,250)、mirror(9100,5100)、sign(2150,10100)、rack0-0(1800,4100)、rack1-0(4650,4100)、rack2-0(7500,4100)。残りstock、showcase、中・奥段ラック6件等は元座標。元のKALLAX固定未確認や試着カーテン未配置を隠さない。新しい家具荷重/価格/機能承認なし。
共通zone: z2 fitting [7300,0,2700,2400]、z4 sales [0,2800,10000,6800]、z5 display [0,9850,2600,1750] 元値、z6 entrance [3600,10500,2800,1500]に奥行拡張。既存routes R1 [3200,3000,1350,6600]、R2 [6050,3000,1350,6600] exact.
両案の追加概念経路（x,y,W,D mm）: cross [3000,2850,6750,1200]（1200mm幅仮定）、frontCross [3200,9600,4200,1350]、entry [3700,10400,1350,1600]（frontage実開口未知・敷地外未証明）。fitInterior [8750,1450,900,900]、fitThreshold [8750,2350,900,100]、fitExterior [8750,2450,900,900]。経路の接続は正面積重複または共有辺で確かめる。閾値矩形は壁横断方向の短い寸法100を幅と誤判定しないよう、後続sourceには明示 path width 軸を用意し、旧 route の min(W,D) を緩めない。計画注記と物理障害は別表現。
## A 南扉案
- storage z1 [0,0,4100,2600]、gross10.66㎡、centerline厚100mm仮定のclear内法4000×2500=10.00㎡、目標9.6より+0.40。checkout z3 [4300,0,2200,2600]、BL007 x4500,y1000、残gap[5700,1000,600,600] unplaced。
- 内部壁: wall-storage-east (4100,0)→(4100,2600)；wall-storage-south (0,2600)→(4100,2600)。
- 南扉 opening-storage-south host以上、offset3450mm、W900/H2100/FL sill0仮、opening span x3000–3900。引戸概念のみ、部材/引込み/有効開口/開閉不明。内側 [3000,1650,900,900]、threshold [3000,2550,900,100]、外側 [3000,2650,900,900]。扉は売場横断経路へ直接接続、スタッフ客混在と200mm端部材残り（構造未確認）を要検討。
## B 東扉案（推奨する次の検証候補）
- storage z1 [0,0,3900,2800] gross10.92㎡、clear3800×2700=10.26㎡、+0.66。checkout z3 [5000,0,2200,2600]、BL007 x5200,y1000、残gap[6400,1000,600,600] unplaced。
- wall-storage-east (3900,0)→(3900,2800)；wall-storage-south (0,2800)→(3900,2800)。
- opening-storage-east host wall-storage-east、offset1650、W900/H2100、sill0仮、y1200–2100。内側 [2950,1200,900,900]、threshold [3850,1200,100,900]、外側通路 [3950,1200,900,2850]→cross。checkout左x5000との間のclear帯は1050mm(3950〜5000)、仮900幅に150余裕。出入口側を専用スタッフ動線とする概念（現場運用未確認）。収納外周壁厚・家具端部により実余幅は要再計測。
## 共通の壁/扉仮定
level_ground、phase new、H2800/baseOffset0、thickness100、lock false、材料未決。fit-west (7300,0)→(7300,2400)、fit-south (7300,2400)→(10000,2400)、opening-fitting-south host fit-south、offset1900、center x9200、span8750–9650、W900/H2100、sill0、同じく引戸概念/handing left仮（leaf count/戸袋/レール未確認）。明示host ID、mm→m変換、scope・開閉・FLを別途厳密検証。外周シェル仮定 centerline100mm（内側50mm）として静的干渉を見るが、存在/厚さ/owner不明の壁を実登録しない。外周host確認後に original entry center5000 W2600 opening concept H2100/FL0（高さは完全仮定）、passage/none。元entry data は施工可能な開口証明でない。roomConnectivityの600mm幅/1800高・sill50以内という内部heuristicのPASSを避難認証にしない。
## 独立静的矩形算術（Python read-only、コード/現データ変更なし）
A/Bとも fixture×fixture正面積交差0、zone×zone0、17/17 zone内、全fixture×予約0、全予約×経路0、既存pair clearance閾値下回り0（shelf/rack/register750、counter900、他600mm、浮動誤差1e-8許容）。壁矩形はcenterline±50＋明示opening部分切り取り。最終cross y2850（前候補y2800のB壁50mm侵入を避けた）で fixture×仮壁0、route×仮壁0、route×fixture0、仮戸両側landing対fixture0。内法最小局所fixture-wall距離50mm(fit1 west)、90mm(mirror exterior)、200mm(一部north)、接触ゼロだが保守/組立/固定/転倒・使用クリアランス未保証。customer区画sum88.95㎡/120=74.125%。狭い戸W900とBスタッフ経路900は仮設計上の最小であり、店舗避難/車椅子/荷物搬送には別の基準・現測・条件が必要。横断動線は店舗内領域のみ外部への連続性未証明。 
厚さ感度（各軸合計差引t）: A t100/150/160/180/200→10.0000/9.6775/9.6136/9.4864/9.3600㎡；B→10.2600/9.9375/9.8736/9.7464/9.6200㎡。B t205→9.5885㎡、許容の余裕も限定、実寸を入れ直す。収納有効面積とは内法床面積であり収納棚による実際の空き床面積・収容量を保証しない。参考棚とKALLAXの平面占有合計0.83835㎡→100mm仮壁の空き床A9.16165㎡/B9.42165㎡（扉・動線・作業・実収納は別）。したがって収納ガイドが純自由面積9.6㎡を要求するなら両案未達。現在の8%基準はzone面積に対するapp planning heuristic、現場法令ではない。
## POSは切り離す
登録寺岡精工 teraoka-web3800p-g3-customer104 (360×368×332、surface、kind register、公式source https://www.teraokaseiko.com/jp/products/PRD00456/)あり。現source fixtureSupportPlane がBL007は明示null、isValidFixtureSupportも拒否。A/BにPOSを追加しない。高天板FL900に載る寸法概念だけで支持承認しない。実製品の高天板有効平坦面・上部背板・荷重/脚支持・配線・操作/客側配置確認後に別の独立variantとsupport gate。現存600残にWebSpeezaSL-S1700×450床機は入らない。POS/BL005/BL007需要充足なし、BL041/042/043 gaps3個も元値保持、施工・防犯・避難認定なし。
## 次実装の範囲
A/Bは同時にproduct sample menu登録しない。Bを第一候補とし、actual design workflowで折返し・開口・動線読みやすさ／中段・奥段導線、扉閉開両方を図面/実3Dで確認。source optional explicit wall/opening plan builder; duplicate id/錯誤host/厚さ/offset/FL/寸法・境界不確実を拒否またはHOLD。既存3案のJSON・fixture count・gap・price・export同一、validator grade維持、計画メモは一般BOMなし。外周資料未確認は明示し、法令/避難・施工・取付・設備動作を証明しない。 
