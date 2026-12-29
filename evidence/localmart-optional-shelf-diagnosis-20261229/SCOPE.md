# LOCAL MART: 空棚の原因切り分けと次フェーズ

現行 XFX12の33 native配置は正本。6台black KZ bodyの登録モデルと原本GLBは正しく対応。上部棚板は原本に設定されていないので、単にCG側のモデル表示漏れではない。61-27-12-6の生成済みGLBは未取付テストfixtureで、runtime登録なし。既存white FOS6実装は別正本・別モデルであり、黒KZ専門部材の互換性を実証しない。

2026-12-29 に公式製品情報を再確認:
- https://www.store-express.com/shop/g/g61-535-29-1/ — SKU61-535-29-1, W1226×D876×H1200mm, 両面D400標準ステージ。製品ページ記載の本体耐荷重は個別棚板・ブラケット・取付承認とは区別。
- https://www.store-express.com/shop/g/g61-27-12-6/ — SKU61-27-12-6, 幅1199×水平奥行405×厚27mm、スリット芯1188mm、板1/ブラケット2、水平・15・30度。税抜2880円の表示を再確認（送料・施工等別、見積または購入なし）。
- 本体公式「組立説明書」のリンク https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf は直接取得もクリック取得も失敗。実爪形状・寸法、実装FL/スリット位置・支持条件・個別棚の荷重未確認。旧dossier ca2e28d313d9bfcf151dd38af23fa5703e85ede1の物理取付HOLDを維持。原本未変更。
- 3対の中央通路 facing hostに各2枚を仮定した12 kitは**未充足要求比較シナリオ**で、数量推奨でも購入決定でも正式配置でもない。高さnull/数量0/予算影響0。参考¥34560税別。各基準2274→2260mm、1300mm planning目標に条件差960mm、実通路幅未確認。
- nativeで上段を構成するには、別承認・実取付形状の出典、個別native部材登録、ホスト/面/slotの一意ID、FL/形状・取付支持/載荷、回転/スナップ/競合/通路、Undo/Redo/保存再読込、GLB/設計図/台帳・価格の独立ゲートが必要。CGの隠し棚や無関係な棚板の自動代用は不可。

V1 static config診断はraw receipt SHA転記欠落で入場前HOLD、stdout空。原本保持。V2はexact SHA1箇所のみ訂正し、実軽量実行PASS。TSを実行せずsourceの条件と数式を独立確認（実UI未実施）。物理取付HOLD。

## 既存の標準床板だけを使う別CG-only案
static.py実軽量7/7 gates PASS。既存126冷蔵CG-only propsもそのまま、fx-mart-gondola2-1の標準内側床板1面へ匿名bulk package3点だけ。15原本support ray/原本owner/原本・既存props box非衝突。新props未生成・未描画。商品・在庫・価格・荷重・販売可能性を主張しない。原本GLB/design/見積/棚台帳に混入なし。
次の別実験（root許可後）: prior cold B640×36032spp seed17, 28mm same rig, actual A0/A1 decoded exact; B only3 generated procedural anonymous packages, same 126 and isolation; existing630+new15 support rays exact, raw/source ownership, 3 candidate first-hit mask total≥1800 pixels and individually≥400, non-target cold previous direct mask no occlusion, control median difference≤1DN and mean≤3DN, target median≥3DN or meaningful≥20DN change share separately predeclare exact before actual texture variant; human whole frame HOLD pending. No rerender previous tray occlusion case or claim floorboard dressing solves absent upper shelf. 
