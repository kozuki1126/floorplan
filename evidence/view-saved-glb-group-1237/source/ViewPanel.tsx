import { isBuiltinAssetStorageKey } from '../lib/builtinAssets';
import './ViewPanelLevelAttributes.css';
import './ViewPanelFacadeKpiCompact.css';
import './ViewPanelSingleFloorVertical.css';
import './ViewPanelLayerGrid.css';
import './ViewPanelSavedGlbGroup.css';
import {ViewSectionBoxControls} from './ViewSectionBoxControls';
import {ModelAssetLibraryRow} from './ModelAssetLibraryRow';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FileImage, Layers3, Plus, Upload } from 'lucide-react';
import { MAX_LEVEL_ELEVATION, MAX_LEVEL_HEIGHT, MIN_LEVEL_ELEVATION, MIN_LEVEL_HEIGHT } from '../lib/levels';
import {
  DEFAULT_ELEVATOR_SPECIFICATION,
  DEFAULT_STAIR_SPECIFICATION,
  hasMeaningfulVerticalRise,
  MIN_VERTICAL_CONNECTION_RISE,
} from '../lib/verticalConnections';
import { deriveVerticalConnectionDesign } from '../lib/verticalCirculationDesign';
import { deriveFacadeDesign, facadeStoreyRoleForLevel } from '../lib/facadeDesign';
import {
  facadeGlassTypeLabel,
  facadeMaterialPresetLabel,
  facadeSignIlluminationLabel,
  normalizeFacadeSpecification,
} from '../lib/facadeSettings';
import type { AssetModel, Level, Opening, StairSpecification, StoreProject, Underlay, VerticalConnection, ViewMode, ViewSettings, Wall } from '../types';

interface ViewPanelProps {
  /** 全体の閲覧モード。カメラ・表示設定は操作できるが、設計データは変更しない。 */
  readOnly?: boolean;
  /** Explicit committed App mode. Omitted callers retain legacy order. */
  viewMode?: ViewMode;
  project: StoreProject;
  levels: Level[];
  walls?: readonly Wall[];
  openings?: readonly Opening[];
  verticalConnections: VerticalConnection[];
  activeLevelId: string;
  onActiveLevel: (id: string) => void;
  assets: AssetModel[];
  underlays: Underlay[];
  settings: ViewSettings;
  onUpdate: (patch: Partial<ViewSettings>) => void;
  onUpdateProject?: (patch: Partial<StoreProject>) => void | Promise<unknown>;
  onTemplate: (template: ViewSettings['template']) => void;
  walkthroughSidecar?: ReactNode;
  onImportAsset: (file: File, role: 'underlay' | 'model') => Promise<void>;
  modelImportDisabled: boolean;
  selectedFixtureName?: string;
  selectedFixtureAssetId?: string;
  assetUsage: Record<string, ModelAssetUsage>;
  onAssignModelAsset: (assetId: string) => void | Promise<void>;
  onDeleteModelAsset: (assetId: string) => Promise<boolean>;
  onUpdateUnderlay: (id: string, patch: Partial<Underlay>) => void;
  onDeleteUnderlay: (id: string) => void;
  onAddLevel: () => void;
  onUpdateLevel: (id: string, patch: Partial<Level>) => void;
  onAddVerticalConnection: (toLevelId: string, kind: VerticalConnection['kind']) => void;
  onUpdateVerticalConnection: (id: string, patch: Partial<VerticalConnection>) => void;
  onDeleteVerticalConnection: (id: string) => void;
}

export interface ModelAssetUsage {
  currentReferences: number;
  recoveryReferences: number;
}

export type AssetImportStatus = { state: 'pending' | 'success' | 'error' | 'info'; message: string };

export function formatAssetSize(byteLength: number): string {
  if (byteLength < 1024) return `${byteLength} B`;
  if (byteLength < 1024 * 1024) return `${(byteLength / 1024).toFixed(byteLength < 10 * 1024 ? 1 : 0)} KB`;
  return `${(byteLength / (1024 * 1024)).toFixed(byteLength < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

export async function completeAssetImport(
  file: File,
  role: 'underlay' | 'model',
  onImportAsset: ViewPanelProps['onImportAsset'],
): Promise<AssetImportStatus> {
  const label = role === 'underlay' ? '画像下図' : 'GLBモデル';
  try {
    await onImportAsset(file, role);
    return { state: 'success', message: `${label}「${file.name}」を読み込みました` };
  } catch (error) {
    return {
      state: 'error',
      message: `${label}の読み込みに失敗: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

const LAYER_LABELS: Record<keyof ViewSettings['layers'], string> = {
  spaces: '空間・ゾーン',
  walls: '壁',
  openings: '扉・窓・開口',
  ceilings: '天井',
  fixtures: '什器・設備',
  obstacles: '柱・障害物',
  annotations: '寸法・注記・グリッド',
  underlays: '下図',
};

export function ViewPanel({
  readOnly = false,
  viewMode,
  project,
  levels,
  walls = [],
  openings = [],
  verticalConnections,
  activeLevelId,
  onActiveLevel,
  assets,
  underlays,
  settings,
  onUpdate,
  onUpdateProject,
  onTemplate,
  walkthroughSidecar,
  onImportAsset,
  modelImportDisabled,
  selectedFixtureName,
  selectedFixtureAssetId,
  assetUsage,
  onAssignModelAsset,
  onDeleteModelAsset,
  onUpdateUnderlay,
  onDeleteUnderlay,
  onAddLevel,
  onUpdateLevel,
  onAddVerticalConnection,
  onUpdateVerticalConnection,
  onDeleteVerticalConnection,
}: ViewPanelProps) {
  const activeLevel = levels.find((level) => level.id === activeLevelId) ?? levels[0];
  const activeLevelIndex = Math.max(0, levels.findIndex((level) => level.id === activeLevel?.id));
  const [assetImport, setAssetImport] = useState<AssetImportStatus | null>(null);
  const [displayTemplate, setDisplayTemplate] = useState<ViewSettings['template']>(settings.template);
  const otherLevels = levels.filter((level) => level.id !== activeLevel?.id);
  const verticalTargetLevels = activeLevel
    ? otherLevels.filter((level) => hasMeaningfulVerticalRise(levels, activeLevel.id, level.id))
    : [];
  const activeConnections = verticalConnections.filter((connection) => {
    if (!activeLevel) return false;
    if (connection.servedLevelIds) return connection.servedLevelIds.includes(activeLevel.id);
    const fromElevation = levels.find((level) => level.id === connection.fromLevelId)?.elevation;
    const toElevation = levels.find((level) => level.id === connection.toLevelId)?.elevation;
    if (!Number.isFinite(fromElevation) || !Number.isFinite(toElevation)) return false;
    return activeLevel.elevation >= Math.min(fromElevation!, toElevation!)
      && activeLevel.elevation <= Math.max(fromElevation!, toElevation!);
  });
  const singleFloorWithoutConnections = levels.length === 1 && Boolean(activeLevel) && otherLevels.length === 0 && verticalConnections.length === 0 && activeConnections.length === 0;
  const facade = normalizeFacadeSpecification(project.facade);
  const facadeDesignResult = activeLevel ? deriveFacadeDesign({
    project,
    level: activeLevel,
    walls,
    openings,
    storeyRole: facadeStoreyRoleForLevel(levels, activeLevel.id),
  }) : null;
  const facadeDesign = facadeDesignResult?.ok ? facadeDesignResult.design : null;
  const [verticalTargetLevelId, setVerticalTargetLevelId] = useState(() => verticalTargetLevels[0]?.id ?? '');
  const [assetActionId, setAssetActionId] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const importInFlightRef = useRef(false);
  const importRequestRef = useRef(0);
  useEffect(() => {
    setDisplayTemplate(settings.template);
  }, [settings.template]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      importRequestRef.current += 1;
      importInFlightRef.current = false;
    };
  }, []);
  useEffect(() => {
    if (!verticalTargetLevels.some((level) => level.id === verticalTargetLevelId)) setVerticalTargetLevelId(verticalTargetLevels[0]?.id ?? '');
  }, [verticalTargetLevels, verticalTargetLevelId]);
  const modelAssets = assets.filter((asset) => asset.mimeType === 'model/gltf-binary');
  const importAsset = async (file: File, role: 'underlay' | 'model') => {
    if (importInFlightRef.current) return;
    importInFlightRef.current = true;
    const request = ++importRequestRef.current;
    const label = role === 'underlay' ? '画像下図' : 'GLBモデル';
    setAssetImport({ state: 'pending', message: `${label}「${file.name}」を読み込み中…` });
    const result = await completeAssetImport(file, role, onImportAsset);
    if (mountedRef.current && request === importRequestRef.current) setAssetImport(result);
    if (request === importRequestRef.current) importInFlightRef.current = false;
  };
  const importPending = assetImport?.state === 'pending';
  const runAssetAssignment = async (asset: AssetModel) => {
    setAssetActionId(asset.id);
    setAssetImport({ state: 'pending', message: `「${asset.name}」を${selectedFixtureName ?? '選択什器'}へ割り当て中…` });
    try {
      await onAssignModelAsset(asset.id);
      if (mountedRef.current) setAssetImport({ state: 'success', message: `「${asset.name}」を${selectedFixtureName ?? '選択什器'}へ割り当てました` });
    } catch (error) {
      if (mountedRef.current) setAssetImport({ state: 'error', message: `GLBの割り当てに失敗: ${error instanceof Error ? error.message : String(error)}` });
    } finally {
      if (mountedRef.current) setAssetActionId(null);
    }
  };
  const runAssetDeletion = async (asset: AssetModel) => {
    setAssetActionId(asset.id);
    setAssetImport({ state: 'pending', message: `未使用GLB「${asset.name}」を削除中…` });
    try {
      const deleted = await onDeleteModelAsset(asset.id);
      if (mountedRef.current) setAssetImport(deleted
        ? { state: 'success', message: `未使用GLB「${asset.name}」を完全に削除しました` }
        : { state: 'info', message: `「${asset.name}」の削除をキャンセルしました` });
    } catch (error) {
      if (mountedRef.current) setAssetImport({ state: 'error', message: `GLBの削除に失敗: ${error instanceof Error ? error.message : String(error)}` });
    } finally {
      if (mountedRef.current) setAssetActionId(null);
    }
  };
  // Only 2D plan viewing is task-first. Three/split and editing keep the legacy order.
  const planViewing = readOnly && viewMode === 'plan';
  // Viewing-only, multiple models. Editable/direct actions and Three/split
  // retain exactly the original library node, without a wrapping disclosure.
  const compactSavedGlb = planViewing && modelAssets.length>1;
  const builtinGlbCount=compactSavedGlb?modelAssets.filter(asset=>isBuiltinAssetStorageKey(asset.storageKey)).length:0;
  const protectedGlbCount=compactSavedGlb?modelAssets.filter(asset=>{const usage=assetUsage[asset.id];return !!usage&&usage.currentReferences+usage.recoveryReferences>0;}).length:0;
  const selectedModelAsset=compactSavedGlb?modelAssets.find(asset=>asset.id===selectedFixtureAssetId):undefined;
  const savedModelLibrary=(
    <div className="model-asset-library" aria-label="保存済みGLBライブラリ">
      <div className="block-header">
        <strong>保存済みGLB（{modelAssets.length}）</strong>
        <span className="unit">{selectedFixtureName ? `割当先: ${selectedFixtureName}` : '什器を選択して再利用'}</span>
      </div>
      {modelAssets.length === 0 && <p className="empty">GLBを読み込むと、ここから別の什器にも再利用できます。</p>}
      <ul className="model-asset-list">
        {modelAssets.map((asset) => (
          <ModelAssetLibraryRow key={asset.id} asset={asset}
            sizeLabel={formatAssetSize(asset.byteLength)}
            usage={assetUsage[asset.id] ?? { currentReferences: 0, recoveryReferences: 0 }}
            readOnly={readOnly} busy={assetActionId !== null || importPending}
            selectedFixtureName={selectedFixtureName} modelImportDisabled={modelImportDisabled}
            assigned={selectedFixtureAssetId === asset.id}
            onAssign={() => void runAssetAssignment(asset)}
            onDelete={() => void runAssetDeletion(asset)}
          />
        ))}
      </ul>
    </div>
  );
  const displayTemplateControls = (
      <section key="display-template-controls" className="panel-block">
        <h2><Layers3 size={14} /> 表示テンプレート</h2>
        <div className="shape-actions">
          {([
            ['work', '作業'],
            ['coordination', '調整'],
            ['presentation', 'プレゼン'],
            ['walkthrough', '歩行'],
          ] as const).map(([template, label]) => (
            <button
              type="button"
              key={template}
              className={displayTemplate === template ? 'secondary active' : 'secondary'}
              aria-pressed={displayTemplate === template}
              onClick={() => {
                setDisplayTemplate(template);
                onTemplate(template);
              }}
            >{label}</button>
          ))}
        </div>
        <label className="field"><span>投影方式</span><select value={settings.projection} onChange={(event) => onUpdate({ projection: event.target.value as ViewSettings['projection'] })}>
          <option value="perspective">透視投影</option><option value="orthographic">平行投影</option>
        </select></label>
        <label className="field"><span>露出</span><input type="range" min={0.5} max={2} step={0.02} value={settings.exposure} onChange={(event) => onUpdate({ exposure: Number(event.target.value) })} /></label>
        <div className="meta-row">
          <label className="check"><input type="checkbox" checked={settings.showShadows} onChange={(event) => onUpdate({ showShadows: event.target.checked })} />影</label>
          <label className="check"><input type="checkbox" checked={settings.showEdges} onChange={(event) => onUpdate({ showEdges: event.target.checked })} />輪郭</label>
          <label className="check"><input type="checkbox" checked={settings.showGrid} onChange={(event) => onUpdate({ showGrid: event.target.checked })} />グリッド</label>
        </div>
      </section>
  );
  return (
    <div className="view-panel">
      {readOnly && <p className="mode-readonly-notice" role="status">
        <span aria-hidden="true">閲覧・編集保護｜表示・カメラ設定のみ</span>
        <span className="sr-only">閲覧モード中です。表示・カメラ設定だけを変更でき、階・開口・アセットなどの設計データは保護されます。</span>
      </p>}
      {planViewing && displayTemplateControls}
      <section className="panel-block">
        <div className="block-header"><h2>階・基準高さ</h2><button type="button" className="icon-tool" title={readOnly ? '編集モードで階を追加できます' : '階を追加'} aria-label="階を追加" disabled={readOnly} onClick={onAddLevel}><Plus size={14} /></button></div>
        <div
          className="shape-actions level-edit-tablist"
          role="tablist"
          aria-label="編集する階"
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            event.stopPropagation();
            const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
            const current = Math.max(0, tabs.indexOf(document.activeElement as HTMLButtonElement));
            const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + (backward ? -1 : 1) + tabs.length) % tabs.length;
            tabs[next]?.focus();
            tabs[next]?.click();
          }}
        >
          {levels.map((level, index) => (
            <button
              type="button"
              role="tab"
              id={`level-tab-${index}`}
              aria-controls="active-level-panel"
              aria-label={`${level.name} · FL ${level.elevation.toFixed(2)}m`}
              title={`${level.name} · FL ${level.elevation.toFixed(2)}m`}
              aria-selected={level.id === activeLevelId}
              tabIndex={level.id === activeLevelId ? 0 : -1}
              className={level.id === activeLevelId ? 'secondary active' : 'secondary'}
              key={level.id}
              onClick={() => onActiveLevel(level.id)}
            >
              <span className="level-edit-tab-name">{level.name}</span>
              <span className="level-edit-tab-fl">FL {level.elevation.toFixed(2)}m</span>
            </button>
          ))}
        </div>
        {activeLevel && <div id="active-level-panel" className="underlay-card" role="tabpanel" aria-labelledby={`level-tab-${activeLevelIndex}`} key={activeLevel.id}>
          <details className="panel-disclosure level-attributes-disclosure" data-role="level-attributes-disclosure">
            <summary aria-label={`階属性：現在階 ${activeLevel.name}、FL ${activeLevel.elevation}m、階高 ${activeLevel.height}m`}
              title={`現在階: ${activeLevel.name} / FL ${activeLevel.elevation}m / 階高 ${activeLevel.height}m`}
              onKeyDown={event=>{if(event.code==='Space'||event.key===' ')event.stopPropagation();}}>
              <span className="level-attributes-disclosure-title">現在階: {activeLevel.name}</span>
              <span className="level-attributes-disclosure-value">FL {activeLevel.elevation}m · 階高 {activeLevel.height}m</span>
            </summary>
            <div className="level-attributes-disclosure-fields">
          <label className="field"><span>名称</span><input disabled={readOnly || activeLevel.locked} value={activeLevel.name} onChange={(event) => onUpdateLevel(activeLevel.id, { name: event.target.value })} /></label>
          <div className="field-grid">
            <label className="field"><span>FL</span><div className="field-input"><input disabled={readOnly || activeLevel.locked} type="number" min={MIN_LEVEL_ELEVATION} max={MAX_LEVEL_ELEVATION} step={0.01} value={activeLevel.elevation} onChange={(event) => onUpdateLevel(activeLevel.id, { elevation: Number(event.target.value) })} /><span className="unit">m</span></div></label>
            <label className="field"><span>階高</span><div className="field-input"><input disabled={readOnly || activeLevel.locked} type="number" min={MIN_LEVEL_HEIGHT} max={MAX_LEVEL_HEIGHT} step={0.01} value={activeLevel.height} onChange={(event) => onUpdateLevel(activeLevel.id, { height: Number(event.target.value) })} /><span className="unit">m</span></div></label>
          </div>
            </div>
          </details>
          <label className="check"><input type="checkbox" disabled={readOnly} checked={activeLevel.locked} onChange={(event) => onUpdateLevel(activeLevel.id, { locked: event.target.checked })} />ロック</label>
          {activeLevel.locked && <p className="hint" role="status">この階はロック中です。ロック解除以外の階属性・配置要素の変更は履歴境界で拒否されます。</p>}
        </div>}
      </section>

      <section className="panel-block" aria-label="ファサード立面設計" data-role="facade-elevation-summary">
        <div className="block-header"><h2>外観・ファサード</h2><span className="rule-tag">立面正本</span></div>
        {facadeDesign ? <>
          <label className="field"><span>主ファサード</span><select
            disabled={readOnly || !onUpdateProject}
            value={facadeDesign.primaryFacadeEdge.signature}
            onChange={(event) => void onUpdateProject?.({ facade: normalizeFacadeSpecification({ ...facade, primaryEdgeId: event.target.value }) })}
          >
            {facadeDesign.edges.map((edge) => <option key={edge.id} value={edge.signature}>{edge.orientation.toUpperCase()} · {edge.length.toFixed(2)}m · {edge.regionId}</option>)}
          </select></label>
          <div className="facade-design-kpis" role="status">
            <span><strong>{facadeDesign.primaryFacadeElevation.bays.length}</strong>ベイ</span>
            <span><strong>{facadeDesign.primaryFacadeElevation.mullions.length}</strong>方立</span>
            <span><strong>{Math.round(facadeDesign.primaryFacadeElevation.glazing.targetGlazingRatio * 100)}%</strong>目標ガラス</span>
            <span><strong>{facadeDesign.primaryFacadeElevation.awning.enabled ? `${facadeDesign.primaryFacadeElevation.awning.projectionMm}mm` : 'なし'}</strong>庇の出</span>
          </div>
          <div className="facade-design-kpis" role="status" data-role="facade-material-summary">
            <span><strong>{facadeMaterialPresetLabel(facade.materialPreset)}</strong>外装材</span>
            <span><strong>{facadeGlassTypeLabel(facade.glassType)}</strong>ガラス</span>
            <span><strong>{facade.signText || '（文字なし）'}</strong>サイン</span>
            <span><strong>{facadeSignIlluminationLabel(facade.signIllumination)}</strong>照明</span>
          </div>
          {facadeDesign.primaryFacadeElevation.signBand.enabled && <p
            className="hint"
            role={facadeDesign.primaryFacadeElevation.signBand.signage.overflowWarning ? 'alert' : 'status'}
            data-role="facade-signage-fit"
          >文字高 {facadeDesign.primaryFacadeElevation.signBand.signage.letterHeightMm}mm
            {facadeDesign.primaryFacadeElevation.signBand.signage.overflowWarning
              ? `（指定${facadeDesign.primaryFacadeElevation.signBand.signage.requestedLetterHeightMm}mmから${Math.round(facadeDesign.primaryFacadeElevation.signBand.signage.fitRatio * 100)}%へフィット）`
              : '・安全余白内に収まります'}
          </p>}
          <p className="hint">{facadeDesign.primaryFacadeEdge.orientation.toUpperCase()}向き・幅{facadeDesign.primaryFacadeElevation.widthMm}mm。外形、開口、ベイ、サイン帯、庇、腰壁を同じ安定IDで2D/3D/出力へ反映します。</p>
        </> : <p className="hint" role="status">現在階の外形からファサード立面を安全に生成できません。外形と階高を確認してください。</p>}
      </section>

      <section className="panel-block" aria-label="階間接続">
        <div className="block-header"><h2>階段・EV</h2><span className="rule-tag">全館動線</span></div>
        {singleFloorWithoutConnections ? (
          <details data-role="single-floor-vertical-reference">
            <summary onKeyDown={(event) => { if (event.key === ' ') event.stopPropagation(); }}>単一階・階間接続なし</summary>
            <p className="hint">階を追加すると、避難・バリアフリー動線を結ぶ階段またはEVを登録できます。</p>
            <p className="hint">全館動線は最低FL階の出入口を外部避難点とし、各乗降点までの平面経路、通行方向、バリアフリー属性を含めて評価します。</p>
          </details>
        ) : otherLevels.length === 0 ? (
          <p className="hint">階を追加すると、避難・バリアフリー動線を結ぶ階段またはEVを登録できます。</p>
        ) : verticalTargetLevels.length === 0 ? (
          <p className="hint" role="status">現在階からFL差 {MIN_VERTICAL_CONNECTION_RISE.toFixed(2)}m 以上の接続可能な階がありません。同一・近接FLは階間接続として登録できません。</p>
        ) : (
          <>
            <label className="field"><span>現在階から接続</span><select value={verticalTargetLevelId} onChange={(event) => setVerticalTargetLevelId(event.target.value)}>
              {verticalTargetLevels.map((level) => <option key={level.id} value={level.id}>{level.name} · FL {level.elevation.toFixed(2)}m</option>)}
            </select></label>
            <div className="shape-actions">
              <button type="button" className="secondary" disabled={readOnly || !verticalTargetLevelId || activeLevel?.locked || levels.find((level) => level.id === verticalTargetLevelId)?.locked} onClick={() => onAddVerticalConnection(verticalTargetLevelId, 'stair')}>階段を追加</button>
              <button type="button" className="secondary" disabled={readOnly || !verticalTargetLevelId || activeLevel?.locked || levels.find((level) => level.id === verticalTargetLevelId)?.locked} onClick={() => onAddVerticalConnection(verticalTargetLevelId, 'elevator')}>EVを追加</button>
            </div>
          </>
        )}
        {activeConnections.length === 0 && otherLevels.length > 0 && <p className="empty">現在階に接続する階段・EVはありません。全館検証では階間動線未接続として扱われます。</p>}
        {activeConnections.map((connection) => {
          const fromLevel = levels.find((level) => level.id === connection.fromLevelId);
          const toLevel = levels.find((level) => level.id === connection.toLevelId);
          const endpointLocked = Boolean(fromLevel?.locked || toLevel?.locked);
          const connectionReadOnly = readOnly || endpointLocked || connection.locked;
          const stairSpecification = connection.stairSpecification ?? DEFAULT_STAIR_SPECIFICATION;
          const elevatorSpecification = connection.elevatorSpecification ?? DEFAULT_ELEVATOR_SPECIFICATION;
          const verticalDesign = deriveVerticalConnectionDesign(connection, levels);
          const proposal = verticalDesign.proposal;
          const traversedLevels = verticalDesign.ok
            ? verticalDesign.design.traversedLevels
            : levels
              .filter((level) => {
                if (!fromLevel || !toLevel) return false;
                return level.elevation >= Math.min(fromLevel.elevation, toLevel.elevation)
                  && level.elevation <= Math.max(fromLevel.elevation, toLevel.elevation);
              })
              .sort((first, second) => first.elevation - second.elevation || first.id.localeCompare(second.id))
              .map((level) => ({ levelId: level.id, name: level.name }));
          const selectedStopIds = new Set(connection.servedLevelIds ?? traversedLevels.map((level) => level.levelId));
          const designSummary = verticalDesign.ok
            ? verticalDesign.design.kind === 'stair'
              ? `FL差 ${verticalDesign.design.totalRiseMm}mm · ${verticalDesign.design.constructionType === 'rc-waist-slab' ? 'RC腰掛けスラブ' : '鉄骨側桁'} · ${verticalDesign.design.riserCount}段 R${verticalDesign.design.actualRiserMm}/T${verticalDesign.design.treadMm} · ${verticalDesign.design.segments[0]?.slopeDegrees.toFixed(1) ?? '—'}° · U字${verticalDesign.design.segments.reduce((sum, segment) => sum + segment.flights.length, 0)}フライト`
              : `FL差 ${verticalDesign.design.totalRiseMm}mm · ${verticalDesign.design.stops.length}停止 · シャフト ${verticalDesign.design.shaft.requiredFootprint.widthMm}×${verticalDesign.design.shaft.requiredFootprint.depthMm} · かご ${verticalDesign.design.car.widthMm}×${verticalDesign.design.car.depthMm}×H${verticalDesign.design.car.heightMm} · 扉 ${verticalDesign.design.door.clearWidthMm}×H${verticalDesign.design.door.clearHeightMm} · PIT ${verticalDesign.design.pit.depthMm}/OVR ${verticalDesign.design.overrun.heightMm}`
            : proposal
              ? `現在値は実寸不整合 · 推奨外形 ${proposal.widthMm}×${proposal.depthMm}mm`
              : '実寸モデルを生成できません';
          return (
            <div className="underlay-card" key={connection.id}>
              <div className="block-header">
                <strong>{connection.kind === 'elevator' ? 'EV' : '階段'} · {fromLevel?.name ?? connection.fromLevelId} → {toLevel?.name ?? connection.toLevelId}</strong>
                <button type="button" className="text-danger" disabled={connectionReadOnly} onClick={() => onDeleteVerticalConnection(connection.id)}>削除</button>
              </div>
              <div className={`vertical-design-status${verticalDesign.ok ? ' is-ready' : ' has-error'}`} role="status" data-vertical-design-status={verticalDesign.ok ? 'ready' : 'invalid'}>
                <div><strong>{verticalDesign.ok ? '実寸設計 OK' : '実寸再算定が必要'}</strong><span>{designSummary}</span></div>
                {proposal && <button
                  type="button"
                  className="secondary"
                  disabled={connectionReadOnly}
                  onClick={() => onUpdateVerticalConnection(connection.id, proposal.connectionPatch)}
                >実階高から自動算定</button>}
              </div>
              <label className="field"><span>名称</span><input disabled={connectionReadOnly} value={connection.name} onChange={(event) => onUpdateVerticalConnection(connection.id, { name: event.target.value })} /></label>
              <div className="field-grid">
                <label className="field"><span>種別</span><select disabled={connectionReadOnly} value={connection.kind} onChange={(event) => {
                  const kind = event.target.value as VerticalConnection['kind'];
                  onUpdateVerticalConnection(connection.id, kind === 'stair'
                    ? {
                        kind,
                        accessible: false,
                        servedLevelIds: undefined,
                        stairSpecification: { ...stairSpecification },
                        elevatorSpecification: undefined,
                      }
                    : {
                        kind,
                        accessible: true,
                        servedLevelIds: undefined,
                        stairSpecification: undefined,
                        elevatorSpecification: { ...elevatorSpecification },
                      });
                }}><option value="stair">階段</option><option value="elevator">EV</option></select></label>
                <label className="field"><span>通行方向</span><select disabled={connectionReadOnly} value={connection.direction} onChange={(event) => onUpdateVerticalConnection(connection.id, { direction: event.target.value as VerticalConnection['direction'] })}>
                  <option value="both">双方向</option><option value="from-to">始点 → 終点</option><option value="to-from">終点 → 始点</option>
                </select></label>
                <label className="field"><span>始点階</span><select disabled={connectionReadOnly} value={connection.fromLevelId} onChange={(event) => onUpdateVerticalConnection(connection.id, { fromLevelId: event.target.value, servedLevelIds: undefined })}>
                  {levels.filter((level) => level.id !== connection.toLevelId && hasMeaningfulVerticalRise(levels, level.id, connection.toLevelId)).map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
                </select></label>
                <label className="field"><span>終点階</span><select disabled={connectionReadOnly} value={connection.toLevelId} onChange={(event) => onUpdateVerticalConnection(connection.id, { toLevelId: event.target.value, servedLevelIds: undefined })}>
                  {levels.filter((level) => level.id !== connection.fromLevelId && hasMeaningfulVerticalRise(levels, connection.fromLevelId, level.id)).map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
                </select></label>
              </div>
              <div className="field-grid">
                <label className="field"><span>配置外形幅 W</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.6} max={12} step={0.05} value={connection.width ?? (connection.kind === 'elevator' ? 1.1 : 1.2)} onChange={(event) => onUpdateVerticalConnection(connection.id, { width: Number(event.target.value) })} /><span className="unit">m</span></div></label>
                <label className="field"><span>配置外形奥行 D</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.6} max={24} step={0.05} value={connection.depth ?? (connection.kind === 'elevator' ? 1.1 : 1.8)} onChange={(event) => onUpdateVerticalConnection(connection.id, { depth: Number(event.target.value) })} /><span className="unit">m</span></div></label>
              </div>
              {connection.kind === 'stair' ? (
                <>
                  <div className="block-header"><strong>階段施工仕様</strong><span className="rule-tag">計画値</span></div>
                  <div className="field-grid">
                    <label className="field"><span>施工方式</span><select disabled={connectionReadOnly} aria-label="階段施工方式" value={stairSpecification.constructionType ?? DEFAULT_STAIR_SPECIFICATION.constructionType} onChange={(event) => onUpdateVerticalConnection(connection.id, { stairSpecification: { ...stairSpecification, constructionType: event.target.value as StairSpecification['constructionType'] } })}>
                      <option value="steel-stringer">鉄骨側桁</option><option value="rc-waist-slab">RC腰掛けスラブ</option>
                    </select></label>
                    <label className="field"><span>有効幅</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.75} max={4} step={0.05} value={stairSpecification.clearWidth} onChange={(event) => onUpdateVerticalConnection(connection.id, { stairSpecification: { ...stairSpecification, clearWidth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>踏面</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.15} max={0.6} step={0.005} value={stairSpecification.treadDepth} onChange={(event) => onUpdateVerticalConnection(connection.id, { stairSpecification: { ...stairSpecification, treadDepth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>蹴上</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.08} max={0.25} step={0.005} value={stairSpecification.riserHeight} onChange={(event) => onUpdateVerticalConnection(connection.id, { stairSpecification: { ...stairSpecification, riserHeight: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>段数</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={2} max={80} step={1} value={stairSpecification.riserCount} onChange={(event) => onUpdateVerticalConnection(connection.id, { stairSpecification: { ...stairSpecification, riserCount: Number(event.target.value) } })} /><span className="unit">段</span></div></label>
                    <label className="field"><span>踊場有効奥行</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.75} max={6} step={0.05} value={stairSpecification.landingDepth} onChange={(event) => onUpdateVerticalConnection(connection.id, { stairSpecification: { ...stairSpecification, landingDepth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>ガード高さ</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.8} max={2} step={0.05} value={stairSpecification.guardHeight} onChange={(event) => onUpdateVerticalConnection(connection.id, { stairSpecification: { ...stairSpecification, guardHeight: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                  </div>
                </>
              ) : (
                <>
                  <div className="block-header"><strong>EV施工仕様</strong><span className="rule-tag">計画値</span></div>
                  <div className="field" role="group" aria-label="EV停止階">
                    <span>停止階（端点は必須）</span>
                    <div className="meta-row">
                      {traversedLevels.map((level) => {
                        const endpoint = level.levelId === connection.fromLevelId || level.levelId === connection.toLevelId;
                        return <label className="check" key={level.levelId}>
                          <input
                            type="checkbox"
                            disabled={connectionReadOnly || endpoint}
                            checked={selectedStopIds.has(level.levelId)}
                            onChange={(event) => {
                              const next = new Set(selectedStopIds);
                              if (event.target.checked) next.add(level.levelId); else next.delete(level.levelId);
                              next.add(connection.fromLevelId);
                              next.add(connection.toLevelId);
                              const ordered = levels
                                .filter((candidate) => next.has(candidate.id))
                                .sort((first, second) => first.elevation - second.elevation || first.id.localeCompare(second.id))
                                .map((candidate) => candidate.id);
                              onUpdateVerticalConnection(connection.id, { servedLevelIds: ordered });
                            }}
                          />{level.name}{endpoint ? '（端点）' : ''}
                        </label>;
                      })}
                    </div>
                  </div>
                  <div className="field-grid">
                    <label className="field"><span>シャフト幅 W</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={1.2} max={8} step={0.05} value={elevatorSpecification.shaftWidth} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, shaftWidth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>シャフト奥行 D</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={1.2} max={8} step={0.05} value={elevatorSpecification.shaftDepth} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, shaftDepth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>かご内法幅 W</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.8} max={4} step={0.05} value={elevatorSpecification.carClearWidth} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, carClearWidth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>かご内法奥行 D</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.8} max={4} step={0.05} value={elevatorSpecification.carClearDepth} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, carClearDepth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>有効出入口幅</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.7} max={3} step={0.05} value={elevatorSpecification.doorClearWidth} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, doorClearWidth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>有効出入口高さ</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={1.8} max={4} step={0.05} value={elevatorSpecification.doorClearHeight ?? DEFAULT_ELEVATOR_SPECIFICATION.doorClearHeight} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, doorClearHeight: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>かご内法高さ</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={1.8} max={5} step={0.05} value={elevatorSpecification.carClearHeight ?? DEFAULT_ELEVATOR_SPECIFICATION.carClearHeight} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, carClearHeight: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>前面クリア奥行</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={1} max={6} step={0.05} value={elevatorSpecification.frontClearDepth} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, frontClearDepth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>ピット深さ</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.3} max={6} step={0.05} value={elevatorSpecification.pitDepth ?? DEFAULT_ELEVATOR_SPECIFICATION.pitDepth} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, pitDepth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>オーバーラン高さ</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={2} max={12} step={0.05} value={elevatorSpecification.overrunHeight ?? DEFAULT_ELEVATOR_SPECIFICATION.overrunHeight} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, overrunHeight: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>敷居見込み</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.08} max={0.5} step={0.005} value={elevatorSpecification.sillDepth ?? DEFAULT_ELEVATOR_SPECIFICATION.sillDepth} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, sillDepth: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                    <label className="field"><span>敷居隙間</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0.005} max={0.1} step={0.005} value={elevatorSpecification.sillGap ?? DEFAULT_ELEVATOR_SPECIFICATION.sillGap} onChange={(event) => onUpdateVerticalConnection(connection.id, { elevatorSpecification: { ...elevatorSpecification, sillGap: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                  </div>
                </>
              )}
              <div className="field-grid">
                <label className="field"><span>始点 X</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0} max={project.frontage} step={0.05} value={connection.from.x} onChange={(event) => onUpdateVerticalConnection(connection.id, { from: { ...connection.from, x: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                <label className="field"><span>始点 Y</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0} max={project.depth} step={0.05} value={connection.from.y} onChange={(event) => onUpdateVerticalConnection(connection.id, { from: { ...connection.from, y: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                <label className="field"><span>終点 X</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0} max={project.frontage} step={0.05} value={connection.to.x} onChange={(event) => onUpdateVerticalConnection(connection.id, { to: { ...connection.to, x: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
                <label className="field"><span>終点 Y</span><div className="field-input"><input disabled={connectionReadOnly} type="number" min={0} max={project.depth} step={0.05} value={connection.to.y} onChange={(event) => onUpdateVerticalConnection(connection.id, { to: { ...connection.to, y: Number(event.target.value) } })} /><span className="unit">m</span></div></label>
              </div>
              <div className="meta-row">
                <label className="check" title={connection.kind === 'stair' ? '階段は車椅子対応の階間経路に指定できません。EVを使用してください。' : undefined}><input disabled={connectionReadOnly || connection.kind === 'stair'} type="checkbox" checked={connection.kind === 'elevator' && connection.accessible} onChange={(event) => onUpdateVerticalConnection(connection.id, { accessible: event.target.checked })} />バリアフリー経路</label>
                <label className="check"><input disabled={readOnly || endpointLocked} type="checkbox" checked={connection.locked} onChange={(event) => onUpdateVerticalConnection(connection.id, { locked: event.target.checked })} />ロック</label>
              </div>
              {connection.kind === 'stair' && <p className="hint">階段はバリアフリー階間経路に指定できません。車椅子動線にはEVを登録してください。</p>}
              {endpointLocked && <p className="hint" role="status">接続先の階がロック中のため、この階間接続は編集できません。</p>}
            </div>
          );
        })}
        {!singleFloorWithoutConnections && <p className="hint">全館動線は最低FL階の出入口を外部避難点とし、各乗降点までの平面経路、通行方向、バリアフリー属性を含めて評価します。</p>}
      </section>

      {!planViewing && displayTemplateControls}

      {walkthroughSidecar}
      <section className="panel-block">
        <h2>レイヤー</h2>
        <div className="layer-list">
          {(Object.keys(LAYER_LABELS) as (keyof ViewSettings['layers'])[]).map((key) => (
            <label className="layer-row" key={key}>
              <input
                type="checkbox"
                checked={settings.layers[key]}
                onChange={(event) => onUpdate({ layers: { ...settings.layers, [key]: event.target.checked } })}
              />
              <span>{LAYER_LABELS[key]}</span>
            </label>
          ))}
        </div>
      </section>

      <ViewSectionBoxControls box={settings.sectionBox} onChange={sectionBox=>onUpdate({sectionBox})}/>

      <section className="panel-block">
        <h2><FileImage size={14} /> 下図・3Dアセット</h2>
        <div className="asset-import-actions">
          <label className="secondary file-button" aria-disabled={readOnly || activeLevel?.locked || importPending || undefined} aria-busy={importPending || undefined}><Upload size={13} />画像下図<input aria-describedby={assetImport ? 'asset-import-status' : undefined} disabled={readOnly || activeLevel?.locked || importPending} type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void importAsset(file, 'underlay');
            event.target.value = '';
          }} /></label>
          <label className="secondary file-button" aria-disabled={readOnly || modelImportDisabled || importPending || undefined} aria-busy={importPending || undefined} title={readOnly ? '編集モードでGLBモデルを読み込めます' : modelImportDisabled ? '選択中の什器または階のロックを解除してください' : 'GLBモデルを読み込む'}><Upload size={13} />GLBモデル<input aria-describedby={assetImport ? 'asset-import-status' : undefined} disabled={readOnly || modelImportDisabled || importPending} type="file" accept=".glb,model/gltf-binary" onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void importAsset(file, 'model');
            event.target.value = '';
          }} /></label>
        </div>
        {assetImport && (
          <p
            id="asset-import-status"
            className={`asset-import-message ${assetImport.state}`}
            role={assetImport.state === 'error' ? 'alert' : 'status'}
            aria-atomic="true"
          >
            {assetImport.message}
          </p>
        )}
        {compactSavedGlb ? <details className="panel-disclosure view-saved-glb-group" data-role="view-saved-glb-group" aria-busy={assetActionId!==null||importPending||undefined}>
          <summary onKeyDown={event=>{if(event.code==='Space'||event.key===' '||event.key==='Enter')event.stopPropagation();}}>
            <span className="view-saved-glb-summary">
              <strong>保存済みGLB（{modelAssets.length}）</strong>
              <small>閲覧・割当／削除不可{builtinGlbCount>0&&' ／ 内蔵 '+builtinGlbCount+'件・外観未認証'}</small>
              <small>参照保護 {protectedGlbCount}件（現在・履歴／保存）</small>
              <small>{selectedFixtureName?'割当先: '+selectedFixtureName:'割当先未選択'}{selectedFixtureName&&<span>{selectedModelAsset?' ／ 割当中: '+selectedModelAsset.name:selectedFixtureAssetId?' ／ 割当GLB未確認':' ／ 割当なし'}</span>}</small>
            </span>
          </summary>
          {savedModelLibrary}
        </details> : savedModelLibrary}
        {underlays.map((underlay) => (
          <div className="underlay-card" key={underlay.id}>
            <div className="block-header"><strong>{underlay.name}</strong><button disabled={readOnly || activeLevel?.locked} type="button" className="text-danger" onClick={() => onDeleteUnderlay(underlay.id)}>削除</button></div>
            <div className="field-grid">
              <label className="field"><span>縮尺</span><input disabled={readOnly || activeLevel?.locked} type="number" min={0.0001} step={0.01} value={underlay.scale} onChange={(event) => onUpdateUnderlay(underlay.id, { scale: Number(event.target.value) })} /></label>
              <label className="field"><span>回転</span><input disabled={readOnly || activeLevel?.locked} type="number" step={1} value={underlay.rotation} onChange={(event) => onUpdateUnderlay(underlay.id, { rotation: Number(event.target.value) })} /></label>
              <label className="field"><span>透過</span><input disabled={readOnly || activeLevel?.locked} type="number" min={0} max={1} step={0.05} value={underlay.opacity} onChange={(event) => onUpdateUnderlay(underlay.id, { opacity: Number(event.target.value) })} /></label>
              <label className="check"><input disabled={readOnly || activeLevel?.locked} type="checkbox" checked={underlay.visible} onChange={(event) => onUpdateUnderlay(underlay.id, { visible: event.target.checked })} />表示</label>
            </div>
          </div>
        ))}
        <p className="hint">IndexedDB保存: {assets.filter(asset=>!isBuiltinAssetStorageKey(asset.storageKey)).length}件 / 内蔵参照: {assets.filter(asset=>isBuiltinAssetStorageKey(asset.storageKey)).length}件 / 階: {levels.map((level) => level.name).join('、')}</p>
      </section>
    </div>
  );
}
