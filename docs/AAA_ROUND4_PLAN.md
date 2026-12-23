# AAA Round 4 実装・受入マトリクス

Round 3固定版の独立審査で残ったP1を、責務が重ならない3担当へ分離する。各担当の自己テストは必要条件であり、合否は固定成果物に対する別担当の再審査で決める。

## 受入マトリクス

| ID | 領域 / 担当 | 実装要件 | 必須回帰 | 証跡 |
|---|---|---|---|---|
| R4-D1 | 動線 / Data | 暗黙の上階入口を生成しない。明示入口がない階は安全側のunreachable/unevaluated。blocked startをseedしない | 1F入口のみ+2F売場、閉塞入口、複数入口 | 階別route結果とissue |
| R4-D2 | 支持物理 / Data | surface子、支持可能親、同階、包含、非循環をimport/編集の両方で強制。親変形後に追従またはdetach | 不正親、自己/循環、縮小、回転、別階 | 2D/3D位置と保存往復 |
| R4-D3 | 分析scope / Data | active階と全館を明示分離。Metrics/Validation/階別PDFへ別階結果を混入しない | L2だけに費用/動線/検証不良 | UIラベル、PDF内容 |
| R4-D4 | 階ロック / Data | ゾーン、什器、壁、開口、天井、下図、生成、整列、3D操作を中央guard。unlockのみ許可 | 全mutatorでlocked state不変 | UI disabled/状態比較 |
| R4-D5 | 階高 / Data | 各Level.heightを検証し、低階高をlevel-scoped issueにする | 1.8m L2 | issueのlevelId/名称 |
| R4-E1 | DXF / Export | 壁を開口範囲で分割し、door/window/passage記号を閉じた壁へ重ねない | 水平/斜め壁、端部開口、複数開口 | R12再読込、layer/segment数 |
| R4-E2 | CSV / Export | `= + - @`を先頭空白後も式として実行させず、全行へlevel id/nameを付ける | 全危険先頭文字、2階同名要素 | CSVセル値/列数 |
| R4-E3 | ZIP / Export | 全階図面、非空、CRC、階別要素非混入、下図assetを実展開試験 | 2階、各形式、asset有無 | ZIP testとmanifest |
| R4-V1 | 階表示 / 3D | active-only / ghost / all。ghost/hidden階をraycast・transform対象にしない | 1F/2F同一XY | 各モード標準画角 |
| R4-V2 | 操作復旧 / 3D | pointercancel/blurでcapture、drag、履歴を確実に終了 | cancel中移動、window blur | 状態/Undo回帰 |
| R4-V3 | 選択 / 3D | zone/wall/opening/ceiling/obstacleも対象を隠さない輪郭・ブラケット | 全entity type | 選択画像 |
| R4-V4 | 高密度 / 3D | 160件超で実効Fast LOD。250/500件でも階単位InstancedMeshを維持し、GLB読込で件数比例へ退行しない | procedural/GLB参照250・500件、instanceId選択 | draw構造、実GPUはHOLD |
| R4-V5 | UV・標高 / 3D | 開口分割壁の表裏UV位相、天井実寸UV、標高500mを含むcamera/light boundsを一致 | 表裏UV数値、perspective/ortho、active/ghost/all | 数値回帰、実画像はHOLD |
| R4-V6 | 更新・選択 / 3D | 構造signature最小化、動的ray threshold、壁/開口layer独立、ARIA操作情報 | metadata/active階変更、遠近hit、layer全組合せ | unit/DOM回帰 |
| R4-V7 | Capture / 3D | GLB/texture readinessを待ち、失敗settled後に直列capture/exportする | pending/failed/unmount/連打、16:9 | PNG実decodeはHOLD |
| R4-D6 | 垂直物理 / Data | 床・壁・天井・支持什器のZ区間、開口union、外周shell厚0.16mを3D表示と一致 | 上下連続開口、低壁、撤去、外周0.02/0.09m | validation issue/test |
| R4-D7 | 自動什器 / Data | 6業態の必須種・実席数・正面方向・実shell・離隔・作業面・動線を同時成立。不成立はshortfallを明示 | 狭長/L字、局所/全面障害、微小/天井什器、複数階、決定論 | 既定6業態100点、targeted audit |
| R4-U1 | 操作面 / UI | mobile drawer、focus/inert、44px hit target、import状態、共有構造lockを一貫させる | narrow/coarse/reduced-motion/lock | DOM/CSS回帰、実画面はHOLD |
| R4-U2 | GLB管理 / UI | 内容検証後に保存・成功通知し、履歴/snapshot参照と孤児型GCを安全に扱う | broken GLB/image、Undo履歴、共有型clone、削除失敗 | asset unit/DOM回帰 |
| R4-P1 | 工程 / Root | Round 3 build/画像/hash/環境/採点を固定し、全Markdownリンクを検査 | 保存成果物のhash再確認 | `evidence/round3` |
| R4-P2 | 工程 / Root | Round 4のR5画像、build、hash、試験数、HOLDをRound 3と別名で固定 | hash再確認、docs link | `evidence/round4` |

## 現在の実装状況

- 2D R5固定成果物は独立再監査で9.5/10、P0/P1/P2=0。
- Data/Export/壁物理は独立再監査でP0/P1/P2=0。自動什器の対象スコープも再攻撃後P0=0、既定6業態は100点・非info指摘0・動線到達100%。
- 3DはR4-V4〜V7の機能回帰を完了し、StrictMode後の空シーンP0を実ブラウザで解消。実画面の視覚評価は34/100でAAA判定をHOLD。
- UIはmobile drawer、focus/inert、44px target、import状態、共有lock、GLB内容/容量/URI検証を実装。実ブラウザでJS error 0。
- 固定版はdocs link 17 index / 0 broken、21ファイル / 240テスト、lint、本番build、HTTP 200を通過。
- 残存P1は大量issue生成のO(n²)負荷、局所障害時の冷設外周干渉・レジ能力保持、多階垂直接続、3D材質/照明/造形。

## 統合順序

1. 各担当が対象ファイルと回帰テストを完了する。
2. Rootが競合、型、参照、active階配線、PDF scopeを統合する。
3. docs link、lint/typecheck、全Vitest、本番build、HTTP起動を安定状態で再実行する。
4. Round 4の2D/3D/UI/成果物画像を新しい名前で生成し、Round 3を上書きしない。
5. AAA Criticへコード変更を禁止したうえで固定hashを渡し、P0/P1と全軸を再採点する。
6. P0またはP1が残れば、同じIDの受入条件を変えず担当へ戻す。

## Round 4で合格扱いにしないもの

- テストだけ通り、画面/PDF/ZIPのscope表示が曖昧な状態
- 入口の代わりに任意のfrontageセルを暗黙seedする状態
- ghost表示だが非active階をクリック/移動できる状態
- 画像生成しただけで四辺連続性を満たさない材質
- 最新3D画像なしで露出・材質・積層遮蔽を推測採点すること

Round 4もAAA最終完了ではない。P1=0と各軸8.5/10以上を満たした後、編集拘束・壁接合・性能/視覚自動回帰の次ラウンドへ進む。
