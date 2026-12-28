import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Archive,
  Box,
  FileCode2,
  FileDown,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType2,
  FolderInput,
} from 'lucide-react';
import type { CgGlbExportOptions, Fixture, FloorplanDocument, ValidationResult } from '../types';
import {
  downloadBlob,
  drawingPdfBlob,
  drawingPdfVectorPreviewBlob,
  drawingPdfGrayPreviewBlob,
  dxfBlob,
  fileStem,
  fixturesCsvBlob,
  jsonBlob,
  pdfBlob,
  equipmentSchedulePdfBlob,
  wallElevationZipBlob,
  wallElevationPdfBlob,
  pngBlob,
  svgBlob,
  zipBlob,
  zonesCsvBlob,
} from '../lib/exporters';
import { grayscalePlanPreview } from '../lib/planGrayPreview';
import { fixtureSpecificationAuditCsvBlob } from '../lib/fixtureSpecificationAudit';
import { buildFixtureLocatorSvg, fixtureLocatorSelection } from '../lib/fixtureLocatorReference';
import { prewarmPlanExportWorker } from '../lib/planSvgAsync';
import { equipmentDrawingSvgBlob,equipmentDrawingPdfBlob } from '../lib/fixtureDrawingExport';
import { buildEquipmentDrawingSvg } from '../lib/fixtureDrawingSvg';
import { equipmentDrawingDxfBlob } from '../lib/fixtureDrawingDxf';
import { equipmentDrawingDimensionDxfBlob } from '../lib/fixtureDrawingDxfDimension';
import { EquipmentTitleNativePdfDownload } from './EquipmentTitleNativePdfDownload';
import { ArchitecturalOpeningNativePdfDownload } from './ArchitecturalOpeningNativePdfDownload';
import { TenantOpeningCoordinationDownload } from './TenantOpeningCoordinationDownload';
import { BUSINESS_SAMPLE_CHOICES,resolveBusinessSampleSelection,loadBusinessSample } from '../lib/businessSampleLibrary';
import { FICTIONAL_PROJECT_CHOICES,FICTIONAL_PROJECT_BASE_COUNT,resolveFictionalProjectChoice,loadFictionalProject } from '../lib/fictionalProjectCatalog';
import { FictionalProjectCatalogDetails } from './FictionalProjectCatalogDetails';
import './ExportPanelStandardCompact.css';
import './ExportPanelBusinessSamplesDisclosure.css';
import './ExportPanelFictionalCatalogPilot.css';
import './EquipmentDrawingOverview.css';
import {useA3RecoveryOptin} from './useA3RecoveryOptin';

type ExportFeedbackMessage={text:string;tone:'success'|'warning'|'error'|'neutral'};
/** Keep ordinary status DOM unchanged. Only an eligible error's existing
 * recovery CTA shares the original sticky viewport; role alert contains text,
 * not the native interactive button. No scrolling or focus side effects. */
export function ExportFeedback({message,offer}:{message:ExportFeedbackMessage|null;offer?:{busy:boolean;onClick:()=>void}}){
  if(!message)return null;
  const status=<p className={`export-message ${message.tone}`} role={message.tone==='error'?'alert':'status'} aria-atomic="true">{message.text}</p>;
  if(message.tone!=='error'||!offer)return status;
  return <div className="a3-recovery-sticky" data-role="a3-recovery-sticky">
    {status}
    <div data-role="a3-recovery-offer">
      <button type="button" className="secondary wide" style={{minHeight:44}} disabled={offer.busy} aria-describedby="a3-recovery-warning" onClick={offer.onClick}>別経路で再試行（試作）</button>
      <small id="a3-recovery-warning">最大15秒・端末負荷増の可能性／成功保証なし</small>
    </div>
  </div>;
}

interface ExportPanelProps {
  readOnly?: boolean;
  document: FloorplanDocument;
  activeLevelId: string;
  validation: ValidationResult;
  requestGlb: () => Promise<Blob>;
  requestCgGlb?: (options: CgGlbExportOptions) => Promise<Blob>;
  requestThreePng: () => Promise<Blob>;
  onImport: (raw: string) => boolean | Promise<boolean>;
}

export const EXPORT_PERFORMANCE_EVENT = 'floorplan:export-performance';

// Only the six reviewed plan/wall presentation trials move into the disclosure.
// Unknown future outputs remain visible rather than being hidden by a name heuristic.
const PROTOTYPE_PLAN_EXPORT_LABELS: ReadonlySet<string> = new Set([
  '灰色図面SVG（試作）', '灰色A3 PDF（試作）', 'A3寸法線ベクターPDF（試作）',
  '壁展開図ZIP（試作）', '壁展開図A3 PDF（試作）', '壁展開図 Hybrid PDF（試作）',
]);
/** Compact visible metadata for exact reviewed standard exports only.
 * Keep each complete original note as the accessible name; unknown formats
 * retain their original layout and full note. Critical unit/quality warnings
 * remain visible, not relegated to a tooltip. */
const STANDARD_COMPACT_NOTES: Readonly<Record<string,readonly [string,string]>> = Object.freeze({
  'JSON':['プロジェクト保存・再読込用','プロジェクト保存・再読込'],
  'SVG図面':['A3・標準尺度・mm寸法','A3・標準尺度・mm寸法'],
  'PNG画像':['A3比率・縮尺バー付き','A3比率・縮尺バー付き'],
  '3DビューPNG':['現在の3D視点画像・軽量／代理表示の場合あり','現在の3D視点画像・軽量／代理表示の場合あり'],
  'DXF':['R12・1単位=1m／取込時にm指定・自動倍率非保証','R12・1単位=1m／取込m指定・自動倍率非保証'],
  'A3設計図PDF':['標準尺度・100%印刷用（規格適合未認証）','標準尺度・100%印刷／規格適合未認証'],
  'PDFレポート':['A4計画レポート','A4計画レポート'],
  '面積表CSV':['階ID・階名付きゾーン一覧','階ID・階名／ゾーン一覧'],
  '什器表CSV':['階ID・階名付き什器一覧','階ID・階名／什器一覧'],
  '仕様根拠CSV':['現在階・登録寸法差／価格出典（参考）','現在階・登録寸法差／価格出典（参考）'],
  '全館什器台帳PDF':['全階・全件・A4。対応する登録寸法・座標・ASCII識別子・メーカー型番を選択可、他はラスタ','全階・全件・A4。対応する登録寸法・座標・ASCII識別子・メーカー型番を選択可、他はラスタ'],
  'GLB 3Dモデル':['単位m・内蔵実寸モデルは表示LODに関わらず近景原本','単位m・内蔵実寸モデルは表示LODに関わらず近景原本'],
  'ZIP一括':['図面+資料+3D一式','図面+資料+3D一式'],
});
export function standardExportCompactNote(label:string,note:string):string|undefined{
  if(!Object.prototype.hasOwnProperty.call(STANDARD_COMPACT_NOTES,label))return undefined;
  const [original,compact]=STANDARD_COMPACT_NOTES[label]!;
  return note===original?compact:undefined;
}
export function partitionPlanExportItems<T extends { label: string }>(items: readonly T[]) {
  return { standard: items.filter(item => !PROTOTYPE_PLAN_EXPORT_LABELS.has(item.label)), prototype: items.filter(item => PROTOTYPE_PLAN_EXPORT_LABELS.has(item.label)) };
}

// A scene PNG captures the current rendered stage, not the requested interaction mode.
// Without same-frame quality metadata, warn rather than imply detailed or certified imagery.
export async function downloadCurrentThreeViewPng(
  requestPng: () => Promise<Blob>,
  filename: string,
  save: typeof downloadBlob = downloadBlob,
): Promise<string> {
  const blob = await requestPng();
  save(blob, filename);
  return '3DビューPNGを書き出しました（警告: 描画品質は未確認。軽量・代理表示の場合があります）';
}

export interface ExportPerformanceTelemetry {
  label: string;
  phase: 'busy-painted' | 'complete' | 'failed';
  elapsedMs: number;
}

function exportNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function publishExportPerformance(detail: ExportPerformanceTelemetry): void {
  if (typeof window === 'undefined' || typeof CustomEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent<ExportPerformanceTelemetry>(EXPORT_PERFORMANCE_EVENT, { detail }));
}

export function yieldToExportPaint(): Promise<void> {
  if (typeof requestAnimationFrame !== 'function') return Promise.resolve();
  // rAF callbacks run before paint. Resolving from the first callback would let
  // the awaiting microtask start synchronous SVG construction in that same
  // pre-paint update. A second rAF crosses one complete paint opportunity.
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

/** Explicit current floor only. Keep the original whole-document context for
 * cross-floor duplicate/price exclusion; never fall back to all floors. */
export function fixtureSpecificationCsvForLevel(doc:FloorplanDocument,levelId:string):Blob {
  if(!levelId||doc.levels.filter(level=>level.id===levelId).length!==1)throw new Error('現在階を確認してください');
  return fixtureSpecificationAuditCsvBlob(doc,{levelId});
}

/** A UI-only selection. A level change must not export a stale off-level fixture. */
export function resolveEquipmentExportSelection(doc:FloorplanDocument,levelId:string|undefined,selection:{levelId:string;fixtureId:string}){
  const options=levelId&&doc.levels.some(l=>l.id===levelId)?doc.fixtures.filter(f=>f.levelId===levelId):[];
  const equipment=selection.levelId===levelId?options.find(f=>f.id===selection.fixtureId):undefined;
  let error:string|null=null;
  if(equipment){try{buildEquipmentDrawingSvg(doc,equipment.id);}catch(cause){error=cause instanceof Error?cause.message:String(cause);}}
  return {options,equipment,error,enabled:!!equipment&&!error};
}

/** Native overview only. Keep the entire original equipment section mounted
 * when closed so its selection, nested opt-in and feedback lifecycles are not
 * replaced by an additional conditional mount or export action. */
export function EquipmentDrawingOverview({levelName,optionCount,equipment,error,busy,children}:{
  levelName:string;optionCount:number;equipment?:Pick<Fixture,'id'|'name'|'model'>;error:string|null;busy:string|null;children:ReactNode;
}){
  const selectedText=equipment?`選択: ${equipment.model||equipment.name}`:optionCount>0?'設備未選択':'現在階に設備なし';
  const fullSelection=equipment?`選択設備: ${equipment.name} / ID ${equipment.id}`:selectedText;
  const warning='非正本・規格／加工・施工未認証';
  return <details className="panel-disclosure equipment-drawing-overview" data-role="equipment-drawing-overview" aria-busy={busy!==null}>
    <summary aria-label={`単体機器外形図（試作）・対象階: ${levelName}・${fullSelection}・${warning}${error?`・出力不可: ${error}`:''}${busy?`・出力中: ${busy}`:''}`}
      onKeyDown={event=>{if(event.code==='Space'||event.key===' '||event.key==='Enter')event.stopPropagation();}}>
      <span>機器図面（試作）</span>
      <span className="equipment-overview-meta"><span>{levelName} · {selectedText}</span><span>{warning}</span>
        {error&&<span className="equipment-overview-error">出力不可: {error}</span>}
        {busy&&<span>出力中: {busy}</span>}
      </span>
    </summary>
    {children}
  </details>;
}

export function CgGlbExportControl({ceilingCount,busy,request,save,run}:{ceilingCount:number;busy:string|null;request:(options:CgGlbExportOptions)=>Promise<Blob>;save:(blob:Blob,options:CgGlbExportOptions)=>void;run:(label:string,task:()=>Promise<void>)=>()=>void}){
  const [ceilingPolicy,setCeilingPolicy]=useState<CgGlbExportOptions['ceilingPolicy']>('include-registered');
  const label='CG用GLB（計画色なし）';
  const passiveLabel='CG用GLB（標準白天井・補助発光なし）';
  return <details className="panel-disclosure" data-role="cg-glb-disclosure" aria-busy={busy===label||busy===passiveLabel}>
    <summary style={{minHeight:44}} onKeyDown={event=>{if(event.code==='Space')event.stopPropagation();}}><span>{label}</span><span className="disclosure-summary-value">全階・別出力</span></summary>
    <div className="panel-disclosure-content">
      <label className="field"><span>天井</span><select aria-label="CG用GLBの天井方針" style={{minHeight:44}} disabled={busy!==null} value={ceilingPolicy} onChange={event=>setCeilingPolicy(event.target.value==='omit-cutaway'?'omit-cutaway':'include-registered')}><option value="include-registered">含む（登録のみ）</option><option value="omit-cutaway">省略（断面表現）</option></select></label>
      <small>{ceilingCount>0?`登録天井 ${ceilingCount}件`:'天井未登録・補完なし'}／床・壁・什器を保持</small>
      <button type="button" className="secondary wide" style={{minHeight:44}} disabled={busy!==null} aria-busy={busy===label} onClick={run(label,async()=>{const options={ceilingPolicy};save(await request(options),options);})}>{busy===label?'書き出し中…':'CG用GLBを書き出す'}</button>
      <button type="button" className="secondary wide" style={{minHeight:44}} disabled={busy!==null||ceilingCount===0||ceilingPolicy!=='include-registered'} aria-busy={busy===passiveLabel} onClick={run(passiveLabel,async()=>{const options={ceilingPolicy:'include-registered',ceilingSurfacePolicy:'passive-registered-white'} as const;save(await request(options),options);})}>{busy===passiveLabel?'書き出し中…':'標準白天井・補助発光なし（試作）'}</button>
    </div>
  </details>;
}

// Private development catalog pilot: unset or nonliteral '1' is off.
const FICTIONAL_CATALOG_ENABLED=import.meta.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1';
export function ExportPanel({ readOnly = false, document: doc, activeLevelId, validation, requestGlb, requestCgGlb, requestThreePng, onImport }: ExportPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [businessSampleId,setBusinessSampleId]=useState(BUSINESS_SAMPLE_CHOICES[0]?.id??'');
  const [sampleBusy,setSampleBusy]=useState(false);
  const sampleBusyRef=useRef(false);
  const sampleChoice=resolveBusinessSampleSelection(businessSampleId);
  const fictionalChoice=FICTIONAL_CATALOG_ENABLED?resolveFictionalProjectChoice(businessSampleId):null;
  const sampleWarningId='business-sample-load-warning';

  const [equipmentSelection,setEquipmentSelection] = useState({levelId:'',fixtureId:''});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'success' | 'warning' | 'error' | 'neutral' } | null>(null);
  const { project } = doc;
  const activeLevel = doc.levels.find((level) => level.id === activeLevelId) ?? doc.levels[0];
  const projectStem = () => fileStem(project);
  const levelName = activeLevel?.name ?? '既定階';
  const safeLevelName = levelName.trim().replace(/[\\/:*?"<>|\s]+/g, '_') || 'level';
  const drawingStem = () => `${projectStem()}_${safeLevelName}`;
  const levelOptions = { levelId: activeLevel?.id ?? activeLevelId, drawingScaleMode: 'jis' as const };
  const recovery=useA3RecoveryOptin(doc,levelOptions.levelId,drawingStem());
  const equipmentLevel=activeLevel?.id;
  const {options:equipmentOptions,equipment,error:equipmentError,enabled:equipmentEnabled}=resolveEquipmentExportSelection(doc,equipmentLevel,equipmentSelection);
  const equipmentStem=(id:string)=>`${drawingStem()}_equipment_${id.replace(/[\\/:*?"<>|\s]+/g,'_').replace(/^\.+|\.+$/g,'')||'fixture'}`;

  useEffect(() => {
    // Warm the off-thread drawing Worker while the user reads the export list.
    if (typeof requestIdleCallback === 'function') {
      const handle = requestIdleCallback(prewarmPlanExportWorker, { timeout: 1_000 });
      return () => cancelIdleCallback(handle);
    }
    const handle = setTimeout(prewarmPlanExportWorker, 200);
    return () => clearTimeout(handle);
  }, []);

  const run = (label: string, task: () => Promise<string | void> | string | void, recoveryOwn=false) => async () => {
    if (busy) return;
    if(!recoveryOwn)recovery.invalidate();
    const startedAt = exportNow();
    setBusy(label);
    setMessage(null);
    try {
      // Give React one completed paint opportunity to expose aria-busy / "書き出し中".
      // Dense SVG/A3 construction then runs in the export worker; the same boundary
      // also protects users while lightweight or third-party encoders initialise.
      await yieldToExportPaint();
      publishExportPerformance({ label, phase: 'busy-painted', elapsedMs: exportNow() - startedAt });
      const outcome = await task();
      const text = outcome ?? `${label}を書き出しました`;
      setMessage({ text, tone: text.includes('警告') ? 'warning' : 'success' });
      publishExportPerformance({ label, phase: 'complete', elapsedMs: exportNow() - startedAt });
    } catch (error) {
      setMessage({ text: `${label}の書き出しに失敗: ${error instanceof Error ? error.message : String(error)}`, tone: 'error' });
      publishExportPerformance({ label, phase: 'failed', elapsedMs: exportNow() - startedAt });
    } finally {
      setBusy(null);
    }
  };

  const items: { label: string; icon: React.ReactNode; handler: () => void; note: string }[] = [
    {
      label: 'JSON',
      icon: <FileCode2 size={15} />,
      note: 'プロジェクト保存・再読込用',
      handler: run('JSON', () => downloadBlob(jsonBlob(doc), `${projectStem()}.json`)),
    },
    {
      label: 'SVG図面',
      icon: <FileType2 size={15} />,
      note: 'A3・標準尺度・mm寸法',
      handler: run('SVG図面', async () => downloadBlob(await svgBlob(doc, levelOptions), `${drawingStem()}.svg`)),
    },
    {
      label: '灰色図面SVG（試作）',
      icon: <FileType2 size={15} />,
      note: 'A3・ベクター灰色化・下図は原色・正本ではない',
      handler: run('灰色図面SVG（試作）', async () => {
        const source = await svgBlob(doc, levelOptions);
        const preview = grayscalePlanPreview(await source.text());
        downloadBlob(new Blob([preview], { type: 'image/svg+xml' }), `${drawingStem()}_gray-preview.svg`);
      }),
    },
    {
      label: 'PNG画像',
      icon: <FileImage size={15} />,
      note: 'A3比率・縮尺バー付き',
      handler: run('PNG', async () => downloadBlob(await pngBlob(doc, 1.4, levelOptions), `${drawingStem()}.png`)),
    },
    {
      label: '3DビューPNG',
      icon: <FileImage size={15} />,
      note: '現在の3D視点画像・軽量／代理表示の場合あり',
      handler: run('3DビューPNG', () => downloadCurrentThreeViewPng(requestThreePng, `${projectStem()}_3d.png`)),
    },
    {
      label: 'DXF',
      icon: <FileDown size={15} />,
      note: 'R12・1単位=1m／取込時にm指定・自動倍率非保証',
      handler: run('DXF', () => downloadBlob(dxfBlob(doc, levelOptions), `${drawingStem()}.dxf`)),
    },
    {
      label: 'A3設計図PDF',
      icon: <FileText size={15} />,
      note: '標準尺度・100%印刷用（規格適合未認証）',
      handler: async()=>{
        if(busy)return;
        const pending=recovery.begin();
        await run('A3設計図PDF',async()=>downloadBlob(await drawingPdfBlob(doc,levelOptions,pending?.capture),`${drawingStem()}_A3.pdf`),true)();
        if(pending)await recovery.finishOrdinary(pending.attempt);
      },
    },
    {
      label: '灰色A3 PDF（試作）',
      icon: <FileText size={15} />,
      note: '用途記号・標準尺度・画像PDF・下図は原色・非正本',
      handler: run('灰色A3 PDF（試作）', async () => downloadBlob(await drawingPdfGrayPreviewBlob(doc, levelOptions), `${drawingStem()}_gray-A3-preview.pdf`)),
    },
    {
      label: 'A3寸法線ベクターPDF（試作）',
      icon: <FileText size={15} />,
      note: '外形寸法線・対応する縮尺バー／寸法文字をベクター化、その他ラスタ・正本ではない',
      handler: run('A3寸法線ベクターPDF（試作）', async () => downloadBlob(await drawingPdfVectorPreviewBlob(doc, levelOptions), `${drawingStem()}_A3_vector-preview.pdf`)),
    },
    {
      label: 'PDFレポート',
      icon: <FileText size={15} />,
      note: 'A4計画レポート',
      handler: run('PDFレポート', async () => {
        let threePng: Blob | null = null;
        try {
          threePng = await requestThreePng();
        } catch {
          threePng = null;
        }
        downloadBlob(await pdfBlob(doc, validation, threePng, levelOptions), `${drawingStem()}.pdf`);
        return threePng ? undefined : 'PDFを書き出しました（警告: 3Dビュー画像は生成できず未収録です）';
      }),
    },
    {
      label: '面積表CSV',
      icon: <FileSpreadsheet size={15} />,
      note: '階ID・階名付きゾーン一覧',
      handler: run('面積表CSV', () => downloadBlob(zonesCsvBlob(doc, levelOptions), `${drawingStem()}_zones.csv`)),
    },
    {
      label: '什器表CSV',
      icon: <FileSpreadsheet size={15} />,
      note: '階ID・階名付き什器一覧',
      handler: run('什器表CSV', () => downloadBlob(fixturesCsvBlob(doc, levelOptions), `${drawingStem()}_fixtures.csv`)),
    },
    {
      label: '仕様根拠CSV',
      icon: <FileSpreadsheet size={15} />,
      note: '現在階・登録寸法差／価格出典（参考）',
      handler: run('仕様根拠CSV', () => downloadBlob(fixtureSpecificationCsvForLevel(doc,activeLevelId), `${drawingStem()}_fixture-specification-audit.csv`)),
    },
    {label:'壁展開図ZIP（試作）',icon:<FileType2 size={15}/>,note:'現在階の登録壁・両側・A3 SVG',handler:run('壁展開図ZIP（試作）',async()=>downloadBlob(await wallElevationZipBlob(doc,levelOptions.levelId),`${drawingStem()}_wall-elevations.zip`))},
    {label:'壁展開図A3 PDF（試作）',icon:<FileText size={15}/>,note:'現在階・全壁両側・254dpiラスタ',handler:run('壁展開図A3 PDF（試作）',async()=>downloadBlob(await wallElevationPdfBlob(doc,levelOptions.levelId),`${drawingStem()}_wall-elevations-raster.pdf`))},
    {label:'壁展開図 Hybrid PDF（試作）',icon:<FileText size={15}/>,note:'寸法線・縮尺・枠・安全な外形・一部固定文字をベクター化、その他ラスタ',handler:run('壁展開図 Hybrid PDF（試作）',async()=>downloadBlob(await wallElevationPdfBlob(doc,levelOptions.levelId,true),`${drawingStem()}_wall-elevations-hybrid.pdf`))},
    {label:'全館什器台帳PDF',icon:<FileText size={15}/>,note:'全階・全件・A4。対応する登録寸法・座標・ASCII識別子・メーカー型番を選択可、他はラスタ',handler:run('全館什器台帳PDF',async()=>downloadBlob(await equipmentSchedulePdfBlob(doc),`${projectStem()}_equipment-schedule.pdf`))},
    {
      label: 'GLB 3Dモデル',
      icon: <Box size={15} />,
      note: '単位m・内蔵実寸モデルは表示LODに関わらず近景原本',
      handler: run('GLB 3Dモデル', async () => downloadBlob(await requestGlb(), `${projectStem()}.glb`)),
    },
    {
      label: 'ZIP一括',
      icon: <Archive size={15} />,
      note: '図面+資料+3D一式',
      handler: run('ZIP一括', async () => {
        let glb: Blob | null = null;
        let threePng: Blob | null = null;
        const missing: string[] = [];
        try {
          glb = await requestGlb();
        } catch {
          glb = null;
          missing.push('GLB');
        }
        try {
          threePng = await requestThreePng();
        } catch {
          threePng = null;
          missing.push('3DビューPNG');
        }
        downloadBlob(await zipBlob(doc, validation, glb, threePng), `${projectStem()}.zip`);
        return missing.length > 0
          ? `ZIPを書き出しました（警告: ${missing.join('・')}は生成できず未収録です。READMEに収録状態を記載しています）`
          : undefined;
      }),
    },
  ];

  const { standard, prototype } = partitionPlanExportItems(items);
  const prototypeBusy = busy !== null && PROTOTYPE_PLAN_EXPORT_LABELS.has(busy);
  const renderExportItems = (group: typeof items, compactStandard = false) => group.map((item) => {
    const short = compactStandard ? standardExportCompactNote(item.label,item.note) : undefined;
    return (
      <button key={item.label} type="button" className="export-item" data-role={short === undefined ? undefined : 'standard-export-compact-item'} disabled={busy !== null} aria-busy={busy === item.label} onClick={item.handler}>
        <span className="export-icon">{item.icon}</span>
        <span className="export-text">
          {short === undefined ? <>{busy === item.label ? '書き出し中…' : item.label}<small>{item.note}</small></> : <>
            <span data-role="standard-export-format">{busy === item.label ? '書き出し中…' : item.label}</span>
            {short === item.note ? <small data-role="standard-export-metadata">{item.note}</small> : <><small data-role="standard-export-metadata" aria-hidden="true" title={item.note}>{short}</small><span className="sr-only">{item.note}</span></>}
          </>}
        </span>
      </button>
    );
  });
  return (
    <div className="export-panel">
      <ExportFeedback message={message} offer={message?.tone==='error'&&recovery.visible?{busy:busy!==null,onClick:()=>{const task=recovery.claim();if(task)void run('A3別経路（試作）',task,true)();}}:undefined}/>
      <section className="panel-block">
        <h2>読み込み</h2>
        <button type="button" className="secondary wide" disabled={readOnly} title={readOnly ? '編集モードでJSONを読み込めます' : undefined} onClick={() => fileRef.current?.click()}>
          <FolderInput size={15} /> JSONを読み込む
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          disabled={readOnly}
          hidden
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            try {
              const imported = await onImport(await file.text());
              setMessage(imported
                ? { text: `「${file.name}」を読み込みました`, tone: 'success' }
                : { text: '読み込みをキャンセルしました', tone: 'neutral' });
            } catch (error) {
              setMessage({ text: `読み込みに失敗: ${error instanceof Error ? error.message : String(error)}`, tone: 'error' });
            }
          }}
        />
        <p className="hint">floorplan v2 / 旧StoreDraft Studio形式のJSONに対応しています。</p>
        <details className="panel-disclosure business-sample-disclosure" data-role="business-sample-disclosure" aria-busy={sampleBusy||undefined}>
          <summary onKeyDown={event=>{if(event.code==='Space'||event.key===' '||event.key==='Enter')event.stopPropagation();}}>
            <span className="business-sample-summary">
              <span>業態別設計サンプル（{BUSINESS_SAMPLE_CHOICES.length}件）{FICTIONAL_CATALOG_ENABLED&&' ＋ 架空店舗'+FICTIONAL_PROJECT_BASE_COUNT+'件'}{sampleBusy&&' ・ 読み込み中…'}</span>
              <small>全体置換・Undo消失／先に保存<br/>法令・施工・実測未確認</small>
            </span>
          </summary>
          <div className="business-sample-load">
          {FICTIONAL_CATALOG_ENABLED&&<p className="hint fictional-catalog-current"><strong>現在の図面:</strong> {project.name}</p>}
          <label className="field"><span>{FICTIONAL_CATALOG_ENABLED?'別の設計例を選択':'業態別設計サンプル'}</span>
            <select aria-label="業態別設計サンプル" disabled={readOnly||sampleBusy} value={businessSampleId} onChange={e=>setBusinessSampleId(e.currentTarget.value)}>
              {FICTIONAL_CATALOG_ENABLED?<>
                <optgroup label="既存・業態別サンプル">{BUSINESS_SAMPLE_CHOICES.map(v=><option key={v.id} value={v.id}>{v.title}</option>)}</optgroup>
                <optgroup label="架空店舗・正本設計例">{FICTIONAL_PROJECT_CHOICES.filter(v=>v.group==='base').map(v=><option key={v.id} value={v.id}>{v.title}</option>)}</optgroup>
                <optgroup label="架空店舗・正本検討案">{FICTIONAL_PROJECT_CHOICES.filter(v=>v.group==='variant').map(v=><option key={v.id} value={v.id}>{v.title}</option>)}</optgroup>
                <optgroup label="CG資料・読み込み不可">{FICTIONAL_PROJECT_CHOICES.filter(v=>v.group==='cg').map(v=><option key={v.id} value={v.id}>{v.title}</option>)}</optgroup>
              </>:BUSINESS_SAMPLE_CHOICES.map(v=><option key={v.id} value={v.id}>{v.title}</option>)}
            </select>
          </label>
          {fictionalChoice&&<FictionalProjectCatalogDetails key={fictionalChoice.id} choice={fictionalChoice}/>}
          {sampleChoice&&<p className="hint">初期サンプル: {sampleChoice.footprintMm[0]/1000} × {sampleChoice.footprintMm[1]/1000} m／登録什器 {sampleChoice.fixtureCount} 件／未配置・要調査 {sampleChoice.gapCount} 件。未配置は設備や見積数量に含めません。</p>}
          <p className="hint business-sample-warning" id={sampleWarningId}>全体置換・元のUndo履歴は失われます。先にJSONやスナップショットを保存してください。法令・施工・実測未確認の設計例です。</p>
          <button type="button" className="secondary wide" disabled={readOnly||sampleBusy||(!sampleChoice&&fictionalChoice?.kind!=='native')} aria-label="選択中の業態サンプルを読み込む" aria-describedby={sampleWarningId} onClick={async()=>{
            if(sampleBusyRef.current||readOnly||(!sampleChoice&&fictionalChoice?.kind!=='native'))return;sampleBusyRef.current=true;setSampleBusy(true);
            try{const ok=fictionalChoice?await loadFictionalProject(businessSampleId,readOnly,onImport):await loadBusinessSample(businessSampleId,readOnly,onImport);setMessage(ok?{text:'業態サンプルを読み込みました',tone:'success'}:{text:'読み込みをキャンセルしました',tone:'neutral'});}
            catch(error){setMessage({text:'サンプル読み込みに失敗: '+(error instanceof Error?error.message:String(error)),tone:'error'});}
            finally{sampleBusyRef.current=false;setSampleBusy(false);}
          }}>{fictionalChoice?.kind==='cg-reference-only'?'CG資料は参照のみ':'業態サンプルを読み込む'}</button>
          </div>
        </details>

      </section>
      <EquipmentDrawingOverview levelName={levelName} optionCount={equipmentOptions.length} equipment={equipment} error={equipmentError} busy={busy}>
      <section className="panel-block" aria-label="単体機器外形図（試作）">
        <h2>単体機器外形図（試作）</h2>
        <p className="hint">機械製図 JIS B 0001・正投影 Z 8315-2 の参照候補。建築平面図・全館什器台帳とは別の機器包絡図です。規格適合・加工/施工用途未認証。</p>
        <p className="hint">対象階: <strong>{levelName}</strong></p>
        <label className="field"><span>対象設備（現在階）</span><select aria-label="単体機器の対象設備" value={equipment?.id??''} disabled={busy!==null||equipmentOptions.length===0} onChange={event=>setEquipmentSelection({levelId:equipmentLevel??'',fixtureId:event.target.value})}>
          <option value="">{equipmentOptions.length?'設備を選択':'現在階に設備なし'}</option>
          {equipmentOptions.map(f=><option key={f.id} value={f.id}>{[f.manufacturer,f.model].filter(Boolean).join(' ')||f.name} [{f.id}]</option>)}
        </select></label>
        {equipment&&<p className="hint">選択設備: {equipment.name} / ID {equipment.id}</p>}
        {equipmentError&&<p role="alert" className="hint">出力不可: {equipmentError}</p>}
        <div className="export-grid" aria-busy={busy!==null}>
          <button type="button" className="export-item" disabled={busy!==null||!equipment||!equipmentLevel||!fixtureLocatorSelection(doc,equipmentLevel,equipment.id)} aria-busy={busy==='什器照合図SVG（参考）'} onClick={run('什器照合図SVG（参考）',async()=>{if(!equipment||!equipmentLevel||!fixtureLocatorSelection(doc,equipmentLevel,equipment.id))throw new Error('対象設備を確認してください');const source=await svgBlob(doc,{levelId:equipmentLevel,drawingScaleMode:'jis'});const derived=await buildFixtureLocatorSvg(await source.text(),doc,equipmentLevel,equipment.id);downloadBlob(new Blob([derived],{type:'image/svg+xml'}),`${equipmentStem(equipment.id)}_locator_reference.svg`);})}><span className="export-icon"><FileType2 size={15}/></span><span className="export-text">{busy==='什器照合図SVG（参考）'?'書き出し中…':'什器照合図SVG（参考）'}<small>現在階・設備表番号・非正本／外側番号・指示線</small></span></button>
          <button type="button" className="export-item" disabled={busy!==null||!equipmentEnabled} aria-busy={busy==='単体機器SVG（試作）'} onClick={run('単体機器SVG（試作）',()=>{if(!equipmentEnabled||!equipment)throw new Error('対象設備を確認してください');downloadBlob(equipmentDrawingSvgBlob(doc,equipment.id),`${equipmentStem(equipment.id)}.svg`);})}><span className="export-icon"><FileType2 size={15}/></span><span className="export-text">{busy==='単体機器SVG（試作）'?'書き出し中…':'単体機器SVG（試作）'}<small>A3・正面/上面/右側面・登録包絡と参考線</small></span></button>
          <button type="button" className="export-item" disabled={busy!==null||!equipmentEnabled} aria-busy={busy==='単体機器PDF（試作）'} onClick={run('単体機器PDF（試作）',async()=>{if(!equipmentEnabled||!equipment)throw new Error('対象設備を確認してください');downloadBlob(await equipmentDrawingPdfBlob(doc,equipment.id),`${equipmentStem(equipment.id)}_A3.pdf`);})}><span className="export-icon"><FileText size={15}/></span><span className="export-text">{busy==='単体機器PDF（試作）'?'書き出し中…':'単体機器PDF（試作）'}<small>A3 100%印刷・線/寸法値ベクター、他文字ラスタ</small></span></button>
          <button type="button" className="export-item" disabled={busy!==null||!equipmentEnabled} aria-busy={busy==='単体機器DXF（試作）'} onClick={run('単体機器DXF（試作）',()=>{if(!equipmentEnabled||!equipment)throw new Error('対象設備を確認してください');downloadBlob(equipmentDrawingDxfBlob(doc,equipment.id),`${equipmentStem(equipment.id)}_1unit-1mm_R12.dxf`);})}><span className="export-icon"><FileType2 size={15}/></span><span className="export-text">{busy==='単体機器DXF（試作）'?'書き出し中…':'単体機器DXF（試作）'}<small>R12・原寸1 unit = 1 mm・CAD取込単位mm（建築DXFはm）</small></span></button>
          <button type="button" className="export-item" disabled={busy!==null||!equipmentEnabled} aria-busy={busy==='単体寸法オブジェクトDXF（試作）'} onClick={run('単体寸法オブジェクトDXF（試作）',()=>{if(!equipmentEnabled||!equipment)throw new Error('対象設備を確認してください');downloadBlob(equipmentDrawingDimensionDxfBlob(doc,equipment.id),`${equipmentStem(equipment.id)}_native-dimensions_1unit-1mm_R12.dxf`);})}><span className="export-icon"><FileType2 size={15}/></span><span className="export-text">{busy==='単体寸法オブジェクトDXF（試作）'?'書き出し中…':'単体寸法オブジェクトDXF（試作）'}<small>R12・原寸mm・W/D/H選択計測・非連動、再編集/施工未認証</small></span></button>
        </div>
        <EquipmentTitleNativePdfDownload document={doc} activeLevelId={activeLevelId} selection={equipmentSelection} filenameStem={equipment?equipmentStem(equipment.id):''} busy={busy} run={run}/>
      </section>
      </EquipmentDrawingOverview>
      <section className="panel-block grow">
        <h2>書き出し</h2>
        <p className="hint">単体図面の対象階: <strong>{levelName}</strong>（SVG / PNG / DXF / PDF / CSV）</p>
        <p className="hint">A3設計図はJIS A 0150等を参照する初期検討プロファイルです。規格適合・施工図としての認証は未取得です。</p>
        <div className="export-grid" data-role="standard-plan-exports" aria-busy={busy !== null}>
          {renderExportItems(standard, true)}
        </div>
        <details className="panel-disclosure" data-role="prototype-plan-exports" aria-busy={prototypeBusy}>
          <summary style={{ minHeight: 44 }} aria-label={`試作出力（${prototype.length}件）・非正本・規格／施工未認証${prototypeBusy ? '・書き出し中' : ''}`}
            onKeyDown={event => { if (event.code === 'Space') event.stopPropagation(); }}>
            <span>試作出力（{prototype.length}件）{prototypeBusy && ' · 書き出し中…'}</span>
            <span className="disclosure-summary-value" style={{ whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip' }}>非正本・規格／施工未認証</span>
          </summary>
          <div className="panel-disclosure-content">
            <div className="export-grid" aria-busy={busy !== null}>
              {renderExportItems(prototype)}
            </div>
          </div>
        </details>
        {requestCgGlb&&<CgGlbExportControl key={project.id} ceilingCount={doc.ceilings.length} busy={busy} request={requestCgGlb} run={run} save={(blob,options)=>downloadBlob(blob,`${projectStem()}_CG_${options.ceilingPolicy}${options.ceilingSurfacePolicy==='passive-registered-white'?'_passive-white':''}.glb`)}/>}
        <ArchitecturalOpeningNativePdfDownload document={doc} activeLevelId={activeLevelId} filenameStem={drawingStem()} busy={busy} run={run}/>
        <TenantOpeningCoordinationDownload document={doc} activeLevelId={activeLevelId} busy={busy!==null} readOnly={readOnly} onOutputStart={recovery.invalidate}/>
        <p className="hint">全出力は初期検討用です。施工・申請用の最終成果物ではありません。</p>
      </section>
    </div>
  );
}
