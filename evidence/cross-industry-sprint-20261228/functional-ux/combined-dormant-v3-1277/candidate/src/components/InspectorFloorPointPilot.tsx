import './InspectorReferenceCompact.css';
import {FLOOR_POINT_PILOT_PRESETS,inspectCatalogPresetPlacementPresence} from '../lib/floorPointPlacementIntentV1';
import './SelectedFixturePlacement.css';
import './CatalogThumbnail.css';
import {CatalogThumbnail,useCatalogThumbnails} from './CatalogThumbnail';
import {SAR_ES90_TRIAL} from '../lib/sarEs90TrialDescriptor';
import {RCS612N_TRIAL} from '../lib/rcs612nTrialDescriptor';
import {W900_TRIAL} from '../lib/w900TrialDescriptor';
import { InspectorOperationGuide } from './InspectorOperationGuide';
import { CatalogPresetIdentity } from './CatalogPresetIdentity';
import { FixturePlacementModeControls } from './FixturePlacementModeControls';
import { FixtureSpecificationCard } from './FixtureSpecificationCard';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Copy, Lock, LockOpen, RotateCw, Search, Trash2, X } from 'lucide-react';
import { ZONE_KINDS, zoneKindLabel } from '../data/templates';
import { FIXTURE_PALETTE, fixtureKindLabel } from '../data/fixtures';
import { ASSET_CATEGORY_LABELS, ASSET_CATEGORY_ORDER, FIXTURE_ASSET_PRESETS, findAssetPreset, mm } from '../data/fixtureAssets';
import type { AssetCategory } from '../data/fixtureAssets';
import { OBSTACLE_KINDS, OBSTACLE_PALETTE, obstacleKindLabel } from '../data/obstacles';
import type {
  Ceiling,
  Fixture,
  FixtureKind,
  FixtureTypeDefinition,
  MaterialDefinition,
  Obstacle,
  ObstacleKind,
  Opening,
  OpeningKind,
  Selection,
  Wall,
  Zone,
  ZoneKind,
} from '../types';
import { formatArea, zoneArea, fixturePolygon } from '../lib/geometry';
import { FLOOR_WALL_GAPS_MM, NKB120_PRESET_ID, KZ_BOARD_DOUBLE_PRESET_ID, KZ_BOARD_SINGLE_PRESET_ID, CEILING_PANEL_PRESET_ID, XFX_LIGHT_PRESET_ID, isVisualOnlyXfxLight, QT300_PRESET_ID, isVisualOnlyQt300, qt300Nominal, hasGroundedQt300Reference, QT30H_PRESET_ID, isVisualOnlyQt30h, qt30hNominal, hasGroundedQt30hReference, MIH02C_PRESET_ID, isMih02cReference, mih02cNominal, hasGroundedMih02cReference, MOD2_PRESET_ID, isMod2Reference, mod2Nominal, hasGroundedMod2Reference, CIMBALI_M26_PRESET_ID, isCimbaliM26Reference, cimbaliM26Nominal, hasGroundedCimbaliM26Reference, SSC05MSD_PRESET_ID, isSsc05msdReference, ssc05msdNominal, hasGroundedSsc05msdReference, SSU1_PRESET_ID, isVisualOnlySsu1, ssu1Nominal, hasGroundedSsu1Reference, directCeilingReferenceHostElevation, VISUAL_ONLY_RICE_CART_PRESET_ID, isVisualOnlyRiceCart, VISUAL_ONLY_HANDWASH_PRESET_ID, isVisualOnlyHandwashStand, VISUAL_ONLY_WASTEBIN_PRESET_ID, isVisualOnlyWastebin, VISUAL_ONLY_TEA_DISPENSER_PRESET_ID, isVisualOnlyTeaDispenser, isVisualOnlyKnifeCabinet, isVisualOnlyDishDispenser, isVisualOnlyXCart, isVisualOnlyUmbrellaStand, isVisualOnlyGuidePole, isVisualOnlySign, isVisualOnlyBakeryCart, isVisualOnlySupportChair, isVisualOnlyThreeSeatBench, isVisualOnlyShoppingCart, isVisualOnlyFoldedBasket, isVisualOnlyGarmentRack, isVisualOnlyFittingRoom, isVisualOnlyShoeMirrorStool, isVisualOnlyDigitalAFrame, isVisualOnlyDoubleBowlSink, doubleBowlSinkNominal, isVisualOnlyMshcRamp, mshcRampNominal, VISUAL_ONLY_MSHC_RAMP_PRESET_ID, measureDoubleBowlSinkReferencePoints, measureFixtureFrontProjection, measureFixtureLongitudinalEndClearance, parseFloorWallGapMm, measureFixtureAuthoredEnvelope, COLD_WORKTABLE_PRESET_ID, isColdWorktableFixture, RFT_COLD_FREEZER_PRESET_ID, isRftColdFreezerReference, SAR_OPEN_GLASS_PRESET_ID, isSarOpenGlassReference, sarOpenGlassNominal, MGTX_NOMINAL_PRESET_ID, isMgtxNominalReference, mgtxNominal, WIRE_WAGON_PRESET_ID, isWireWagonReference, wireWagonNominal, JCMC310_PRESET_ID, isJcmc310ClosedReference, jcmc310ClosedNominal, CL513_PRESET_ID, isCl513ClosedReference, cl513ClosedNominal, BASKET_STAND_PRESET_ID, isBasketStandReference, basketStandNominal, KALLAX_UPRIGHT_PRESET_ID, isKallaxUprightReference, kallaxUprightNominal, BILLY_PRESET_ID, isBillyKnownFamily, isBillyAnchoringReference, billyNominal, MEHX_CLOSED_PRESET_ID, isMehxClosedReference, mehxClosedNominal, YH650_PRESET_ID, isYh650Reference, yh650Nominal, hasValidYh650WallReference, JTSB116LH_PRESET_ID, isJtsb116lhReference, jtsb116lhNominal, hasValidJtsb116lhWallReference, GK2509S3_PRESET_ID, isGk2509s3Reference, gk2509s3Nominal, hasValidGk2509s3WallReference, BKW62K_PRESET_ID, isBkw62kOpenReference, bkw62kOpenNominal, hasValidBkw62kWallReference, DAIKIN_CLOSED_PRESET_ID, isDaikinClosedReference, daikinClosedNominal, hasValidDaikinWallReference, BSM126R_BG_PRESET_ID, isBsm126rBgReference, bsm126rBgNominal, FRBC121EB_CLOSED_PRESET_ID, isFrbc121ebClosedReference, frbc121ebClosedNominal, AGV_G390X_PRESET_ID, isAgvG390xReference, agvG390xNominal, ZAP_A25706_PRESET_ID, isZapA25706Reference, zapA25706Nominal, isKzDoubleReference, isKzPresetId, kzDoubleNominal, KZ1200_PRESET_ID, FOS_SINGLE_PRESET_ID, isFosSingleReference, fosSingleNominal, VEDBO_PRESET_ID, isVedboWhiteReference, vedboWhiteNominal, TRE3S120_BG_PRESET_ID, isTre3s120BgReference, tre3s120BgNominal, BW126_BG_PRESET_ID, isBw126BgReference, bw126BgNominal, FT90_CLOSED_PRESET_ID, isFt90ClosedReference, ft90ClosedNominal, H80_OPEN_DRAWER_PRESET_ID, isH80OpenDrawerReference, h80OpenDrawerNominal, OKAMURA_6H_SINGLE_PRESET_ID, isOkamura6hSingleReference, okamura6hSingleNominal, EPD_CLOSED_PRESET_ID, isEpdClosedReference, epdClosedNominal, BYFP_VISIBLE_PRESET_ID, isByfpVisibleReference, byfpVisibleNominal, fixtureSupportPlane, ceilingPanelHostElevation, isCeilingPanelFixture, measureFloorFixturePair, canMeasureFloorFixtureWall, measureFloorFixtureWall, measureSurfaceFixtureSupport, measureSurfaceSiblingSpacing, planSurfaceFixtureCenterTransfer, planSurfaceFixtureInPlaceRotation, planPreciseSurfaceFixtureInPlaceRotation, planSurfaceFixtureLocalNudge, SURFACE_ROTATION_ANGLES, SURFACE_ALIGN_GAPS_MM, type SurfaceAlignMode, type SurfaceDuplicateSide, isFloorFixtureAlignmentReference, type FloorFixtureReferenceDatum, canPreciselyNudgeFixture, fixturePlacementBaseElevation, fixturePlacementMode, hasGroundedGeometricSupport, isSupportFixture, isSurfacePlaceable } from '../lib/fixturePlacement';
import { createZoneShapePreset2D, type ZoneShapePreset2D } from '../lib/zoneShapePresets2D';
import { LengthInput } from './LengthInput';
import { FixtureUnitCostInput, fixtureUnitCostReference } from './FixtureUnitCostInput';
import { FixturePairMeasurementThumbnail } from './FixturePairMeasurementThumbnail';
import { InspectorDiagramMeasurementDisclosure } from './InspectorDiagramMeasurementDisclosure';
import { BasicFixtureAngleInput } from './BasicFixtureAngleInput';
import { formatLengthInput, type LengthInputUnit } from '../lib/units';
import { referenceAlignmentWarningMessage, type ReferenceAlignmentPreview } from '../lib/referenceAlignmentPreview';
import { buildCatalogSearchIndex, catalogNativeManifest, searchCatalog, type CatalogModelFilter } from '../lib/catalogSearch';
import { LATERAL_SHOWCASE_PRESET, type ShowcaseUpgradeStatus } from '../lib/lateralShowcaseUpgrade';
import { modelStatusMm, summarizeFixtureModelReference, type FixtureModelReferenceStatus } from '../lib/fixtureModelStatus';
import { FixtureGeometryInspectionCard } from './FixtureGeometryInspectionCard';
import type { GeometryReferenceAdmission } from '../lib/fixtureGeometryInspection';
import { floorDuplicatePreviewSpan, floorDuplicatePreviewPolygons, parsePreciseFloorHeading, type FloorCoordinateTarget, type FloorPeerGapSide, type ExactFloorCenterResult } from '../lib/fixtureAutoPlacement';

/** Read-only envelope presentation. All coordinates come from the existing
 * measureFixtureAuthoredEnvelope result; never infer FL from a fallback height. */
export function FixtureAuthoredEnvelopeReadout({envelope,nominalReference=false}:{envelope:ReturnType<typeof measureFixtureAuthoredEnvelope>;nominalReference?:boolean}) {
  if(!envelope)return <small role="status" aria-label="回転後図面外形とFL">外形未確認</small>;
  const mmText=(value:number)=>formatLengthInput(value,'mm');
  const heading=nominalReference?'回転後の公称参考外形（mm）':'回転後の図面外形（mm）';
  const x=`X ${mmText(envelope.xMin)} ～ ${mmText(envelope.xMax)} / 幅 ${mmText(envelope.spanX)}`;
  const y=`Y ${mmText(envelope.yMin)} ～ ${mmText(envelope.yMax)} / 奥行 ${mmText(envelope.spanY)}`;
  const center=`中心 X ${mmText(envelope.centerX)} / Y ${mmText(envelope.centerY)}`;
  const fl=envelope.fl?`FL ${mmText(envelope.fl.bottom)} ～ ${mmText(envelope.fl.top)} mm（${{floor:'床置き',surface:'支持面',wall:'取付壁',ceiling:'天井パネル'}[envelope.fl.reference]}）${envelope.fl.withinStorey===false?'・階高超過':''}`:'FL範囲：取付・支持未確認';
  const flWarning=!envelope.fl||envelope.fl.withinStorey===false;
  const scope='平面回転後の矩形外形を図面X/Y軸へ投影。入力幅・奥行や、実表面・動作範囲と異なります。FLは有効な設置参照のみ表示。施工・安全性は未確認です。';
  return <div className="fixture-envelope-readout" data-role="fixture-envelope-readout" role="status" aria-label="回転後図面外形とFL">
    <details className="model-reference-details fixture-envelope-disclosure" onKeyDown={event=>{
      // Keep native Enter/Space disclosure and drawer/modal Tab/Escape ownership.
      // Escape belongs here only while this disclosure is open.
      if(event.key==='Enter'||event.key===' '||event.code==='Space')event.stopPropagation();
      if(event.key==='Escape'&&event.currentTarget.open){event.preventDefault();event.stopPropagation();event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus({preventScroll:true});}
    }}>
      <summary data-role="fixture-envelope-details-toggle" title="X/Y端・中心座標・FLと留意事項の詳細を開閉"><span className="fixture-envelope-summary-lines">
        <strong>{heading}</strong>
        <span data-role="fixture-envelope-projected">投影 X {mmText(envelope.spanX)} × Y {mmText(envelope.spanY)} mm</span>
        <span data-role="fixture-envelope-fl" className={flWarning?'fixture-envelope-warning':undefined}>{fl}</span>
        <small className="fixture-envelope-disclosure-note"><span>実表面・動作範囲とは別</span><span className="fixture-envelope-safety-note" data-role="fixture-envelope-safety-note">施工・安全未確認</span></small>
      </span></summary>
      <div className="model-reference-detail-body" data-role="fixture-envelope-full-readout">
        <span>{x}</span><span>{y}</span><span>{center}</span><span>{fl}</span><small className="hint">{scope}</small>
      </div>
    </details>
    {/* Until expanded, the exact original data and scope remain in the live
        accessible text. When expanded the identical visible body takes over. */}
    <div className="sr-only fixture-envelope-closed-accessible" data-role="fixture-envelope-accessible-readout">
      <span>{x}</span><span>{y}</span><span>{center}</span><span>{fl}</span><span>{scope}</span>
    </div>
  </div>;
}

/** Plan-space thumbnail only. Never enters editor selection, history or exports. */
function FloorDuplicateThumbnail({source,side,gap,count,result}:{source:Fixture;side:FloorPeerGapSide;gap:number;count:number;result:ExactFloorCenterResult}){
  const row=floorDuplicatePreviewPolygons(source,side,gap,count,result);
  const span=floorDuplicatePreviewSpan(source,side,gap,count,result);
  if(!row.length)return null;
  const original=fixturePolygon(source),all=[...original,...row.flatMap(item=>item.polygon)];
  const bounds={minX:Math.min(...all.map(p=>p.x)),maxX:Math.max(...all.map(p=>p.x)),minY:Math.min(...all.map(p=>p.y)),maxY:Math.max(...all.map(p=>p.y))};
  const width=bounds.maxX-bounds.minX,height=bounds.maxY-bounds.minY;
  const scale=Math.min(224/width,116/height);
  const project=(p:{x:number;y:number})=>({x:128+(p.x-(bounds.minX+bounds.maxX)/2)*scale,y:72+(p.y-(bounds.minY+bounds.maxY)/2)*scale});
  const points=(poly:typeof original)=>poly.map(p=>{const q=project(p);return q.x+','+q.y;}).join(' ');
  const center=(poly:typeof original)=>project({x:poly.reduce((a,p)=>a+p.x,0)/poly.length,y:poly.reduce((a,p)=>a+p.y,0)/poly.length});
  const colors={ready:'#0c967e',blocked:'#dc3d41',cancelled:'#b47716',unchecked:'#737c8e'};
  return <div aria-label="精密複製の図形プレビュー">
    <svg role="img" aria-label={result.ok?'全件配置可能の矩形模式図':'全件取消の矩形模式図'} viewBox="0 0 256 144" style={{width:'100%',maxHeight:144,background:'#f1f5f9',borderRadius:6}}>
      <polygon points={points(original)} fill="#aab6c7" stroke="#334155" strokeWidth={1.5}/>
      <text x={center(original).x} y={center(original).y+4} textAnchor="middle" fontSize="11" fill="#1e293b" fontWeight="bold">元</text>
      {row.map(item=><g key={item.index} data-copy-index={item.index} data-copy-state={item.state}>
        <polygon points={points(item.polygon)} fill={colors[item.state]} fillOpacity={.18} stroke={colors[item.state]} strokeWidth={1.8} strokeDasharray="4 2"/>
        <text x={center(item.polygon).x} y={center(item.polygon).y+4} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1e293b">{item.index}</text>
      </g>)}
    </svg>
    {span?<div role="status" aria-label="精密複製予定の投影全長" style={{display:'grid',gap:2,margin:'4px 0'}}>
      <strong>予定：元1＋追加{count}＝計{span.count}件</strong>
      <span>投影全長 {span.axis==='x'?'X':'Y'} {formatLengthInput(span.axis==='x'?span.spanX:span.spanY,'mm')} mm</span>
      <span>外接範囲 X {formatLengthInput(span.spanX,'mm')} × Y {formatLengthInput(span.spanY,'mm')} mm</span>
      <span>投影間隔の合計 {formatLengthInput(span.gapTotal,'mm')} mm（{count}区間）</span>
      <small className="hint">未確定の図面投影寸法。間隔は通路幅・施工余裕ではありません。</small>
    </div>:<small role="status" aria-label="精密複製予定の投影全長">投影全長：全件配置不可・未確定</small>}
    <small className="hint">{result.ok?'緑：全件配置可能':'赤：失敗・黄：取消・灰：未検査（全件追加なし）'}。回転外形の模式図、周辺壁・什器は省略。未確定・保存対象外。</small>
  </div>;
}

const MEHX_FULL_REFERENCE_DETAIL='開扉411/392mmは別の図面参考で、開閉軌跡・設置占有ではありません。空3棚・2窓は独自外観近似、庫内745×520×460mmはメーカー参考値で有効容積・収容・荷重を認証しません。載置支持対象外、操作・加熱・蒸気・電気・排水・清掃・施工未認証。';

type CompactReferenceProfile='nkb120'|'kz-board-double'|'kz-board-single';
/** Explicit SKU presentation allowlist. All source notes and strict reference
 * gates are still provided by the original fixtureModelStatus. Never infer
 * these facts from the product name, shape family or text length. */
const COMPACT_REFERENCE_PRESENTATION:Readonly<Record<CompactReferenceProfile,{model:string;presentation:string;facts:readonly string[];caution:string}>>={
  nkb120:{model:'NKB-120',presentation:'compact-nkb120',facts:['棚位置・枠・車輪・色は推定','メーカー棚30kg/段・資料値のみ','メーカー価格未確認'],caution:'支持・荷重・移動・施工ほか'},
  'kz-board-double':{model:'61-535-29-1',presentation:'compact-kz-board',facts:['呼称W1200／単体+26mm'],caution:'支持・荷重・固定・安定・施工'},
  'kz-board-single':{model:'61-26-5-1',presentation:'compact-kz-board',facts:['呼称W900／単体+26mm'],caution:'支持・荷重・固定・安定・施工'},
};
/** Selected-fixture metadata display only. Native disclosure state is local and
 * intentionally not a project field or history action. Critical statuses are
 * always visible; detailed registered/edit coordinates are on demand. */
export function FixtureModelReferenceCard({status,legacyUpgradeBlockReason,lateral,geometryReferenceAdmission,geometryReferenceContextBlock,geometryReferenceModeToken,compactProfile}:{status:FixtureModelReferenceStatus;legacyUpgradeBlockReason?:string;lateral?:boolean;geometryReferenceAdmission?:GeometryReferenceAdmission;geometryReferenceContextBlock?:string|null;geometryReferenceModeToken?:string;compactProfile?:CompactReferenceProfile}) {
  const [geometryOpen,setGeometryOpen]=useState(false);
  const summary=summarizeFixtureModelReference(status);
  const attention=summary.attention||Boolean(legacyUpgradeBlockReason);
  const mobileMehxReference=status.dimensionScope==='derived-closed-body-with-handle-open-installation-clearance-unverified'&&!status.closedFreezerHandleReference;
  const abnormalDimension=status.dimensionStatus==='mismatch'||status.dimensionStatus==='within-tolerance'||status.dimensionStatus==='unknown';
  // Explicit source-backed profiles only; do not compress invalid references.
  // Any edited, legacy, unassigned or unsupported state falls through to the
  // unchanged full warning presentation.
  const profile=compactProfile?COMPACT_REFERENCE_PRESENTATION[compactProfile]:undefined;
  const compactReference=profile&&status.reference?.startsWith(profile.model+' / ')===true
    &&status.referenceConditionsMatch&&status.registrationStatus==='matched'&&status.dimensionStatus==='exact'
    &&status.placementStatus==='matched'&&status.shapeStatus==='matched'&&status.rows.length===3
    &&!attention&&!!status.referenceNote?profile:null;
  const denseKz=compactReference?.presentation==='compact-kz-board';
  const scopeText=geometryReferenceAdmission&&geometryReferenceAdmission.status!=='unsupported'?'上記は登録情報・図面照合のみ。実GLB形状と描画状態は別判定です。':'登録情報・図面照合のみ。GLB本体・3D表示・現物・施工は未確認。';
  return <section className="model-reference-card" data-attention={attention} {...(compactReference?{'data-presentation':compactReference.presentation}:{})} aria-label="実寸モデル参照情報">
    <div className="model-reference-summary" role="status" aria-label="実寸モデル参照と編集寸法">
      {compactReference?<div className="reference-compact-stack">
        <div className="reference-compact-title"><strong className="model-reference-headline">{compactReference.model}</strong><span className="reference-compact-badge">登録・図面一致</span></div>
        <div className="reference-compact-measurements" role="group" aria-label={summary.dimensionLine??'登録外形寸法'}>
          {status.rows.map(row=><div className="reference-compact-measurement" key={row.axis}><span>{denseKz?row.axis+' mm':row.axis+'（mm）'}</span><strong>{modelStatusMm(row.registeredMm)}</strong></div>)}
        </div>
        <div className="reference-compact-facts">
          {compactReference.facts.map(fact=><span key={fact}>{fact}</span>)}
        </div>
        <div className="reference-compact-caution"><strong>未認証</strong><span>{compactReference.caution}</span></div>
      </div>:<>
      <strong className="model-reference-headline">{status.headline}</strong>
      {summary.showRegistration&&<span>{status.registration}</span>}
      {summary.dimensionLine&&<span className={abnormalDimension?'model-reference-warning':undefined}>{summary.dimensionLine}</span>}
      {summary.deltaLine&&<strong className="model-reference-warning">{summary.deltaLine}</strong>}
      {summary.showShape&&status.shape&&<span className="model-reference-warning">{status.shape}</span>}
      {summary.showPlacement&&<span className="model-reference-warning">{status.placement}</span>}
      {summary.showReferenceNote&&status.referenceNote&&(mobileMehxReference?<><span className="mehx-desktop-only">{status.referenceNote}</span><span className="mehx-mobile-only">開扉・設置占有／動作・荷重・施工未確認。</span></>:<span>{status.referenceNote}</span>)}
      {legacyUpgradeBlockReason&&<span className="model-reference-warning">専用モデル切替不可：{legacyUpgradeBlockReason}</span>}
      </>}
    </div>
    <p className="model-reference-scope">{compactReference?(denseKz?'登録照合のみ／3D・現物別確認':'登録・図面照合のみ。3D・現物は別確認。'):scopeText}</p>
    {geometryReferenceAdmission&&geometryReferenceAdmission.status!=='unsupported'&&<details className="model-reference-details" open={geometryOpen} onToggle={event=>setGeometryOpen(event.currentTarget.open)}>
      <summary onKeyDown={event=>{if(event.key===' '||event.code==='Space')event.stopPropagation();}}>実GLB形状の独立確認（Near）</summary>
      {geometryOpen&&<FixtureGeometryInspectionCard key={geometryReferenceModeToken} admission={geometryReferenceAdmission} contextBlock={geometryReferenceContextBlock??null}/>}
    </details>}
    <details className="model-reference-details">
      <summary {...(compactReference?{'aria-label':'登録・編集寸法の詳細','aria-description':'メーカー資料・留意事項'}:{})} onKeyDown={event=>{
        // Space is native disclosure activation here, not the editor's window-level pan shortcut.
        if(event.key===' '||event.code==='Space')event.stopPropagation();
      }}><span>登録・編集寸法の詳細{compactReference&&!denseKz&&<small className="reference-compact-disclosure-note">メーカー資料・留意事項</small>}</span></summary>
      <div className="model-reference-detail-body">
        {compactReference&&<><strong>{status.headline}</strong><span>{status.registration}</span><span>{summary.dimensionLine}</span><span>{scopeText}</span></>}
        {status.reference&&<span>寸法台帳：{status.reference}</span>}
        {status.rows.length>0&&<>
          <small>登録 → 編集（差）／mm</small>
          {status.rows.map(row=><div className="model-dimension-row" key={row.axis} data-model-dimension={row.axis}>
            <span>{row.axis}</span><span>{modelStatusMm(row.registeredMm)} → {modelStatusMm(row.editedMm)}（{modelStatusMm(row.deltaMm,true)}）</span>
          </div>)}
        </>}
        {status.shape&&<span>{status.shape}</span>}
        <span>{status.placement}</span>
        {status.referenceNote&&(!summary.showReferenceNote||compactReference)&&<span>{status.referenceNote}</span>}
        {mobileMehxReference&&summary.showReferenceNote&&status.referenceNote&&<span className="mehx-mobile-only">{status.referenceNote}</span>}
        {lateral&&<span>閉扉外観の独自近似。載置支持対象外・開閉・耐荷重は未認証。</span>}
      </div>
    </details>
  </section>;
}

/** A catalog label describes model availability, not the current viewport, installation or appearance. */
export function catalogModelAvailability(presetId: string): { label: string; detail: string } {
  const preset = findAssetPreset(presetId);
  const native = catalogNativeManifest(preset);
  if(presetId===SAR_ES90_TRIAL.presetId)return {label:'未採用・視覚HOLD／Near候補',detail:'隔離試験のみ。公称参考W870×D870×H830、四面透明ガード・上開放、実描画未確認。冷却・光学・追加占有・施工未確認。'};
  if(presetId===W900_TRIAL.presetId)return {label:'未採用・視覚HOLD／Near候補',detail:'隔離計画参考のみ。公式W900×D600×H900、小天板なし・2閉引出・右錠、公式税抜72,000円（積算外）。実描画/外観/支持/荷重/施工未認証。'};
  if(presetId===RCS612N_TRIAL.presetId)return {label:'未採用・視覚HOLD／Near候補',detail:'隔離試験のみ。公称参考W1825×D600×H1200、天板FL800推定、実描画未確認、実占有追加条件・カート通過・支持・荷重・施工未確認。'};
  if (!preset || !native) {
    if(presetId==='maruzen-mgtx-126e')return {label:'汎用3D・旧型番参照',detail:'従来MGTX-126EのW1200 D600 H800mmを保持し、新F型の固定背板込み公称モデルとは区別します。既存配置を自動変更しません。'};
    if(presetId==='panasonic-sar-es120fu')return {label:'汎用3D・旧型番参照',detail:'旧登録寸法を保持し、専用の上部開放四面ガラスモデルとは区別します。既存の配置・外観形状を自動変更しません。'};
    if(presetId==='hoshizaki-rft120mncj')return {label:'汎用3D・旧寸法要確認',detail:'旧登録D450mmを保持。別型番RFT-120MNCJのメーカー本体D600mmとの相違があり、既存配置を自動変更しません。MTCJの専用モデルとは別です。'};
    if(presetId==='daikin-e-series-f40ztep')return {label:'汎用3D・旧型番参照',detail:'旧Eシリーズの閉状態本体770×233×285mmを保持し、新専用モデルとは区別します。既存配置・外観を自動変更しません。'};
    if(presetId==='ikea-vedbo-table')return {label:'汎用3D・旧型番参照',detail:'旧VEDBO 160×95×75は汎用のテーブル・推計席数表示を保持。新白テーブル単体・明示席0の専用モデルと区別し、既存配置を変更しません。'};
    if(presetId==='rakutana-fos-900-470-1500')return {label:'汎用3D・旧型番参照',detail:'旧片面ゴンドラ900×470×1500mmは汎用表示を保持。新白片面・上段棚2枚の専用モデルと区別し、既存配置を変更しません。'};
    if(presetId==='fujimak-frbc121e')return {label:'汎用3D・旧型番参照',detail:'旧FRBC121E外形840×880×1950mmの汎用表示を保持。別型FRBC121EBの専用閉扉外観と区別し、既存配置を変更しません。'};
    if(presetId==='daikin-cassette-multiflow')return {label:'汎用3D・旧工事資料寸法参照',detail:'旧A710×B780×E256mm汎用表示を保持。新BYFP56D室内露出パネル620×620×8mmと区別し既存配置を変更しません。'};
    if(presetId==='chiyoda-esplendor-900-450')return {label:'汎用3D・旧寸法参照',detail:'旧エスプランドル900×450×900mm汎用表示を保持。EPD0945C-Mの閉扉消灯・木調専用モデルとは区別し既存配置を変更しません。'};
    if(presetId==='okamura-6h-shelf')return {label:'汎用3D・旧登録W940要確認',detail:'旧6H75LG ZA75のW940×D450×H2100mm汎用表示を保持。公式単体W1240の専用モデルと区別し、既存配置を自動変更しません。'};
    if(presetId==='ikea-kitchen-cabinet-h80')return {label:'汎用3D・旧H80-5相当',detail:'旧H80-5相当800×405×2080mm汎用外観を保持。新公式H80-5構成・壁固定必須の専用モデルと区別し、既存配置を変更しません。'};
    if(presetId==='hoshizaki-table-freezer-900')return {label:'汎用3D・旧公称本体参照',detail:'旧Jタイプ900×600×800mm汎用表示を保持。新FT-90SNJ閉扉取手込D626と区別し、既存配置を変更しません。'};
    if(presetId==='maruzen-bw126')return {label:'汎用3D・旧天板高参照',detail:'旧BW-126天板高800mmの汎用表示と従来支持条件を保持。新背板込み全高950mm参考外形と区別し、既存配置を変更しません。'};
    if(presetId==='tanico-tre-3s-120')return {label:'汎用3D・旧天板高参照',detail:'旧TRE-3S-120の標準天板高850mm汎用表示を保持。新背板込1000mm参考外形と区別し、既存配置を変更しません。'};
    if(presetId==='maruzen-bsm1-126r')return {label:'汎用3D・旧天板高参照',detail:'旧BSM1-126Rの天板高800mm汎用表示を保持。新背板込950mm・背板なしRNとは区別し、既存配置を変更しません。'};
    if(presetId==='maruzen-mehx-t126')return {label:'汎用3D・旧公称本体参照',detail:'旧MEHX-T126は本体D600 H800の汎用参照。取手込み閉扉参考D632の新専用モデルとは別、既存配置を自動変更しません。'};
    if(presetId==='toshibatec-willpos-one-ssu1')return {label:'汎用3D・旧型番参照',detail:'旧H658mmの丸め値を保持。新657.5mm専用モデルと区別し、既存配置を変更しません。'};
    if(presetId==='toshibatec-qt30h-12')return {label:'汎用3D・旧型番参照',detail:'旧QT-30Hの寸法のみ参照。黒12.1型・18°固定の専用内蔵GLBとは区別し、既存配置は変更しません。'};
    if(presetId==='toshibatec-qt300')return {label:'汎用3D・旧型番参照',detail:'旧QT-300の寸法のみ参照。15型白・最大高419mm・一体プリンターの専用内蔵GLBとは区別し、既存配置は変更しません。'};
    if(presetId==='maruzen-mshc-30se')return {label:'汎用3D・本体D1000',detail:'従来の本体のみ寸法参照。図面スロープ設置例D1300とは別で、旧配置を変更しません。'};
    if(presetId===VISUAL_ONLY_TEA_DISPENSER_PRESET_ID)return {label:'汎用3D・載置先対象外',detail:'給茶機は卓上に設置する外観寸法参照。機器上面は載置支持面になりません。'};
    if(presetId===VISUAL_ONLY_WASTEBIN_PRESET_ID)return {label:'汎用3D・支持対象外',detail:'ごみ箱外形の寸法参照。双方向投入口を含む全高は載置面ではありません。'};
    if(presetId===VISUAL_ONLY_HANDWASH_PRESET_ID)return {label:'汎用3D・支持対象外',detail:'手洗台の外形寸法参照。ボウル上端850mm・背板上端1250mmで、載置用の天板ではありません。'};
    if(presetId===VISUAL_ONLY_RICE_CART_PRESET_ID)return {label:'汎用3D・支持対象外',detail:'台車外形の寸法参照。荷台面H100mmと全高150mmは異なります。載置面として使用できません。'};
    return { label: '汎用3D・寸法参照', detail: '個別の実寸3Dモデルは内蔵されていません。寸法プリセットと汎用形状を使用します。' };
  }
  if(presetId===VISUAL_ONLY_MSHC_RAMP_PRESET_ID)return {label:'内蔵実寸3D・参考スロープ',detail:'本体D1000＋図面前出300mmを含む参考占有外形D1300。上り約25mmは独自近似。閉扉・消灯、床置専用・支持対象外。標準付属・固定・施工安全・動作は未確認。'};
  if(presetId===LATERAL_SHOWCASE_PRESET)return {label:'内蔵実寸3D・支持対象外',detail:'61-830-39-2の公称外形954×419×1800mm。ガラス棚4枚・閉扉の独自近似。載置支持、開閉、耐荷重・転倒防止・施工は未認証です。'};
  if(presetId===YH650_PRESET_ID)return {label:'内蔵実寸3D・壁付空参考・壁参照必須',detail:'公式YH650#NW1空本体W325×D110×H97mm、棚厚15mm（局所高さ82〜97mm）。資料棚上面FL700mm・取付ピッチ200mmは自動設定なし。左右紙切板・空状態の独自静止参考。紙・フック・可動機構・紙適合・切断・実固定・衛生・荷重・施工未確認。上面支持対象外。'};
  if(presetId===JTSB116LH_PRESET_ID)return {label:'内蔵実寸3D・壁付停止参考・壁参照必須',detail:'公式JT-SB116LH-W本体W300×D219×H755mm、背面2mmの固定図面参考D221mm。左右開いたU形静止参考、前縁FL722.5/後峰755、指定断面の77mmは資料値のみ。前面円縁・内側意匠は独自近似、手の通過・固定・気流・水・電気・衛生・作動・施工・安全・荷重未確認。上面支持対象外。'};
  if(presetId===GK2509S3_PRESET_ID)return {label:'内蔵実寸3D・水平壁付参考・壁参照必須',detail:'公式GK-2509S3水平壁付参考外形900×215×153mm（本体D190＋後25mm参考）。上部吸込W870・5区画、下部130/中央80mmは資料値。浅い不透過スリット・背面板等は独自近似、静止非作動。固定・気流・電気・施工・安全・載置支持未確認。'};
  if(presetId===BKW62K_PRESET_ID)return {label:'内蔵実寸3D・開状態参考・壁参照必須',detail:'公式開状態286×280×676mm、閉状態D98mmとメーカー座面取付FL450mmは資料値のみ。空席・静止開状態の独自参考外観。壁固定・下地補強必須、実固定・取付高さ・安全性・乳幼児適合・荷重・利用動作・車いすアクセス・施工未確認。載置支持・客席数対象外。'};
  if(presetId===DAIKIN_CLOSED_PRESET_ID)return {label:'内蔵実寸3D・壁参照必須・閉状態',detail:'F40ZTEP-W 白、閉状態本体770×233×285mm。D235mm据付板込み／D414mmパネル開時は別の参考値。上面支持対象外、実取付・配管・ドレン・電気・動作・荷重・施工未認証。'};
  if(presetId===VEDBO_PRESET_ID)return {label:'内蔵実寸3D・椅子なし・支持対象外',detail:'VEDBO白104.174.56 公称1600×950×750mm、テーブル単体・椅子なし・明示席0。白丸角天板と樺斜脚は独自近似。載置支持、荷重、組立、施工未認証。'};
  if(presetId===AGV_G390X_PRESET_ID)return {label:'内蔵実寸3D・取手込D474.5・閉扉停止',detail:'公式図面本体423×460×1378mm、取手14.5mm込みD474.5mm。庫内380×418.5×825mm・網棚317×367mm×4。三面ガラス・不透明ステンレス背面参考。開扉・冷却・光学・載置支持・施工未確認。'};
  if(isKzPresetId(presetId))return {label:'内蔵実寸3D・両面空ネット・標準床板のみ',detail:'公式本体W926 D876、高さ別SKU。網目50mm、床板D400×2。追加棚・連結・荷重・固定・施工未確認。上面支持対象外。'};
  if(presetId===ZAP_A25706_PRESET_ID)return {label:'内蔵実寸3D・付属基台のみ・支持対象外',detail:'ZAP A25706単体925×515×1200mm（呼称900×450mmは別）。付属基台FL110mm、上段棚・フック別売未モデル。35×42開口は独自参考形状。載置支持・固定・耐荷重・組立・施工未確認。'};
  if(presetId===FOS_SINGLE_PRESET_ID)return {label:'内蔵実寸3D・参考棚高・支持対象外',detail:'楽棚FOS白片面外形900×470×1500mm、台板880×410mm・上段棚875×360mm×2。棚高さ可変、100/650/1200mmは独自参考姿勢、載置支持対象外。耐荷重・固定・組立・施工未認証。'};
  if(presetId===FRBC121EB_CLOSED_PRESET_ID)return {label:'内蔵実寸3D・閉扉停止・支持対象外',detail:'FRBC121EB 公称840×880×1950mm、12段型・別搬入/メンテ扉の独自閉扉外観。部品寸法図未取得、庫内ラック未モデル。実開閉・冷却・洗浄・電気・荷重・施工未認証。'};
  if(presetId===BYFP_VISIBLE_PRESET_ID)return {label:'内蔵実寸3D・室内露出部8mm・要天井面',detail:'BYFP56D 620×620×8mm（天井仕上面から下面8mm）。組立46mm・隠蔽本体575mm・開口585–595mmは別資料値。静止装飾外観、天井面の幾何のみ、気流・電気・吊り支持・施工未認証。'};
  if(presetId===EPD_CLOSED_PRESET_ID)return {label:'内蔵実寸3D・透明ガラス・閉扉消灯',detail:'EPD0945C-M 公式900×450×900mm・展示内高272mm。木調腰・フェルト・透明ガラス・固定消灯バーは静止独自外観。載置支持、開閉、照明、施錠、荷重・施工未認証。'};
  if(presetId===OKAMURA_6H_SINGLE_PRESET_ID)return {label:'内蔵実寸3D・単体W1240・可変棚参考',detail:'6H75LG ZA75 公式呼称W1200mm、単体1240×450×2100mm、連結W1200は別。5段棚参考姿勢、載置支持・耐荷重・固定・組立・施工未認証。'};
  if(presetId===H80_OPEN_DRAWER_PRESET_ID)return {label:'内蔵実寸3D・壁固定必須・未確認',detail:'公式METOD H80-5 白、800×405×2080mm（固定レール含まず）。固定棚1＋可動2、引出し中2＋高1閉状態。メーカー指定壁固定必須、実固定・荷重・組立・施工未認証。'};
  if(presetId===FT90_CLOSED_PRESET_ID)return {label:'内蔵実寸3D・閉扉参考D626・支持対象外',detail:'FT-90SNJ 公称本体900×600×800mm＋取手26mm。標準左機械室・右扉閉状態。開扉D1143・調整高790–830は別参考。載置支持・冷却・接続・荷重・施工未認証。'};
  if(presetId===BW126_BG_PRESET_ID)return {label:'内蔵実寸3D・BG込H950・支持対象外',detail:'BW-126 全外形1200×600×950mm、天板800＋背板150×60mm。公称天面D540・独立モデル平坦面D530（R5除外）。載置支持・荷重・組立・衛生・施工未認証。'};
  if(presetId===TRE3S120_BG_PRESET_ID)return {label:'内蔵実寸3D・BG込H1000・支持対象外',detail:'TRE-3S-120 全外形1200×600×1000mm、標準天板850mm＋背板150×60mm。三槽深280mm・スノコ幅250mm×2公式値、槽W/D/位置近似。載置支持・配管・排水・衛生・荷重・施工未認証。'};
  if(presetId===BSM126R_BG_PRESET_ID)return {label:'内蔵実寸3D・BG込H950・支持対象外',detail:'BSM1-126R 全外形1200×600×950mm、天板高800mm、背板150×60mm。正面左槽560×460×250mm、右水切560×460mm、載置支持対象外。配管・排水・荷重・衛生・施工未認証。'};
  if(presetId===MEHX_CLOSED_PRESET_ID)return {label:'内蔵実寸3D・閉扉参考D632・支持対象外',detail:'公称本体1200×600×800mm＋閉扉取手32mm＝閉扉参考D632。空3棚・2窓の停止外観、載置支持対象外。開扉・設置占有、加熱・蒸気・接続・荷重・施工は未認証。'};
  if(presetId===WIRE_WAGON_PRESET_ID)return {label:'内蔵実寸3D・1棚最深参考',detail:'公式600×450×860mm、線材φ2.5・枠φ8・キャスターφ50。最大カゴ深710mm/5段階調整は資料値。FL150mm固定棚は独自近似。載置支持・荷重・車輪/ブレーキ・調整・組立・施工未確認。'};
  if(presetId===JCMC310_PRESET_ID)return {label:'内蔵実寸3D・閉蓋参考',detail:'公式閉蓋1104×743×852mm、本体1100×690×716mm。FL75～791、後ヒンジ40mm・前余り13mm。庫内/開蓋は資料値のみ未モデル、載置支持・荷重・冷却・電気・開閉・車輪・施工未確認。'};
  if(presetId===CL513_PRESET_ID)return {label:'内蔵実寸3D・閉扉清掃収納参考',detail:'公式CL513-000X-MB（JAN4903180604869）使用時455×400×1790mm、アイボリー粉体塗装鋼板の閉扉静止参考。前面浅い取手凹み、右蝶番3・通風意匠12は独自近似、通風孔機能なし。庫内棚・収納物・掃除道具・開扉・鍵未モデル。上面載置支持対象外、固定・転倒防止・荷重・衛生・通風・施工未認証。'};
  if(presetId===BASKET_STAND_PRESET_ID)return {label:'内蔵実寸3D・3段参考',detail:'公式320×345×900mm、カゴ290×330×200mm×3・縁線φ4。カゴ底FL90/350/610mm独自参考、静止脚・キャスターなし。載置支持・荷重・安定・固定・商品保持・組立・施工未確認。'};
  if(presetId===KALLAX_UPRIGHT_PRESET_ID)return {label:'内蔵実寸3D・壁固定必須・未確認',detail:'KALLAX 203.518.84 白縦置き、公式765×390×1465mm。2列4段8区画は背板なし、区画寸法・板厚は独自近似。メーカー指定：壁固定必須。固定状態・耐荷重・安定・施工未確認、横置き・別売脚・インサート・上面載置なし。'};
  if(presetId===BILLY_PRESET_ID)return {label:'内蔵実寸3D・壁固定必須・未確認',detail:'BILLY 005.220.47 白、登録外形800×280×2020mm。固定棚1・可動棚4の独自外観。メーカー指定：壁への固定必須。固定状態・壁材適合・ねじ/プラグ・耐荷重・施工安全は未確認。旧棚形状は自動変更しません。'};
  if(presetId===MGTX_NOMINAL_PRESET_ID)return {label:'内蔵公称寸法3D・前面突出未確認',detail:'MGTX-126F 公称本体1200×600×800mm、固定背板200mm込H1000mm。実つまみ突出と全占有奥行未確認。静止4口・6停止表示、載置支持対象外。燃焼・接続・熱・荷重・離隔・安全・施工未認証。'};
  if(presetId===SAR_OPEN_GLASS_PRESET_ID)return {label:'内蔵実寸3D・上部開放・支持対象外',detail:'SAR-ES120FU公称1170×870×830mm、内寸1090×697mm・空槽、四面ガラス上部開放、4キャスター・2アジャスター。停止状態・上面支持なし。冷却・ガラス強度・耐荷重・衛生・施工未認証。'};
  if(presetId===RFT_COLD_FREEZER_PRESET_ID)return {label:'内蔵実寸3D・天板支持',detail:'取手込み閉扉外形1200×476×800mm、本体・天板1200×450mm、H800mm固定。取手出幅26mmを除外した名目幾何支持面のみ。実耐荷重・冷却・衛生・放熱・電気・施工は未認証。'};
  if(presetId===COLD_WORKTABLE_PRESET_ID)return {label:'内蔵実寸3D・天板支持',detail:'外形D626mm（取手込み）、天板D600mm・H800mmのみ載置可能。耐荷重・衛生・放熱・施工は未認証です。'};
  if(presetId===VISUAL_ONLY_TEA_DISPENSER_PRESET_ID)return {label:'内蔵実寸3D・要支持面',detail:'最低高840mmの卓上給茶機。自身に有効な支持面が必要であり、上面は他機器の載置先にしません。給排水・施工条件未認証。'};
  if(presetId===VISUAL_ONLY_WASTEBIN_PRESET_ID)return {label:'内蔵実寸3D・支持対象外',detail:'双方向投入口を持つごみ箱の外観近似。上面を載置用の支持面にしません。衛生・使用・施工条件は未認証です。'};
  if(presetId===VISUAL_ONLY_HANDWASH_PRESET_ID)return {label:'内蔵実寸3D・支持対象外',detail:'手洗台外観の独自近似。ボウル上端850mm・背板上端1250mm。載置面、荷重、給排水、施工は未認証です。'};
  if(presetId===VISUAL_ONLY_RICE_CART_PRESET_ID)return {label:'内蔵実寸3D・支持対象外',detail:'台車外観の独自近似。荷台面H100mm・全高150mm。取手を除く有効載置範囲・荷重・移動条件は未認証です。'};
  if(presetId===MIH02C_PRESET_ID)return {label:'内蔵実寸3D・後部突出参考・要支持面',detail:'公式MIH-02C公称W300×D450×H120mm、後端排気口+15mmの固定参考H135mm。プレート275×300mm、脚ピッチ266×325mmは資料値。静止OFF、鋼板・リング・ノブ等は独自近似、コード・熱・作動・電気・送風・荷重・施工未確認。全固定参考外形の幾何支持が必要、上面支持対象外。'};
  if(presetId===MOD2_PRESET_ID)return {label:'内蔵実寸3D・空ホッパー参考・要支持面',detail:'公式FMI図面RRL-117E 215×405×625mm、下部352・カラー73・透明ホッパーφ190×200mm（蓋閉・空）、トレーW160/FL50、前方参考180。受けフォーク125–140mm調整は資料値、125mm固定参考。脚φ22・ピッチ140×195mm資料値、部品輪郭独自近似。全投影外形の同階既知高支持面必須、上面載置支持対象外。電源OFF、豆・刃・機構・動作・調整・荷重・衛生・電気・施工未認証。'};
  if(presetId===CIMBALI_M26_PRESET_ID)return {label:'内蔵実寸3D・取手込図面参考・要支持面',detail:'公式FMI図面RRL-161C 公称604×547×558mm、図示固定取手込604×600×558mm。2連抽出部、トレーFL190mm・上121mm、脚φ50ピッチ340×315。全外形支持必要。停止外観、保守・接続配管・現占有・抽出・蒸気・荷重・施工未確認。'};
  if(presetId===SSC05MSD_PRESET_ID)return {label:'内蔵実寸3D・固定部品込図面参考・要支持面',detail:'2020.12公式図面09635本体680×560×685mm、固定左60・前65・上30mm込み740×625×715mm参考。庫内375×390×398、棚位置5段・付属網3。閉扉停止。全外形の支持必要。後300/左500mm保守参考は別、現行占有・施工・加熱・荷重未確認。'};
  if(presetId===SSU1_PRESET_ID)return {label:'内蔵実寸3D・20°固定・要支持面・消灯',detail:'SS-U1 15.6型縦画面20°固定、登録外形237×200×657.5mm／台座150×200mm。全投影外形を覆う支持面必要。載置先対象外。読取・印刷・決済・電気・荷重・施工未認証。'};
  if(presetId===QT30H_PRESET_ID)return {label:'内蔵実寸3D・18°固定・要支持面・消灯',detail:'QT-30H 12.1型黒・18°固定の静止参考。登録外形295×265×142mm。全外形を覆う同階支持面が必要、載置先対象外。画面4:3近似、付属品なし。角度可動・決済・電気・耐荷重・施工は未認証。'};
  if(presetId===QT300_PRESET_ID)return {label:'内蔵実寸3D・要支持面・消灯',detail:'QT-300 15型白・最大高419mm固定の静止形状。登録外形359×280×419mm、ベース265×271mm。全外形を覆う同階の支持面が必要で、載置先対象外。決済・印刷・電気・耐荷重・施工は未認証。'};
  if(presetId===XFX_LIGHT_PRESET_ID)return {label:'内蔵実寸3D・要天井面・消灯',detail:'天井直付型ベースライト1250×230×50mm。全外形を覆う同階の天井面が必要です。静止消灯形状で、発光・照度・配光・電気・取付施工は未認証です。'};
  if(presetId===CEILING_PANEL_PRESET_ID)return {label:'内蔵実寸3D・要天井面',detail:'化粧パネルの公称外形のみ。本体・取付施工は未認証。有効な天井面が必要です。'};
  if(native.placementMode==='wall')return {label:'内蔵実寸3D・要壁面',detail:'本体外形の独自近似。図面上の有効な壁支持面が必要です。外観・取付施工条件は未認証です。'};
  return native.placementMode === 'surface'
    ? { label: '内蔵実寸3D・要支持面', detail: '実寸確認済みの独自近似モデル。有効な支持面が必要です。外観・施工条件は未認証です。' }
    : { label: '内蔵実寸3D・独自近似', detail: '実寸確認済みの独自近似モデル。外観・施工条件は未認証です。' };
}

/** Resolve only the authored, grounded support relationship. Never infer a new support
 * from overlap or change fixture geometry when navigating from child to parent. */
export function resolveInspectorSupportFixture(child: Fixture | undefined, fixtures: Fixture[], expectedId?: string): Fixture | undefined {
  if (!child?.supportFixtureId || (expectedId !== undefined && child.supportFixtureId !== expectedId)) return undefined;
  const support = fixtures.find(candidate => candidate.id === child.supportFixtureId);
  return support && hasGroundedGeometricSupport(child, fixtures) ? support : undefined;
}

/** The option value is always the exact fixture id; disambiguate identical display names visually. */
function supportOptionLabel(support: Fixture, options: Fixture[]): string {
  const sameName=options.filter(item=>item.name===support.name);
  if(sameName.length<2)return `${support.name}の天板`;
  const sameLocation=sameName.filter(item=>mm(item.x)===mm(support.x)&&mm(item.y)===mm(support.y));
  return `${support.name}の天板（X${mm(support.x)} / Y${mm(support.y)}mm${sameLocation.length>1?' / '+support.id.slice(-6):''}）`;
}

export type FixtureCoordinateAnchor = 'corner' | 'center';
type FixturePoseField = 'x' | 'y' | 'width' | 'depth' | 'height';
/** The model stores the pre-rotation corner; its center is the rotation pivot. */
export function fixturePoseInputValue(fixture:Fixture,key:FixturePoseField,anchor:FixtureCoordinateAnchor):number {
  if(anchor==='center'&&key==='x')return fixture.x+fixture.width/2;
  if(anchor==='center'&&key==='y')return fixture.y+fixture.depth/2;
  return fixture[key]??0;
}
/** Only the chosen reference point changes when entering a coordinate or resizing.
 * A center-anchored size edit is one atomic patch, not a second hidden movement. */
export function fixturePoseInputPatch(fixture:Fixture,key:FixturePoseField,value:number,anchor:FixtureCoordinateAnchor):Partial<Fixture> {
  if(anchor==='center'){
    if(key==='x')return {x:value-fixture.width/2};
    if(key==='y')return {y:value-fixture.depth/2};
    if(key==='width')return {width:value,x:fixture.x+(fixture.width-value)/2};
    if(key==='depth')return {depth:value,y:fixture.y+(fixture.depth-value)/2};
  }
  return {[key]:value};
}

interface InspectorProps {
  fixtureInputUnit?: LengthInputUnit;
  onChangeFixtureInputUnit?: (unit:LengthInputUnit)=>void;
  readOnly: boolean;
  readOnlyReason?: 'viewing' | 'level-lock' | 'processing';
  zones: Zone[];
  fixtures: Fixture[];
  fixtureTypes?: FixtureTypeDefinition[];
  obstacles: Obstacle[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  materials: MaterialDefinition[];
  selection: Selection;
  selectedCount?: number;
  selectedWallReferenceAction?: ReactNode;
  selectedShellDimensionAction?: ReactNode;
  selectedCheckoutReferenceAction?: ReactNode;
  selectedKzShelfReferenceAction?: ReactNode;
  onSelectSupportFixture?: (childId: string, supportId: string) => void;
  onSurfaceFixtureCenterTransfer?: (childId:string,targetId:string)=>void;
  onApplyPreciseSurfaceHeading?: (fixtureId:string,rotation:number)=>void;
  showcaseUpgradeStatus?: ShowcaseUpgradeStatus|null;
  modelReferenceStatus?: FixtureModelReferenceStatus|null;
  geometryReferenceAdmission?: GeometryReferenceAdmission;
  geometryReferenceContextBlock?:string|null;
  geometryReferenceModeToken?:string;
  onUpgradeLateralShowcase?: (fixtureId:string)=>void;
  nocriaUpgradeStatus?: ShowcaseUpgradeStatus|null;
  onUpgradeNocria?: (fixtureId:string)=>void;
  onSurfaceFixtureSideDuplicate?: (childId:string,side:SurfaceDuplicateSide,gapMm:number)=>void;
  onSurfaceFixtureLocalNudge?: (childId:string,axis:'x'|'y',millimeters:number)=>void;
  onSurfaceFixtureEdgeAlign?: (childId:string,mode:SurfaceAlignMode,gapMm:number)=>void;
  onChangeFixtureSupport?: (childId: string, targetId: string | null) => void;
  onChangeFixtureWallHost?: (fixtureId: string, wallId: string | null) => void;
  onCheckFloorHeading?: (fixtureId:string,rotation:number,precise?:boolean)=>ExactFloorCenterResult;
  onApplyFloorHeading?: (fixtureId:string,rotation:number,precise?:boolean)=>void;
  onCheckFloorCenter?: (fixtureId:string,x:number,y:number,anchor?:FloorCoordinateTarget)=>ExactFloorCenterResult;
  onApplyFloorCenter?: (fixtureId:string,x:number,y:number,anchor?:FloorCoordinateTarget)=>void;
  onCheckFloorFixtureReferenceAlign?: (fixtureId:string,referenceId:string,datum:FloorFixtureReferenceDatum)=>ReferenceAlignmentPreview;
  onFloorFixtureReferenceAlign?: (fixtureId:string,referenceId:string,datum:FloorFixtureReferenceDatum)=>void;
  onCheckFloorFixtureDuplicate?: (fixtureId:string,side:FloorPeerGapSide,gapMm:number,count?:number)=>ExactFloorCenterResult;
  onFloorFixtureDuplicate?: (fixtureId:string,side:FloorPeerGapSide,gapMm:number,count?:number)=>void;
  onCheckFloorFixturePeerGap?: (fixtureId:string,referenceId:string,side:FloorPeerGapSide,gapMm:number)=>ExactFloorCenterResult;
  onFloorFixturePeerGap?: (fixtureId:string,referenceId:string,side:FloorPeerGapSide,gapMm:number)=>void;
  onCheckFloorFixtureWallGap?: (fixtureId:string,wallId:string,gapMm:number)=>ExactFloorCenterResult;
  onFloorFixtureWallGap?: (fixtureId:string,wallId:string,gapMm:number)=>void;
  onPreciseFixtureNudge?: (id:string,axis:'x'|'y',millimeters:number) => void;
  onChangeWallMountElevation?: (fixtureId:string,value:number|null) => void;
  storeyHeight?: number;
  onBulkAlign?: (axis: 'left' | 'top' | 'center-x' | 'center-y') => void;
  onBulkLock?: () => void;
  onBulkDelete?: () => void;
  onUpdateZone: (id: string, patch: Partial<Zone>) => void;
  onUpdateFixture: (id: string, patch: Partial<Fixture>) => void;
  onUpdateObstacle: (id: string, patch: Partial<Obstacle>) => void;
  onUpdateWall: (id: string, patch: Partial<Wall>) => void;
  onUpdateOpening: (id: string, patch: Partial<Opening>) => void;
  onUpdateCeiling: (id: string, patch: Partial<Ceiling>) => void;
  onAddFixture: (kind: FixtureKind) => void;
  onAddAssetPreset: (presetId: string, explicitSupportId?: string) => void;
  floorPointPilot?:{enabled:boolean;onBegin:(id:string)=>void;presence:(id:string)=>ReturnType<typeof inspectCatalogPresetPlacementPresence>};
  onAddObstacle: (kind: ObstacleKind) => void;
  onAddWall: () => void;
  onAddOpening: (kind: OpeningKind) => void;
  onAddCeiling: () => void;
  onDuplicate: () => void;
  onRepeatFurniture?: (count: number) => void;
  onDelete: () => void;
}

export function Inspector({
  fixtureInputUnit:controlledFixtureInputUnit,
  onChangeFixtureInputUnit,
  readOnly,
  readOnlyReason = 'level-lock',
  zones,
  fixtures,
  fixtureTypes = [],
  obstacles,
  walls,
  openings,
  ceilings,
  materials,
  selection,
  selectedCount = selection ? 1 : 0,
  selectedWallReferenceAction,
  selectedShellDimensionAction,
  selectedCheckoutReferenceAction,
  selectedKzShelfReferenceAction,
  onSelectSupportFixture,
  onChangeFixtureSupport: commitChangeFixtureSupport,
  onSurfaceFixtureEdgeAlign: commitSurfaceFixtureEdgeAlign,
  onSurfaceFixtureLocalNudge: commitSurfaceFixtureLocalNudge,
  onSurfaceFixtureSideDuplicate: commitSurfaceFixtureSideDuplicate,
  onSurfaceFixtureCenterTransfer: commitSurfaceFixtureCenterTransfer,
  onApplyPreciseSurfaceHeading: commitApplyPreciseSurfaceHeading,
  showcaseUpgradeStatus,
  modelReferenceStatus,
  geometryReferenceAdmission,
  geometryReferenceContextBlock,
  geometryReferenceModeToken,
  onUpgradeLateralShowcase: commitUpgradeLateralShowcase,
  nocriaUpgradeStatus,
  onUpgradeNocria: commitUpgradeNocria,
  onChangeFixtureWallHost: commitChangeFixtureWallHost,
  onChangeWallMountElevation: commitChangeWallMountElevation,
  onPreciseFixtureNudge: commitPreciseFixtureNudge,
  onCheckFloorFixtureWallGap, onFloorFixtureWallGap: commitFloorFixtureWallGap,
  onCheckFloorFixtureReferenceAlign,
  onFloorFixtureReferenceAlign: commitFloorFixtureReferenceAlign,
  onCheckFloorFixtureDuplicate, onFloorFixtureDuplicate: commitFloorFixtureDuplicate,
  onCheckFloorFixturePeerGap, onFloorFixturePeerGap: commitFloorFixturePeerGap,
  onCheckFloorCenter, onApplyFloorCenter: commitApplyFloorCenter,
  onCheckFloorHeading, onApplyFloorHeading: commitApplyFloorHeading,
  storeyHeight,
  onBulkAlign: commitBulkAlign,
  onBulkLock: commitBulkLock,
  onBulkDelete: commitBulkDelete,
  onUpdateZone: commitZoneUpdate,
  onUpdateFixture: commitFixtureUpdate,
  onUpdateObstacle: commitObstacleUpdate,
  onUpdateWall: commitWallUpdate,
  onUpdateOpening: commitOpeningUpdate,
  onUpdateCeiling: commitCeilingUpdate,
  onAddFixture: commitAddFixture,
  onAddAssetPreset: commitAddAssetPreset,
  floorPointPilot,
  onAddObstacle: commitAddObstacle,
  onAddWall: commitAddWall,
  onAddOpening: commitAddOpening,
  onAddCeiling: commitAddCeiling,
  onDuplicate: commitDuplicate,
  onRepeatFurniture: commitRepeatFurniture,
  onDelete: commitDelete,
}: InspectorProps) {
  function guardMutation<Args extends unknown[]>(callback: ((...args: Args) => void) | undefined) {
    return (...args: Args) => {
      if (!readOnly) callback?.(...args);
    };
  }
  const onBulkAlign = guardMutation(commitBulkAlign);
  const onBulkLock = guardMutation(commitBulkLock);
  const onBulkDelete = guardMutation(commitBulkDelete);
  const onUpdateZone = guardMutation(commitZoneUpdate);
  const onUpdateFixture = guardMutation(commitFixtureUpdate);
  const onUpdateObstacle = guardMutation(commitObstacleUpdate);
  const onUpdateWall = guardMutation(commitWallUpdate);
  const onUpdateOpening = guardMutation(commitOpeningUpdate);
  const onUpdateCeiling = guardMutation(commitCeilingUpdate);
  const onAddFixture = guardMutation(commitAddFixture);
  const onAddAssetPreset = guardMutation(commitAddAssetPreset);
  const onAddObstacle = guardMutation(commitAddObstacle);
  const onAddWall = guardMutation(commitAddWall);
  const onAddOpening = guardMutation(commitAddOpening);
  const onAddCeiling = guardMutation(commitAddCeiling);
  const onDuplicate = guardMutation(commitDuplicate);
  const onRepeatFurniture = guardMutation(commitRepeatFurniture);
  const onSurfaceFixtureCenterTransfer = guardMutation(commitSurfaceFixtureCenterTransfer);
  const onApplyPreciseSurfaceHeading = guardMutation(commitApplyPreciseSurfaceHeading);
  const onUpgradeNocria = guardMutation(commitUpgradeNocria);
  const onUpgradeLateralShowcase = guardMutation(commitUpgradeLateralShowcase);
  const onSurfaceFixtureSideDuplicate = guardMutation(commitSurfaceFixtureSideDuplicate);
  const onSurfaceFixtureLocalNudge = guardMutation(commitSurfaceFixtureLocalNudge);
  const onSurfaceFixtureEdgeAlign = guardMutation(commitSurfaceFixtureEdgeAlign);
  const onChangeFixtureSupport = guardMutation(commitChangeFixtureSupport);
  const onChangeFixtureWallHost = guardMutation(commitChangeFixtureWallHost);
  const onApplyFloorHeading = guardMutation(commitApplyFloorHeading);
  const onApplyFloorCenter = guardMutation(commitApplyFloorCenter);
  const onFloorFixtureReferenceAlign = guardMutation(commitFloorFixtureReferenceAlign);
  const onFloorFixturePeerGap=guardMutation(commitFloorFixturePeerGap);
  const onFloorFixtureDuplicate=guardMutation(commitFloorFixtureDuplicate);
  const onFloorFixtureWallGap = guardMutation(commitFloorFixtureWallGap);
  const onPreciseFixtureNudge = guardMutation(commitPreciseFixtureNudge);
  const onChangeWallMountElevation = guardMutation(commitChangeWallMountElevation);
  const onDelete = guardMutation(commitDelete);
  const zone = selection?.type === 'zone' ? zones.find((z) => z.id === selection.id) : undefined;
  const fixture = selection?.type === 'fixture' ? fixtures.find((f) => f.id === selection.id) : undefined;
  const supportOptions = fixture ? fixtures.filter(candidate => candidate.id !== fixture.id && candidate.levelId === fixture.levelId
    && isSupportFixture(candidate) && (fixturePlacementMode(candidate)==='floor' || hasGroundedGeometricSupport(candidate,fixtures))) : [];
  const selectedSupportFixture = resolveInspectorSupportFixture(fixture, fixtures);
  const supportMeasurement=fixture?measureSurfaceFixtureSupport(fixture,fixtures):null;
  const [surfaceRotationAngle,setSurfaceRotationAngle]=useState<number|null>(null);
  const pendingSurfaceRotationAngle=surfaceRotationAngle??fixture?.rotation??0;
  const surfaceRotationCandidate=fixture&&supportMeasurement?.status==='grounded'?planSurfaceFixtureInPlaceRotation(fixture,fixtures,pendingSurfaceRotationAngle):null;
  const [preciseSurfaceHeadingDraft,setPreciseSurfaceHeadingDraft]=useState<{id:string;text:string}|null>(null);
  const preciseSurfaceHeadingText=fixture?(preciseSurfaceHeadingDraft?.id===fixture.id?preciseSurfaceHeadingDraft.text:String(fixture.rotation)):'';
  const preciseSurfaceHeading=parsePreciseFloorHeading(preciseSurfaceHeadingText);
  const preciseSurfaceCandidate=fixture&&supportMeasurement?.status==='grounded'&&preciseSurfaceHeading!==null?planPreciseSurfaceFixtureInPlaceRotation(fixture,fixtures,preciseSurfaceHeading):null;
  useEffect(()=>setPreciseSurfaceHeadingDraft(null),[fixture?.id,fixture?.rotation]);

  const [surfaceTransferTargetId,setSurfaceTransferTargetId]=useState('');
  const surfaceTransferTargets=supportOptions.filter(item=>item.id!==fixture?.supportFixtureId);
  const surfaceTransferTarget=surfaceTransferTargets.find(item=>item.id===surfaceTransferTargetId);
  const surfaceTransferCandidate=fixture&&surfaceTransferTarget?planSurfaceFixtureCenterTransfer(fixture,surfaceTransferTarget,fixtures):null;
  const surfaceTransferMeasurement=surfaceTransferCandidate?measureSurfaceFixtureSupport(surfaceTransferCandidate,fixtures.map(item=>item.id===surfaceTransferCandidate.id?surfaceTransferCandidate:item)):null;
  const siblingSpacing=fixture?measureSurfaceSiblingSpacing(fixture,fixtures):null;
  const [measureSiblingId,setMeasureSiblingId]=useState('');
  const chosenSibling=siblingSpacing?.siblings.find(item=>item.fixture.id===measureSiblingId);
  const measuredSibling=chosenSibling??siblingSpacing?.siblings[0];
  const [surfaceDuplicateSide,setSurfaceDuplicateSide]=useState<SurfaceDuplicateSide>('right');
  const [surfaceDuplicateGap,setSurfaceDuplicateGap]=useState(50);
  const [surfaceNudgeStep,setSurfaceNudgeStep]=useState(10);
  const [surfaceAlignMode,setSurfaceAlignMode]=useState<SurfaceAlignMode>('center');
  const [surfaceAlignGap,setSurfaceAlignGap]=useState(10);
  const obstacle = selection?.type === 'obstacle' ? obstacles.find((o) => o.id === selection.id) : undefined;
  const wall = selection?.type === 'wall' ? walls.find((item) => item.id === selection.id) : undefined;
  const opening = selection?.type === 'opening' ? openings.find((item) => item.id === selection.id) : undefined;
  const ceiling = selection?.type === 'ceiling' ? ceilings.find((item) => item.id === selection.id) : undefined;
  const openingHostWall = opening ? walls.find((item) => item.id === opening.hostWallId) : undefined;
  const openingHostLocked = Boolean(openingHostWall?.locked);
  const openingEffectivelyLocked = Boolean(opening?.locked || openingHostLocked);
  const [repeatCount, setRepeatCount] = useState(3);
  const [measureWallId,setMeasureWallId]=useState('');
  const measurementWalls=fixture?walls.filter(wall=>canMeasureFloorFixtureWall(fixture,wall)):[];
  const measurementWall=measurementWalls.find(wall=>wall.id===measureWallId);
  const wallMeasurement=fixture&&measurementWall?measureFloorFixtureWall(fixture,measurementWall):null;
  const [measureFixtureId,setMeasureFixtureId]=useState('');
  const measurementReferences=fixture?fixtures.filter(reference=>isFloorFixtureAlignmentReference(fixture,reference)&&isFloorFixtureAlignmentReference(reference,fixture)):[];
  const measurementReference=measurementReferences.find(reference=>reference.id===measureFixtureId);
  const measurement=fixture&&measurementReference?measureFloorFixturePair(fixture,measurementReference):null;
  const [floorReferenceId,setFloorReferenceId]=useState('');
  const [floorReferenceDatum,setFloorReferenceDatum]=useState<FloorFixtureReferenceDatum>('x-center');
  const floorReferences=fixture?fixtures.filter(reference=>isFloorFixtureAlignmentReference(fixture,reference)):[];
  const chosenFloorReference=floorReferences.find(reference=>reference.id===floorReferenceId);
  const floorAlignmentPreview=fixture&&chosenFloorReference&&selectedCount===1&&!readOnly&&canPreciselyNudgeFixture(fixture,fixtures)&&onCheckFloorFixtureReferenceAlign
    ?onCheckFloorFixtureReferenceAlign(fixture.id,chosenFloorReference.id,floorReferenceDatum):null;

  const [peerGapSide,setPeerGapSide]=useState<FloorPeerGapSide>('x-after');
  const [peerGapDraft,setPeerGapDraft]=useState<{id:string;text:string}|null>(null);
  const peerGapText=fixture&&peerGapDraft?.id===fixture.id?peerGapDraft.text:'100';
  const peerGapMm=parseFloorWallGapMm(peerGapText);
  const [floorDuplicateSide,setFloorDuplicateSide]=useState<FloorPeerGapSide>('x-after');
  const [floorDuplicateCount,setFloorDuplicateCount]=useState(1);
  const [floorDuplicateGapDraft,setFloorDuplicateGapDraft]=useState<{id:string;text:string}|null>(null);
  const floorDuplicateGapText=fixture&&floorDuplicateGapDraft?.id===fixture.id?floorDuplicateGapDraft.text:'100';
  const floorDuplicateGapMm=parseFloorWallGapMm(floorDuplicateGapText);
  const floorDuplicatePreview=fixture&&onCheckFloorFixtureDuplicate&&floorDuplicateGapMm!==null?onCheckFloorFixtureDuplicate(fixture.id,floorDuplicateSide,floorDuplicateGapMm,floorDuplicateCount):null;
  const peerGapPreview=fixture&&chosenFloorReference&&onCheckFloorFixturePeerGap&&peerGapMm!==null?onCheckFloorFixturePeerGap(fixture.id,chosenFloorReference.id,peerGapSide,peerGapMm):null;
  const [floorGapWallId,setFloorGapWallId]=useState('');
  const [floorWallGapMm,setFloorWallGapMm]=useState(50);
  const [exactWallGapDraft,setExactWallGapDraft]=useState<{id:string;text:string}|null>(null);
  const exactWallGapText=fixture&&exactWallGapDraft?.id===fixture.id?exactWallGapDraft.text:"";
  const wallGapTarget=exactWallGapText===""?floorWallGapMm:parseFloorWallGapMm(exactWallGapText);
  const floorGapWalls=fixture?walls.filter(wall=>wall.levelId===fixture.levelId&&wall.phase!=='demolish'&&!wall.id.startsWith('za-wall-')):[];
  const chosenFloorGapWall=floorGapWalls.find(wall=>wall.id===floorGapWallId);
  const wallGapPreview=fixture&&chosenFloorGapWall&&onCheckFloorFixtureWallGap&&wallGapTarget!==null?onCheckFloorFixtureWallGap(fixture.id,chosenFloorGapWall.id,wallGapTarget):null;
  const [floorHeadingDraft,setFloorHeadingDraft]=useState<{id:string;rotation:number}|null>(null);
  const floorHeading=fixture?(floorHeadingDraft?.id===fixture.id?floorHeadingDraft.rotation:fixture.rotation):0;
  const digitalSignFront=fixture&&isVisualOnlyDigitalAFrame(fixture)?measureFixtureFrontProjection(fixture,fixtures):null;
  const sinkReferencePoints=fixture?measureDoubleBowlSinkReferencePoints(fixture):null;
  const shoeMirrorEnds=fixture&&isVisualOnlyShoeMirrorStool(fixture)?measureFixtureLongitudinalEndClearance(fixture,fixtures):null;
  const authoredEnvelope=fixture?measureFixtureAuthoredEnvelope(fixture,fixtures,storeyHeight,ceilings,walls,openings):null;
  const [preciseHeadingDraft,setPreciseHeadingDraft]=useState<{id:string;text:string}|null>(null);
  const preciseHeadingText=fixture?(preciseHeadingDraft?.id===fixture.id?preciseHeadingDraft.text:String(fixture.rotation)):"";
  const preciseHeading=parsePreciseFloorHeading(preciseHeadingText);
  const preciseHeadingPreview=fixture&&onCheckFloorHeading&&preciseHeading!==null?onCheckFloorHeading(fixture.id,preciseHeading,true):null;
  const floorHeadingPreview=fixture&&onCheckFloorHeading?onCheckFloorHeading(fixture.id,floorHeading):null;
  const [floorTargetAnchor,setFloorTargetAnchor]=useState<FloorCoordinateTarget>('center');
  const [floorCenterDraft,setFloorCenterDraft]=useState<{id:string;x:number;y:number;anchor:FloorCoordinateTarget}|null>(null);
  const assemblyChildCount=fixture?fixtures.filter(item=>item.supportFixtureId===fixture.id).length:0;
  const targetAnchor:FloorCoordinateTarget=assemblyChildCount||!authoredEnvelope?'center':floorTargetAnchor;
  const targetOrigin=targetAnchor==='projected-min'?{x:authoredEnvelope!.xMin,y:authoredEnvelope!.yMin}:targetAnchor==='projected-max'?{x:authoredEnvelope!.xMax,y:authoredEnvelope!.yMax}:fixture?{x:fixture.x+fixture.width/2,y:fixture.y+fixture.depth/2}:{x:0,y:0};
  const floorCenter=fixture?(floorCenterDraft?.id===fixture.id&&floorCenterDraft.anchor===targetAnchor?floorCenterDraft:{id:fixture.id,anchor:targetAnchor,...targetOrigin}):null;
  const floorCenterPreview=floorCenter&&onCheckFloorCenter?onCheckFloorCenter(floorCenter.id,floorCenter.x,floorCenter.y,targetAnchor):null;
  const [preciseNudgeMm,setPreciseNudgeMm]=useState(10);
  const [localFixtureInputUnit,setLocalFixtureInputUnit]=useState<LengthInputUnit>('m');
  const fixtureInputUnit=controlledFixtureInputUnit??localFixtureInputUnit;
  const setFixtureInputUnit=(unit:LengthInputUnit)=>{
    if(unit!=='m'&&unit!=='mm')return;
    if(onChangeFixtureInputUnit)onChangeFixtureInputUnit(unit);else setLocalFixtureInputUnit(unit);
  };
  const [fixtureCoordinateAnchor, setFixtureCoordinateAnchor] = useState<FixtureCoordinateAnchor>('corner');
  const [catalogSupportId, setCatalogSupportId] = useState('');
  const catalogSupports = fixtures.filter(item => isSupportFixture(item) &&
    (fixturePlacementMode(item) === 'floor' || hasGroundedGeometricSupport(item, fixtures)));
  const explicitCatalogSupport = catalogSupports.find(item => item.id === catalogSupportId);
  const selectedCatalogSupport = catalogSupports.find(item => item.id === fixture?.id);
  useEffect(() => {
    if (catalogSupportId && !explicitCatalogSupport) setCatalogSupportId('');
  }, [catalogSupportId, explicitCatalogSupport]);
  const [assetCategory, setAssetCategory] = useState<AssetCategory | 'all'>('all');
  const [assetQuery, setAssetQuery] = useState('');
  const [floorPointMode,setFloorPointMode]=useState(false);
  const [assetModelFilter,setAssetModelFilter]=useState<CatalogModelFilter>('all');
  const [focusedPresetId, setFocusedPresetId] = useState<string | null>(FIXTURE_ASSET_PRESETS[0]?.id ?? null);
  const selectedPanelRef = useRef<HTMLFieldSetElement>(null);
  const assetSearchRef = useRef<HTMLInputElement>(null);
  const assetCatalogRef = useRef<HTMLDetailsElement>(null);
  const assetPresetListRef = useRef<HTMLDivElement>(null);
  const catalogThumbnails=useCatalogThumbnails(assetCatalogRef,assetPresetListRef);
  useEffect(() => {
    if (!selection) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    requestAnimationFrame(() => selectedPanelRef.current?.scrollIntoView({ block: 'start', behavior }));
  }, [selection?.id, selection?.type]);
  const catalogIndex=useMemo(()=>buildCatalogSearchIndex(floorPointMode?FIXTURE_ASSET_PRESETS.filter(p=>Object.prototype.hasOwnProperty.call(FLOOR_POINT_PILOT_PRESETS,p.id)):FIXTURE_ASSET_PRESETS),[floorPointMode]);
  const catalogResults=useMemo(()=>searchCatalog(catalogIndex,assetQuery,assetCategory,assetModelFilter),[catalogIndex,assetQuery,assetCategory,assetModelFilter]);
  const filteredPresets=useMemo(()=>catalogResults.results.map(entry=>entry.preset),[catalogResults]);
  const presetCounts=catalogResults.categoryCounts;
  const resetCatalogFilters=()=>{setAssetQuery('');setAssetCategory('all');setAssetModelFilter('all');assetSearchRef.current?.focus();};
  const categoryOptions = useMemo(() => ['all', ...ASSET_CATEGORY_ORDER] as const, []);

  useEffect(() => {
    if (filteredPresets.some((preset) => preset.id === focusedPresetId)) return;
    setFocusedPresetId(filteredPresets[0]?.id ?? null);
  }, [filteredPresets, focusedPresetId]);

  useEffect(() => {
    const focusPresetSearch = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.defaultPrevented) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      event.preventDefault();
      if (assetCatalogRef.current) assetCatalogRef.current.open = true;
      requestAnimationFrame(() => { const search=assetSearchRef.current; search?.focus({ preventScroll: true }); search?.scrollIntoView({block:'nearest'}); });
    };
    window.addEventListener('keydown', focusPresetSearch);
    return () => window.removeEventListener('keydown', focusPresetSearch);
  }, []);

  const moveCategoryFocus = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = Math.max(0, categoryOptions.indexOf(assetCategory));
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? categoryOptions.length - 1
        : (currentIndex + (backward ? -1 : 1) + categoryOptions.length) % categoryOptions.length;
    const nextCategory = categoryOptions[nextIndex];
    const toolbar = event.currentTarget;
    setAssetCategory(nextCategory);
    requestAnimationFrame(() => toolbar.querySelector<HTMLButtonElement>(`[data-asset-category="${nextCategory}"]`)?.focus());
  };

  const movePresetFocus = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return;
    const items = Array.from(assetPresetListRef.current?.querySelectorAll<HTMLButtonElement>('[data-asset-preset]') ?? []);
    if (items.length === 0) return;
    event.preventDefault();
    const currentIndex = Math.max(0, items.indexOf(event.currentTarget));
    const pageStep = 6;
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? items.length - 1
        : event.key === 'PageUp'
          ? Math.max(0, currentIndex - pageStep)
          : event.key === 'PageDown'
            ? Math.min(items.length - 1, currentIndex + pageStep)
            : (currentIndex + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
    const next = items[nextIndex];
    setFocusedPresetId(next.dataset.assetPreset ?? null);
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest' });
  };

  const updateZoneDimension = (zoneToUpdate: Zone, key: 'x' | 'y' | 'width' | 'depth', value: number) => {
    if (key === 'width' || key === 'depth') {
      const nextValue = Math.max(0.4, value);
      const ratio = nextValue / zoneToUpdate[key];
      const polygon = zoneToUpdate.polygon?.map((point) => ({
        ...point,
        [key === 'width' ? 'x' : 'y']: Math.round(point[key === 'width' ? 'x' : 'y'] * ratio * 1000) / 1000,
      }));
      onUpdateZone(zoneToUpdate.id, { [key]: nextValue, polygon });
      return;
    }
    onUpdateZone(zoneToUpdate.id, { [key]: value });
  };

  const setZoneShape = (zoneToUpdate: Zone, shape: ZoneShapePreset2D) => {
    onUpdateZone(zoneToUpdate.id, {
      polygon: createZoneShapePreset2D(zoneToUpdate.width, zoneToUpdate.depth, shape),
    });
  };

  const enableFreeformZoneShape = (zoneToUpdate: Zone) => {
    onUpdateZone(zoneToUpdate.id, {
      polygon: zoneToUpdate.polygon ?? [
        { x: 0, y: 0 },
        { x: zoneToUpdate.width, y: 0 },
        { x: zoneToUpdate.width, y: zoneToUpdate.depth },
        { x: 0, y: zoneToUpdate.depth },
      ],
    });
  };

  return (
    <div className="inspector">
      {readOnly && <p className="hint" role="status">{readOnlyReason === 'viewing'
        ? '閲覧モード中です。プロパティ編集は保護され、選択と確認のみ行えます。'
        : readOnlyReason === 'processing'
          ? '壁・開口をバックグラウンドで再構築中です。完了後に編集できます。'
          : 'この階はロック中です。閲覧と選択のみ行えます。'}</p>}
      {selectedCount > 1 && <fieldset className="panel-block selected-properties bulk-properties" disabled={readOnly} style={{ margin: 0, minWidth: 0 }}>
        <div className="block-header"><h2>{selectedCount}件を選択中</h2><button type="button" className="icon-tool danger" title="まとめて削除" onClick={onBulkDelete}><Trash2 size={14} /></button></div>
        <div className="shape-actions">
          <button type="button" className="secondary" onClick={() => onBulkAlign?.('left')}>左揃え</button>
          <button type="button" className="secondary" onClick={() => onBulkAlign?.('top')}>上揃え</button>
          <button type="button" className="secondary" onClick={() => onBulkAlign?.('center-x')}>水平中央</button>
          <button type="button" className="secondary" onClick={() => onBulkAlign?.('center-y')}>垂直中央</button>
          <button type="button" className="secondary" onClick={onBulkLock}><Lock size={13} />ロック</button>
        </div>
      </fieldset>}
      {wall && (
        <fieldset ref={selectedPanelRef} className="panel-block selected-properties" disabled={readOnly} aria-describedby={wall.locked ? 'selected-element-lock-hint' : undefined} style={{ margin: 0, minWidth: 0 }}>
          <div className="block-header">
            <h2>壁プロパティ</h2>
            <div className="inline-tools">
              <button type="button" className="icon-tool" title={wall.locked ? 'ロック解除' : 'ロック'} aria-label={wall.locked ? '壁のロックを解除' : '壁をロック'} aria-pressed={wall.locked} disabled={readOnly} onClick={() => onUpdateWall(wall.id, { locked: !wall.locked })}>
                {wall.locked ? <Lock size={14} /> : <LockOpen size={14} />}
              </button>
              <button type="button" className="icon-tool" title="複製" aria-label="壁を複製" disabled={readOnly || wall.locked} onClick={onDuplicate}><Copy size={14} /></button>
              <button type="button" className="icon-tool danger" title="削除" aria-label="壁を削除" disabled={readOnly || wall.locked} onClick={onDelete}><Trash2 size={14} /></button>
            </div>
          </div>
          {wall.locked && <p id="selected-element-lock-hint" className="hint element-lock-hint" role="status">この壁はロック中です。編集するにはロックを解除してください。</p>}
          <fieldset className="property-fields" disabled={readOnly || wall.locked} aria-disabled={readOnly || wall.locked}>
          <label className="field"><span>名称</span><input value={wall.name} onChange={(event) => onUpdateWall(wall.id, { name: event.target.value })} /></label>
          <div className="field-grid">
            {([
              ['始点X', 'start', 'x'], ['始点Y', 'start', 'y'], ['終点X', 'end', 'x'], ['終点Y', 'end', 'y'],
            ] as const).map(([label, endKey, axis]) => (
              <label className="field" key={`${endKey}-${axis}`}>
                <span>{label}</span>
                <div className="field-input">
                  <LengthInput value={wall[endKey][axis]} onCommit={(value) => onUpdateWall(wall.id, { [endKey]: { ...wall[endKey], [axis]: value } })} />
                  <span className="unit">m</span>
                </div>
              </label>
            ))}
          </div>
          <div className="field-grid">
            {([
              ['厚さ', 'thickness'], ['高さ', 'height'], ['下端', 'baseOffset'],
            ] as const).map(([label, key]) => (
              <label className="field" key={key}><span>{label}</span><div className="field-input">
                <LengthInput value={wall[key]} min={key === 'baseOffset' ? undefined : 0.01} onCommit={(value) => onUpdateWall(wall.id, { [key]: value })} />
                <span className="unit">m</span>
              </div></label>
            ))}
          </div>
          <label className="field"><span>仕上</span><select value={wall.materialId ?? ''} onChange={(event) => onUpdateWall(wall.id, { materialId: event.target.value || undefined })}>
            <option value="">既定</option>{materials.filter((item) => item.category === 'wall' || item.category === 'custom').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
          <label className="field"><span>フェーズ</span><select value={wall.phase} onChange={(event) => onUpdateWall(wall.id, { phase: event.target.value as Wall['phase'] })}>
            <option value="existing">既存</option><option value="new">新設</option><option value="demolish">撤去</option>
          </select></label>
          <p className="hint">長さ {Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y).toFixed(3)}m</p>
          </fieldset>
        </fieldset>
      )}

      {wall&&selectedCount===1&&selectedWallReferenceAction}
      {(wall||opening)&&selectedCount===1&&selectedShellDimensionAction}

      {opening && (
        <fieldset ref={selectedPanelRef} className="panel-block selected-properties" disabled={readOnly} aria-describedby={openingEffectivelyLocked ? 'selected-element-lock-hint' : undefined} style={{ margin: 0, minWidth: 0 }}>
          <div className="block-header"><h2>開口プロパティ</h2><div className="inline-tools">
            <button
              type="button"
              className="icon-tool"
              title={openingHostLocked ? 'ホスト壁を先にロック解除' : opening.locked ? 'ロック解除' : 'ロック'}
              aria-label={openingHostLocked ? 'ホスト壁を先にロック解除' : opening.locked ? '開口のロックを解除' : '開口をロック'}
              aria-pressed={opening.locked}
              disabled={readOnly || openingHostLocked}
              onClick={() => onUpdateOpening(opening.id, { locked: !opening.locked })}
            >
              {opening.locked ? <Lock size={14} /> : <LockOpen size={14} />}
            </button>
            <button type="button" className="icon-tool" title="複製" aria-label="開口を複製" disabled={readOnly || openingEffectivelyLocked} onClick={onDuplicate}><Copy size={14} /></button>
            <button type="button" className="icon-tool danger" title="削除" aria-label="開口を削除" disabled={readOnly || openingEffectivelyLocked} onClick={onDelete}><Trash2 size={14} /></button>
          </div></div>
          {openingHostLocked ? (
            <p id="selected-element-lock-hint" className="hint element-lock-hint" role="status">ホスト壁「{openingHostWall?.name}」がロック中です。壁を選択してロックを解除してください。</p>
          ) : opening.locked ? (
            <p id="selected-element-lock-hint" className="hint element-lock-hint" role="status">この開口はロック中です。編集するにはロックを解除してください。</p>
          ) : null}
          <fieldset className="property-fields" disabled={readOnly || openingEffectivelyLocked} aria-disabled={readOnly || openingEffectivelyLocked}>
          <label className="field"><span>名称</span><input value={opening.name} onChange={(event) => onUpdateOpening(opening.id, { name: event.target.value })} /></label>
          <label className="field"><span>種別</span><select value={opening.kind} onChange={(event) => onUpdateOpening(opening.id, { kind: event.target.value as OpeningKind })}>
            <option value="door">扉</option><option value="window">窓</option><option value="passage">開口</option>
          </select></label>
          <label className="field"><span>ホスト壁</span><select value={opening.hostWallId} onChange={(event) => onUpdateOpening(opening.id, { hostWallId: event.target.value })}>
            {walls.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
          <div className="field-grid">
            {([['壁始点から', 'offset'], ['幅', 'width'], ['高さ', 'height'], ['下端', 'sillHeight']] as const).map(([label, key]) => (
              <label className="field" key={key}><span>{label}</span><div className="field-input">
                <LengthInput value={opening[key]} min={key === 'sillHeight' ? 0 : 0.01} onCommit={(value) => onUpdateOpening(opening.id, { [key]: value })} /><span className="unit">m</span>
              </div></label>
            ))}
          </div>
          {opening.kind === 'door' && <>
            <label className="field"><span>吊元</span><select value={opening.handing} onChange={(event) => onUpdateOpening(opening.id, { handing: event.target.value as Opening['handing'] })}><option value="left">壁の始点側</option><option value="right">壁の終点側</option></select></label>
            <label className="field"><span>開閉形式</span><select value={opening.operation} onChange={(event) => onUpdateOpening(opening.id, { operation: event.target.value as Opening['operation'] })}><option value="swing-in">開き戸</option><option value="swing-out">開き戸（旧・外開き）</option><option value="sliding">引戸</option></select></label>
            <label className="field"><span>開く側</span><select value={opening.opensToward ?? (opening.operation === 'swing-out' ? 'negative-normal' : 'positive-normal')} onChange={(event) => onUpdateOpening(opening.id, { opensToward: event.target.value as Opening['opensToward'] })}><option value="positive-normal">壁の始点→終点の左側</option><option value="negative-normal">壁の始点→終点の右側</option></select></label>
            <label className="field"><span>扉枚数</span><select value={opening.leafCount ?? (opening.operation === 'sliding' ? 2 : 1)} onChange={(event) => onUpdateOpening(opening.id, { leafCount: Number(event.target.value) as 1 | 2 })}><option value={1}>1枚（片開き・片引き）</option><option value={2}>2枚（両開き・引違い）</option></select></label>
            <p className="hint">吊元と開く側はホスト壁の始点→終点を基準にし、2D図面へ扉本体と90°開閉軌跡を表示します。</p>
          </>}
          </fieldset>
        </fieldset>
      )}

      {ceiling && (
        <fieldset ref={selectedPanelRef} className="panel-block selected-properties" disabled={readOnly} aria-describedby={ceiling.locked ? 'selected-element-lock-hint' : undefined} style={{ margin: 0, minWidth: 0 }}>
          <div className="block-header"><h2>天井プロパティ</h2><div className="inline-tools">
            <button type="button" className="icon-tool" title={ceiling.locked ? 'ロック解除' : 'ロック'} aria-label={ceiling.locked ? '天井のロックを解除' : '天井をロック'} aria-pressed={ceiling.locked} disabled={readOnly} onClick={() => onUpdateCeiling(ceiling.id, { locked: !ceiling.locked })}>
              {ceiling.locked ? <Lock size={14} /> : <LockOpen size={14} />}
            </button>
            <button type="button" className="icon-tool" title="複製" aria-label="天井を複製" disabled={readOnly || ceiling.locked} onClick={onDuplicate}><Copy size={14} /></button>
            <button type="button" className="icon-tool danger" title="削除" aria-label="天井を削除" disabled={readOnly || ceiling.locked} onClick={onDelete}><Trash2 size={14} /></button>
          </div></div>
          {ceiling.locked && <p id="selected-element-lock-hint" className="hint element-lock-hint" role="status">この天井はロック中です。編集するにはロックを解除してください。</p>}
          <fieldset className="property-fields" disabled={readOnly || ceiling.locked} aria-disabled={readOnly || ceiling.locked}>
          <label className="field"><span>名称</span><input value={ceiling.name} onChange={(event) => onUpdateCeiling(ceiling.id, { name: event.target.value })} /></label>
          <div className="field-grid">
            {([['X', 'x'], ['Y', 'y'], ['幅', 'width'], ['奥行', 'depth'], ['高さ', 'elevation'], ['厚さ', 'thickness']] as const).map(([label, key]) => (
              <label className="field" key={key}><span>{label}</span><div className="field-input"><LengthInput value={ceiling[key]} min={key === 'width' || key === 'depth' || key === 'thickness' ? 0.01 : undefined} onCommit={(value) => onUpdateCeiling(ceiling.id, { [key]: value })} /><span className="unit">m</span></div></label>
            ))}
          </div>
          <label className="field"><span>仕上</span><select value={ceiling.materialId ?? ''} onChange={(event) => onUpdateCeiling(ceiling.id, { materialId: event.target.value || undefined })}>
            <option value="">既定</option>{materials.filter((item) => item.category === 'ceiling' || item.category === 'custom').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
          </fieldset>
        </fieldset>
      )}

      {zone && (
        <fieldset ref={selectedPanelRef} className="panel-block selected-properties" disabled={readOnly} aria-describedby={zone.locked ? 'selected-element-lock-hint' : undefined} style={{ margin: 0, minWidth: 0 }}>
          <div className="block-header">
            <h2>ゾーン編集</h2>
            <div className="inline-tools">
              <button
                type="button"
                className="icon-tool"
                title={zone.locked ? 'ロック解除' : 'ロック'}
                aria-label={zone.locked ? 'ゾーンのロックを解除' : 'ゾーンをロック'}
                aria-pressed={zone.locked}
                disabled={readOnly}
                onClick={() => onUpdateZone(zone.id, { locked: !zone.locked })}
              >
                {zone.locked ? <Lock size={14} /> : <LockOpen size={14} />}
              </button>
              <button type="button" className="icon-tool" title="複製 (Ctrl+D)" aria-label="ゾーンを複製" disabled={readOnly || zone.locked} onClick={onDuplicate}>
                <Copy size={14} />
              </button>
              <button type="button" className="icon-tool danger" title="削除 (Delete)" aria-label="ゾーンを削除" disabled={readOnly || zone.locked} onClick={onDelete}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          {zone.locked && <p id="selected-element-lock-hint" className="hint element-lock-hint" role="status">このゾーンはロック中です。編集するにはロックを解除してください。</p>}
          <fieldset className="property-fields" disabled={readOnly || zone.locked} aria-disabled={readOnly || zone.locked}>
          <label className="field">
            <span>名称</span>
            <input type="text" value={zone.name} onChange={(event) => onUpdateZone(zone.id, { name: event.target.value })} />
          </label>
          <label className="field">
            <span>用途</span>
            <select
              value={zone.kind}
              onChange={(event) => {
                const kind = event.target.value as ZoneKind;
                onUpdateZone(zone.id, { kind, color: ZONE_KINDS[kind].color });
              }}
            >
              {Object.entries(ZONE_KINDS).map(([kind, meta]) => (
                <option key={kind} value={kind}>
                  {meta.label}
                </option>
              ))}
            </select>
          </label>
          <div className="field-grid">
            {(
              [
                ['X', 'x', 0.05],
                ['Y', 'y', 0.05],
                ['間口', 'width', 0.1],
                ['奥行', 'depth', 0.1],
              ] as const
            ).map(([label, key]) => (
              <label className="field" key={key}>
                <span>{label}</span>
                <div className="field-input">
                  <LengthInput value={zone[key]} min={key === 'width' || key === 'depth' ? 0.1 : undefined} onCommit={(value) => updateZoneDimension(zone, key, value)} />
                  <span className="unit">m</span>
                </div>
              </label>
            ))}
          </div>
          <div className="meta-row">
            <span>{zoneKindLabel(zone.kind)}</span>
            <span>{formatArea(zoneArea(zone))}</span>
            <label className="check">
              <input
                type="checkbox"
                checked={zone.required}
                onChange={(event) => onUpdateZone(zone.id, { required: event.target.checked })}
              />
              必須
            </label>
          </div>
          <label className="field">
            <span>カラー</span>
            <input type="color" value={zone.color} onChange={(event) => onUpdateZone(zone.id, { color: event.target.value })} />
          </label>
          <div className="field">
            <span>形状</span>
            <div className="shape-actions">
              <button type="button" className={zone.polygon ? 'secondary' : 'secondary active'} onClick={() => setZoneShape(zone, 'rect')}>矩形</button>
              <button type="button" className="secondary" onClick={() => setZoneShape(zone, 'l')}>L字</button>
              <button type="button" className="secondary" onClick={() => setZoneShape(zone, 'notch-right')}>右上欠け</button>
              <button type="button" className="secondary" onClick={() => setZoneShape(zone, 'notch-left')}>左上欠け</button>
              <button type="button" className="secondary" onClick={() => setZoneShape(zone, 'u')}>U字</button>
              <button type="button" className="secondary" onClick={() => setZoneShape(zone, 'trapezoid')}>台形</button>
              <button type="button" className={zone.polygon ? 'secondary active' : 'secondary'} onClick={() => enableFreeformZoneShape(zone)}>自由頂点</button>
            </div>
            <p className="hint">自由頂点: 図面上の丸をドラッグ、辺中央の＋で追加、Alt+丸で削除。自己交差する変更は確定時に取り消します。</p>
          </div>
          <label className="field">
            <span>メモ</span>
            <textarea rows={2} value={zone.notes} onChange={(event) => onUpdateZone(zone.id, { notes: event.target.value })} />
          </label>
          </fieldset>
        </fieldset>
      )}

      {fixture && (
        <fieldset ref={selectedPanelRef} className="panel-block selected-properties" disabled={readOnly} aria-describedby={fixture.locked ? 'selected-element-lock-hint' : undefined} style={{ margin: 0, minWidth: 0 }}>
          <div className="block-header">
            <h2>選択中アセット</h2>
            <div className="inline-tools">
              <button
                type="button"
                className="icon-tool"
                title="30°回転 (R)"
                aria-label="什器を30度回転"
                disabled={readOnly || fixture.locked}
                onClick={() => onUpdateFixture(fixture.id, { rotation: (fixture.rotation + 30) % 360 })}
              >
                <RotateCw size={14} />
              </button>
              <button
                type="button"
                className="icon-tool"
                title={fixture.locked ? 'ロック解除' : 'ロック'}
                aria-label={fixture.locked ? '什器のロックを解除' : '什器をロック'}
                aria-pressed={fixture.locked}
                disabled={readOnly}
                onClick={() => onUpdateFixture(fixture.id, { locked: !fixture.locked })}
              >
                {fixture.locked ? <Lock size={14} /> : <LockOpen size={14} />}
              </button>
              <button type="button" className="icon-tool" title="複製 (Ctrl+D)" aria-label="什器を複製" disabled={readOnly || fixture.locked} onClick={onDuplicate}>
                <Copy size={14} />
              </button>
              <button type="button" className="icon-tool danger" title="削除 (Delete)" aria-label="什器を削除" disabled={readOnly || fixture.locked} onClick={onDelete}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          <div className="selected-fixture-quick-scope" data-role="selected-fixture-quick-scope" role="status" aria-label="選択什器の参照状態と留意事項">
            {modelReferenceStatus&&<span>{modelReferenceStatus.headline}{summarizeFixtureModelReference(modelReferenceStatus).attention?'・詳細確認':''}</span>}
            <strong className="model-reference-warning">施工・安全未確認</strong>
            {modelReferenceStatus?.anchoringRequired&&<strong className="model-reference-warning">壁固定必須・固定状態未確認</strong>}
            {authoredEnvelope?.fl?.withinStorey===false&&<strong className="model-reference-warning">階高超過</strong>}
            {authoredEnvelope&&!authoredEnvelope.fl&&<strong className="model-reference-warning">FL範囲：取付・支持未確認</strong>}
          </div>
          {fixture.locked && <p id="selected-element-lock-hint" className="hint element-lock-hint" role="status">この什器はロック中です。編集するにはロックを解除してください。</p>}
          <fieldset className="property-fields" disabled={readOnly || fixture.locked} aria-label="基本配置" aria-disabled={readOnly || fixture.locked}>
          <FixturePlacementModeControls unit={fixtureInputUnit} anchor={fixtureCoordinateAnchor} onChangeUnit={setFixtureInputUnit} onChangeAnchor={setFixtureCoordinateAnchor}/>
          <div className="field-grid">
            {(
              [
                ['X', 'x', 0.001],
                ['Y', 'y', 0.001],
                ['幅', 'width', 0.001],
                ['奥行', 'depth', 0.001],
                ['高さ', 'height', 0.001],
              ] as const
            ).map(([label, key]) => (
              <label className="field" key={key==='width'||key==='depth'||key==='height'?`${fixture.id}:${key}`:key}>
                <span>{label}</span>
                <div className="field-input">
                  <LengthInput value={fixturePoseInputValue(fixture,key,fixtureCoordinateAnchor)} unit={fixtureInputUnit} min={key === 'width' || key === 'depth' || key === 'height' ? 0.001 : undefined} rejectBelowMin={key==='width'||key==='depth'||key==='height'} onCommit={(value) => onUpdateFixture(fixture.id, fixturePoseInputPatch(fixture,key,value,fixtureCoordinateAnchor))} />
                  <span className="unit">{fixtureInputUnit}</span>
                </div>
              </label>
            ))}
          </div>
          <label className="field">
            <span>名称</span>
            <input
              type="text"
              value={fixture.name}
              onChange={(event) => onUpdateFixture(fixture.id, { name: event.target.value })}
            />
          </label>
          <p className="hint">{fixtureCoordinateAnchor==='center'?'X/Yは中心基準（幅・奥行変更時も中心を固定）。回転前左上':'X/Yは回転前の左上基準。中心'} X {formatLengthInput(fixturePoseInputValue(fixture,'x',fixtureCoordinateAnchor==='center'?'corner':'center'),fixtureInputUnit)} / Y {formatLengthInput(fixturePoseInputValue(fixture,'y',fixtureCoordinateAnchor==='center'?'corner':'center'),fixtureInputUnit)} {fixtureInputUnit}</p>
          <label className="field">
            <span>回転角度（30°刻み）</span>
            <div className="field-input">
              <BasicFixtureAngleInput key={fixture.id} value={fixture.rotation}
                disabled={readOnly||fixture.locked||Boolean(selectedSupportFixture)}
                onCommit={rotation=>onUpdateFixture(fixture.id,{rotation})}/>
            </div>
          </label>
          </fieldset>
          {modelReferenceStatus&&<FixtureModelReferenceCard key={fixture.id} status={modelReferenceStatus} geometryReferenceAdmission={geometryReferenceAdmission} geometryReferenceContextBlock={geometryReferenceContextBlock} geometryReferenceModeToken={geometryReferenceModeToken}
            compactProfile={fixture.assetPresetId===NKB120_PRESET_ID?'nkb120':fixture.assetPresetId===KZ_BOARD_DOUBLE_PRESET_ID?'kz-board-double':fixture.assetPresetId===KZ_BOARD_SINGLE_PRESET_ID?'kz-board-single':undefined}
            lateral={fixture.assetPresetId===LATERAL_SHOWCASE_PRESET}
            legacyUpgradeBlockReason={fixture.shapeKey==='shelf-glass'&&showcaseUpgradeStatus?.status==='blocked'?showcaseUpgradeStatus.detail:fixture.shapeKey==='aircon-wall'&&nocriaUpgradeStatus?.status==='blocked'?nocriaUpgradeStatus.detail:undefined}/>}
          {selectedCount===1&&selectedCheckoutReferenceAction}
          {selectedCount===1&&selectedKzShelfReferenceAction}
          <FixtureSpecificationCard fixture={fixture} fixtureTypes={fixtureTypes} disabled={readOnly||fixture.locked} onUpdate={patch=>onUpdateFixture(fixture.id,patch)}/>
          {showcaseUpgradeStatus?.status==='eligible'&&commitUpgradeLateralShowcase&&<div className="property-fields model-upgrade-cta" role="group" aria-label="ラテラルショーケース専用モデル">
            <strong>旧汎用形状から専用モデルへ</strong>
            <span>61-830-39-2 ／ 954×419×1800 mm</span>
            <button type="button" className="secondary" disabled={readOnly||selectedCount!==1||fixture.locked} onClick={()=>onUpgradeLateralShowcase(fixture.id)}>専用実寸モデルへ切替</button>
            <small className="model-reference-scope">選択1件のみ。位置・寸法・角度・名称・価格を保持し、1回で元に戻せます。</small>
          </div>}
          {nocriaUpgradeStatus?.status==='eligible'&&commitUpgradeNocria&&<div className="property-fields model-upgrade-cta" role="group" aria-label="ノクリアX専用モデル">
            <strong>旧汎用室内機から専用モデルへ</strong>
            <span>AS-X404R2W ／ 798×396×293 mm（本体）</span>
            <button type="button" className="secondary" disabled={readOnly||selectedCount!==1||fixture.locked} onClick={()=>onUpgradeNocria(fixture.id)}>専用実寸モデルへ切替</button>
            <small className="model-reference-scope">選択1件のみ。位置・FL・壁・角度・名称・価格を保持し、1回で元に戻せます。奥行5mmの補正はしません。</small>
          </div>}
          {isVedboWhiteReference(fixture)&&<div className="property-fields" role="status" aria-label="VEDBOテーブル単体参照">
            <strong>テーブル単体／椅子なし・明示席0・載置支持対象外</strong>
            <span>公式公称外形1600×950×750mm</span>
            <small className="hint">白104.174.56。丸角天板・淡樺斜脚の部品寸法/形状は独自外観近似、別地域同型の写真は参考のみ。椅子は別途配置、座席容量は認証しません。載置支持・荷重・組立・施工未認証。</small>
            {!vedboWhiteNominal(fixture)&&<strong className="model-reference-warning">専用テーブル外形の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isAgvG390xReference(fixture)&&<div className="property-fields" role="status" aria-label="AGV-G390X 取手込閉扉参考">
            <strong>三面ガラス・不透明背面／閉扉停止・載置支持対象外</strong>
            <span>公式本体423×460×1378mm／取手14.5mm込み奥行474.5mm</span>
            <span>庫内380×418.5×825mm・網棚317×367mm×4</span>
            <small className="hint">棚高さ・白網・側受け・背面金属光沢は独自参考。開扉、冷却、光学、電気、耐荷重、固定、施工未確認。</small>
            {!agvG390xNominal(fixture)&&<strong className="model-reference-warning">専用閉扉外形の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isKzDoubleReference(fixture)&&<div className="property-fields" role="status" aria-label="KZ両面空ネット本体参考">
            <strong>両面ネット本体・標準床板のみ／上面支持対象外</strong>
            <span>登録SKU {fixture.assetPresetId===KZ1200_PRESET_ID?'H1200':isKzPresetId(fixture.assetPresetId)?'H1650':'未確認'}／W926×D876・床板D400×2・網目50mm資料</span>
            <small className="hint">追加棚・連結・固定・組立・耐荷重・施工未確認。網線材・台板幅と高さは独自近似。</small>
            {!kzDoubleNominal(fixture)&&<strong className="model-reference-warning">専用SKU原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isZapA25706Reference(fixture)&&<div className="property-fields" role="status" aria-label="ZAP A25706 単体基台参考">
            <strong>片面メッシュ・付属基台のみ／載置支持対象外</strong>
            <span>公式単体外形925×515×1200mm（呼称900×450mmは別）／付属基台FL110mm</span>
            <small className="hint">35×42開口は独自参考形状。上段棚・フックは別売・未モデル。空棚静止、載置支持・耐荷重・固定・組立・施工未確認。</small>
            {!zapA25706Nominal(fixture)&&<strong className="model-reference-warning">専用棚外形の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isFosSingleReference(fixture)&&<div className="property-fields" role="status" aria-label="FOS片面2段棚参考姿勢">
            <strong>白片面・上段棚2枚／棚高参考姿勢・載置支持対象外</strong>
            <span>公式外形900×470×1500mm／台板880×410mm・上段棚875×360mm×2</span>
            <small className="hint">棚高さは可変。登録の参考姿勢100/650/1200mmは公式固定寸法ではありません。空棚＋静止外観、商品・載置支持なし。支柱スロット、ブラケット、背面パネルは独自参考、耐荷重・固定・組立・施工未認証。</small>
            {!fosSingleNominal(fixture)&&<strong className="model-reference-warning">専用棚外形の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isFrbc121ebClosedReference(fixture)&&<div className="property-fields" role="status" aria-label="FRBC121EB閉扉参考外形">
            <strong>閉扉・停止外観／載置支持対象外</strong>
            <span>公式公称外形840×880×1950mm</span>
            <small className="hint">ハンドルレス・搬入/メンテナンス扉別の12段型（メーカー資料値、庫内ラック未モデル）。部品寸法図未取得、扉・画面・背面側面等は独自外観近似。扉開閉・冷却・洗浄・電気・配管・荷重・施工未認証。</small>
            {!frbc121ebClosedNominal(fixture)&&<strong className="model-reference-warning">専用閉扉原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isEpdClosedReference(fixture)&&<div className="property-fields" role="status" aria-label="EPD0945C-M閉扉消灯展示ケース参考">
            <strong>公式展示内高272mm／ガラス閉扉・消灯・載置支持対象外</strong>
            <span>登録外形900×450×900mm／独自モデル展示床622・ガラス下面894mm</span>
            <small className="hint">木調腰・フェルト・後引戸閉状態、固定消灯バー、キャスターは独自静止近似。展示品なし。板厚・内部W/D・木目・開閉・施錠・照明・耐荷重・施工未認証。</small>
            {!epdClosedNominal(fixture)&&<strong className="model-reference-warning">閉扉専用原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isOkamura6hSingleReference(fixture)&&<div className="property-fields" role="status" aria-label="6H75LG単体幅と可変棚参考">
            <strong>呼称幅1200mm／単体外形W1240mm・載置支持対象外</strong>
            <span>登録外形1240×450×2100mm／連結幅1200mmは別資料値</span>
            <small className="hint">天地5段、支柱40mm、ピッチ25mm。棚高105/605/1105/1605/2074mmは同系列資料からの独自参考姿勢、公式固定値ではありません。内法参考W1160 D370とモデル台板の投影D450は異なります。耐荷重・固定・耐震・組立・施工・JIS未認証。</small>
            {!okamura6hSingleNominal(fixture)&&<strong className="model-reference-warning">単体専用原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isH80OpenDrawerReference(fixture)&&<div className="property-fields" role="status" aria-label="METOD H80-5壁固定必須">
            <strong className="model-reference-warning">メーカー指定：壁固定必須・固定状態未確認</strong>
            <span>登録外形800×405×2080mm／レール含まず（レール込D415mmは別資料値）</span>
            <small className="hint">本体T18・脚80mm、固定棚1＋可動2、引出し中2＋高1の閉状態と開放収納。部品公称寸法資料、棚高さ・細部は独自近似。床置き外観のみ、載置支持・実固定・荷重・組立・施工・安全未認証。</small>
            {!h80OpenDrawerNominal(fixture)&&<strong className="model-reference-warning">専用原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isFt90ClosedReference(fixture)&&<div className="property-fields" role="status" aria-label="FT-90SNJ閉扉参考外形">
            <strong>公称本体D600mm／取手込D626mm・載置支持対象外</strong>
            <span>登録閉扉外形900×626×800mm／取手26mm</span>
            <small className="hint">標準左機械室・右閉扉、5脚。開扉D1143mm・高さ調整790–830mmは別の図面値です。停止静止外観、載置支持・冷却・接続・耐荷重・施工・安全未認証。</small>
            {!ft90ClosedNominal(fixture)&&<strong className="model-reference-warning">取手込み専用原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isBw126BgReference(fixture)&&<div className="property-fields" role="status" aria-label="BW-126背板込み参考外形">
            <strong>登録天板高800mm／BG込H950mm・載置支持未確認</strong>
            <span>登録外形1200×600×950mm／背板150×60mm</span>
            <small className="hint">公称天面D540mm、独立モデル平坦面D530mm（R5除外）。脚φ38・ピッチ1134×495mm、棚高200mm、折返40mm。載置支持・耐荷重・組立・衛生・施工未認証。</small>
            {!bw126BgNominal(fixture)&&<strong className="model-reference-warning">背板込み専用原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isTre3s120BgReference(fixture)&&<div className="property-fields" role="status" aria-label="TRE-3S-120背板込み参考外形">
            <strong>登録標準天板高850mm／BG込全高1000mm・載置支持対象外</strong>
            <span>登録外形1200×600×1000mm／背板150×60mm</span>
            <small className="hint">3槽深さ280mm・スノコ幅250mm×2は公式参考値。槽W/D・位置、脚等は同シリーズTRE-3S-150の写真から独自近似。H800特注は別、乾燥静止外観、配管・排水・衛生・荷重・施工未認証。</small>
            {!tre3s120BgNominal(fixture)&&<strong className="model-reference-warning">背板込み専用原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isBsm126rBgReference(fixture)&&<div className="property-fields" role="status" aria-label="BSM1-126R背板込み参考外形">
            <strong>登録天板高800mm／背板込全高950mm・載置支持対象外</strong>
            <span>登録外形1200×600×950mm／背板150×60mm</span>
            <small className="hint">メーカー正面左槽560×460×深250mm、右水切560×460mm。脚φ38・ピッチ1134×485mm・棚FL200mmは静止外観参考。載置支持は認証しません。蛇口・ホースなし、配管・排水・荷重・衛生・施工未認証。</small>
            {!bsm126rBgNominal(fixture)&&<strong className="model-reference-warning">背板込み専用原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isYh650Reference(fixture)&&<div className="property-fields" role="status" aria-label="YH650#NW1壁付空参考">
            <strong>登録壁付空参考325×110×97mm・二連紙巻器</strong>
            <span>棚厚15mm（局所高さ82〜97mm）／資料棚上面FL700mm・取付ピッチ200mmは参考値のみ（自動設定なし）</span>
            <small className="hint">紙・フック・可動機構は未モデル化。紙適合・切断・実固定・衛生・作動・施工・安全・荷重未確認。上面支持対象外。</small>
            {!yh650Nominal(fixture)&&<strong className="model-reference-warning">専用壁付空参考原寸条件外。上記は登録参考値です。</strong>}
            {(storeyHeight===undefined||!hasValidYh650WallReference(fixture,walls,storeyHeight,ceilings,openings))&&<strong className="model-reference-warning">壁参照または明示下端未確認・FL未確認</strong>}
          </div>}
          {isJtsb116lhReference(fixture)&&<div className="property-fields" role="status" aria-label="JT-SB116LH-W壁付停止参考">
            <strong>登録壁付参考300×221×755mm・停止／左右開いたU形意匠</strong>
            <span>公称本体D219mm＋後2mm参考／指定断面77mmは資料値のみ</span>
            <small className="hint">手の適合・気流・水・電気・固定・衛生・作動・施工・安全・荷重未確認。上面支持対象外。</small>
            {!jtsb116lhNominal(fixture)&&<strong className="model-reference-warning">専用壁付参考原寸条件外。上記は登録参考値です。</strong>}
            {(storeyHeight===undefined||!hasValidJtsb116lhWallReference(fixture,walls,storeyHeight,ceilings,openings))&&<strong className="model-reference-warning">壁参照または明示下端未確認・FL未確認</strong>}
          </div>}
          {isGk2509s3Reference(fixture)&&<div className="property-fields" role="status" aria-label="GK-2509S3水平壁付参考">
            <strong>登録水平壁付参考外形900×215×153mm・静止非作動</strong>
            <span>本体D190mm＋後25mm参考／上部吸込幅870mm</span>
            <small className="hint">固定・気流・電気・施工・安全・載置支持未確認。</small>
            {!gk2509s3Nominal(fixture)&&<strong className="model-reference-warning">専用水平壁付原寸条件外。上記は登録参考値です。</strong>}
            {(storeyHeight===undefined||!hasValidGk2509s3WallReference(fixture,walls,storeyHeight,ceilings,openings))&&<strong className="model-reference-warning">壁参照または明示下端未確認・FL未確認</strong>}
          </div>}
          {isBkw62kOpenReference(fixture)&&<div className="property-fields" role="status" aria-label="BK-W62K開状態壁付参考">
            <strong>空席・開状態固定参考／壁固定・下地補強必須（未確認）</strong>
            <span>公式開外形286×280×676mm／閉状態D98mm・メーカー座面FL450mmは資料値のみ</span>
            <small className="hint">座面・ガード・内部部品は独自近似。自動高さ設定なし、モデル下端を入力し同階壁を選択してください。荷重・乳幼児適合・安全・車いすアクセス・実取付・施工未認証。載置支持・客席数対象外。</small>
            {!bkw62kOpenNominal(fixture)&&<strong className="model-reference-warning">専用開状態原寸条件外。上記は登録参考値です。</strong>}
            {(storeyHeight===undefined||!hasValidBkw62kWallReference(fixture,walls,storeyHeight,ceilings,openings))&&<strong className="model-reference-warning">壁参照または明示下端未確認・FL未確認</strong>}
          </div>}
          {isDaikinClosedReference(fixture)&&<div className="property-fields" role="status" aria-label="F40ZTEP-W閉状態室内機参照">
            <strong>閉状態本体／据付条件未確認</strong>
            <span>閉状態本体770×233×285mm</span>
            <small className="hint">据付板込みD235mm・前面パネル開時D414mmは別の図面参考値です。2mm差や位置を自動補正しません。停止外観、載置支持対象外、実取付・配管・ドレン・電気・動作・荷重・施工未認証。</small>
            {!daikinClosedNominal(fixture)&&<strong className="model-reference-warning">専用閉状態本体条件外。上記は登録参考値です。</strong>}
            {(storeyHeight===undefined||!hasValidDaikinWallReference(fixture,walls,storeyHeight,ceilings,openings))&&<strong className="model-reference-warning">壁参照未確認・FL未確認</strong>}
          </div>}
          {isMehxClosedReference(fixture)&&<div className="property-fields mehx-reference-fields" role="status" aria-label="MEHX-T126閉扉参考外形">
            <strong>閉扉参考外形／開扉・設置占有未確認</strong>
            <span>公称本体1200×600×800mm＋取手32mm＝閉扉参考D632mm</span>
            <small className="hint mehx-desktop-only">{MEHX_FULL_REFERENCE_DETAIL}</small>
            {!mehxClosedNominal(fixture)&&<strong className="model-reference-warning">専用閉扉外形条件外。上記は登録参考値です。</strong>}
            <small className="hint mehx-mobile-only">載置支持対象外／動作・設備接続・荷重・施工未認証。</small>
          </div>}
          {isWireWagonReference(fixture)&&<div className="property-fields" role="status" aria-label="61-753-26-4 黒ワイヤーワゴン参考">
            <strong>1棚・最深位置の固定参考／載置支持対象外</strong>
            <span>公式外形600×450×860mm、線材φ2.5・枠φ8・キャスターφ50</span>
            <span>最大カゴ深710mm・5段階調整は資料値／棚FL150mmは独自参考</span>
            <small className="hint">測定基点・レール位置・他の棚姿勢未確認。車輪・ブレーキ・棚移動・折畳み・商品保持・荷重・組立・施工未認証。</small>
            {!wireWagonNominal(fixture)&&<strong className="model-reference-warning">専用最深参考外形の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isJcmc310ClosedReference(fixture)&&<div className="property-fields" role="status" aria-label="JCMC-310閉蓋参考外形">
            <strong>閉蓋停止／載置支持対象外</strong>
            <span>公式閉蓋外形1104×743×852mm／本体1100×690×716mm</span>
            <span>本体下端FL75・上端791mm、後ヒンジ40mm・前余り13mm参考</span>
            <small className="hint">庫内960×550×616mm・開蓋85°は資料値のみ。庫内・開蓋・柔軟配線/排水未モデル。角寸法・部品は独自近似、冷却・電気・開閉・車輪・荷重・施工未認証。</small>
            {!jcmc310ClosedNominal(fixture)&&<strong className="model-reference-warning">専用閉蓋参考外形の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isCl513ClosedReference(fixture)&&<div className="property-fields" role="status" aria-label="CL513-000X-MB閉扉清掃収納参考">
            <strong>アイボリー鋼板・単扉閉状態／上面載置支持対象外</strong>
            <span>公式使用時外形455×400×1790mm・JAN4903180604869</span>
            <span>浅い取手凹み・右蝶番3・通風意匠12は独自近似（機能孔ではない）</span>
            <small className="hint">庫内棚・収納物・掃除道具・開扉・鍵は未モデル。粉体塗装参考。固定・転倒防止・荷重・衛生・通風・施工未認証。</small>
            {!cl513ClosedNominal(fixture)&&<strong className="model-reference-warning">専用閉扉清掃収納参考の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isBasketStandReference(fixture)&&<div className="property-fields" role="status" aria-label="61-778-61-2 黒ネットバスケット3段参考">
            <strong>3個開口バスケット・静止脚／載置支持対象外</strong>
            <span>公式外形320×345×900mm／カゴ290×330×200mm×3・縁線φ4</span>
            <span>カゴ底FL90/350/610mmは独自参考・メーカー固定ピッチ未確認</span>
            <small className="hint">黒粉体塗装フレーム・PE被覆カゴ参考。線間隔・上縁傾斜・前縁低さ・脚部は独自近似。キャスターなし、荷重・安定・固定・商品保持・組立・施工未認証。</small>
            {!basketStandNominal(fixture)&&<strong className="model-reference-warning">専用3段固定参考外形の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isKallaxUprightReference(fixture)&&<div className="property-fields" role="status" aria-label="KALLAX壁固定必須">
            <strong className="model-reference-warning">メーカー指定：壁への固定必須（固定状態未確認）</strong>
            <span>公式外形765×390×1465mm、白縦置き2列4段・背板なし8区画</span>
            <small className="hint">区画335×334.75mm・板厚・パッドは独自近似。横置き、別売脚、インサート、固定金具は未モデル。載置支持・実固定・耐荷重・安定・施工未確認。図面上の壁近接は固定確認ではありません。</small>
            {!kallaxUprightNominal(fixture)&&<strong className="model-reference-warning">専用縦置き外形の原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isBillyKnownFamily(fixture)&&<div className="property-fields" role="status" aria-label="BILLY壁固定必須">
            <strong className="model-reference-warning">メーカー指定：壁固定必須・固定状態未確認</strong>
            {isBillyAnchoringReference(fixture)?<><span>登録外形800×280×2020mm・固定棚1／可動棚4・6区画（外観参考）</span>{!billyNominal(fixture)&&<strong className="model-reference-warning">専用原寸条件外・上記は登録参考値です。</strong>}</>:<span>旧汎用形状・自動変更なし</span>}
            <small className="hint">床置き外観のみ。壁材適合・ねじ/プラグ・固定状態・耐荷重・施工安全は未確認。壁固定の実施工を認証しません。</small>
          </div>}
          {isMgtxNominalReference(fixture)&&<div className="property-fields" role="status" aria-label="MGTX-126F公称本体・背板参照">
            <strong>公称寸法モデル／実前面突出・全占有未確認</strong>
            <span>公称本体1200×600×800mm／固定背板200mm込H1000mm</span>
            <small className="hint">静止4口・6停止表示、上面・棚の載置支持なし。図面外形は公称参考のみ。実つまみ突出、離隔、燃焼、接続、熱、荷重、施工・安全性は未認証。</small>
            {!mgtxNominal(fixture)&&<strong className="model-reference-warning">専用公称寸法条件外。上記は登録参考値です。</strong>}
          </div>}
          {isSarOpenGlassReference(fixture)&&<div className="property-fields" role="status" aria-label="SAR-ES120FU上部開放ショーケース参照">
            <strong>上部開放・空槽・停止状態／載置支持対象外</strong>
            <span>登録外形1170×870×830mm / 内寸1090×697mm</span>
            <span>空槽底 FL約484mm（推定）／ロードラインから内板H257mm（図面値）</span>
            <small className="hint">上部に蓋・天板はありません。4キャスター・2アジャスターの静止外観。冷却・ガラス強度・耐荷重・衛生・電気・施工は未認証です。</small>
            {!sarOpenGlassNominal(fixture)&&<strong className="model-reference-warning">専用原寸条件外。上記は登録参考値です。</strong>}
          </div>}
          {isRftColdFreezerReference(fixture)&&<div className="property-fields" role="status" aria-label="RFT-120MTCJ冷凍冷蔵作業台支持面">
            <strong>{fixtureSupportPlane(fixture)?'登録寸法基準の天板支持面（幾何確認）':'支持面未確認・載置対象外'}</strong>
            <span>閉扉全外形1200×476×800mm / 天板1200×450mm・H800mm</span>
            <small className="hint">前面取手26mmを除いた名目天板だけを支持面とします。標準高800mm固定・停止状態。冷却・実耐荷重・衛生・放熱・施工条件は未認証。</small>
            {modelReferenceStatus&&modelReferenceStatus.registrationStatus!=='matched'&&<strong className="model-reference-warning">3Dモデル登録参照未確認。天板は登録寸法に基づく幾何参考です。</strong>}
          </div>}
          {fixture.assetPresetId==='hoshizaki-rft120mncj'&&<div className="property-fields" role="status" aria-label="旧RFT-120MNCJ寸法の確認"><strong className="model-reference-warning">旧登録寸法D450mm・メーカー本体D600mmとの差は要確認</strong><small className="hint">旧型番の配置・編集寸法は自動修正しません。RFT-120MTCJは別型番です。</small></div>}
          {isColdWorktableFixture(fixture)&&<div className="property-fields" role="status" aria-label="冷蔵作業台支持面の確認">
            <strong>{fixtureSupportPlane(fixture)?'天板支持面（幾何確認）':'支持面未確認・載置対象外'}</strong>
            <span>全外形 1200×626×800 mm / 天板 1200×600 mm・H800 mm</span>
            <small className="hint">前面取手の出幅26mmを除外した天板だけを支持面とします。外寸が変更された場合は支持面を無効化します。耐荷重・衛生・放熱・施工条件は未認証です。</small>
          </div>}
          {isMih02cReference(fixture)&&<div className="property-fields" role="status" aria-label="MIH-02C業務用IH停止参考">
            <strong>静止OFF／全投影外形の支持面必要・上面支持対象外</strong>
            <span>公称W300×D450×H120mm／後部突出15mmを含む固定参考H135mm</span>
            <small className="hint">プレート275×300、脚ピッチ266×325mmは資料値。熱・調理・電気・送風・固定・荷重・施工未確認。</small>
            {!mih02cNominal(fixture)&&<strong className="model-reference-warning">専用固定参考外形の原寸条件外。上記は登録参考値です。</strong>}
            {!hasGroundedMih02cReference(fixture,fixtures)&&<strong className="model-reference-warning">全外形の支持面未確認・FL下端未確認</strong>}
          </div>}
          {isMod2Reference(fixture)&&<div className="property-fields" role="status" aria-label="MOD-2空ホッパー停止参考">
            <strong>空ホッパー・蓋閉・停止／全投影外形の支持面必要・上面支持対象外</strong>
            <span>公式215×405×625mm／下部352・カラー73・ホッパーφ190×200mm</span>
            <span>トレーFL50・W160mm／受けフォーク125–140mmは資料値、125mm固定参考</span>
            <small className="hint">透明ホッパーと部品輪郭は独自近似。脚φ22・ピッチ140×195mmは資料値。豆・内部機構・刃なし、動作・調整・荷重・衛生・電気・施工未認証。</small>
            {!mod2Nominal(fixture)&&<strong className="model-reference-warning">専用空ホッパー参考外形の原寸条件外。上記は登録参考値です。</strong>}
            {!hasGroundedMod2Reference(fixture,fixtures)&&<strong className="model-reference-warning">全外形の支持面未確認・FL下端未確認</strong>}
          </div>}
          {isCimbaliM26Reference(fixture)&&<div className="property-fields" role="status" aria-label="M26-DT/2CPT(TS) 固定取手込図面参考">
            <strong>2連・停止外観／固定取手を含む全外形支持必要</strong>
            <span>公式図面公称604×547×558mm／図示取手込604×600×558mm参考</span>
            <span>トレーFL190mm・抽出口上121mm／脚φ50ピッチ340×315mm</span>
            <small className="hint">上面載置対象外。別取手姿勢、カップ、コーヒー、接続配管をモデル化していません。保守空間・現行占有・抽出・蒸気・圧力・電気・耐荷重・施工未確認。</small>
            {!cimbaliM26Nominal(fixture)&&<strong className="model-reference-warning">専用原寸条件外。上記は登録参考値です。</strong>}
            {!hasGroundedCimbaliM26Reference(fixture,fixtures)&&<strong className="model-reference-warning">全外形の支持面未確認・FL下端未確認</strong>}
          </div>}
          {isSsc05msdReference(fixture)&&<div className="property-fields" role="status" aria-label="SSC-05MSD 固定部品込図面参考">
            <strong>固定部品込図面参考／閉扉停止・全外形支持必要</strong>
            <span>2020.12公式本体680×560×685mm／固定左60・前65・上30込み740×625×715mm</span>
            <span>庫内375×390×398mm・棚位置5段（68mm）・付属網3枚</span>
            <small className="hint">保守空間 後300/左500mmは別の資料参考値。柔軟ホース除外、現行占有・加熱・蒸気・給排水・耐荷重・施工未確認。上面載置対象外。</small>
            {!ssc05msdNominal(fixture)&&<strong className="model-reference-warning">専用原寸条件外。上記は登録参考値です。</strong>}
            {!hasGroundedSsc05msdReference(fixture,fixtures)&&<strong className="model-reference-warning">全外形の支持面未確認・FL下端未確認</strong>}
          </div>}
          {isVisualOnlySsu1(fixture)&&<div className="property-fields" role="status" aria-label="SS-U1縦画面20度固定POS参照">
            <strong>15.6型縦画面・20°固定・消灯</strong>
            <span>登録外形237×200×657.5mm／ベース150×200mm</span>
            <small className="hint">ベースだけではなく全投影外形237×200mmを覆う同階既知高支持面が必要。載置先対象外。16:9縦画面は外観近似、別角度や付属品なし、読取・印刷・決済・電気・荷重・施工未認証。</small>
            {!ssu1Nominal(fixture)&&<strong className="model-reference-warning">専用原寸条件外。上記は登録参考値です。</strong>}
            {!hasGroundedSsu1Reference(fixture,fixtures)&&<strong className="model-reference-warning">支持面未確認・FL下端未確認</strong>}
          </div>}
          {isVisualOnlyQt30h(fixture)&&<div className="property-fields" role="status" aria-label="QT-30H平置18度固定POS参照">
            <strong>12.1型黒・平置18°固定・消灯</strong>
            <span>登録外形295×265×142mm / 画面4:3は独自参考近似</span>
            <small className="hint">全外形を覆う同階の高さが確認できた支持面が必要です。載置先にはできません。付属品なし、可動角度・決済・電気・耐荷重・施工は未認証。</small>
            {!qt30hNominal(fixture)&&<strong className="model-reference-warning">専用原寸条件外。上記は登録参考値です。</strong>}
            {!hasGroundedQt30hReference(fixture,fixtures)&&<strong className="model-reference-warning">支持面未確認・FL下端未確認</strong>}
          </div>}
          {isVisualOnlyQt300(fixture)&&<div className="property-fields" role="status" aria-label="QT-300最大高固定POS参照">
            <strong>15型白・最大高419mm固定・消灯</strong>
            <span>登録外形359×280×419mm / ベース265×271mm</span>
            <small className="hint">全外形を覆う同階の天板が必要です。載置先対象外。決済・印刷・電気・耐荷重・施工は未認証。</small>
            {!qt300Nominal(fixture)&&<strong className="model-reference-warning">専用原寸条件外。上記は登録参考値です。</strong>}
            {!hasGroundedQt300Reference(fixture,fixtures)&&<strong className="model-reference-warning">支持面未確認・FL下端未確認</strong>}
          </div>}
          {isVisualOnlyMshcRamp(fixture)&&<div className="property-fields" role="status" aria-label="MSHC-30SEスロープ参考外形">
            <strong>図面スロープ設置例（床置・載置支持対象外）</strong>
            {fixture.assetPresetId===VISUAL_ONLY_MSHC_RAMP_PRESET_ID?<><span>登録参考占有外形 1350×1300×2000 mm</span>
              <span>本体D1000＋前側300 mm／上り約25 mm（推定）</span>
              {!mshcRampNominal(fixture)&&<strong className="model-reference-warning">原寸・設置条件の照合外。上記は登録参考値で、編集後の構成・寸法を保証しません。</strong>}
            </>:<small className="hint">対応する型番登録を確認できません。参考寸法は表示しません。</small>}
            <small className="hint">閉扉・消灯、カートなしの独自近似。スロープの標準付属・固定・別売可否、上り実寸、耐荷重・加熱消毒・車輪通過・施工安全は未確認です。</small>
          </div>}
          {isVisualOnlyDoubleBowlSink(fixture)&&<div className="property-fields" role="status" aria-label="二槽シンク支持面の確認">
            <strong>載置支持対象外（外観のみ）</strong>
            {doubleBowlSinkNominal(fixture)&&<span>公称内槽 2槽・各 545×460×250 mm</span>}
            <small className="hint">槽の開口部は平坦な載置面ではありません。排水・配管・接続・荷重・衛生・施工条件は未認証です。</small>
          </div>}
          {sinkReferencePoints&&<div className="property-fields" role="status" aria-label="二槽シンクモデル参考座標">
            <strong>モデル参考座標（mm）</strong>
            {sinkReferencePoints.map(({side,mouth,fitting})=><div key={side} data-sink-side={side} style={{display:'grid',gap:2}}>
              <strong>局所{side<0?'−X':'＋X'}側</strong>
              <span>槽開口中心 X {formatLengthInput(mouth.x,'mm')} / Y {formatLengthInput(mouth.y,'mm')}</span>
              <span>排水金具モデル中心 X {formatLengthInput(fitting.x,'mm')} / Y {formatLengthInput(fitting.y,'mm')}</span>
            </div>)}
            <small className="hint">図面座標（回転反映）。独自近似モデルの固定参考点で、メーカー施工寸法・排水接続位置・交換GLBとの一致を保証しません。</small>
          </div>}
          {isVisualOnlyDigitalAFrame(fixture)&&<div className="property-fields" role="status" aria-label="デジタルサイネージ支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">A型脚・表示面は固定作業天板ではありません。開閉・荷重・転倒・電源条件は未認証です。</small></div>}
          {digitalSignFront&&<div className="property-fields" role="status" aria-label="画面正面の向きと図面距離">
            <strong>画面正面側の投影距離（mm）</strong>
            <span>局所−Y端 ／ 方位 {Number(digitalSignFront.heading.toFixed(3))}°</span>
            <span>外形正面中央 X {formatLengthInput(digitalSignFront.point.x,'mm')} / Y {formatLengthInput(digitalSignFront.point.y,'mm')}</span>
            <span>{digitalSignFront.nearest?digitalSignFront.nearest.relation==='crosses-end'?`端を横切る：${digitalSignFront.nearest.name}`:digitalSignFront.nearest.relation==='touching-end'?`端に接触：${digitalSignFront.nearest.name}`:`端から ${formatLengthInput(digitalSignFront.nearest.gap,'mm')} mm：${digitalSignFront.nearest.name}`:'同幅の正面延長帯に他の床置き什器なし'}</span>
            <small className="hint">図面＋X=0°、＋Y=90°。画面側の回転外形を幅一定で延長した帯内の投影距離。画面実面・視認性・視距離・壁、障害物、実際の通路幅は測定せず、施工・安全条件は未確認。</small>
          </div>}
          {isVisualOnlyShoeMirrorStool(fixture)&&<div className="property-fields" role="status" aria-label="シューズミラースツール支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">座面・両端鏡は機器用固定作業天板ではありません。座面荷重・鏡安全性は未認証です。</small></div>}
          {shoeMirrorEnds&&<div className="property-fields" role="status" aria-label="両端ミラーの向きと図面距離">
            <strong>両端ミラー側の投影距離（mm）</strong>
            {shoeMirrorEnds.map(end=><div key={end.sign} data-mirror-end={end.sign} style={{display:'grid',gap:2}}>
              <span>局所{end.sign<0?'−X':'＋X'}端 ／ 方位 {Number(end.heading.toFixed(3))}°</span>
              <span>端中央 X {formatLengthInput(end.point.x,'mm')} / Y {formatLengthInput(end.point.y,'mm')}</span>
              <span>{end.nearest?end.nearest.relation==='crosses-end'?`端を横切る：${end.nearest.name}`:end.nearest.relation==='touching-end'?`端に接触：${end.nearest.name}`:`端から ${formatLengthInput(end.nearest.gap,'mm')} mm：${end.nearest.name}`:'同幅の延長帯に他の床置き什器なし'}</span>
            </div>)}
            <small className="hint">図面＋X=0°、＋Y=90°。入力回転外形の各端から幅方向を延長した矩形帯内の投影距離。壁・障害物・鏡の視認性・実際の通路幅は測定せず、施工・安全条件は未確認。</small>
          </div>}
          {isVisualOnlyFittingRoom(fixture)&&<div className="property-fields" role="status" aria-label="試着室支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">開放上部・壁・カーテンレールは固定作業天板ではありません。カーテン・施工・避難条件は未認証です。</small></div>}
          {isVisualOnlyGarmentRack(fixture)&&<div className="property-fields" role="status" aria-label="ハンガーラック支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">ハンガーバーとH脚は固定作業天板ではありません。荷重・転倒・伸縮条件は未認証です。</small></div>}
          {isVisualOnlyFoldedBasket(fixture)&&<div className="property-fields" role="status" aria-label="買物かご支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">かごの口・側壁・折畳み取手は固定作業天板ではありません。積載、カート適合・衛生・使用条件は未認証です。</small></div>}
          {isVisualOnlyShoppingCart(fixture)&&<div className="property-fields" role="status" aria-label="ショッピングカート支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">空の買物カゴ受け・フレームを機器用固定天板とは扱いません。荷重・移動・使用安全性は未認証です。</small></div>}
          {isVisualOnlyThreeSeatBench(fixture)&&<div className="property-fields" role="status" aria-label="三人掛けベンチ支持面の確認"><strong>載置支持対象外（着座用・外観のみ）</strong><small className="hint">座板・背板は固定作業天板ではありません。着座荷重・使用・設置安全性は未認証です。</small></div>}
          {isVisualOnlySupportChair(fixture)&&<div className="property-fields" role="status" aria-label="立ち作業サポートチェア支持面の確認"><strong>載置支持対象外（人体支持用・外観のみ）</strong><small className="hint">座面を機器用作業天板とは扱いません。着座荷重・高さ調整・使用安全性は未認証です。</small></div>}
          {isVisualOnlyBakeryCart(fixture)&&<div className="property-fields" role="status" aria-label="ベーカリーラックカート支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">空の棚受け・上部フレームを作業天板とは扱いません。載荷・移動・衛生条件は未認証です。</small></div>}
          {isVisualOnlySign(fixture)&&<div className="property-fields" role="status" aria-label="サインスタンド支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">掲示板・ポール・台座は固定天板ではありません。掲示内容・転倒・荷重・配置安全性は未認証です。</small></div>}
          {isVisualOnlyGuidePole(fixture)&&<div className="property-fields" role="status" aria-label="ガイドポール支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">ベルト収納時のポール頭部は固定作業天板ではありません。展開・転倒・荷重・設置条件は未認証です。</small></div>}
          {isVisualOnlyUmbrellaStand(fixture)&&<div className="property-fields" role="status" aria-label="傘立て支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">開口部と傘保持格子は固定天板ではありません。使用・排水・安全条件は未認証です。</small></div>}
          {isVisualOnlyXCart(fixture)&&<div className="property-fields" role="status" aria-label="Xフレームカート支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">開いた袋保持枠は固定天板ではありません。積載・車輪・衛生条件は未認証です。</small></div>}
          {isVisualOnlyDishDispenser(fixture)&&<div className="property-fields" role="status" aria-label="食器ディスペンサー支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">昇降トレーを固定作業天板と扱いません。耐荷重・昇降・衛生条件は未認証です。</small></div>}
          {isVisualOnlyKnifeCabinet(fixture)&&<div className="property-fields" role="status" aria-label="包丁まな板収納庫支持面の確認"><strong>載置支持対象外（外観のみ）</strong><small className="hint">収納庫の上面を作業天板とは扱いません。衛生・使用・耐荷重条件は未認証です。</small></div>}
          {isVisualOnlyTeaDispenser(fixture)&&<div className="property-fields" role="status" aria-label="給茶機支持面の確認">
            <strong>卓上設置機器・自身は載置先対象外</strong>
            <span>最低高840 mmの外形参考</span>
            <small className="hint">機器の上面を他機器の作業天板とは扱いません。給排水・衛生・設置条件は未認証です。</small>
          </div>}
          {isVisualOnlyWastebin(fixture)&&<div className="property-fields" role="status" aria-label="ごみ箱支持面の確認">
            <strong>載置支持対象外（外観のみ）</strong>
            <span>双方向投入口を含む全外形 500×500×990 mm</span>
            <small className="hint">投入口・傾斜ふたは作業天板として扱いません。衛生・使用条件は未認証です。</small>
          </div>}
          {isVisualOnlyHandwashStand(fixture)&&<div className="property-fields" role="status" aria-label="手洗台支持面の確認">
            <strong>載置支持対象外（外観のみ）</strong>
            <span>ボウル上端 H850 mm / 背板込み全高 H1250 mm</span>
            <small className="hint">槽・背板を含む外形を作業天板とは扱いません。荷重・給排水・衛生・施工条件は未認証です。</small>
          </div>}
          {isVisualOnlyRiceCart(fixture)&&<div className="property-fields" role="status" aria-label="台車支持面の確認">
            <strong>載置支持対象外（外観のみ）</strong>
            <span>メーカー公称：荷台面 H100 mm / 取手込み全高 H150 mm</span>
            <small className="hint">取手を除く有効載置範囲を未定義のため、全高150mmを支持高さとして使いません。荷重・移動・施工条件も未認証です。</small>
          </div>}
          <FixtureAuthoredEnvelopeReadout key={`authored-envelope-${fixture.id}`} envelope={authoredEnvelope} nominalReference={isMgtxNominalReference(fixture)}/>
          {isMehxClosedReference(fixture)&&<details key={`mehx-reference-${fixture.id}`} className="model-reference-details mehx-mobile-only" aria-label="MEHXメーカー参考と未認証範囲" onKeyDown={event=>{
            // Local native disclosure: do not trigger window-level editor shortcuts.
            event.stopPropagation();
            if(event.key==='Escape'&&event.currentTarget.open){event.preventDefault();event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}
          }}>
            <summary data-role="mehx-mobile-details-toggle">メーカー参考・未認証範囲の詳細</summary>
            <div className="model-reference-detail-body"><span>{MEHX_FULL_REFERENCE_DETAIL}</span></div>
          </details>}
          {onCheckFloorFixtureDuplicate&&commitFloorFixtureDuplicate&&fixturePlacementMode(fixture)==='floor'&&(
            <details key={'selected-precision-duplicate-'+fixture.id} className="model-reference-details selected-fixture-precision-duplicate" data-role="selected-fixture-precision-duplicate" onKeyDown={event=>{
              if(event.target===event.currentTarget.querySelector('summary')&&(event.key==='Enter'||event.key===' '||event.code==='Space'))event.stopPropagation();
              if(event.target===event.currentTarget.querySelector('summary')&&event.key==='Escape'&&event.currentTarget.open){event.preventDefault();event.stopPropagation();event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus({preventScroll:true});}
            }}>
              <summary>精密複製</summary>
            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||!canPreciselyNudgeFixture(fixture,fixtures)}>
              <label className="field"><span>精密複製方向</span><select aria-label="床置き精密複製方向" value={floorDuplicateSide} onChange={event=>setFloorDuplicateSide(event.target.value as FloorPeerGapSide)}>
                <option value="x-before">左側（−X）</option><option value="x-after">右側（＋X）</option><option value="y-before">上側（−Y）</option><option value="y-after">下側（＋Y）</option>
              </select></label>
              <label className="field"><span>精密複製追加数</span><select aria-label="床置き精密複製数" value={floorDuplicateCount} onChange={event=>setFloorDuplicateCount(Number(event.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>追加 {n} 件</option>)}</select></label>
              <label className="field"><span>複製の投影端間隔（mm）</span><input type="text" inputMode="decimal" aria-label="床置き精密複製間隔" value={floorDuplicateGapText} onChange={event=>setFloorDuplicateGapDraft({id:fixture.id,text:event.target.value})}/></label>
              <small role="status" aria-label="床置き精密複製確認">{floorDuplicateGapMm===null?'0～3000mm・小数1桁まで入力':floorDuplicatePreview?.ok?(floorDuplicateCount===1?`指定投影間隔 ${floorDuplicateGapMm} mm に複製可能`:`全${floorDuplicateCount}件を等間隔 ${floorDuplicateGapMm} mm で複製可能`):floorDuplicatePreview?`複製不可：${floorDuplicatePreview.failedIndex?`追加${floorDuplicatePreview.failedIndex}件目・`:''}${{invalid:'対象/形状未確認',outside:'建物外形・空洞',fixture:'他の床置き什器',wall:'壁外形',obstacle:'障害物',core:'階段・EV等'}[floorDuplicatePreview.reason]}${floorDuplicatePreview.blocker?' '+floorDuplicatePreview.blocker:''}`:'未確認'}</small>
              {floorDuplicatePreview&&floorDuplicateGapMm!==null&&canPreciselyNudgeFixture(fixture,fixtures)&&!readOnly&&selectedCount<=1&&<FloorDuplicateThumbnail source={fixture} side={floorDuplicateSide} gap={floorDuplicateGapMm} count={floorDuplicateCount} result={floorDuplicatePreview}/>}
              <button type="button" className="secondary" disabled={floorDuplicateGapMm===null} onClick={()=>floorDuplicateGapMm!==null&&onFloorFixtureDuplicate(fixture.id,floorDuplicateSide,floorDuplicateGapMm,floorDuplicateCount)}>{`指定投影間隔で${floorDuplicateCount}件複製`}</button>
              {(isMgtxNominalReference(fixture))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">同じ型・実寸3Dを参照する新規什器を等間隔で追加。1件でも重なる場合は全件追加しません。指定方向・間隔だけを使い、他軸・角度・寸法維持。支持関係がある什器は対象外。自動探索・余裕緩和なし、実使用クリアランス・施工条件は未確認です。</small>
            </fieldset>
            </details>
          )}
          {commitRepeatFurniture && ['chair','table2','table4'].includes(fixture.kind) && fixturePlacementMode(fixture) === 'floor' && !fixture.supportFixtureId && fixture.phase !== 'demolish' && (
            <div className="property-fields">
              <label className="field">
                <span>追加複製数</span>
                <select aria-label="追加複製数" value={repeatCount} disabled={readOnly || fixture.locked || selectedCount > 1} onChange={event => setRepeatCount(Number(event.target.value))}>
                  {[2,3,4].map(count => <option key={count} value={count}>追加{count}件（元は含まない）</option>)}
                </select>
              </label>
              <button type="button" className="secondary" disabled={readOnly || fixture.locked || selectedCount > 1} onClick={() => onRepeatFurniture(repeatCount)}>
                まとめて複製（+{repeatCount}件）
              </button>
              <small className="hint">同じ型・3Dモデルを再利用。全件配置できるときだけ追加し、1回で取り消せます。</small>
            </div>
          )}
          {selectedSupportFixture ? (
            <>
              <div className="surface-status">
                <span className="surface-status-mark" />
                <span>{selectedSupportFixture.name}の上</span>
              </div>
              {onSelectSupportFixture && (
                <button
                  type="button"
                  className="secondary"
                  title="重なっている支持什器へ選択だけを移動します。設計データは変更しません。"
                  aria-label={`支持什器を選択: ${selectedSupportFixture.name}`}
                  disabled={readOnly || selectedCount > 1}
                  onClick={() => onSelectSupportFixture(fixture.id, selectedSupportFixture.id)}
                >
                  支持什器を選択
                </button>
              )}
              {commitChangeFixtureSupport && (
                <button type="button" className="secondary" aria-label="台上を再配置"
                  title="現在の支持什器内の重ならない空き位置を探します。"
                  disabled={readOnly || fixture.locked || selectedCount > 1}
                  onClick={() => onChangeFixtureSupport(fixture.id,selectedSupportFixture.id)}>
                  台上を再配置
                </button>
              )}
            </>
          ) : fixture.supportFixtureId ? (
            <p className="hint" role="status">支持什器を確認できません。設置先を見直してください。</p>
          ) : null}
          {selectedCount===1&&supportMeasurement&&(
            <div className="property-fields" role="status" aria-label="卓上支持寸法の確認">
              <strong>{supportMeasurement.status==='missing'?'支持面未設定・仮配置':supportMeasurement.status==='invalid'?'支持関係未確認':'支持関係あり（幾何）'}</strong>
              {supportMeasurement.bottomElevation!==null&&<span>機器FL下端 {formatLengthInput(supportMeasurement.bottomElevation,'mm')} mm</span>}
              {supportMeasurement.margins&&<>
                <span>外形包含：{supportMeasurement.containment==='overhang'?'はみ出しあり':supportMeasurement.containment==='touching'?'端面接触':'完全包含'}</span>
                <span>最小天板端余白 {formatLengthInput(supportMeasurement.margins.minimum,'mm')} mm</span>
                <div className="field-grid">
                  {([['左','left'],['右','right'],['前','front'],['後','back']] as const).map(([label,key])=><span key={key}>{label} {formatLengthInput(supportMeasurement.margins![key],'mm')} mm</span>)}
                </div>
              </>}
              <small className="hint">支持什器の回転後の前後左右を基準に矩形外形を測定。負値ははみ出しです。設計上の載置関係のみで、天板実形状・耐荷重・放熱・施工条件は確認しません。測定で設計は変わりません。</small>
            </div>
          )}
          {isSurfacePlaceable(fixture) && (
            <label className="field">
              <span>設置先</span>
              <select
                aria-label="設置先"
                value={fixture.supportFixtureId ?? ''}
                disabled={!commitChangeFixtureSupport || readOnly || fixture.locked || selectedCount > 1}
                onChange={(event)=>onChangeFixtureSupport(fixture.id,event.target.value||null)}
              >
                <option value="">支持面未設定（仮配置）</option>
                {fixture.supportFixtureId && !supportOptions.some(item=>item.id===fixture.supportFixtureId) &&
                  <option value={fixture.supportFixtureId} disabled>元の支持面（無効）</option>}
                {supportOptions.map((support) => (
                  <option key={support.id} value={support.id}>{supportOptionLabel(support,supportOptions)}</option>
                ))}
              </select>
              <small className="hint">支持面内の非重複位置を探します。設備クリアランスや耐荷重の確認ではありません。</small>
            </label>
          )}
          {selectedCount===1&&siblingSpacing&&(
            <div className="property-fields" aria-label="同面の卓上機器間測定">
              <span>同じ支持面の確認済み機器 {siblingSpacing.siblings.length} 件 / 未確認 {siblingSpacing.unverifiedCount} 件</span>
              {siblingSpacing.siblings.length>0&&<>
                <label className="field"><span>測定する同面機器</span>
                  <select aria-label="測定する同面機器" value={chosenSibling?.fixture.id??''} onChange={event=>setMeasureSiblingId(event.target.value)}>
                    <option value="">最寄りを自動表示</option>
                    {siblingSpacing.siblings.map(item=><option key={item.fixture.id} value={item.fixture.id}>{item.fixture.name}（X{mm(item.fixture.x+item.fixture.width/2)} / Y{mm(item.fixture.y+item.fixture.depth/2)}mm / {item.fixture.id.slice(-6)}）</option>)}
                  </select>
                </label>
                {measuredSibling&&<div className="field-grid" role="status" aria-label="同面機器間測定結果">
                  <span>{chosenSibling?'測定対象':'最寄り機器'}</span><strong>{measuredSibling.fixture.name}（{measuredSibling.fixture.id.slice(-6)}）</strong>
                  <span>外形最短距離</span><strong>{measuredSibling.gap>0&&measuredSibling.gap<.0001?'< 0.1':formatLengthInput(measuredSibling.gap,'mm')} mm</strong>
                  <span>外形関係</span><strong>{measuredSibling.relation==='overlapping'?'重なり':measuredSibling.relation==='touching'?'接触':'離隔あり'}</strong>
                </div>}
              </>}
              {siblingSpacing.siblings.length===0&&<span role="status">測定可能な同面の他機器はありません。</span>}
              {siblingSpacing.unverifiedCount>0&&<small className="hint">支持が確認できない機器は測定対象外です。空きスペースの保証ではありません。</small>}
              <small className="hint">同一の支持IDとFLで、回転後矩形外形の最短距離だけを測定します。放熱・操作・作業・施工安全性は確認せず、設計データを変更しません。</small>
            </div>
          )}
          {commitSurfaceFixtureLocalNudge&&selectedSupportFixture&&supportMeasurement?.status==='grounded'&&(
            <fieldset className="property-fields" disabled={readOnly||fixture.locked||selectedCount>1||fixtures.some(child=>child.supportFixtureId===fixture.id)}>
              <label className="field"><span>台上の微調整間隔</span>
                <select aria-label="台上微調整間隔" value={surfaceNudgeStep} onChange={event=>setSurfaceNudgeStep(Number(event.target.value))}>
                  <option value={1}>1 mm</option><option value={10}>10 mm</option><option value={100}>100 mm</option>
                </select>
              </label>
              <div className="field-grid">
                {([['左','x',-1],['右','x',1],['前','y',-1],['後','y',1]] as const).map(([label,axis,sign])=>{
                  const possible=Boolean(planSurfaceFixtureLocalNudge(fixture,fixtures,axis,sign*surfaceNudgeStep));
                  return <button type="button" className="secondary" key={label} aria-label={`台上${label}へ${surfaceNudgeStep}mm移動`}
                    title={possible?'指定位置に外形配置可能':'指定位置は外形配置不可'} onClick={()=>onSurfaceFixtureLocalNudge(fixture.id,axis,sign*surfaceNudgeStep)}>{label} {surfaceNudgeStep} mm · {possible?'可':'不可'}</button>;
                })}
              </div>
              <small className="hint">天板の回転後の前後左右を基準に指定距離だけ移動。支持・機器角度・寸法・FL保持。外形はみ出しや他機器と重なる場合は移動せず、通気・施工条件は未確認です。</small>
            </fieldset>
          )}
          {commitSurfaceFixtureEdgeAlign&&selectedSupportFixture&&supportMeasurement?.status==='grounded'&&(
            <fieldset className="property-fields" disabled={readOnly||fixture.locked||selectedCount>1||fixtures.some(child=>child.supportFixtureId===fixture.id)}>
              <label className="field"><span>支持面上の整列方法</span>
                <select aria-label="支持面上の整列方法" value={surfaceAlignMode} onChange={event=>setSurfaceAlignMode(event.target.value as SurfaceAlignMode)}>
                  <option value="center">中央（前後左右）</option><option value="left">左端</option><option value="right">右端</option><option value="front">前端</option><option value="back">後端</option>
                </select>
              </label>
              <label className="field"><span>指定端の余白</span>
                <select aria-label="天板端余白設定" disabled={surfaceAlignMode==='center'} value={surfaceAlignGap} onChange={event=>setSurfaceAlignGap(Number(event.target.value))}>
                  {SURFACE_ALIGN_GAPS_MM.map(gap=><option key={gap} value={gap}>{gap} mm</option>)}
                </select>
              </label>
              <button type="button" className="secondary" onClick={()=>onSurfaceFixtureEdgeAlign(fixture.id,surfaceAlignMode,surfaceAlignGap)}>支持面上で整列</button>
              <small className="hint">同じ天板の回転基準で移動し、機器回転・寸法・FL・支持関係を保持。端整列は他軸不変。外形はみ出し・同じ天板上の重なりは拒否します。荷重・放熱・施工条件は未確認です。</small>
            </fieldset>
          )}
          {commitSurfaceFixtureSideDuplicate&&selectedSupportFixture&&supportMeasurement?.status==='grounded'&&(
            <fieldset className="property-fields" disabled={readOnly||fixture.locked||selectedCount>1||fixtures.some(child=>child.supportFixtureId===fixture.id)}>
              <label className="field"><span>同じ天板へ複製する方向</span>
                <select aria-label="同面複製方向" value={surfaceDuplicateSide} onChange={event=>setSurfaceDuplicateSide(event.target.value as SurfaceDuplicateSide)}>
                  <option value="right">右</option><option value="left">左</option><option value="front">前</option><option value="back">後</option>
                </select>
              </label>
              <label className="field"><span>支持面軸の間隔</span>
                <select aria-label="同面複製間隔" value={surfaceDuplicateGap} onChange={event=>setSurfaceDuplicateGap(Number(event.target.value))}>
                  {SURFACE_ALIGN_GAPS_MM.map(gap=><option key={gap} value={gap}>{gap} mm</option>)}
                </select>
              </label>
              <button type="button" className="secondary" onClick={()=>onSurfaceFixtureSideDuplicate(fixture.id,surfaceDuplicateSide,surfaceDuplicateGap)}>同じ天板へ1台複製</button>
              <small className="hint">指定方向だけに投影外形間隔を取り同じ型・3Dモデルを再利用。回転・寸法・支持・FLは保持。収まらない場合や他機器と重なる場合は追加しません。放熱・作業・施工条件は未確認です。</small>
            </fieldset>
          )}
          {commitSurfaceFixtureCenterTransfer&&selectedSupportFixture&&supportMeasurement?.status==='grounded'&&surfaceTransferTargets.length>0&&(
            <fieldset className="property-fields" disabled={readOnly||fixture.locked||selectedCount>1||fixtures.some(child=>child.supportFixtureId===fixture.id)}>
              <label className="field"><span>別の支持面へ移動</span>
                <select aria-label="中央移動先支持什器" value={surfaceTransferTarget?.id??''} onChange={event=>setSurfaceTransferTargetId(event.target.value)}>
                  <option value="">移動先を選択</option>
                  {surfaceTransferTargets.map(item=><option key={item.id} value={item.id}>{supportOptionLabel(item,surfaceTransferTargets)}</option>)}
                </select>
              </label>
              {surfaceTransferTarget&&<small role="status" aria-label="中央移動先確認">{surfaceTransferCandidate&&surfaceTransferMeasurement?.bottomElevation!=null?`中央外形配置可能 / 移動後FL下端 ${formatLengthInput(surfaceTransferMeasurement.bottomElevation,'mm')} mm`:'指定した中央では配置不可'}</small>}
              <button type="button" className="secondary" disabled={!surfaceTransferTarget} onClick={()=>surfaceTransferTarget&&onSurfaceFixtureCenterTransfer(fixture.id,surfaceTransferTarget.id)}>別支持面の中央へ移動</button>
              <small className="hint">指定天板の中心だけを使い、他位置の探索や回転は行いません。寸法・型・3Dモデルは保持、FLは移動先の天板高さになります。天板外形、同面重なりのみ確認し、施工・荷重条件は未認証です。</small>
            </fieldset>
          )}
          {selectedSupportFixture&&supportMeasurement?.status==='grounded'&&(
            <fieldset className="property-fields" disabled={readOnly||fixture.locked||selectedCount>1||fixtures.some(child=>child.supportFixtureId===fixture.id)}>
              <label className="field"><span>台上で中心回転</span>
                <select aria-label="台上指定回転角" value={pendingSurfaceRotationAngle} onChange={event=>setSurfaceRotationAngle(Number(event.target.value))}>
                  {!SURFACE_ROTATION_ANGLES.includes(fixture.rotation)&&<option value={fixture.rotation}>{fixture.rotation}°（現在値保持）</option>}
                  {SURFACE_ROTATION_ANGLES.map(angle=><option key={angle} value={angle}>{angle}°</option>)}
                </select>
              </label>
              <small role="status" aria-label="台上回転確認">{!SURFACE_ROTATION_ANGLES.includes(pendingSurfaceRotationAngle)&&pendingSurfaceRotationAngle===fixture.rotation?'現在の任意角度を保持（クイック操作は30°刻み）':surfaceRotationCandidate?'指定角で外形配置可能':'指定角では配置不可'}</small>
              <button type="button" className="secondary" disabled={!SURFACE_ROTATION_ANGLES.includes(pendingSurfaceRotationAngle)} onClick={()=>onUpdateFixture(fixture.id,{rotation:pendingSurfaceRotationAngle})}>同じ位置で回転</button>
              <small className="hint">現在の中心・天板・FLを維持し、指定角（30°刻み）で回転します。天板外形と同面他機器の重なりを確認し、合わない場合は移動も回転もしません。施工・操作条件は未認証です。</small>
            </fieldset>
          )}
          {commitApplyPreciseSurfaceHeading&&selectedSupportFixture&&supportMeasurement?.status==='grounded'&&(
            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||fixture.locked||fixture.phase==='demolish'||fixtures.some(child=>child.supportFixtureId===fixture.id)}>
              <label className="field"><span>台上任意角度（中心固定）</span>
                <input type="text" inputMode="decimal" aria-label="台上任意回転角" aria-invalid={preciseSurfaceHeading===null} value={preciseSurfaceHeadingText} onChange={event=>setPreciseSurfaceHeadingDraft({id:fixture.id,text:event.target.value})}/>
              </label>
              <small role="status" aria-label="台上任意回転確認">{preciseSurfaceHeading===null?'0～360°・小数3桁まで入力':preciseSurfaceCandidate?(preciseSurfaceCandidate.rotation===fixture.rotation?'現在の角度を保持':'指定角で同じ支持面に外形配置可能'):'配置不可：支持面の外形・同面他機器・支持関係を確認'}</small>
              <button type="button" className="secondary" disabled={!preciseSurfaceCandidate||preciseSurfaceCandidate.rotation===fixture.rotation} onClick={()=>{if(preciseSurfaceHeading!==null){onApplyPreciseSurfaceHeading(fixture.id,preciseSurfaceHeading);setPreciseSurfaceHeadingDraft(null);}}}>任意角度へ台上中心固定回転</button>
              <button type="button" className="secondary" onClick={()=>setPreciseSurfaceHeadingDraft(null)}>台上任意角入力を現在値へ戻す</button>
              <small className="hint">0～360°（360°は0°）・小数3桁まで。入力のみでは設計変更なし。中心・寸法・支持ID・FLを保ち、最終の回転外形と同じ支持面の他機器を確認します。回転途中の掃引・荷重・施工条件は未確認です。</small>
            </fieldset>
          )}
          {selectedCount===1&&(measurementReferences.length>0||measurementWalls.length>0)&&(
            <InspectorDiagramMeasurementDisclosure key={'diagram-measurement-'+fixture.id}
              fixtureCount={measurementReferences.length} wallCount={measurementWalls.length}
              pairTarget={measurementReference?{id:measurementReference.id,name:measurementReference.name}:null} pairResult={measurement}
              wallTarget={measurementWall?{id:measurementWall.id,name:measurementWall.name}:null} wallResult={wallMeasurement}
              nominalReference={isMgtxNominalReference(fixture)||Boolean(measurementReference&&isMgtxNominalReference(measurementReference))}>
          {selectedCount===1&&measurementReferences.length>0&&(
            <div className="property-fields" aria-label="什器間の図面測定">
              <label className="field"><span>測定対象什器</span>
                <select aria-label="測定対象什器" value={measurementReference?.id??''} onChange={event=>setMeasureFixtureId(event.target.value)}>
                  <option value="">測定対象を選択</option>
                  {measurementReferences.map(reference=><option key={reference.id} value={reference.id}>{reference.name}（中心 X{mm(reference.x+reference.width/2)} / Y{mm(reference.y+reference.depth/2)}mm / {reference.id.slice(-6)}）</option>)}
                </select>
              </label>
              {measurement&&<div className="field-grid" role="status" aria-label="什器間測定結果">
                <span>外形最短距離</span><strong>{measurement.gap>0&&measurement.gap<.0001?'< 0.1':formatLengthInput(measurement.gap,'mm')} mm</strong>
                <span>外形関係</span><strong>{measurement.relation==='overlapping'?'重なり':measurement.relation==='touching'?'接触':'離隔あり'}</strong>
                <span>中心間距離</span><strong>{formatLengthInput(measurement.centerDistance,'mm')} mm</strong>
                <span>中心差（対象−選択）</span><strong>X {formatLengthInput(measurement.centerDx,'mm')} / Y {formatLengthInput(measurement.centerDy,'mm')} mm</strong>
              </div>}
              {measurement&&measurementReference&&<FixturePairMeasurementThumbnail source={fixture} target={measurementReference}/>}
              {(isMgtxNominalReference(fixture)||Boolean(measurementReference&&isMgtxNominalReference(measurementReference)))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">回転後の矩形外形を図面上で測定（同階床置きのみ）。設計値のみで、他の障害物・通行・施工安全性は確認しません。設計データは変更されません。</small>
            </div>
          )}
          {selectedCount===1&&measurementWalls.length>0&&(
            <div className="property-fields" aria-label="什器と壁の図面測定">
              <label className="field"><span>測定対象壁</span>
                <select aria-label="測定対象壁" value={measurementWall?.id??''} onChange={event=>setMeasureWallId(event.target.value)}>
                  <option value="">測定壁を選択</option>
                  {measurementWalls.map(wall=><option key={wall.id} value={wall.id}>{wall.name}（始点 X{mm(wall.start.x)} / Y{mm(wall.start.y)}mm / {wall.id.slice(-6)}）</option>)}
                </select>
              </label>
              {wallMeasurement&&<div className="field-grid" role="status" aria-label="壁什器測定結果">
                <span>壁外形までの最短距離</span><strong>{wallMeasurement.gap>0&&wallMeasurement.gap<.0001?'< 0.1':formatLengthInput(wallMeasurement.gap,'mm')} mm</strong>
                <span>外形関係</span><strong>{wallMeasurement.relation==='overlapping'?'重なり':wallMeasurement.relation==='touching'?'接触':'離隔あり'}</strong>
                <span>壁の長さ / 厚さ</span><strong>{formatLengthInput(wallMeasurement.wallLength,'mm')} / {formatLengthInput(wallMeasurement.wallThickness,'mm')} mm</strong>
              </div>}
              {(isMgtxNominalReference(fixture))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">同階の床置き什器とFLから立つ基準壁を回転後の矩形外形・有限長で測定。壁端も含む図面値です。壁継手・開口・通行や施工安全性は確認せず、設計データを変更しません。</small>
            </div>
          )}
            </InspectorDiagramMeasurementDisclosure>
          )}
          <fieldset className="property-fields" disabled={readOnly || fixture.locked} aria-disabled={readOnly || fixture.locked}>
          <label className="field">
            <span>概算単価</span>
            {(()=>{const reference=fixtureUnitCostReference(fixture,fixtureTypes);return <FixtureUnitCostInput key={fixture.id} value={fixture.unitCostYen} effectivePrice={reference.price} source={reference.source}
              disabled={readOnly||fixture.locked} onCommit={value=>onUpdateFixture(fixture.id,{unitCostYen:value})}/>;})()}
          </label>
          {onCheckFloorCenter&&commitApplyFloorCenter&&floorCenter&&fixturePlacementMode(fixture)==='floor'&&(
            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||(!assemblyChildCount&&!canPreciselyNudgeFixture(fixture,fixtures))||fixture.locked}>
              <label className="field"><span>移動先基準</span><select aria-label="床置き移動先基準" value={targetAnchor} disabled={Boolean(assemblyChildCount)||!authoredEnvelope} onChange={event=>{setFloorTargetAnchor(event.target.value as FloorCoordinateTarget);setFloorCenterDraft(null);}}>
                <option value="center">中心</option><option value="projected-min">投影外形 左上（最小X/Y）</option><option value="projected-max">投影外形 右下（最大X/Y）</option>
              </select></label>
              <label className="field"><span>{targetAnchor==='center'?'移動先中心X':targetAnchor==='projected-min'?'移動先投影最小X':'移動先投影最大X'}（{fixtureInputUnit}）</span><LengthInput value={floorCenter.x} unit={fixtureInputUnit} onCommit={x=>setFloorCenterDraft({...floorCenter,x})}/></label>
              <label className="field"><span>{targetAnchor==='center'?'移動先中心Y':targetAnchor==='projected-min'?'移動先投影最小Y':'移動先投影最大Y'}（{fixtureInputUnit}）</span><LengthInput value={floorCenter.y} unit={fixtureInputUnit} onCommit={y=>setFloorCenterDraft({...floorCenter,y})}/></label>
              {floorCenterPreview&&<small role="status" aria-label="床置き移動先確認">{floorCenterPreview.ok?(assemblyChildCount?`支持台と機器${assemblyChildCount}件を一括移動可能`:targetAnchor==='center'?isMgtxNominalReference(fixture)?'指定中心に公称参考配置可能':'指定中心に外形配置可能':isMgtxNominalReference(fixture)?'指定公称投影端に参考配置可能':'指定投影外形端に配置可能'):`配置不可：${{invalid:'対象/形状未確認',outside:'建物外形・空洞',fixture:'他の床置き什器',wall:'壁外形',obstacle:'障害物',core:'階段・EV等'}[floorCenterPreview.reason]}${floorCenterPreview.blocker?' '+floorCenterPreview.blocker:''}`}</small>}
              <button type="button" className="secondary" onClick={()=>onApplyFloorCenter(fixture.id,floorCenter.x,floorCenter.y,targetAnchor)}>{assemblyChildCount?`支持台と機器${assemblyChildCount}件を一括移動`:targetAnchor==='center'?'指定中心へ移動':'指定投影外形端へ移動'}</button>
              <button type="button" className="secondary" onClick={()=>setFloorCenterDraft(null)}>入力を現在位置へ戻す</button>
              {(isMgtxNominalReference(fixture))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">支持機器がある場合は同一支持面の直接の機器も一括移動します。重ね載置・ロック・不正支持は対象外です。単体では中心または回転後の図面投影外形の最小/最大X/Yを指定できます。投影外形端は実際の頂点とは限りません。指定位置の平面外形だけを事前確認し、障害物と重なる場合は移動しません。入力だけでは設計を変更せず、回転・寸法を維持します。通行幅、開口の操作、施工安全性は未確認です。</small>
            </fieldset>
          )}
          {onCheckFloorHeading&&commitApplyFloorHeading&&fixturePlacementMode(fixture)==='floor'&&(
            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||(!assemblyChildCount&&!canPreciselyNudgeFixture(fixture,fixtures))||fixture.locked}>
              <label className="field"><span>床置き中心固定回転</span>
                <select aria-label="床置き指定回転角" value={floorHeading} onChange={event=>setFloorHeadingDraft({id:fixture.id,rotation:Number(event.target.value)})}>
                  {!SURFACE_ROTATION_ANGLES.includes(fixture.rotation)&&<option value={fixture.rotation}>{fixture.rotation}°（現在値保持）</option>}
                  {SURFACE_ROTATION_ANGLES.map(angle=><option key={angle} value={angle}>{angle}°</option>)}
                </select>
              </label>
              {floorHeadingPreview&&<small role="status" aria-label="床置き回転確認">{!SURFACE_ROTATION_ANGLES.includes(floorHeading)&&floorHeading===fixture.rotation?'現在の任意角度を保持（操作は30°刻み）':floorHeadingPreview.ok?(assemblyChildCount?`支持台と機器${assemblyChildCount}件を一括回転可能`:isMgtxNominalReference(fixture)?'指定角に公称参考配置可能':'指定角に外形配置可能'):`配置不可：${{invalid:'対象/形状未確認',outside:'建物外形・空洞',fixture:'他の床置き什器',wall:'壁外形',obstacle:'障害物',core:'階段・EV等'}[floorHeadingPreview.reason]}${floorHeadingPreview.blocker?' '+floorHeadingPreview.blocker:''}`}</small>}
              <button type="button" className="secondary" disabled={!SURFACE_ROTATION_ANGLES.includes(floorHeading)} onClick={()=>onApplyFloorHeading(fixture.id,floorHeading)}>{assemblyChildCount?`支持台と機器${assemblyChildCount}件を一括回転`:'中心固定で指定角へ回転'}</button>
              {(isMgtxNominalReference(fixture))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">指定角（30°刻み）で現在中心を固定し、回転後の外形と障害物の重なりを確認します。直接支持機器も一括で回転し、支持面上の相対配置を保持します。ロック・多段支持は対象外。回転途中の掃引・通路幅・開口操作・施工条件は未確認です。</small>
            </fieldset>
          )}
          {onCheckFloorHeading&&commitApplyFloorHeading&&fixturePlacementMode(fixture)==='floor'&&(
            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||(!assemblyChildCount&&!canPreciselyNudgeFixture(fixture,fixtures))||fixture.locked}>
              <label className="field"><span>{assemblyChildCount?'任意角度（支持台・機器一括）':'任意角度（単体・中心固定）'}</span>
                <input type="text" inputMode="decimal" aria-label="床置き任意回転角" value={preciseHeadingText} onChange={event=>setPreciseHeadingDraft({id:fixture.id,text:event.target.value})}/>
              </label>
              <small role="status" aria-label="床置き任意回転確認">{preciseHeading===null?'0～360°・小数3桁まで入力':preciseHeadingPreview?.ok?(assemblyChildCount?`支持台と機器${assemblyChildCount}件を一括回転可能`:isMgtxNominalReference(fixture)?'指定角に公称参考配置可能':'指定角に外形配置可能'):`配置不可：${preciseHeadingPreview?({invalid:'対象/形状未確認',outside:'建物外形・空洞',fixture:'他の床置き什器',wall:'壁外形',obstacle:'障害物',core:'階段・EV等'}[preciseHeadingPreview.reason]+(preciseHeadingPreview.blocker?' '+preciseHeadingPreview.blocker:'')):'未確認'}`}</small>
              <button type="button" className="secondary" disabled={preciseHeading===null} onClick={()=>preciseHeading!==null&&onApplyFloorHeading(fixture.id,preciseHeading,true)}>{assemblyChildCount?`任意角度へ支持台と機器${assemblyChildCount}件を一括回転`:'任意角度へ中心固定回転'}</button>
              <button type="button" className="secondary" onClick={()=>setPreciseHeadingDraft(null)}>任意角入力を現在値へ戻す</button>
              {(isMgtxNominalReference(fixture))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">0～360°（360°は0°）・小数3桁まで。入力だけでは設計変更なし。床置き中心・寸法維持。支持台と直接載置機器は相対位置・角度・FLを保って一括回転します。ロック・多段支持・不正支持は対象外。最終外形を確認し、回転途中の掃引・通行・施工条件は未確認です。</small>
            </fieldset>
          )}
          {commitPreciseFixtureNudge && fixturePlacementMode(fixture)==='floor' && (
            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||!canPreciselyNudgeFixture(fixture,fixtures)}>
              <label className="field">
                <span>図面軸微調整</span>
                <select aria-label="什器の微調整間隔" value={preciseNudgeMm} onChange={event=>setPreciseNudgeMm(Number(event.target.value))}>
                  <option value={1}>1 mm</option><option value={10}>10 mm</option><option value={100}>100 mm</option>
                </select>
              </label>
              <div className="field-grid">
                {(['x','y'] as const).flatMap(axis=>[-1,1].map(sign=>(
                  <button type="button" className="secondary" key={`${axis}:${sign}`}
                    aria-label={`什器を${axis.toUpperCase()}${sign<0?'−':'＋'}${preciseNudgeMm}mm移動`}
                    onClick={()=>onPreciseFixtureNudge(fixture.id,axis,sign*preciseNudgeMm)}>{axis.toUpperCase()} {sign<0?'−':'＋'}{preciseNudgeMm} mm</button>
                )))}
              </div>
              <small className="hint">回転に関係なく図面のX/Y軸に沿って移動。グリッド非依存・1回ごとに取消可能。衝突・設置安全性の確認ではありません。支持関係のある什器は対象外です。</small>
            </fieldset>
          )}
          {commitFloorFixtureWallGap&&fixturePlacementMode(fixture)==='floor'&&floorGapWalls.length>0&&(
            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||!canPreciselyNudgeFixture(fixture,fixtures)}>
              <label className="field"><span>基準壁</span>
                <select aria-label="床置き什器の基準壁" value={chosenFloorGapWall?.id??''} onChange={event=>setFloorGapWallId(event.target.value)}>
                  <option value="">基準壁を選択</option>
                  {floorGapWalls.map(wall=><option key={wall.id} value={wall.id}>{wall.name}（X{mm(wall.start.x)} / Y{mm(wall.start.y)}mm / {wall.id.slice(-6)}）</option>)}
                </select>
              </label>
              <label className="field"><span>壁面との図面上の離れ</span>
                <select aria-label="壁面離れ" value={floorWallGapMm} onChange={event=>{setFloorWallGapMm(Number(event.target.value));setExactWallGapDraft(null);}}>
                  {FLOOR_WALL_GAPS_MM.map(gap=><option key={gap} value={gap}>{gap} mm</option>)}
                </select>
              </label>
              <label className="field"><span>任意壁面離れ（mm）</span><input type="text" inputMode="decimal" aria-label="任意壁面離れ" placeholder="空欄で上の定型寸法" value={exactWallGapText} onChange={event=>setExactWallGapDraft({id:fixture.id,text:event.target.value})}/></label>
              <small role="status" aria-label="壁面離れ配置確認">{wallGapTarget===null?'0～3000mm・小数1桁まで入力':!chosenFloorGapWall?'基準壁を選択':wallGapPreview?.ok?`指定離れ ${wallGapTarget} mm に${isMgtxNominalReference(fixture)?'公称参考':'外形'}配置可能`:wallGapPreview?`配置不可：${{invalid:'対象/壁端/形状未確認',outside:'建物外形・空洞',fixture:'他の床置き什器',wall:'壁外形',obstacle:'障害物',core:'階段・EV等'}[wallGapPreview.reason]}${wallGapPreview.blocker?' '+wallGapPreview.blocker:''}`:'未確認'}</small>
              <button type="button" className="secondary" disabled={!chosenFloorGapWall||wallGapTarget===null} onClick={()=>chosenFloorGapWall&&wallGapTarget!==null&&onFloorFixtureWallGap(fixture.id,chosenFloorGapWall.id,wallGapTarget)}>壁面離れを合わせる</button>
              {(isMgtxNominalReference(fixture))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">現在側へ壁に垂直移動。回転・寸法は維持し、回転した外形の最も近い点を基準にします。壁端・建物外・他什器・壁・障害物との重なりは拒否します。開口操作・通路幅・施工離隔は未確認です。</small>
            </fieldset>
          )}
          {commitFloorFixtureReferenceAlign&&fixturePlacementMode(fixture)==='floor'&&floorReferences.length>0&&(
            <fieldset className="property-fields" disabled={readOnly||selectedCount>1||!canPreciselyNudgeFixture(fixture,fixtures)}>
              <label className="field"><span>整列基準什器</span>
                <select aria-label="整列基準什器" value={chosenFloorReference?.id??''} onChange={event=>setFloorReferenceId(event.target.value)}>
                  <option value="">基準什器を選択</option>
                  {floorReferences.map(reference=><option key={reference.id} value={reference.id}>{reference.name}（中心 X{mm(reference.x+reference.width/2)} / Y{mm(reference.y+reference.depth/2)}mm / {reference.id.slice(-6)}）</option>)}
                </select>
              </label>
              <label className="field"><span>整列方法</span>
                <select aria-label="什器整列方法" value={floorReferenceDatum} onChange={event=>setFloorReferenceDatum(event.target.value as FloorFixtureReferenceDatum)}>
                  <option value="x-center">X中心</option><option value="y-center">Y中心</option>
                  <option value="x-min">左端（最小X）</option><option value="x-max">右端（最大X）</option>
                  <option value="y-min">上端（最小Y）</option><option value="y-max">下端（最大Y）</option>
                </select>
              </label>
              {onCheckFloorFixtureReferenceAlign&&<small role="status" aria-label="整列先の外形確認" className={floorAlignmentPreview?.status==='warning'?'model-reference-warning':undefined}>
                {floorAlignmentPreview?.status==='warning'?`整列先の外形確認：${referenceAlignmentWarningMessage(floorAlignmentPreview)}（続行前に確認）`:floorAlignmentPreview?.status==='clear'?'整列先の図面外形：確認範囲で重なりなし':floorAlignmentPreview?.status==='unchanged'?'指定の基準とすでに一致':floorAlignmentPreview?.status==='invalid'?'整列条件未確認':'基準什器を選択'}
              </small>}
              <button type="button" className="secondary" disabled={!chosenFloorReference||floorAlignmentPreview?.status==='invalid'||floorAlignmentPreview?.status==='unchanged'} onClick={()=>chosenFloorReference&&onFloorFixtureReferenceAlign(fixture.id,chosenFloorReference.id,floorReferenceDatum)}>{floorAlignmentPreview?.status==='warning'?'整列前に確認':'基準什器に整列'}</button>
              {(isMgtxNominalReference(fixture)||Boolean(chosenFloorReference&&isMgtxNominalReference(chosenFloorReference)))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">回転後の外形の端または中心を図面軸1方向だけで揃えます。基準什器と回転・寸法は不変です。重なりや設置安全性は別途確認してください。</small>
              {onCheckFloorFixturePeerGap&&commitFloorFixturePeerGap&&<>
                <label className="field"><span>基準什器に対する配置側</span><select aria-label="什器間隔配置側" value={peerGapSide} onChange={event=>setPeerGapSide(event.target.value as FloorPeerGapSide)}>
                  <option value="x-before">左側（−X）</option><option value="x-after">右側（＋X）</option><option value="y-before">上側（−Y）</option><option value="y-after">下側（＋Y）</option>
                </select></label>
                <label className="field"><span>図面投影端間隔（mm）</span><input type="text" inputMode="decimal" aria-label="什器投影端間隔" value={peerGapText} onChange={event=>setPeerGapDraft({id:fixture.id,text:event.target.value})}/></label>
                <small role="status" aria-label="什器投影端間隔確認">{peerGapMm===null?'0～3000mm・小数1桁まで入力':!chosenFloorReference?'基準什器を選択':peerGapPreview?.ok?`指定投影間隔 ${peerGapMm} mm に${isMgtxNominalReference(fixture)||(chosenFloorReference&&isMgtxNominalReference(chosenFloorReference))?'公称参考':'外形'}配置可能`:peerGapPreview?`配置不可：${{invalid:'対象/形状未確認',outside:'建物外形・空洞',fixture:'他の床置き什器',wall:'壁外形',obstacle:'障害物',core:'階段・EV等'}[peerGapPreview.reason]}${peerGapPreview.blocker?' '+peerGapPreview.blocker:''}`:'未確認'}</small>
                <button type="button" className="secondary" disabled={!chosenFloorReference||peerGapMm===null} onClick={()=>chosenFloorReference&&peerGapMm!==null&&onFloorFixturePeerGap(fixture.id,chosenFloorReference.id,peerGapSide,peerGapMm)}>指定投影間隔へ移動</button>
                {(isMgtxNominalReference(fixture)||Boolean(chosenFloorReference&&isMgtxNominalReference(chosenFloorReference)))&&<small className="hint model-reference-warning" data-role="mgtx-nominal-precision-scope">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
              <small className="hint">指定側の回転後投影端を1軸だけ離す。もう一方の軸・角度・寸法・基準什器は不変。図面最短距離や実使用クリアランスではありません。最終外形重なりのみ確認し、移動経路・施工条件は未確認です。</small>
              </>}
            </fieldset>
          )}
          <div className="meta-row">
            <span>{fixtureKindLabel(fixture.kind)}</span>
            <span>回転 {fixture.rotation}°</span>
            <span>{(isVisualOnlySsu1(fixture)||isAgvG390xReference(fixture))?[fixture.width,fixture.depth,fixture.height].map(v=>typeof v==='number'&&Number.isFinite(v)?formatLengthInput(v,'mm'):'—').join('×'):`${mm(fixture.width)}×${mm(fixture.depth)}×${mm(fixture.height)}`}mm</span>
          </div>
          {(fixture.manufacturer || fixture.model || fixture.sourceUrl) && (
            <div className="asset-source">
              {fixture.manufacturer && <span>{fixture.manufacturer}</span>}
              {fixture.model && <span>{fixture.model}</span>}
              {fixture.sourceUrl && (
                <a href={fixture.sourceUrl} target="_blank" rel="noreferrer">
                  寸法ソース
                </a>
              )}
            </div>
          )}
          {fixturePlacementMode(fixture)==='wall' && (
            <label className="field">
              <span>設置壁</span>
              <select aria-label="設置壁" value={fixture.hostWallId??''}
                disabled={!commitChangeFixtureWallHost||readOnly||fixture.locked||selectedCount>1||((isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))&&!fixture.hostWallId&&(fixture.wallMountBaseElevation===undefined||!Number.isFinite(fixture.wallMountBaseElevation)||fixture.wallMountBaseElevation<0))}
                onChange={event=>onChangeFixtureWallHost(fixture.id,event.target.value||null)}>
                <option value="">支持壁未設定（仮配置）</option>
                {walls.filter(wall=>wall.levelId===fixture.levelId&&wall.phase!=='demolish').map(wall=>
                  <option key={wall.id} value={wall.id}>{wall.name}（始点 X{mm(wall.start.x)} / Y{mm(wall.start.y)}mm）</option>)}
              </select>
              <small className="hint">{fixture.hostWallId?'背面を壁面に合わせています。':'支持壁を選ぶと背面を壁面に合わせます。'} 幾何の確認であり、施工・耐荷重・配管条件は未認証です。</small>
            </label>
          )}
          {isByfpVisibleReference(fixture)&&(()=>{
            const top=storeyHeight===undefined?null:directCeilingReferenceHostElevation(fixture,storeyHeight,ceilings);
            return <div className="property-fields" role="status" aria-label="BYFP56D室内露出パネル設置判定">
              <strong>{top===null?'天井面未確認・仮表示':'天井面に一致（幾何確認）'}／室内露出部8mm</strong>
              <span>登録外形620×620×8mm／組立46mm・隠蔽本体575mm・開口585–595mmは別資料値</span>
              {top!==null&&<span>FL上端 {formatLengthInput(top,'mm')} / 下端 {formatLengthInput(top-.008,'mm')} mm</span>}
              <small className="hint">天井仕上面から室内側下面まで8mmの静止外観。格子・吹出口は独自近似、実気流・空調・電気・開口・吊り支持・施工未認証。</small>
              {!byfpVisibleNominal(fixture)&&<strong className="model-reference-warning">室内露出専用原寸条件外。上記は登録参考値です。</strong>}
            </div>;
          })()}
          {isVisualOnlyXfxLight(fixture)&&(()=>{
            const top=storeyHeight===undefined?null:directCeilingReferenceHostElevation(fixture,storeyHeight,ceilings);
            return <div className="property-fields" role="status" aria-label="XFX天井直付照明設置判定">
              <strong>{top===null?'天井面未確認・仮表示':'天井面に一致（幾何確認）'}</strong>
              {top!==null&&<span>FL上端 {formatLengthInput(top,'mm')} / 下端 {formatLengthInput(top-.05,'mm')} mm</span>}
              <small className="hint">登録外形1250×230×50mm・消灯。全体を覆う同階の天井面1つを確認します。発光・照度・配光・電気・取付施工は未認証です。</small>
            </div>;
          })()}
          {isCeilingPanelFixture(fixture)&&storeyHeight!==undefined&&(()=>{
            const top=ceilingPanelHostElevation(fixture,storeyHeight,ceilings);
            return <div className="property-fields" role="status" aria-label="天井パネル設置判定">
              <strong>{top===null?'天井面未確認・仮表示':'天井面に一致（幾何確認）'}</strong>
              {top!==null&&<span>FL上端 {formatLengthInput(top,'mm')} / 下端 {formatLengthInput(top-.04,'mm')} mm</span>}
              <small className="hint">パネルの950×950×40mm外形が同一高さの天井面に全て収まることを確認します。開口・室内機本体・吊り支持・施工条件は未認証です。</small>
            </div>;
          })()}
          {(isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))&&fixture.placementMode==='wall'&&storeyHeight!==undefined&&(
            <fieldset className="property-fields" disabled={readOnly||fixture.locked||!commitChangeWallMountElevation||selectedCount>1}>
              <label className="field"><span>モデル下端（明示FL参考）</span><div className="field-input">
                <LengthInput value={fixture.wallMountBaseElevation??0} unassigned={fixture.wallMountBaseElevation===undefined} min={0} rejectBelowMin unit={fixtureInputUnit} onCommit={value=>onChangeWallMountElevation(fixture.id,value)}/>
                <span className="unit">{fixtureInputUnit}</span>
              </div></label>
              <small className="hint">未入力時はFL未確認。{isBkw62kOpenReference(fixture)?'座面FL450mmから自動計算しません。':'メーカー取付高さを自動確定しません。'}先に下端を明示してから支持壁を選択してください。</small>
              {fixture.wallMountBaseElevation!==undefined&&<button type="button" className="secondary" onClick={()=>onChangeWallMountElevation(fixture.id,null)}>明示下端を解除</button>}
            </fieldset>
          )}
          {!isBkw62kOpenReference(fixture)&&!isGk2509s3Reference(fixture)&&!isJtsb116lhReference(fixture)&&!isYh650Reference(fixture)&&fixturePlacementMode(fixture)==='wall' && storeyHeight!==undefined && (
            <fieldset className="property-fields" disabled={readOnly||fixture.locked||!fixture.hostWallId||!commitChangeWallMountElevation||selectedCount>1}>
              <label className="field">
                <span>FL下端（基準高さ）</span>
                <div className="field-input">
                  <LengthInput value={fixturePlacementBaseElevation(fixture,fixtures,storeyHeight,ceilings)}
                    unit={fixtureInputUnit}
                    onCommit={value=>onChangeWallMountElevation(fixture.id,value)} />
                  <span className="unit">{fixtureInputUnit}</span>
                </div>
              </label>
              <small className="hint">{fixture.wallMountBaseElevation===undefined?'既定の参考下端です。':'入力したFL下端を保持しています。'} 壁・階・天井・開口の幾何確認のみ。メーカー施工基準とは異なります。</small>
              {fixture.wallMountBaseElevation===undefined?(
                <button type="button" className="secondary" onClick={()=>onChangeWallMountElevation(fixture.id,fixturePlacementBaseElevation(fixture,fixtures,storeyHeight,ceilings))}>現在高さを指定</button>
              ):(
                <button type="button" className="secondary" onClick={()=>onChangeWallMountElevation(fixture.id,null)}>既定高さに戻す</button>
              )}
            </fieldset>
          )}
          <label className="field">
            <span>カラー</span>
            <input
              type="color"
              value={fixture.color}
              onChange={(event) => onUpdateFixture(fixture.id, { color: event.target.value })}
            />
          </label>
          </fieldset>
        </fieldset>
      )}

      {obstacle && (
        <fieldset ref={selectedPanelRef} className="panel-block selected-properties" disabled={readOnly} aria-describedby={obstacle.locked ? 'selected-element-lock-hint' : undefined} style={{ margin: 0, minWidth: 0 }}>
          <div className="block-header">
            <h2>障害物編集</h2>
            <div className="inline-tools">
              <button
                type="button"
                className="icon-tool"
                title={obstacle.locked ? 'ロック解除' : 'ロック'}
                aria-label={obstacle.locked ? '障害物のロックを解除' : '障害物をロック'}
                aria-pressed={obstacle.locked}
                disabled={readOnly}
                onClick={() => onUpdateObstacle(obstacle.id, { locked: !obstacle.locked })}
              >
                {obstacle.locked ? <Lock size={14} /> : <LockOpen size={14} />}
              </button>
              <button type="button" className="icon-tool" title="複製 (Ctrl+D)" aria-label="障害物を複製" disabled={readOnly || obstacle.locked} onClick={onDuplicate}>
                <Copy size={14} />
              </button>
              <button type="button" className="icon-tool danger" title="削除 (Delete)" aria-label="障害物を削除" disabled={readOnly || obstacle.locked} onClick={onDelete}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          {obstacle.locked && <p id="selected-element-lock-hint" className="hint element-lock-hint" role="status">この障害物はロック中です。編集するにはロックを解除してください。</p>}
          <fieldset className="property-fields" disabled={readOnly || obstacle.locked} aria-disabled={readOnly || obstacle.locked}>
          <label className="field">
            <span>名称</span>
            <input type="text" value={obstacle.name} onChange={(event) => onUpdateObstacle(obstacle.id, { name: event.target.value })} />
          </label>
          <label className="field">
            <span>種別</span>
            <select
              value={obstacle.kind}
              onChange={(event) => onUpdateObstacle(obstacle.id, { kind: event.target.value as ObstacleKind })}
            >
              {Object.entries(OBSTACLE_KINDS).map(([kind, meta]) => (
                <option key={kind} value={kind}>
                  {meta.label}
                </option>
              ))}
            </select>
          </label>
          <div className="field-grid">
            {(
              [
                ['X', 'x', 0.05],
                ['Y', 'y', 0.05],
                ['幅', 'width', 0.05],
                ['奥行', 'depth', 0.05],
              ] as const
            ).map(([label, key]) => (
              <label className="field" key={key}>
                <span>{label}</span>
                <div className="field-input">
                  <LengthInput value={obstacle[key]} min={key === 'width' || key === 'depth' ? 0.1 : undefined} onCommit={(value) => onUpdateObstacle(obstacle.id, { [key]: value })} />
                  <span className="unit">m</span>
                </div>
              </label>
            ))}
          </div>
          <div className="meta-row">
            <span>{obstacleKindLabel(obstacle.kind)}</span>
            <span>{formatArea(obstacle.width * obstacle.depth)}</span>
          </div>
          </fieldset>
        </fieldset>
      )}

      {!zone && !fixture && !obstacle && !wall && !opening && !ceiling && (
        <InspectorOperationGuide key={readOnly?'view':'edit'} readOnly={readOnly}/>
      )}

      <section className="panel-block asset-library-block" aria-labelledby="add-library-heading">
        <div className="block-header catalog-heading">
          <h2 id="add-library-heading">追加ライブラリ</h2>
          <span className="catalog-total">{5 + FIXTURE_PALETTE.length + FIXTURE_ASSET_PRESETS.length + OBSTACLE_PALETTE.length}項目</span>
        </div>
        <p className="hint catalog-guidance">必要な種類だけ展開します。実寸プリセット検索は <kbd>/</kbd> キーでも開けます。</p>

        <details className="catalog-disclosure">
          <summary><span>建築要素</span><span className="catalog-count">5</span></summary>
          <div className="catalog-content">
            <div className="palette" aria-label="建築要素を追加">
              <button type="button" className="palette-item" disabled={readOnly} onClick={onAddWall}>壁</button>
              <button type="button" className="palette-item" disabled={readOnly} onClick={() => onAddOpening('door')}>扉</button>
              <button type="button" className="palette-item" disabled={readOnly} onClick={() => onAddOpening('window')}>窓</button>
              <button type="button" className="palette-item" disabled={readOnly} onClick={() => onAddOpening('passage')}>開口</button>
              <button type="button" className="palette-item" disabled={readOnly} onClick={onAddCeiling}>天井</button>
            </div>
          </div>
        </details>

        <details className="catalog-disclosure">
          <summary><span>基本什器</span><span className="catalog-count">{FIXTURE_PALETTE.length}</span></summary>
          <div className="catalog-content">
            <div className="palette" aria-label="基本什器を追加">
              {FIXTURE_PALETTE.map((kind) => (
                <button key={kind} type="button" className="palette-item" disabled={readOnly} onClick={() => onAddFixture(kind)}>
                  {fixtureKindLabel(kind)}
                </button>
              ))}
            </div>
          </div>
        </details>

        <details ref={assetCatalogRef} className="catalog-disclosure asset-catalog">
          <summary aria-keyshortcuts="/" onKeyDown={event=>{if(event.key===' '||event.code==='Space')event.stopPropagation();}}><span>実寸プリセット</span><span className="catalog-summary-meta"><kbd>/</kbd><span className="catalog-count">{FIXTURE_ASSET_PRESETS.length}</span></span></summary>
          <div className="catalog-content">
            {floorPointPilot&&<button type="button" aria-pressed={floorPointMode} disabled={readOnly||(!floorPointPilot.enabled&&!floorPointMode)} style={{minHeight:44,width:'100%'}} onClick={()=>setFloorPointMode(v=>!v)}>{floorPointMode?'図面指定 · 3モデル':'図面で配置（試行）'}</button>}
            <div className="asset-filter">
              <div className="asset-search">
                <Search size={13} aria-hidden="true" />
                <input
                  ref={assetSearchRef}
                  type="search"
                  data-catalog-search="true"
                  style={{minHeight:44}}
                  value={assetQuery}
                  aria-label="実寸プリセットを検索"
                  aria-controls="asset-preset-results"
                  aria-describedby="asset-result-count"
                  aria-keyshortcuts="/"
                  placeholder="メーカー・型番・商品名"
                  onChange={(event) => setAssetQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if(event.nativeEvent.isComposing||event.nativeEvent.keyCode===229)return;
                    if (event.key === 'Escape') {
                      event.preventDefault();event.stopPropagation();
                      if (assetQuery) setAssetQuery('');
                      else event.currentTarget.blur();
                    }
                    if (event.key === 'ArrowDown' && filteredPresets.length > 0 && !readOnly) {
                      event.preventDefault();
                      const first = assetPresetListRef.current?.querySelector<HTMLButtonElement>('[data-asset-preset]');
                      if (first) {
                        setFocusedPresetId(first.dataset.assetPreset ?? null);
                        first.focus();
                      }
                    }
                  }}
                />
                {assetQuery && (
                  <button type="button" className="asset-search-clear" style={{width:44,height:44}} aria-label="プリセット検索をクリア" onClick={() => { setAssetQuery(''); assetSearchRef.current?.focus(); }}>
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="asset-filter-meta">
                <span id="asset-result-count" className="asset-result-count" role="status" aria-live="polite" aria-atomic="true">
                  {filteredPresets.length} / {floorPointMode?Object.keys(FLOOR_POINT_PILOT_PRESETS).length:FIXTURE_ASSET_PRESETS.length}件
                </span>
                <span>{readOnly?'閲覧専用':'↓で結果へ'}</span>
                {filteredPresets.length>0&&(assetQuery||assetCategory!=='all'||assetModelFilter!=='all')&&<button type="button" className="asset-reset-filter" aria-label="検索・カテゴリ・3Dモデル絞り込みを解除" onClick={resetCatalogFilters}>全解除</button>}
              </div>
              <div
                className="asset-category-tabs"
                role="toolbar"
                aria-label="実寸プリセットカテゴリ絞り込み。矢印キーで移動"
                aria-controls="asset-preset-results"
                onKeyDown={moveCategoryFocus}
              >
                <button
                  type="button"
                  data-asset-category="all"
                  className={assetCategory === 'all' ? 'asset-tab active' : 'asset-tab'}
                  aria-pressed={assetCategory === 'all'}
                  tabIndex={assetCategory === 'all' ? 0 : -1}
                  onClick={() => setAssetCategory('all')}
                >
                  全て <span>{catalogResults.categoryAll}</span>
                </button>
                {ASSET_CATEGORY_ORDER.map((category) => (
                  <button
                    key={category}
                    type="button"
                    data-asset-category={category}
                    className={assetCategory === category ? 'asset-tab active' : 'asset-tab'}
                    aria-pressed={assetCategory === category}
                    tabIndex={assetCategory === category ? 0 : -1}
                    onClick={() => setAssetCategory(category)}
                  >
                    {ASSET_CATEGORY_LABELS[category]} <span>{presetCounts[category]}</span>
                  </button>
                ))}
              </div>
              <label className="asset-model-filter">
                <span>3Dモデル</span>
                <select aria-label="3Dモデル種別" aria-controls="asset-preset-results" aria-describedby="asset-catalog-scope" value={assetModelFilter} onChange={event=>setAssetModelFilter(event.target.value as CatalogModelFilter)}>
                  <option value="all">全て（{catalogResults.modelCounts.all}）</option>
                  <option value="builtin">内蔵モデル候補（{catalogResults.modelCounts.builtin}）</option>
                  <option value="generic">汎用形状（{catalogResults.modelCounts.generic}）</option>
                </select>
              </label>
              <small id="asset-catalog-scope" className="asset-catalog-scope">内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。</small>
            </div>
            <label className="field">
              <span>卓上設置先</span>
              <select aria-label="卓上設置先" aria-describedby="asset-catalog-support-scope" style={{minHeight:44,minWidth:0}} value={explicitCatalogSupport?.id ?? ''} disabled={readOnly} onChange={event=>setCatalogSupportId(event.target.value)}>
                <option value="">自動（{selectedCatalogSupport ? selectedCatalogSupport.name : '支持台未選択'}）</option>
                {catalogSupports.map(support=><option key={support.id} value={support.id}>{supportOptionLabel(support,catalogSupports)}</option>)}
              </select>
            </label>
            <p className="hint" id="asset-catalog-support-scope">卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。</p>
            <div
              ref={assetPresetListRef}
              id="asset-preset-results"
              className="asset-preset-list"
              aria-label="実寸プリセット検索結果。上下矢印、Page Up、Page Down、Home、Endで移動"
            >
              {ASSET_CATEGORY_ORDER.filter(category=>filteredPresets.some(preset=>preset.category===category)).map((category) => (
                <div className="asset-category" key={category}>
                  <span className="asset-category-title">{ASSET_CATEGORY_LABELS[category]}</span>
                  {catalogResults.results.filter(entry=>entry.preset.category===category).map(({preset,native}) => {
                    const availability = catalogModelAvailability(preset.id);
                    const pointEligible=Object.prototype.hasOwnProperty.call(FLOOR_POINT_PILOT_PRESETS,preset.id);
                    const pointPresence=floorPointMode&&pointEligible?floorPointPilot?.presence(preset.id):undefined;
                    return (
                    <button
                      key={preset.id}
                      type="button"
                      className="asset-preset"
                      data-asset-preset={preset.id}
                      data-asset-availability={native?'builtin':'generic'}
                      title={`${preset.label} — ${preset.sourceNote}。 ${availability.detail}`}
                      aria-label={`${preset.label}、${preset.manufacturer} ${preset.model}、幅${preset.widthMm}、奥行${preset.depthMm}、高さ${preset.heightMm}ミリメートル${floorPointMode?'の図面位置候補':'を追加'}。 ${availability.label}`}
                      disabled={readOnly||(floorPointMode&&(!pointEligible||!floorPointPilot?.enabled))}
                      tabIndex={preset.id === focusedPresetId ? 0 : -1}
                      onFocus={() => setFocusedPresetId(preset.id)}
                      onKeyDown={movePresetFocus}
                      onClick={() => {if(floorPointMode){if(pointEligible&&floorPointPilot?.enabled)floorPointPilot.onBegin(preset.id);return;}onAddAssetPreset(preset.id, explicitCatalogSupport?.id);}}
                    >
                      <span className="asset-preset-main">
                        <span className="asset-preset-name">{preset.label}</span>
                        <small className="asset-preset-details">
                          <CatalogPresetIdentity label={preset.label} manufacturer={preset.manufacturer} model={preset.model}/>
                          <span className="asset-preset-size">{preset.widthMm}×{preset.depthMm}×{preset.heightMm} mm</span>
                          <span className="asset-availability" data-native={native} title={availability.detail}>{availability.label}</span>
                          {pointPresence&&<span title="現在階の配置記録。モデル表示・施工・要求充足の認定ではありません。">配置 {pointPresence.placed??'未確認'}{pointPresence.selectedInstanceId?' · 選択中':''}</span>}
                        </small>
                        <CatalogThumbnail presetId={preset.id} state={catalogThumbnails.get(preset.id)}/>
                      </span>
                    </button>
                    );
                  })}
                </div>
              ))}
              {filteredPresets.length === 0 && (
                <div className="asset-empty" role="status">
                  <p className="empty">一致するプリセットがありません</p>
                  <button type="button" className="secondary" onClick={resetCatalogFilters}>絞り込みを解除</button>
                </div>
              )}
            </div>
          </div>
        </details>

        <details className="catalog-disclosure">
          <summary><span>柱・障害物</span><span className="catalog-count">{OBSTACLE_PALETTE.length}</span></summary>
          <div className="catalog-content">
            <div className="palette" aria-label="柱・障害物を追加">
              {OBSTACLE_PALETTE.map((kind) => (
                <button key={kind} type="button" className="palette-item obstacle" disabled={readOnly} onClick={() => onAddObstacle(kind)}>
                  {obstacleKindLabel(kind)}
                </button>
              ))}
            </div>
            <p className="hint">選択中のゾーン（未選択時は中央）へ配置し、ドラッグで調整できます。</p>
          </div>
        </details>
      </section>
    </div>
  );
}
