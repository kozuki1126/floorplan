export type StoreType =
  | 'restaurant'
  | 'cafe'
  | 'apparel'
  | 'retail'
  | 'convenience'
  | 'supermarket';

export type FloorFinish = 'concrete' | 'oak' | 'terrazzo' | 'dark-tile';

export type FacadeStyle = 'contemporary' | 'minimal' | 'heritage' | 'industrial';

/** 外装材のPBR正本を選択する、保存互換な意匠プリセット。 */
export type FacadeMaterialPreset = 'warm-stone' | 'porcelain' | 'brushed-metal' | 'timber';

/** ガラスの分光的な見え方を選択する、保存互換な仕様。 */
export type FacadeGlassType = 'clear-low-e' | 'neutral' | 'bronze';

/** サイン照明の施工方式。 */
export type FacadeSignIllumination = 'none' | 'backlit' | 'halo' | 'projected';

/**
 * 外観立面の保存正本。形状そのものは外周・壁・開口から決定論的に導出し、
 * ここには意匠と割付の設計条件だけを保持する。
 */
export interface FacadeSpecification {
  style: FacadeStyle;
  /** 外装パネル・フレーム・金物・軒天へ展開するPBR材質プリセット。 */
  materialPreset: FacadeMaterialPreset;
  /** ガラスの色調・反射特性。 */
  glassType: FacadeGlassType;
  /** 基準モジュール幅（m）。 */
  preferredBayWidth: number;
  /** 端部調整後も超えない最大モジュール幅（m）。 */
  maximumBayWidth: number;
  /** 庇の壁面からの出（m）。0で庇なし。 */
  awningProjection: number;
  /** サイン帯の高さ（m）。 */
  signBandHeight: number;
  /** 表示するサイン文字。正規化時にtrimし、48文字へ制限する。 */
  signText: string;
  /** サイン照明の方式。 */
  signIllumination: FacadeSignIllumination;
  /** サイン文字高（m）。 */
  signLetterHeight: number;
  /** 腰壁・巾木帯の高さ（m）。 */
  plinthHeight: number;
  /** 正面立面に対する目標ガラス比率（0–1）。 */
  targetGlazingRatio: number;
  /**
   * 正面として優先する外周辺の保存identity。
   * 新規保存値は階IDに依存しない正規化geometry signature、旧保存値は互換用のedge ID。
   * 未指定時は外部開口と方位から自動選定する。
   */
  primaryEdgeId?: string;
  frameColor: string;
  panelColor: string;
  accentColor: string;
  glassTint: string;
}

export type ZoneKind =
  | 'entrance'
  | 'sales'
  | 'display'
  | 'dining'
  | 'kitchen'
  | 'checkout'
  | 'service'
  | 'circulation'
  | 'fitting'
  | 'storage'
  | 'staff'
  | 'office'
  | 'restroom'
  | 'receiving'
  | 'produce'
  | 'deli'
  | 'dairy'
  | 'frozen'
  | 'queue'
  | 'custom';

export interface Zone {
  id: string;
  name: string;
  kind: ZoneKind;
  levelId: string;
  /** 左上原点（背面側）からの位置 m */
  x: number;
  y: number;
  width: number;
  depth: number;
  /** 任意形状。未指定時は x/y/width/depth の矩形。値はゾーン左上からのローカル座標 m。 */
  polygon?: Point[];
  color: string;
  locked: boolean;
  required: boolean;
  notes: string;
}

export interface Point {
  x: number;
  y: number;
}

export type ProjectPhase = 'existing' | 'new' | 'demolish';

export interface Level {
  id: string;
  name: string;
  /** 基準FL（m）。 */
  elevation: number;
  /** 階高（m）。 */
  height: number;
  locked: boolean;
}

export type VerticalConnectionKind = 'stair' | 'elevator';
export type VerticalConnectionDirection = 'both' | 'from-to' | 'to-from';
export type StairConstructionType = 'steel-stringer' | 'rc-waist-slab';

/** 階段の施工検討に必要な計画寸法（すべて実寸）。 */
export interface StairSpecification {
  /** 構造・施工方式。旧保存データとの互換のため未指定を許容する。 */
  constructionType?: StairConstructionType;
  /** 手摺などを除いた有効幅（m）。 */
  clearWidth: number;
  /** 踏面（m）。 */
  treadDepth: number;
  /** 蹴上（m）。 */
  riserHeight: number;
  /** 接続階間の総段数。 */
  riserCount: number;
  /** 踊場の有効奥行（m）。 */
  landingDepth: number;
  /** 転落防止ガードの計画高さ（m）。 */
  guardHeight: number;
}

/** EVのシャフト・かご・乗降ロビーを確認するための計画寸法。 */
export interface ElevatorSpecification {
  shaftWidth: number;
  shaftDepth: number;
  /** かご内法幅（m）。 */
  carClearWidth: number;
  /** かご内法奥行（m）。 */
  carClearDepth: number;
  /** 有効出入口幅（m）。 */
  doorClearWidth: number;
  /** 出入口前面の計画クリア奥行（m）。 */
  frontClearDepth: number;
  /** 出入口の有効高さ（m）。旧データでは既定値から補完する。 */
  doorClearHeight?: number;
  /** かご内法高さ（m）。旧データでは既定値から補完する。 */
  carClearHeight?: number;
  /** 最下階FLからシャフト底までのピット深さ（m）。 */
  pitDepth?: number;
  /** 最上停止階FLからシャフト天井までのオーバーラン高さ（m）。 */
  overrunHeight?: number;
  /** 乗場敷居の見込み（m）。 */
  sillDepth?: number;
  /** 乗場敷居とかご敷居の計画隙間（m）。 */
  sillGap?: number;
}

/**
 * 階段・EVなど、別々の階の歩行可能領域を明示的に接続する要素。
 * from/to は各階平面上の乗降点（m）で、direction は避難時の通行方向を表す。
 */
export interface VerticalConnection {
  id: string;
  name: string;
  kind: VerticalConnectionKind;
  fromLevelId: string;
  toLevelId: string;
  from: Point;
  to: Point;
  /** 平面記号とクリアランスに使う実寸幅（m）。未指定時は種別既定値。 */
  width?: number;
  /** 平面記号とクリアランスに使う実寸奥行（m）。未指定時は種別既定値。 */
  depth?: number;
  /** kind=stair の施工計画値。旧データとの互換のため未登録を許容する。 */
  stairSpecification?: StairSpecification;
  /** kind=elevator の施工計画値。旧データとの互換のため未登録を許容する。 */
  elevatorSpecification?: ElevatorSpecification;
  /**
   * 停止／接続する階ID。未指定の旧データは端点間の全階を供用する。
   * EVは通過階を除外できるが、階段は安全上すべての通過階への踊場接続を必須とする。
   */
  servedLevelIds?: string[];
  direction: VerticalConnectionDirection;
  /** 車椅子利用者が自力で通行できる計画上の接続か。 */
  accessible: boolean;
  locked: boolean;
}

export interface MaterialDefinition {
  id: string;
  name: string;
  category: 'floor' | 'wall' | 'ceiling' | 'fixture' | 'glass' | 'metal' | 'custom';
  baseColor: string;
  roughness: number;
  metalness: number;
  opacity: number;
  /** テクスチャ1リピートの実寸（m）。 */
  textureScale: number;
  baseColorAssetId?: string;
  normalAssetId?: string;
  unitCostYen?: number;
}

export interface Wall {
  id: string;
  name: string;
  levelId: string;
  start: Point;
  end: Point;
  thickness: number;
  height: number;
  baseOffset: number;
  materialId?: string;
  phase: ProjectPhase;
  locked: boolean;
}

export type OpeningKind = 'door' | 'window' | 'passage';

export interface Opening {
  id: string;
  name: string;
  kind: OpeningKind;
  hostWallId: string;
  /** 壁始点から開口中心までの距離（m）。 */
  offset: number;
  width: number;
  height: number;
  sillHeight: number;
  /** 壁始点→終点で見た吊元。left=始点側、right=終点側。 */
  handing: 'left' | 'right';
  operation: 'swing-in' | 'swing-out' | 'sliding' | 'fixed' | 'none';
  /** 壁始点→終点の左法線側／右法線側のどちらへ開くか。旧データはoperationから推定する。 */
  opensToward?: 'positive-normal' | 'negative-normal';
  /** 開き戸・引戸の扉枚数。未指定の旧データは開き戸1枚、引戸2枚。 */
  leafCount?: 1 | 2;
  locked: boolean;
}

export interface Ceiling {
  id: string;
  name: string;
  levelId: string;
  x: number;
  y: number;
  width: number;
  depth: number;
  polygon?: Point[];
  elevation: number;
  thickness: number;
  materialId?: string;
  locked: boolean;
}

export type UtilityKind = 'power' | 'water' | 'drain' | 'gas' | 'exhaust' | 'refrigerant' | 'data';

export interface UtilityRequirement {
  kind: UtilityKind;
  label: string;
  capacity?: number;
  unit?: string;
}

export interface FixtureTypeDefinition {
  id: string;
  name: string;
  manufacturer?: string;
  model?: string;
  width: number;
  depth: number;
  height: number;
  assetModelId?: string;
  unitCostYen?: number;
  frontClearance: number;
  sideClearance: number;
  utilities: UtilityRequirement[];
}

export interface AssetModel {
  id: string;
  name: string;
  mimeType: 'model/gltf-binary' | 'image/png' | 'image/jpeg' | 'application/pdf' | 'image/svg+xml';
  /** 実データはIndexedDBへ保存し、JSONにはキーだけを保持する。 */
  storageKey: string;
  byteLength: number;
  updatedAt: string;
}

export interface Underlay {
  id: string;
  name: string;
  levelId: string;
  assetModelId: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
}

export type ViewTemplate = 'work' | 'coordination' | 'presentation' | 'walkthrough';
export type ViewProjection = 'perspective' | 'orthographic';

export interface LayerVisibility {
  spaces: boolean;
  walls: boolean;
  openings: boolean;
  ceilings: boolean;
  fixtures: boolean;
  obstacles: boolean;
  annotations: boolean;
  underlays: boolean;
}

export interface SectionBox {
  enabled: boolean;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface ViewSettings {
  template: ViewTemplate;
  projection: ViewProjection;
  layers: LayerVisibility;
  sectionBox: SectionBox;
  showShadows: boolean;
  showEdges: boolean;
  showGrid: boolean;
  exposure: number;
}

export type FixtureKind =
  | 'table2'
  | 'table4'
  | 'chair'
  | 'counter'
  | 'shelf'
  | 'rack'
  | 'register'
  | 'fridge'
  | 'freezer'
  | 'sink'
  | 'toilet'
  | 'washbasin'
  | 'stove'
  | 'sofa'
  | 'plant'
  | 'aircon'
  | 'custom';

export type FixtureShapeKey =
  | 'pos-compact'
  | 'pos-flat'
  | 'pos-self-checkout'
  | 'pos-checkout-lane-tower'
  | 'worktable-open'
  | 'cart-in-bagging-two-open-bays-reference'
  | 'refrigerated-island-four-side-open-reference'
  | 'worktable-no-backguard-removable-slat-reference'
  | 'worktable-backguard-shelf-open'
  | 'worktable-backguard-shelf-open-width-variant'
  | 'cabinet-solid'
  | 'checkout-flat-open-storage-reference'
  | 'checkout-cutaway-open-reference'
  | 'checkout-smalltop-open-reference'
  | 'checkout-w900-flat-open-isolated-reference'
  | 'spiral-mixer-closed-empty-reference'
  | 'gas-fryer-open-empty-closed-controls-reference'
  | 'stand-seven-rail-open-bay-reference'
  | 'induction-floor-single-plate-tall-backguard-static-reference'
  | 'freezer-single-glass-door-six-shelf-closed-reference'
  | 'shelf-back-open-two-box-sliding-storage-reference'
  | 'ticket-vender-64keys-closed-static-reference'
  | 'rollbox-cage-deployed-closed-bar-reference'
  | 'noodle-boiler-auto-lift-closed-shutter-reference'
  | 'proofer-ten-rail-closed-reference'
  | 'cart-in-disinfection-cabinet-ramp-reference'
  | 'linear-led-base-light-surface'
  | 'pos-compact-15-integrated-printer'
  | 'pos-flat-12-fixed18'
  | 'pos-portrait-156-fixed20'
  | 'sink-single'
  | 'sink-single-bg950-reference'
  | 'sink-double-bg950-reference'
  | 'sink-drainboard-right-backguard'
  | 'sink-multi'
  | 'sink-triple-backguard-open'
  | 'stove-tabletop'
  | 'stove-range'
  | 'gas-table-four-ring-backguard-nominal'
  | 'fridge-vertical'
  | 'blast-chiller-handleless-split-closed'
  | 'fridge-counter'
  | 'showcase-island'
  | 'showcase-island-open-glass'
  | 'refrigerated-open-three-shelf-glass-sides-reference'
  | 'hot-storage-glass-double-closed'
  | 'showcase-glass'
  | 'shelf-open'
  | 'cabinet-open-three-drawers'
  | 'rack-five-level-open-medium'
  | 'frameless-glass-counter-closed'
  | 'bookcase-six-bay-anchoring-reference'
  | 'shelf-gondola'
  | 'gondola-single-two-shelves'
  | 'gondola-double-net-empty-static'
  | 'gondola-double-board-empty-static'
  | 'gondola-single-board-empty-static'
  | 'gondola-single-mesh-base'
  | 'showcase-three-glass-mirror-closed'
  | 'combi-oven-static-glass-closed'
  | 'espresso-two-group-static'
  | 'induction-single-raised-rear-static'
  | 'coffee-grinder-empty-hopper-static'
  | 'shelf-cube-eight-open-upright'
  | 'basket-stand-three-tier-open'
  | 'cleaning-locker-single-door-closed'
  | 'chest-freezer-lid-closed'
  | 'wire-wagon-single-lowest-reference'
  | 'shelf-glass'
  | 'lateral-glass-showcase-closed'
  | 'aircon-cassette'
  | 'aircon-wall'
  | 'aircon-wall-closed-rounded'
  | 'paper-holder-dual-empty-wall-static'
  | 'hand-dryer-wall-open-static'
  | 'air-curtain-wall-horizontal-static'
  | 'baby-seat-wall-open-reference'
  | 'aircon-wall-dual-side-pods'
  | 'table-light'
  | 'dining-table-rounded-splayed'
  | 'washbasin-vessel'
  | 'toilet-tankless-closed'
  | 'chair-counter-high'
  | 'aircon-cassette-panel'
  | 'ceiling-cassette-compact-panel-visible'
  | 'ice-maker-undercounter'
  | 'microwave-counter'
  | 'dishwasher-undercounter'
  | 'rice-cooker-closed'
  | 'water-dispenser-counter'
  | 'digital-scale-counter'
  | 'fryer-counter'
  | 'electric-griddle-countertop'
  | 'rice-cart-low'
  | 'dish-cupboard-closed'
  | 'combi-oven-closed'
  | 'cold-worktable-closed'
  | 'coldtable-double-right-doors-left-unit-closed'
  | 'cold-freezer-worktable-closed'
  | 'coldtable-single-left-unit-closed'
  | 'showcase-sliding-glass-left-unit-closed'
  | 'fridge-four-door-split-freezer-closed'
  | 'fridge-four-door-single-refrigerator-closed'
  | 'handwash-dispenser-stand'
  | 'dual-inlet-wastebin'
  | 'sink-double-no-backguard'
  | 'signage-digital-a-frame-open'
  | 'shoe-mirror-stool-dual-ended'
  | 'fitting-room-curtainless-open-top'
  | 'garment-rack-h-base-min1160'
  | 'shopping-basket-perforated-folded'
  | 'shopping-cart-two-tier-empty'
  | 'three-seat-plywood-bench'
  | 'stand-support-chair-min600'
  | 'bakery-rack-cart-empty'
  | 'sign-brilliant-c-blank'
  | 'guide-pole-belt-stowed'
  | 'umbrella-stand-octo-open'
  | 'x-frame-dust-cart-open'
  | 'open-lift-dish-dispenser'
  | 'knife-board-cabinet-closed'
  | 'tea-dispenser-counter';

export type FixturePlacementMode = 'floor' | 'surface' | 'ceiling' | 'wall';

export interface Fixture {
  id: string;
  /** Authored adjustment provenance; never a native model permission. */
  adjustment?: { kind: 'countertop-height'|'gap-filler'|'custom-dimension'; referencePresetId?: string; reason: string };
  name: string;
  kind: FixtureKind;
  levelId: string;
  /** 実寸プリセットID（メーカー公称寸法ベース等） */
  assetPresetId?: string;
  fixtureTypeId?: string;
  manufacturer?: string;
  model?: string;
  sourceUrl?: string;
  /** 3D形状プロファイル。実寸プリセットから設定される。 */
  shapeKey?: FixtureShapeKey;
  /** 設置方式。surface は台・テーブル等への載置に対応する。 */
  placementMode?: FixturePlacementMode;
  /** 載置先什器。座標は平面上の絶対値で、支持什器の移動時に追従する。 */
  supportFixtureId?: string;
  /** 壁付け機器の明示支持壁と、壁始点→終点の左法線側(+1)/右側(-1)。 */
  hostWallId?: string;
  hostWallSide?: -1 | 1;
  /** 壁付け機器の入力FL下端高さ(m)。未指定時は従来の参考高さ。施工認証値ではない。 */
  wallMountBaseElevation?: number;
  /** 左上原点からの位置 m（回転前のローカル寸法） */
  x: number;
  y: number;
  width: number;
  depth: number;
  height?: number;
  /** 度。UI操作では30度単位。 */
  rotation: number;
  color: string;
  phase?: ProjectPhase;
  unitCostYen?: number;
  locked: boolean;
}

export type ObstacleKind = 'column' | 'shaft' | 'equipment' | 'blocked' | 'door' | 'window';

export interface Obstacle {
  id: string;
  name: string;
  kind: ObstacleKind;
  levelId: string;
  /** 左上原点からの位置 m */
  x: number;
  y: number;
  width: number;
  depth: number;
  locked: boolean;
}

/**
 * v4建物外形の1つの閉じた境界。終点に始点を重ねずに保存する。
 * 数学座標系でouterは反時計回り（正の符号付き面積）、holeは時計回りに正規化する。
 */
export interface FootprintRingV4 {
  /** 編集を通して保持する永続ID。欠損した移行データだけ正規化時に決定的IDを付与する。 */
  id: string;
  points: Point[];
}

/** 1棟または1つの連続した建築ボリューム。 */
export interface FootprintRegionV4 {
  /** 編集を通して保持する永続ID。 */
  id: string;
  /** 階別overrideで、このregionが継承・後退するbase regionの永続ID。新設棟は未指定。 */
  sourceRegionId?: string;
  outer: FootprintRingV4;
  /** 中庭・吹抜けなど、建築面積から除外される内周。 */
  holes: FootprintRingV4[];
}

/** 同一階で有効な、互いに重ならない1棟以上の建物外形。 */
export interface FootprintSetV4 {
  /** 編集を通して保持する永続ID。 */
  id: string;
  regions: FootprintRegionV4[];
}

export interface LevelFootprintOverrideV4 {
  /** 編集を通して保持する永続ID。 */
  id: string;
  levelId: string;
  footprint: FootprintSetV4;
}

/**
 * 複数棟・中庭・階別セットバックを表現するプロジェクト外形v4。
 * 旧shellPolygonは互換表示用として残し、v4対応処理ではこちらを優先する。
 */
export interface ProjectFootprintV4 {
  schemaVersion: 4;
  coordinateUnit: 'm';
  base: FootprintSetV4;
  levelOverrides: LevelFootprintOverrideV4[];
}

/** Immutable sample-origin planning reference, not a placed entity or a verified SKU. */
export interface SamplePlanningGap {
  readonly key: string;
  readonly label: string;
  readonly priority: 'P0' | 'P1' | 'P2';
  readonly backlogIds: readonly string[];
  readonly reason: string;
  readonly sizeBasis?: string;
  readonly state: 'unplaced-reference';
  readonly rectMm?: readonly [number, number, number, number];
  readonly candidateReference?: { readonly label: string; readonly state: 'unregistered-reference' };
}
/** A dimensional layout trial memo. Not a gap, quantity, product admission or demand fulfillment. */
export interface SamplePlanningMemo {
  readonly key: string;
  readonly label: string;
  readonly detail: string;
  readonly backlogIds?: readonly string[];
  readonly state: 'layout-trial-not-fulfillment';
}
export interface SamplePlanningReferenceV1 {
  readonly schemaVersion: 1;
  readonly origin: {
    readonly sampleId: string;
    readonly sourceVersion: string;
    readonly sourceLevelId: string;
    readonly originalFootprintMm: readonly [number, number];
    readonly sourceKind: 'builtin-business-sample';
  };
  /** Exact canonical geometry at import; comparison aid, not a signature of trust. */
  readonly baselineLayoutKey: string;
  readonly gaps: readonly SamplePlanningGap[];
  readonly planningMemos?: readonly SamplePlanningMemo[];
}

/** Optional v1 commercial-tenant reference, independent of the building footprint. */
export type TenantEvidenceV1 =
  | { state: 'unknown' }
  | { state: 'reference'; label: string; documentRef?: string; recordedOn?: string };
export type TenantBoundaryRoleV1 = 'mall-front' | 'service' | 'party-wall' | 'exterior' | 'unknown';
export type TenantReferenceOwnerV1 = 'landlord' | 'tenant' | 'shared' | 'unknown';
export interface TenantVertexV1 extends Point { id: string; }
export interface TenantBoundaryEdgeV1 {
  id: string;
  startVertexId: string;
  endVertexId: string;
  role: TenantBoundaryRoleV1;
  owner: TenantReferenceOwnerV1;
  evidence: TenantEvidenceV1;
}
export interface TenantCommonAreaV1 {
  id: string;
  name: string;
  polygon: Point[];
  evidence: TenantEvidenceV1;
}
export interface TenantFixedReferenceV1 {
  id: string;
  name: string;
  kind: 'column' | 'shaft' | 'beam' | 'ceiling' | 'partition' | 'other';
  /** Always landlord-owned reference; separate from authored walls/obstacles. */
  owner: 'landlord';
  polygon: Point[];
  /** Both null when vertical extent is unknown; relative to the selected level FL in m. */
  bottomFlM: number | null;
  topFlM: number | null;
  evidence: TenantEvidenceV1;
}
export interface TenantHeightLimitV1 {
  id: string;
  name: string;
  polygon: Point[];
  /** Null explicitly means no verified limit; not unlimited. */
  maxFlM: number | null;
  evidence: TenantEvidenceV1;
}
export interface TenantUtilityHandoffV1 {
  id: string;
  name: string;
  kind: UtilityKind;
  /** Relative to selected level FL. Null means location unknown. */
  location: (Point & { flM: number }) | null;
  /** Null means capacity unknown, not zero or unlimited. */
  capacity: { value: number; unit: string } | null;
  evidence: TenantEvidenceV1;
}
export interface TenantContextV1 {
  schemaVersion: 1;
  coordinateUnit: 'm';
  mode: 'commercial-tenant';
  id: string;
  levelId: string;
  facilityName: string;
  unitName: string;
  evidence: TenantEvidenceV1;
  /** Ordered ring without repeated closing vertex; IDs persist through edits. */
  vertices: TenantVertexV1[];
  /** Exactly one directed edge per adjacent vertex pair, same order as ring. */
  edges: TenantBoundaryEdgeV1[];
  /** Must reference a mall-front edge, or null if not yet identified. */
  primaryFrontEdgeId: string | null;
  commonAreas: TenantCommonAreaV1[];
  fixedReferences: TenantFixedReferenceV1[];
  heightLimits: TenantHeightLimitV1[];
  utilityHandoffs: TenantUtilityHandoffV1[];
}

export interface TenantFrontageRectMm {
 startStationMm:number;endStationMm:number;bottomFlMm:number;topFlMm:number;
}
type TenantFrontageElementBaseV1={id:string;evidence:TenantEvidenceV1};
export type TenantFrontageElementV1 =
 | (TenantFrontageElementBaseV1 & {kind:'panel';panelKind:'glass'|'opaque';rect:TenantFrontageRectMm})
 | (TenantFrontageElementBaseV1 & {kind:'entrance';rect:TenantFrontageRectMm})
 | (TenantFrontageElementBaseV1 & {kind:'sign';rect:TenantFrontageRectMm})
 | (TenantFrontageElementBaseV1 & {kind:'security-shutter';pose:'closed-reference';entranceId:string;rect:TenantFrontageRectMm})
 | (TenantFrontageElementBaseV1 & {kind:'unknown';rect:TenantFrontageRectMm|null});
/** Authored conceptual master. Not an approved facade, lease or construction design. */
export interface TenantFrontageLayoutV1 {
 schemaVersion:1;coordinateUnit:'mm';id:string;tenantId:string;levelId:string;edgeId:string;
 /** Authored concept height; null means missing, never unlimited. */
 heightMm:number|null;
 evidence:TenantEvidenceV1;
 elements:TenantFrontageElementV1[];
}

/** Explicit physical finish assignment. Independent of semantic planning zones. */
export interface FloorFinishPointMmV1 { xMm:number; yMm:number }
export interface FloorFinishRegionV1 {
  id:string;
  levelId:string;
  footprintRegionId:string;
  /** Absolute polygon in mm; V1 admits four rectangular corners on 0.1 mm grid. */
  polygonMm:FloorFinishPointMmV1[];
  material:{kind:'procedural';preset:FloorFinish}|{kind:'registered-floor';materialId:string};
  /** Frozen provenance only. Changing/deleting a zone never moves the physical assignment. */
  origin:{kind:'manual'}|{kind:'zone-copy';zoneId:string;snapshotPolygonMm:FloorFinishPointMmV1[]};
}
export interface FloorFinishRegionsV1 {
  schemaVersion:1;
  coordinateUnit:'mm';
  regions:FloorFinishRegionV1[];
}

export interface StoreProject {
  id: string;
  name: string;
  storeType: StoreType;
  /** 間口 m */
  frontage: number;
  /** 奥行 m */
  depth: number;
  /** 店舗外形。未指定時は frontage/depth の矩形。値は左上原点からのローカル座標 m。 */
  shellPolygon?: Point[];
  /** 複数棟・内周・階別外形に対応した正規化済みv4モデル。 */
  footprint?: ProjectFootprintV4;
  /** 天井高 m */
  ceilingHeight: number;
  /** 地盤面から床仕上げ面までの高さ m */
  floorElevation: number;
  floorFinish: FloorFinish;
  /** Optional explicit physical floor finish master; global floorFinish remains the fallback. */
  floorFinishRegionsV1?: FloorFinishRegionsV1;
  /** 外観・ファサードの割付と意匠条件。旧データは既定値で補完する。 */
  facade?: FacadeSpecification;
  /** Optional commercial lease context; absent means legacy standalone. */
  tenantContext?: TenantContextV1;
  /** Authored conceptual frontage rows; inspect against current context before any use. */
  tenantFrontageLayouts?: TenantFrontageLayoutV1[];
  /** Optional general-air-return mounting plan references; never fixtures or tenant utility handoffs. */
  ventilationMountReferencesV1?: import('./lib/gvfrMountReferenceV1').GvfrMountReferenceV1[];
  /** Optional facility coordination reference metadata only; never physical connection/approval. */
  tenantServiceReferenceLinksV1?: import('./lib/tenantServiceReferenceCoordinationV1').TenantServiceReferenceLinkV1[];
  /** Independent general-air-return handoff reference records (not kitchen exhaust). */
  tenantAirReturnHandoffReferencesV1?: import('./lib/tenantServiceReferenceCoordinationV1').TenantAirReturnHandoffReferenceV1[];
  /** 想定来店客数 /日 */
  expectedCustomers: number;
  staffCount: number;
  budgetYen: number;
  /** 主通路の設計目標 m */
  aisleWidth: number;
  notes: string;
  /** Original planning-only reservations. No fixture/count/cost/placement semantics. */
  planningReference?: SamplePlanningReferenceV1;
}

/** 保存・交換用のドキュメント（v4スキーマ） */
export interface FloorplanDocument {
  app: 'floorplan';
  version: 4;
  project: StoreProject;
  levels: Level[];
  verticalConnections: VerticalConnection[];
  zones: Zone[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  fixtures: Fixture[];
  fixtureTypes: FixtureTypeDefinition[];
  obstacles: Obstacle[];
  materials: MaterialDefinition[];
  assets: AssetModel[];
  underlays: Underlay[];
  viewSettings: ViewSettings;
  updatedAt: string;
}

export interface Snapshot {
  id: string;
  label: string;
  savedAt: string;
  document: FloorplanDocument;
}

export type IssueSeverity = 'error' | 'warn' | 'info';

export interface ValidationSourceSelection {
  type: 'vertical-connection' | 'zone' | 'fixture' | 'obstacle' | 'wall' | 'opening' | 'ceiling';
  id: string;
  relatedIds?: string[];
}

/** Transient viewport focus derived from one validation issue; never persisted as document data. */
export interface ValidationFocus {
  issueId: string;
  levelId: string;
  sourceSelection: ValidationSourceSelection;
  sourceLabel: string;
}

export interface ValidationIssue {
  /** Deterministic diagnostic identity for cross-renderer/source-linked issues. */
  diagnosticId?: string;
  severity: IssueSeverity;
  message: string;
  /** issueが属する階。全館帳票から階別指摘を安全に抽出するために使用する。 */
  levelId?: string;
  targetId?: string;
  targetType?: 'zone' | 'fixture' | 'obstacle' | 'wall' | 'opening' | 'ceiling';
  category?: 'geometry' | 'accessibility' | 'egress' | 'equipment' | 'cost' | 'code' | 'recommendation' | 'experience';
  ruleId?: string;
  sourceLabel?: string;
  sourceUrl?: string;
  /** Source object to focus even when it is not part of the 2D entity Selection union. */
  sourceSelection?: ValidationSourceSelection;
}

export interface ValidationResult {
  issues: ValidationIssue[];
  /** 0〜100 */
  score: number;
}

export type Selection =
  | { type: 'zone'; id: string }
  | { type: 'fixture'; id: string }
  | { type: 'obstacle'; id: string }
  | { type: 'wall'; id: string }
  | { type: 'opening'; id: string }
  | { type: 'ceiling'; id: string }
  | null;

export type EntitySelection = Exclude<Selection, null>;

export interface GestureFinalUpdate {
  fixtureId: string;
  patch: Partial<Fixture>;
}

export type ViewMode = 'plan' | 'split' | 'three';

/** Explicit opt-in CG artifact policy; never saved in the project or applied to ordinary GLB. */
export type CgGlbExportOptions = Readonly<{ ceilingPolicy: 'include-registered' | 'omit-cutaway' }>;

export interface SceneExportHandle {
  exportGlb: (cgOptions?: CgGlbExportOptions) => Promise<Blob>;
  capturePng: () => Promise<Blob>;
  resetCamera: () => void;
  setCameraPreset: (preset: 'iso' | 'top' | 'front' | 'walk') => void;
}

let counter = 0;

export function uid(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
