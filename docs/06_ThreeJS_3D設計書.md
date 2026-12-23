# Three.js 3D設計書

## 1. 方針

Three.jsを直接利用し、Reactは状態受渡しとライフサイクルを担当する。2D、3D、検証、GLBは同じ `FloorplanDocument`、階高、支持関係、配置モードを参照し、表示専用の補正値を一次データへ書き戻さない。

## 2. シーングラフ

```text
Scene
├─ LightingRoot              環境光・主光・補助光
├─ ModelRoot                 GLB出力対象
│  ├─ Level_Model_<id>       Level.elevationへ積層
│  │  ├─ Shell / Zones / Walls / Openings / Ceilings
│  │  └─ ProceduralFixtures
│  └─ Imported_<asset>       IndexedDB GLBの表示clone
├─ HelperRoot                出力対象外
│  ├─ Grid / ContextGround / ContactShadows
│  └─ ArchitecturalHelpers
└─ SelectionRoot             選択輪郭・移動/回転ガイド
```

階表示は `active-only`、`ghost`、`all` の3モードを持つ。非表示階とghost階は選択・変形のraycast対象から除外し、表示状態の切替後も本来のopacity、depth、shadow設定を復元する。

## 3. 座標と鉛直配置

- 1 Three.js unit = 1m。2D `x/y` をThree.js `X/Z`、高さを `Y` へ写像する。
- 2D背面左原点は区画中心原点へ変換し、ワールドYは `Level.elevation + 階内ローカル高さ` とする。
- 壁、ゾーン間仕切、柱・シャフトは authored `Level.height` を使用し、表示都合の2.35m固定値へ縮めない。
- `floor` 什器はFL、`surface` は支持物上端、`wall` / `ceiling` は重なる最も低い authored ceiling 下面を基準にクリアランスを確保する。
- Procedural、imported GLB、選択輪郭、保持更新、GLB stagingは同じ配置関数を通す。

## 4. ジオメトリと材質

- 外形床と任意形状天井はpolygon slab、壁は開口で分割した実厚segment、扉・窓・通路は種別別の記号/枠/選択proxyを生成する。
- 什器は実寸プリセットとshape profileから決定論的なmid-poly形状を生成し、ユーザーGLBが利用可能な場合だけprocedural proxyを置換する。
- 床材はbase color、height/bump、normal、roughnessを責務分離したPBR材質とし、oak、concrete、terrazzo、dark tileを実寸repeatで生成する。
- 生成textureは論理周期を `size - 1` texelとし、最後の行・列を先頭から複製する。albedoはsRGB、roughness / metalness / normal / heightはlinear-dataとし、全channelの対辺byte一致をテストする。壁segmentはrepeat値を共有材質へ上書きしないよう材質を分離する。
- 生成材、ユーザー画像、import GLB内textureはrenderer能力を超えないanisotropy（viewport上限8）を適用する。色textureのcolor spaceは変更せず、法線等のdata textureへsRGB変換を掛けない。
- 詳細LODでは接地影を付加し、軽量LODと高密度データでは不要な装飾を抑える。
- 非著者のpendant、plant、wall art、tableware等は `presentation` / `walkthrough` templateだけで生成する。`work` / `coordination` は著者什器と承認済みGLBだけを表示し、演出geometryを生成しない。
- 演出中は3D画面左上へ「演出レイヤー ON・非実体」を常時表示する。演出groupと全子孫は `visualizationOnly=true`、`authored=false`、`scheduleExcluded`、`validationExcluded`、`exportExcluded` を持ち、raycast対象にも含めない。

## 5. カメラ、選択、アクセシビリティ

- PerspectiveCamera、OrbitControls、damping、iso/top/front/walkプリセット、自動fit、section boxを使用する。
- 軽量LODは階ごとにbody、silhouette、front-direction cueの3 instanced draw unitへ固定する。bodyは照明・露出から独立したunlit instance colorで描き、知覚的sRGB HSLの明度0.42〜0.72を保証する。BoxGeometryにcolor attributeは無いため、instanceColorを0倍する`material.vertexColors`は有効化しない。front cueはlocal -Z（2D什器の上辺＝正面）を示す。cueは選択・raycast・GLB出力から除外する。
- canvasはフォーカス可能とし、矢印pan、Q/E orbit、`+/-` zoom、Home reset、N/P entity cycleを提供する。walk時のWASD/矢印はフォーカス中のcanvasだけへ限定する。
- pointer選択時にもcanvasへfocusを戻し、選択結果を `aria-live` で通知する。Shift-clickはpointerupまで遅延し、ドラッグとtoggle選択を混同しない。
- 編集/閲覧またはLOD切替時は、新しい品質状態を押下状態へ即時反映し、scene構築が完了するまでpanel/canvasを `aria-busy=true` として「3D品質を切替中」を通知する。
- passageのように可視面を持たない要素には、色・深度を書かない選択proxyを置く。不可視祖先または `ignoreRaycast` のhelper hitは採用しない。
- `pointercancel`、window blur、capture喪失でdrag、pointer capture、Undo gestureを必ず終了する。

## 6. 描画、キャッシュ、性能

- requestAnimationFrameは無条件常駐させず、入力、controls damping、状態変更時にinvalidateする。
- 通常メモリ端末では編集idleを1 taskずつ使い、詳細表示に必要な決定論的PBRのCPU source byteだけを先行生成する。prewarm queueは呼出し同期中にworkを実行せず、mode変更時に未実行taskをcancelする。Texture/WebGL resourceは生成せず、低メモリ端末ではprewarmせずcacheを即解放する。
- 構造signatureと什器geometry signatureが同じ場合はscene全再構築を避け、位置・回転・階・支持高さだけを保持更新する。
- GLB parseはasset signature単位でcacheし、cloneして使用する。置換済みprocedural proxyを非表示にして二重描画・二重出力を防ぐ。
- ResizeObserverで追従し、devicePixelRatioは上限2、shadow mapとanisotropyはGPU能力へ制限する。什器160件超では軽量LODを優先する。
- 250/500件の最終合否は1440pの実GPU計測で決め、CPU構築時間だけをFPS合格の代用にしない。

## 7. PNG / GLB出力

- PNG captureは画面上で3D panelが非表示でも、1600×900のoffscreen描画へ一時的に切替え、camera aspectとrenderer sizeを復元する。`visualizationOnly` stagingはcapture中だけ非表示にし、完了・失敗のどちらでも元の可視状態へ復元する。
- GLTFExporterはbinaryモードを使い、選択、grid、context、contact shadow、light、camera、pick proxyなど `exportExcluded` helperを除外する。
- metadataへgenerator、単位、プロジェクト名、業態を保存する。読み込みGLBは表示位置のwrapperを一度だけstagingへ含める。

## 8. 物理・検証

- walkは回転什器polygon、壁、柱、シャフト、既存設備を考慮し、通過可能開口だけ壁を横断できる。
- 什器同士の警告は回転済み平面形状と鉛直区間が共に重なる場合だけ出す。床什器と頭上設備を平面位置だけで衝突扱いしない。
- authored ceiling slabとの体積干渉、階高超過、低い天井付機器、壁付高さ、支持DAGを検証する。
- 壁付什器は同階・同じ高さにある開口部を除いた実壁体、または外周壁面への近接を必須とし、室中央へ浮かせた配置をエラーにする。その他の什器は、扉・窓・通路の水平/鉛直開口volumeを差し引いた内部壁体との干渉を検出する。
- レベルまたは個別entityがlockedの場合、カメラと選択は許可しても変形は開始しない。

## 9. 障害時とリソース解放

- WebGL初期化・描画失敗は3D Error Boundary内へ閉じ込め、2D、保存、検証、文書出力を継続する。
- user GLBのdecode失敗時は実寸procedural proxyを維持し、全体sceneを失敗させない。
- decode成功後も、可視・color-writing mesh、有限かつ非退化boundsを監査する。cameraだけ、全mesh非表示、完全透明、NaN/ゼロ寸法のassetは置換成功とせずprocedural proxyを維持する。
- 再構築とunmountではGeometry、Material、Texture、PMREM、renderer、controls、observer、animation frameを解放する。idle prewarmはmode変更でcancelし、CPU source cacheはviewport teardownまたはlow-memory遷移で明示解放する。
- 実ブラウザ画像、GPU性能、透明sortを取得できない環境では合格を推測せず、視覚/性能ゲートをHOLDとして記録する。
