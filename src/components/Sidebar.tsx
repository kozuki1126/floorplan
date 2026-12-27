import { useEffect, useRef, useState } from 'react';
import { ProjectIdentityDisclosure } from './ProjectIdentityDisclosure';
import './SidebarProjectSummaryCompact.css';
import './SidebarZoneLegendDisclosure.css';
import { BrickWall, Lock, Plus, Sparkles, Wand2, X } from 'lucide-react';
import { STORE_TEMPLATES, STORE_TYPE_ORDER, ZONE_KINDS, zoneKindLabel } from '../data/templates';
import type { FloorFinish, Selection, StoreProject, StoreType, Zone } from '../types';
import { formatArea, zoneArea } from '../lib/geometry';
import { createShellShapePreset2D, matchShellShapePreset2D, type ShellShapePreset2D } from '../lib/shellShapePresets2D';
import {
  FACADE_GLASS_TYPES,
  FACADE_MATERIAL_PRESETS,
  FACADE_SIGN_ILLUMINATIONS,
  facadeGlassTypeLabel,
  facadeMaterialPresetLabel,
  facadeSignIlluminationLabel,
  facadeStyleLabel,
  normalizeFacadeSpecification,
} from '../lib/facadeSettings';
import { FACADE_ACCENT_TINT_AUTHORITY_V1 } from '../lib/facadeAccentTintV1';
import type {
  FacadeGlassType,
  FacadeMaterialPreset,
  FacadeSignIllumination,
  FacadeSpecification,
  FacadeStyle,
} from '../types';

// Compact display labels only; the full manufacturer/style options and project values stay unchanged.
const FACADE_STYLE_SHORT: Record<FacadeStyle, string> = {
  contemporary: '現代', minimal: 'ミニマル', heritage: 'クラシック', industrial: '工業調',
};
const FACADE_MATERIAL_SHORT: Record<FacadeMaterialPreset, string> = {
  'warm-stone': '暖色石調', porcelain: '磁器質', 'brushed-metal': 'ヘアライン金属', timber: '木ルーバー',
};

interface SidebarProps {
  inert?: boolean;
  modal?: boolean;
  onClose?: () => void;
  readOnly: boolean;
  readOnlyReason?: 'viewing' | 'level-lock' | 'processing';
  sharedStructureReadOnly?: boolean;
  lockedLevelNames?: string[];
  project: StoreProject;
  zones: Zone[];
  identityEditorOpen?: boolean;
  onToggleIdentityEditor?: (open:boolean)=>void;
  selection: Selection;
  onUpdateProject: (patch: Partial<StoreProject>) => void;
  onGenerate: () => void;
  onGenerateArchitecture: () => void;
  onAutoFixtures: () => void;
  onAddZone: () => void;
  onSelect: (selection: Selection) => void;
}

export function Sidebar({
  inert,
  modal = false,
  onClose,
  readOnly,
  readOnlyReason = 'level-lock',
  sharedStructureReadOnly = false,
  lockedLevelNames = [],
  project,
  zones,
  identityEditorOpen = false,
  onToggleIdentityEditor,
  selection,
  onUpdateProject,
  onGenerate,
  onGenerateArchitecture,
  onAutoFixtures,
  onAddZone,
  onSelect,
}: SidebarProps) {
  // Keep this disclosure local to the UI: no saved preference or plan/history write.
  // Opening an empty plan exposes its starting actions; never auto-close after generation.
  // UI-only preference within this mounted Sidebar and project. Keep the
  // user's open choice even when temporarily falling below the kind threshold.
  // A new project identity starts closed; pane unmount remains normal reset.
  const [zoneLegendDisclosure, setZoneLegendDisclosure] = useState(() => ({ projectId: project.id, open: false }));
  const legendEntries = Object.entries(ZONE_KINDS).filter(([kind]) => zones.some((zone) => zone.kind === kind));
  const zoneLegendOpen = zoneLegendDisclosure.projectId === project.id && zoneLegendDisclosure.open;
  useEffect(() => {
    setZoneLegendDisclosure((current) => current.projectId === project.id ? current : { projectId: project.id, open: false });
  }, [project.id]);
  const zoneLegend = (
    <div className="legend">
      {legendEntries.map(([kind, meta]) => (
        <span key={kind} className="legend-item">
          <span className="swatch" style={{ background: meta.color }} />
          {meta.label}
        </span>
      ))}
    </div>
  );
  const generationDisclosure = useRef<HTMLDetailsElement>(null);
  const initialGenerationOpen = useRef(zones.length === 0);
  const generationProjectId = useRef(project.id);
  useEffect(() => {
    const disclosure = generationDisclosure.current;
    if (!disclosure) return;
    if (generationProjectId.current !== project.id) {
      generationProjectId.current = project.id;
      disclosure.open = zones.length === 0;
    } else if (zones.length === 0) {
      disclosure.open = true;
    }
  }, [project.id, zones.length]);
  const sharedStructureKeys = new Set<keyof StoreProject>(['frontage', 'depth', 'shellPolygon', 'ceilingHeight', 'floorFinish', 'facade']);
  const updateProject = (patch: Partial<StoreProject>) => {
    if (readOnly) return;
    if (sharedStructureReadOnly && Object.keys(patch).some((key) => sharedStructureKeys.has(key as keyof StoreProject))) return;
    onUpdateProject(patch);
  };
  const activeShellShape = matchShellShapePreset2D(project.frontage, project.depth, project.shellPolygon);
  const facade = normalizeFacadeSpecification(project.facade);
  const facadeGlazingPercent = Math.round(facade.targetGlazingRatio * 100);
  const fullFacadeSummary = `${facadeStyleLabel(facade.style)} · ${facadeMaterialPresetLabel(facade.materialPreset)} · ガラス ${facadeGlazingPercent}%`;
  const updateFacade = (patch: Partial<FacadeSpecification>) => {
    updateProject({ facade: normalizeFacadeSpecification({ ...facade, ...patch }) });
  };

  const updateNumberField = (key: keyof StoreProject, value: number, min: number, max: number) => {
    const nextValue = Math.min(max, Math.max(min, value));
    if ((key === 'frontage' || key === 'depth') && project.shellPolygon) {
      const ratio = nextValue / (project[key] as number);
      const shellPolygon = project.shellPolygon.map((point) => ({
        ...point,
        [key === 'frontage' ? 'x' : 'y']: Math.round(point[key === 'frontage' ? 'x' : 'y'] * ratio * 1000) / 1000,
      }));
      updateProject({ [key]: nextValue, shellPolygon });
      return;
    }
    updateProject({ [key]: nextValue });
  };

  const setShellShape = (shape: ShellShapePreset2D | 'freeform') => {
    if (sharedStructureReadOnly) return;
    const w = project.frontage;
    const d = project.depth;
    if (shape === 'freeform') {
      updateProject({
        shellPolygon: project.shellPolygon ?? [
          { x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: d }, { x: 0, y: d },
        ],
      });
      return;
    }
    updateProject({ shellPolygon: createShellShapePreset2D(w, d, shape) });
  };

  const updateShellVertex = (index: number, axis: 'x' | 'y', value: number) => {
    if (!project.shellPolygon || !Number.isFinite(value)) return;
    const limit = axis === 'x' ? project.frontage : project.depth;
    const shellPolygon = project.shellPolygon.map((point, pointIndex) => pointIndex === index
      ? { ...point, [axis]: Math.round(Math.min(limit, Math.max(0, value)) * 1000) / 1000 }
      : point);
    updateProject({ shellPolygon });
  };

  const insertShellVertex = () => {
    if (!project.shellPolygon || project.shellPolygon.length < 3) return;
    let longestIndex = 0;
    let longestLength = -1;
    project.shellPolygon.forEach((point, index) => {
      const next = project.shellPolygon![(index + 1) % project.shellPolygon!.length];
      const length = Math.hypot(next.x - point.x, next.y - point.y);
      if (length > longestLength) {
        longestLength = length;
        longestIndex = index;
      }
    });
    const nextIndex = (longestIndex + 1) % project.shellPolygon.length;
    const start = project.shellPolygon[longestIndex];
    const end = project.shellPolygon[nextIndex];
    const midpoint = { x: Math.round((start.x + end.x) * 500) / 1000, y: Math.round((start.y + end.y) * 500) / 1000 };
    const shellPolygon = [...project.shellPolygon];
    if (nextIndex === 0) shellPolygon.push(midpoint);
    else shellPolygon.splice(nextIndex, 0, midpoint);
    updateProject({ shellPolygon });
  };

  const removeShellVertex = (index: number) => {
    if (!project.shellPolygon || project.shellPolygon.length <= 3) return;
    updateProject({ shellPolygon: project.shellPolygon.filter((_, pointIndex) => pointIndex !== index) });
  };

  const numberField = (
    label: string,
    key: keyof StoreProject,
    options: { min: number; max: number; step: number; unit?: string; disabled?: boolean },
  ) => (
    <label className="field">
      <span>{label}</span>
      <div className="field-input">
        <input
          type="number"
          value={project[key] as number}
          min={options.min}
          max={options.max}
          step={options.step}
          disabled={options.disabled}
          data-project-field={key}
          aria-describedby={options.disabled && sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined}
          onChange={(event) => {
            const value = Number(event.target.value);
            if (Number.isFinite(value)) updateNumberField(key, value, options.min, options.max);
          }}
        />
        {options.unit && <span className="unit">{options.unit}</span>}
      </div>
    </label>
  );

  return (
    <aside className="sidebar" aria-label="プロジェクト条件とゾーン" role={modal ? 'dialog' : undefined} aria-modal={modal || undefined} tabIndex={modal ? -1 : undefined} inert={inert}>
      {modal && (
        <div className="drawer-dialog-header">
          <strong>条件パネル</strong>
          <button type="button" className="icon-tool" aria-label="条件パネルを閉じる" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {readOnly && <p className="hint" role="status">{readOnlyReason === 'viewing'
        ? '閲覧モード中です。設計データを保護し、閲覧と選択のみ行えます。'
        : readOnlyReason === 'processing'
          ? '壁・開口をバックグラウンドで再構築中です。完了後に編集できます。'
          : 'この階はロック中です。閲覧と選択のみ行えます。'}</p>}
      <fieldset className="panel-block" disabled={readOnly} style={{ margin: 0, minWidth: 0 }}>
        <h2>プロジェクト条件</h2>
        {!readOnly && sharedStructureReadOnly && (
          <p id="shared-structure-lock-hint" className="hint element-lock-hint" role="status">
            全館共通、ロック階あり: 外形・天井高・床仕上げは、ロック中の階（{lockedLevelNames.join('、') || '名称未設定'}）があるため変更できません。
          </p>
        )}
        <ProjectIdentityDisclosure key={project.id} open={identityEditorOpen} onToggle={onToggleIdentityEditor} name={project.name} storeTypeLabel={STORE_TEMPLATES[project.storeType].label}>
          <label className="field">
            <span>プラン名</span>
            <input data-project-field="name" type="text" value={project.name} onChange={(event) => updateProject({ name: event.target.value })} />
          </label>
          <label className="field">
            <span>業態</span>
            <select
              value={project.storeType}
              onChange={(event) => updateProject({ storeType: event.target.value as StoreType })}
            >
              {STORE_TYPE_ORDER.map((type) => (
                <option key={type} value={type}>
                  {STORE_TEMPLATES[type].label}
                </option>
              ))}
            </select>
          </label>
        </ProjectIdentityDisclosure>
        <details className="panel-disclosure project-summary-compact" data-role="project-building-summary">
          <summary onKeyDown={(event) => { if (event.code === 'Space') event.stopPropagation(); }}>
            <span className="project-summary-long project-summary-ax">建物・図面設定</span><span className="project-summary-short" aria-hidden="true">建物・図面</span>
            <span className="disclosure-summary-value">{project.frontage} × {project.depth} m · H {project.ceilingHeight} m</span>
          </summary>
          <div className="panel-disclosure-content">
            <div className="field-grid">
              {numberField('間口', 'frontage', { min: 3, max: 120, step: 0.5, unit: 'm', disabled: sharedStructureReadOnly })}
              {numberField('奥行', 'depth', { min: 3, max: 120, step: 0.5, unit: 'm', disabled: sharedStructureReadOnly })}
              {numberField('天井高', 'ceilingHeight', { min: 1.8, max: 12, step: 0.1, unit: 'm', disabled: sharedStructureReadOnly })}
              {numberField('床レベル', 'floorElevation', { min: 0, max: 2, step: 0.05, unit: 'm' })}
              {numberField('主通路', 'aisleWidth', { min: 0.6, max: 6, step: 0.1, unit: 'm' })}
            </div>
            <label className="field">
              <span>床仕上げ</span>
              <select data-project-field="floorFinish" disabled={sharedStructureReadOnly} aria-describedby={sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined} value={project.floorFinish} onChange={(event) => updateProject({ floorFinish: event.target.value as FloorFinish })}>
                <option value="concrete">モルタル・コンクリート</option>
                <option value="oak">オーク調フローリング</option>
                <option value="terrazzo">ライトテラゾー</option>
                <option value="dark-tile">ダークタイル</option>
              </select>
            </label>
            <div className="field">
              <span>外形壁</span>
              <div className="shape-actions">
                <button type="button" data-project-field="shellPolygon" disabled={sharedStructureReadOnly} aria-describedby={sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined} className={activeShellShape === 'rect' ? 'secondary active' : 'secondary'} onClick={() => setShellShape('rect')}>矩形</button>
                <button type="button" data-project-field="shellPolygon" disabled={sharedStructureReadOnly} aria-describedby={sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined} className={activeShellShape === 'l' ? 'secondary active' : 'secondary'} onClick={() => setShellShape('l')}>L字</button>
                <button type="button" data-project-field="shellPolygon" disabled={sharedStructureReadOnly} aria-describedby={sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined} className={activeShellShape === 'notch-right' ? 'secondary active' : 'secondary'} onClick={() => setShellShape('notch-right')}>右上欠け</button>
                <button type="button" data-project-field="shellPolygon" disabled={sharedStructureReadOnly} aria-describedby={sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined} className={activeShellShape === 'notch-left' ? 'secondary active' : 'secondary'} onClick={() => setShellShape('notch-left')}>左上欠け</button>
                <button type="button" data-project-field="shellPolygon" disabled={sharedStructureReadOnly} aria-describedby={sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined} className={activeShellShape === 'u' ? 'secondary active' : 'secondary'} onClick={() => setShellShape('u')}>U字</button>
                <button type="button" data-project-field="shellPolygon" disabled={sharedStructureReadOnly} aria-describedby={sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined} className={activeShellShape === 'trapezoid' ? 'secondary active' : 'secondary'} onClick={() => setShellShape('trapezoid')}>台形</button>
                <button type="button" data-project-field="shellPolygon" disabled={sharedStructureReadOnly} aria-describedby={sharedStructureReadOnly ? 'shared-structure-lock-hint' : undefined} className={activeShellShape === 'freeform' ? 'secondary active' : 'secondary'} onClick={() => setShellShape('freeform')}>数値頂点</button>
              </div>
              <p id="shell-canvas-edit-guidance" className="hint" role="note">
                図面右上の◇（B）で外形編集。頂点ドラッグ、辺中央の＋で追加、Alt+頂点で削除。Shift=直交、Ctrl/Cmd=既存辺と平行、両方=15°拘束です。
              </p>
              {project.shellPolygon && <details className="shell-vertex-editor">
                <summary>外形頂点 {project.shellPolygon.length}点</summary>
                <div className="shell-vertex-list">
                  {project.shellPolygon.map((point, index) => <div className="shell-vertex-row" key={`shell-point-${index}`}>
                    <span>P{index + 1}</span>
                    <label><span className="sr-only">P{index + 1} X</span><ShellCoordinateInput value={point.x} max={project.frontage} vertexIndex={index} axis="x" disabled={sharedStructureReadOnly} onCommit={(value) => updateShellVertex(index, 'x', value)} /></label>
                    <label><span className="sr-only">P{index + 1} Y</span><ShellCoordinateInput value={point.y} max={project.depth} vertexIndex={index} axis="y" disabled={sharedStructureReadOnly} onCommit={(value) => updateShellVertex(index, 'y', value)} /></label>
                    <button type="button" className="icon-tool danger" aria-label={`外形頂点P${index + 1}を削除`} disabled={sharedStructureReadOnly || project.shellPolygon!.length <= 3} onClick={() => removeShellVertex(index)}>−</button>
                  </div>)}
                </div>
                <button type="button" className="secondary wide" disabled={sharedStructureReadOnly} onClick={insertShellVertex}>最長辺へ頂点追加</button>
                <p className="hint">座標は建物左上原点のm値です。自己交差・退化・外形の向き反転は確定せず、最後の有効形状を保持します。</p>
              </details>}
            </div>
          </div>
        </details>
        <details className="panel-disclosure project-summary-compact" data-role="facade-design-panel">
          <summary aria-label={`外観・ファサード：${fullFacadeSummary}`} onKeyDown={(event) => { if (event.code === 'Space') event.stopPropagation(); }}>
            <span className="project-summary-long">外観・ファサード</span><span className="project-summary-short" aria-hidden="true">ファサード</span>
            <span className="disclosure-summary-value" data-role="facade-compact-summary" title={fullFacadeSummary} style={{ whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip' }}>ガラス{facadeGlazingPercent}% · {FACADE_STYLE_SHORT[facade.style]} · {FACADE_MATERIAL_SHORT[facade.materialPreset]}</span>
          </summary>
          <div className="panel-disclosure-content">
            <p className="hint">外周・壁・開口を正本として、立面のベイ割り、方立、腰壁、サイン帯、庇をmm精度で自動構成します。</p>
            <label className="field">
              <span>意匠スタイル</span>
              <select disabled={sharedStructureReadOnly} value={facade.style} onChange={(event) => updateFacade({ style: event.target.value as FacadeStyle })}>
                {(['contemporary', 'minimal', 'heritage', 'industrial'] as const).map((style) => <option key={style} value={style}>{facadeStyleLabel(style)}</option>)}
              </select>
            </label>
            <div className="field-grid">
              <label className="field"><span>外装材プリセット</span><select disabled={sharedStructureReadOnly} value={facade.materialPreset} onChange={(event) => updateFacade({ materialPreset: event.target.value as FacadeMaterialPreset })}>
                {FACADE_MATERIAL_PRESETS.map((preset) => <option key={preset} value={preset}>{facadeMaterialPresetLabel(preset)}</option>)}
              </select></label>
              <label className="field"><span>ガラス仕様</span><select disabled={sharedStructureReadOnly} value={facade.glassType} onChange={(event) => updateFacade({ glassType: event.target.value as FacadeGlassType })}>
                {FACADE_GLASS_TYPES.map((glassType) => <option key={glassType} value={glassType}>{facadeGlassTypeLabel(glassType)}</option>)}
              </select></label>
            </div>
            <label className="field"><span>サイン文言</span><input disabled={sharedStructureReadOnly} type="text" maxLength={48} value={facade.signText} aria-describedby="facade-sign-text-limit" autoComplete="off" onChange={(event) => updateFacade({ signText: event.target.value })} /><small id="facade-sign-text-limit" className="hint">{[...facade.signText].length}/48文字 · 単一行</small></label>
            <div className="field-grid">
              <label className="field"><span>サイン照明</span><select disabled={sharedStructureReadOnly} value={facade.signIllumination} onChange={(event) => updateFacade({ signIllumination: event.target.value as FacadeSignIllumination })}>
                {FACADE_SIGN_ILLUMINATIONS.map((illumination) => <option key={illumination} value={illumination}>{facadeSignIlluminationLabel(illumination)}</option>)}
              </select></label>
              <label className="field"><span>サイン文字高</span><div className="field-input"><input disabled={sharedStructureReadOnly} type="number" min={0.15} max={1.2} step={0.001} value={facade.signLetterHeight} onChange={(event) => updateFacade({ signLetterHeight: Number(event.target.value) })} /><span className="unit">m</span></div></label>
            </div>
            <div className="field-grid">
              <label className="field"><span>基準ベイ幅</span><div className="field-input"><input disabled={sharedStructureReadOnly} type="number" min={0.6} max={6} step={0.05} value={facade.preferredBayWidth} onChange={(event) => updateFacade({ preferredBayWidth: Number(event.target.value) })} /><span className="unit">m</span></div></label>
              <label className="field"><span>最大ベイ幅</span><div className="field-input"><input disabled={sharedStructureReadOnly} type="number" min={0.6} max={8} step={0.05} value={facade.maximumBayWidth} onChange={(event) => updateFacade({ maximumBayWidth: Number(event.target.value) })} /><span className="unit">m</span></div></label>
              <label className="field"><span>サイン帯高さ</span><div className="field-input"><input disabled={sharedStructureReadOnly} type="number" min={0.2} max={2.4} step={0.05} value={facade.signBandHeight} onChange={(event) => updateFacade({ signBandHeight: Number(event.target.value) })} /><span className="unit">m</span></div></label>
              <label className="field"><span>庇の出</span><div className="field-input"><input disabled={sharedStructureReadOnly} type="number" min={0} max={3.5} step={0.05} value={facade.awningProjection} onChange={(event) => updateFacade({ awningProjection: Number(event.target.value) })} /><span className="unit">m</span></div></label>
              <label className="field"><span>腰壁高さ</span><div className="field-input"><input disabled={sharedStructureReadOnly} type="number" min={0.08} max={1.5} step={0.05} value={facade.plinthHeight} onChange={(event) => updateFacade({ plinthHeight: Number(event.target.value) })} /><span className="unit">m</span></div></label>
              <label className="field"><span>目標ガラス比</span><div className="field-input"><input disabled={sharedStructureReadOnly} type="number" min={15} max={92} step={1} value={Math.round(facade.targetGlazingRatio * 100)} onChange={(event) => updateFacade({ targetGlazingRatio: Number(event.target.value) / 100 })} /><span className="unit">%</span></div></label>
            </div>
            <label className="field"><span>サイン帯・庇の3D配色</span><select data-role="facade-accent-tint-authority" style={{ minHeight: 44 }} disabled={sharedStructureReadOnly} value={facade.authoredAccentTintV1 ? 'authored' : 'preset'} onChange={(event) => updateFacade({ authoredAccentTintV1: event.target.value === 'authored' ? FACADE_ACCENT_TINT_AUTHORITY_V1 : undefined })}>
              <option value="preset">プリセット色</option><option value="authored">指定色を使用</option>
            </select></label>
            <div className="facade-color-grid" role="group" aria-label="ファサード配色">
              {([
                ['frameColor', 'フレーム'],
                ['panelColor', '外装パネル'],
                ['accentColor', 'サイン・庇'],
                ['glassTint', 'ガラス'],
              ] as const).map(([key, label]) => <label className="field facade-color" key={key}><span>{label}</span><input disabled={sharedStructureReadOnly} type="color" style={key === 'accentColor' ? { minHeight: 44 } : undefined} value={facade[key]} onChange={(event) => updateFacade({ [key]: event.target.value })} /></label>)}
            </div>
            <p className="hint">正面は出入口のある外周辺を優先し、未配置時は道路側（図面下側）を自動選定します。全階共通のためロック階がある場合は保護されます。</p>
          </div>
        </details>
        <details className="panel-disclosure project-summary-compact" data-role="project-operations-summary">
          <summary onKeyDown={(event) => { if (event.code === 'Space') event.stopPropagation(); }}>
            <span className="project-summary-long project-summary-ax">運用・予算・メモ</span><span className="project-summary-short" aria-hidden="true">運用・予算</span>
            <span className="disclosure-summary-value">来店 {project.expectedCustomers}人/日 · {project.staffCount}名</span>
          </summary>
          <div className="panel-disclosure-content">
            <div className="field-grid">
              {numberField('来店/日', 'expectedCustomers', { min: 0, max: 100000, step: 10, unit: '人' })}
              {numberField('スタッフ', 'staffCount', { min: 0, max: 1000, step: 1, unit: '人' })}
            </div>
            {numberField('予算', 'budgetYen', { min: 0, max: 10000000000, step: 1000000, unit: '円' })}
            <label className="field">
              <span>条件メモ</span>
              <textarea
                rows={2}
                value={project.notes}
                placeholder="搬入経路、既存設備、避けたい配置など"
                onChange={(event) => updateProject({ notes: event.target.value })}
              />
            </label>
          </div>
        </details>
        <details ref={generationDisclosure} className="panel-disclosure project-generation-disclosure" data-role="project-generation-disclosure" open={initialGenerationOpen.current}>
          <summary aria-label="レイアウト生成・自動配置" style={{ minHeight: 44 }} onKeyDown={(event) => { if (event.code === 'Space') event.stopPropagation(); }}><span>配置・生成</span></summary>
          <div className="panel-disclosure-content">
            <p className="hint" data-role="store-template-description">{STORE_TEMPLATES[project.storeType].description}</p>
            <div className="button-row project-generation-actions" role="group" aria-label="レイアウト生成操作">
              <button type="button" className="primary" onClick={() => { if (!readOnly) onGenerate(); }}>
                <Sparkles size={16} aria-hidden="true" /><span>初期レイアウト生成</span>
              </button>
              <button type="button" className="secondary" onClick={() => { if (!readOnly) onAutoFixtures(); }}>
                <Wand2 size={16} aria-hidden="true" /><span>什器自動配置</span>
              </button>
              <button type="button" className="secondary" onClick={() => { if (!readOnly) onGenerateArchitecture(); }}>
                <BrickWall size={16} aria-hidden="true" /><span>間仕切・建具を補完</span>
              </button>
            </div>
          </div>
        </details>
      </fieldset>

      <section className="panel-block grow">
        <div className="block-header">
          <h2>ゾーン（{zones.length}）</h2>
          <button type="button" className="icon-tool" title={readOnly ? readOnlyReason === 'viewing' ? '編集モードでゾーンを追加できます' : readOnlyReason === 'processing' ? '壁・開口の再構築完了後に追加できます' : 'この階はロック中です' : 'ゾーンを追加'} disabled={readOnly} onClick={() => { if (!readOnly) onAddZone(); }}>
            <Plus size={15} />
          </button>
        </div>
        <ul className="zone-list">
          {zones.map((zone, index) => {
            const active = selection?.type === 'zone' && selection.id === zone.id;
            return (
              <li key={zone.id}>
                <button
                  type="button"
                  className={active ? 'zone-item active' : 'zone-item'}
                  data-zone-id={zone.id}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => onSelect({ type: 'zone', id: zone.id })}
                >
                  <span className="swatch" style={{ background: zone.color }} />
                  <span className="zone-item-name">
                    {index + 1}. {zone.name}
                    <small>{zone.name === zoneKindLabel(zone.kind) ? '' : `${zoneKindLabel(zone.kind)} ・ `}{formatArea(zoneArea(zone))}</small>
                  </span>
                  {zone.locked && <Lock size={12} className="dim" />}
                  {zone.required && <span className="badge-required">必須</span>}
                </button>
              </li>
            );
          })}
          {zones.length === 0 && <li className="empty">「初期レイアウト生成」でテンプレートから開始できます</li>}
        </ul>
      </section>

      {legendEntries.length >= 6 ? (
        <details
          className="panel-block sidebar-zone-legend-disclosure"
          data-role="zone-legend-disclosure"
          open={zoneLegendOpen}
          onToggle={(event) => {
            const open = event.currentTarget.open;
            setZoneLegendDisclosure((current) => current.projectId === project.id && current.open === open ? current : { projectId: project.id, open });
          }}
        >
          <summary onKeyDown={(event) => { if (event.code === 'Space') event.stopPropagation(); }}>用途の凡例（{legendEntries.length}）</summary>
          <div className="sidebar-zone-legend-content">{zoneLegend}</div>
        </details>
      ) : (
        <section className="panel-block">
          <h2>用途の凡例</h2>
          {zoneLegend}
        </section>
      )}
    </aside>
  );
}

function ShellCoordinateInput({
  value,
  max,
  vertexIndex,
  axis,
  disabled,
  onCommit,
}: {
  value: number;
  max: number;
  vertexIndex: number;
  axis: 'x' | 'y';
  disabled: boolean;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const valueRef = useRef(value);
  const skipBlurCommitRef = useRef(false);
  const reconcileTimerRef = useRef<number | null>(null);
  valueRef.current = value;
  useEffect(() => setDraft(String(value)), [value]);
  useEffect(() => () => {
    if (reconcileTimerRef.current !== null) window.clearTimeout(reconcileTimerRef.current);
  }, []);
  const reset = () => setDraft(String(value));
  const commit = () => {
    if (skipBlurCommitRef.current) {
      skipBlurCommitRef.current = false;
      reset();
      return;
    }
    if (draft.trim() === '') {
      reset();
      return;
    }
    const parsed = Number(draft);
    if (!Number.isFinite(parsed)) {
      reset();
      return;
    }
    const normalized = Math.round(Math.min(max, Math.max(0, parsed)) * 1000) / 1000;
    setDraft(String(normalized));
    if (normalized !== value) {
      onCommit(normalized);
      // App may reject a self-intersecting shell without changing the value prop.
      // Reconcile after React flushes the parent commit so draft and persisted state cannot diverge.
      if (reconcileTimerRef.current !== null) window.clearTimeout(reconcileTimerRef.current);
      reconcileTimerRef.current = window.setTimeout(() => {
        setDraft(String(valueRef.current));
        reconcileTimerRef.current = null;
      }, 0);
    }
  };
  return <input
    type="number"
    min={0}
    max={max}
    step={0.05}
    value={draft}
    data-shell-vertex={vertexIndex}
    data-shell-axis={axis}
    disabled={disabled}
    onChange={(event) => setDraft(event.target.value)}
    onBlur={commit}
    onKeyDown={(event) => {
      if (event.key === 'Enter') event.currentTarget.blur();
      if (event.key === 'Escape') {
        skipBlurCommitRef.current = true;
        reset();
        event.currentTarget.blur();
      }
    }}
  />;
}
