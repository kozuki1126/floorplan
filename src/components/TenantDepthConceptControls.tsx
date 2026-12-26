import {useState,type RefObject}from 'react';
import type {TenantFrontageGeometryMaster}from '../lib/tenantFrontageGeometry';
import {sanitizeTenantContextV1}from '../lib/tenantContextV1';
import {EMPTY_TENANT_DEPTH_DRAFT,parseTenantDepthDraft,type TenantDepthConceptDraft,type TenantDepthConceptSelection,type TenantDepthConceptSource,type TenantDepthConceptAdmission}from '../lib/tenantDepthConceptAdmission';
import type {TenantDepthFixtureAdmission} from '../lib/tenantDepthFixtureAdmission';
import {checkoutCutawayNominal} from '../lib/fixturePlacement';
import {tenantFixturePrepKey,type TenantFixturePrepStatus} from '../lib/useTenantFixturePreparation';
import {tenantRosterPrepKey,type TenantRosterPrepStatus} from '../lib/useTenantFixtureRosterPreparation';
import type {TenantDepthRosterAdmission} from '../lib/tenantDepthFixtureRosterAdmission';
import {tenantCeilingPrepKey,type TenantCeilingPrepStatus} from '../lib/useTenantAuthoredCeilingPreparation';
import type {TenantDepthAuthoredCeilingAdmission,TenantDepthAuthoredCeilingChoice} from '../lib/tenantDepthAuthoredCeilingAdmission';
import {TenantEntranceRevealReadout} from './TenantEntranceRevealControls';
import type {TenantDepthEntranceRevealAdmission} from '../lib/tenantDepthEntranceRevealAdmission';
import './TenantDepthConceptControls.css';
type FixtureControls={status:TenantFixturePrepStatus;restoreRef:RefObject<HTMLButtonElement|null>;onPrepare:(s:TenantDepthConceptSelection,id:string)=>void;onStart:(s:TenantDepthConceptSelection,id:string)=>void;onCancel:()=>void};
type RosterControls={status:TenantRosterPrepStatus;restoreRef:RefObject<HTMLButtonElement|null>;onPrepare:(s:TenantDepthConceptSelection,ids:readonly string[])=>void;onStart:(s:TenantDepthConceptSelection,ids:readonly string[])=>void;onCancel:()=>void};
type CeilingControls={status:TenantCeilingPrepStatus;restoreRef:RefObject<HTMLButtonElement|null>;onPrepare:(s:TenantDepthConceptSelection,choice:TenantDepthAuthoredCeilingChoice)=>void;onStart:(s:TenantDepthConceptSelection,choice:TenantDepthAuthoredCeilingChoice)=>void;onCancel:()=>void};
type Scoped={source:TenantDepthConceptSource;master:TenantFrontageGeometryMaster;draft:TenantDepthConceptDraft;};
const sameScope=(a:Scoped|null,b:TenantDepthConceptSource,m:TenantFrontageGeometryMaster)=>!!a&&a.master===m&&a.source.project===b.project&&a.source.levels===b.levels&&a.source.walls===b.walls&&a.source.openings===b.openings&&a.source.materials===b.materials;
export function tenantDepthPassageChoices(source:TenantDepthConceptSource,levelId:string){
 const walls=source.walls.filter(w=>w.levelId===levelId);if(walls.length!==1||walls[0]!.phase==='demolish')return [];
 const wall=walls[0]!,o=source.openings.filter(o=>o.hostWallId===wall.id);
 if(o.length!==1||o[0]!.kind!=='passage'||o[0]!.operation!=='none')return [];
 return [{wall,passage:o[0]!}];
}
/** Existing lease opener only. No document/design write or new renderer.
 * All controls blank initially; source/object identity invalidates prior draft. */
export function TenantDepthConceptControls({source,master,disabled,startRef,onStart,fixtureControls,rosterControls,ceilingControls}:{source:TenantDepthConceptSource;master:TenantFrontageGeometryMaster;disabled:boolean;startRef:RefObject<HTMLButtonElement|null>;onStart:(s:TenantDepthConceptSelection)=>void;fixtureControls?:FixtureControls;rosterControls?:RosterControls;ceilingControls?:CeilingControls}){
 const [state,setState]=useState<Scoped|null>(null);
 const [fixtureChoice,setFixtureChoice]=useState<null|{master:TenantFrontageGeometryMaster;fixtures:TenantDepthConceptSource['fixtures'];id:string}>(null);
 const [rosterChoice,setRosterChoice]=useState<null|{master:TenantFrontageGeometryMaster;fixtures:TenantDepthConceptSource['fixtures'];ids:readonly [string,string]}>(null);
 const rosterIds=rosterChoice?.master===master&&rosterChoice.fixtures===source.fixtures?rosterChoice.ids:['',''] as const;
 const [ceilingChoice,setCeilingChoice]=useState<null|{master:TenantFrontageGeometryMaster;fixtures:TenantDepthConceptSource['fixtures'];ceilings:TenantDepthConceptSource['ceilings'];ceilingId:string;ids:readonly [string,string]}>(null);
 const ceilingScoped=ceilingChoice?.master===master&&ceilingChoice.fixtures===source.fixtures&&ceilingChoice.ceilings===source.ceilings?ceilingChoice:null;
 const ceilingId=ceilingScoped?.ceilingId??'',ceilingFixtureIds=ceilingScoped?.ids??['',''] as const;
 const fixtureId=fixtureChoice?.master===master&&fixtureChoice.fixtures===source.fixtures?fixtureChoice.id:'';
 const d=sameScope(state,source,master)?state!.draft:EMPTY_TENANT_DEPTH_DRAFT;
 const put=(patch:Partial<TenantDepthConceptDraft>)=>{if(fixtureControls?.status.stage!=='idle')fixtureControls?.onCancel();if(rosterControls?.status.stage!=='idle')rosterControls?.onCancel();if(ceilingControls?.status.stage!=='idle')ceilingControls?.onCancel();setState({source,master,draft:{...d,...patch}});};
 const e=master.edges.length===1?master.edges[0]:undefined,c=sanitizeTenantContextV1(source.project.tenantContext);
 const entries=e?.components.filter(x=>x.role==='entrance-negative'&&x.evidenceState==='reference'&&x.rect.bottomFlMm===0&&!e.components.some(s=>s.role==='shutter-closed-overlay'&&s.linkedEntranceId===x.id))??[];
 const pairs=e?tenantDepthPassageChoices(source,e.levelId):[];
 const areaChoices=c?.commonAreas.filter(x=>x.evidence.state==='reference')??[];
 const parsed=parseTenantDepthDraft(d),validChoice=!!parsed&&areaChoices.some(x=>x.id===parsed.commonAreaId)&&entries.some(x=>x.id===parsed.frontEntranceId)&&pairs.some(x=>x.wall.id===parsed.wallId&&x.passage.id===parsed.passageId);
 const fixtureChoices=source.fixtures?.filter(f=>f.levelId===e?.levelId)??[];
 const chosen=fixtureChoices.find(f=>f.id===fixtureId),fixtureValid=!!chosen&&fixtureChoices.length===1&&checkoutCutawayNominal(chosen)&&chosen.phase!=='demolish'&&validChoice;
 const rosterValid=validChoice&&rosterIds.every(id=>!!id&&fixtureChoices.some(f=>f.id===id))&&rosterIds[0]!==rosterIds[1];
 const rosterKey=parsed&&rosterValid?tenantRosterPrepKey(parsed,rosterIds):'',rosterPrepared=rosterControls?.status.stage==='ready'&&rosterControls.status.key===rosterKey;
 const ceilingChoices=source.ceilings?.filter(c=>c.levelId===e?.levelId)??[];
 const ceilingValid=validChoice&&ceilingChoices.some(c=>c.id===ceilingId)&&(fixtureChoices.length===0||fixtureChoices.length>=2&&ceilingFixtureIds.every(id=>!!id&&fixtureChoices.some(f=>f.id===id))&&ceilingFixtureIds[0]!==ceilingFixtureIds[1]);
 const ceilingSelected:TenantDepthAuthoredCeilingChoice={ceilingId,fixtureIds:fixtureChoices.length?ceilingFixtureIds:[]};
 const ceilingKey=parsed&&ceilingValid?tenantCeilingPrepKey(parsed,ceilingSelected):'',ceilingPrepared=ceilingControls?.status.stage==='ready'&&ceilingControls.status.key===ceilingKey;
 const ceilingPut=(id:string,ids:readonly [string,string])=>{ceilingControls?.onCancel();fixtureControls?.onCancel();rosterControls?.onCancel();setCeilingChoice({master,fixtures:source.fixtures,ceilings:source.ceilings,ceilingId:id,ids});};
 const fixtureKey=parsed&&fixtureId?tenantFixturePrepKey(parsed,fixtureId):'',prepared=fixtureControls?.status.stage==='ready'&&fixtureControls.status.key===fixtureKey;
 return <details className="tenant-depth-controls" data-role="tenant-depth-concept-controls"><summary>内装奥行き参考3D（試験）</summary>
  <p>登録済みの正面負開口・内装壁1枚・通路開口・共用資料から開始。床はFL0参考面のみ。実測床・材質・歩行・施工・通常出力対象外。</p>
  {(!e||!pairs.length||!entries.length||!areaChoices.length)&&<p role="status">HOLD：対応する同階1枚の内装壁・通路負開口・正面入口・共用資料が必要です。通常概念3Dは引き続き利用できます。</p>}
  <div className="tenant-depth-grid">
   <label>共用資料<select aria-label="内装参考 共用資料" value={d.commonAreaId} onChange={ev=>put({commonAreaId:ev.target.value})}><option value="">選択</option>{areaChoices.map(x=><option key={x.id} value={x.id}>{x.name} ／ {x.id}</option>)}</select></label>
   <label>正面負開口<select aria-label="内装参考 正面負開口" value={d.frontEntranceId} onChange={ev=>put({frontEntranceId:ev.target.value})}><option value="">選択</option>{entries.map(x=><option key={x.id} value={x.id}>{x.id} ／ W{x.widthMm} H{x.heightMm}mm</option>)}</select></label>
   <label>登録内装壁・通路<select aria-label="内装参考 登録内装壁・通路" value={d.passageId} onChange={ev=>{const x=pairs.find(v=>v.passage.id===ev.target.value);put({wallId:x?.wall.id??'',passageId:x?.passage.id??''});}}><option value="">選択</option>{pairs.map(x=><option key={x.passage.id} value={x.passage.id}>{x.wall.name} ／ {x.passage.name} ({x.wall.id}・{x.passage.id})</option>)}</select></label>
   <label>station mm<input aria-label="内装参考 station mm" inputMode="decimal" value={d.stationMm} onChange={ev=>put({stationMm:ev.target.value})} placeholder="明示入力"/></label>
   <label>共用側距離 mm<input aria-label="内装参考 共用側距離 mm" inputMode="decimal" value={d.normalOffsetMm} onChange={ev=>put({normalOffsetMm:ev.target.value})} placeholder="明示入力"/></label>
   <label>垂直視野<select aria-label="内装参考 垂直視野" value={d.verticalFovDeg} onChange={ev=>put({verticalFovDeg:ev.target.value})}><option value="">選択</option>{[35,45,60].map(v=><option key={v} value={v}>{v}°</option>)}</select></label>
  </div>
  <p>FL1600参考眼位置・自動移動なし。狭い画面では画角外・描画HOLDの場合があります。</p>
  <button type="button" ref={startRef} disabled={disabled||!validChoice} onClick={()=>{if(parsed&&validChoice&&!disabled)onStart(parsed);}}>内装奥行き実WebGL検証を開始</button>
  {fixtureControls&&fixtureChoices.length>0&&<details className="tenant-fixture-reference-controls"><summary>1点実什器参考（Far・試験）</summary>
   <p>登録済みの同階床置BL007 1点のみ。原本Far・参考照明、実材・支持・施工・操作・歩行・通常出力未認証。</p>
   <div className="tenant-depth-grid"><label>対象登録什器<select aria-label="単体実什器参考 対象登録什器" value={fixtureId} onChange={ev=>{fixtureControls.onCancel();rosterControls?.onCancel();ceilingControls?.onCancel();setFixtureChoice({master,fixtures:source.fixtures,id:ev.target.value});}}><option value="">表示なし（既定）</option>{fixtureChoices.map(f=><option key={f.id} value={f.id}>{f.name} ／ {f.model??'型番未確認'} ({f.id})</option>)}</select></label></div>
   {fixtureId&&!fixtureValid&&<p role="status">HOLD：同階1点の原寸BL007と内装参考条件が必要です。通常内装参考は別に利用できます。</p>}
   {fixtureId&&fixtureValid&&<p>61-830-2-1 ／ W1200×D600×H900mm ／ FL0参考・Far。</p>}
   {fixtureControls.status.stage!=='idle'&&<p role="status">{fixtureControls.status.stage==='preparing'?'原本と既存通常3D資源を確認中（通常3D維持）':prepared?'準備済み・未描画':fixtureControls.status.reason??'登録条件を再確認してください'}</p>}
   <button type="button" ref={fixtureControls.restoreRef} disabled={disabled||!fixtureValid||fixtureControls.status.stage==='preparing'} onClick={()=>{if(parsed&&fixtureValid&&!disabled)fixtureControls.onPrepare(parsed,fixtureId);}}>単体実什器参考を準備</button>
   {(fixtureControls.status.stage==='preparing'||fixtureControls.status.stage==='ready')&&<button type="button" onClick={fixtureControls.onCancel}>単体参考準備を取消</button>}
   <button type="button" disabled={disabled||!fixtureValid||!prepared} onClick={()=>{if(parsed&&fixtureValid&&prepared&&!disabled)fixtureControls.onStart(parsed,fixtureId);}}>単体実什器実WebGL検証を開始</button>
  </details>}
  {rosterControls&&fixtureChoices.length>=2&&<details className="tenant-fixture-reference-controls" data-role="tenant-roster-reference-controls"><summary>2点実什器参考（Far・試験）</summary>
   <p>同階に登録済みの原寸BL007レジ＋BL004片面什器のみ。通常編集で配置・回転した2点を明示指定し、第三什器・重複・支持・寸法不一致はHOLD。自動配置なし。実材・経路・施工・通常出力未認証。</p>
   <div className="tenant-depth-grid">{([0,1] as const).map(i=><label key={i}>対象登録什器 {i+1}<select aria-label={'2点実什器参考 対象登録什器 '+(i+1)} value={rosterIds[i]} onChange={ev=>{rosterControls.onCancel();fixtureControls?.onCancel();ceilingControls?.onCancel();const ids:[string,string]=[rosterIds[0],rosterIds[1]];ids[i]=ev.target.value;setRosterChoice({master,fixtures:source.fixtures,ids});}}><option value="">表示なし（既定）</option>{fixtureChoices.map(f=><option key={f.id} value={f.id}>{f.name} ／ {f.model??'型番未確認'} ({f.id})</option>)}</select></label>)}</div>
   {rosterControls.status.stage!=='idle'&&<p role="status">{rosterControls.status.stage==='preparing'?'両原本・既存通常3D資源確認中（通常3D維持）':rosterPrepared?'2点準備済み・未描画':rosterControls.status.reason??'登録条件を再確認してください'}</p>}
   <button type="button" ref={rosterControls.restoreRef} disabled={disabled||!rosterValid||rosterControls.status.stage==='preparing'} onClick={()=>{if(parsed&&rosterValid&&!disabled)rosterControls.onPrepare(parsed,rosterIds);}}>2点実什器参考を準備</button>
   {(rosterControls.status.stage==='preparing'||rosterControls.status.stage==='ready')&&<button type="button" onClick={rosterControls.onCancel}>2点参考準備を取消</button>}
   <button type="button" disabled={disabled||!rosterValid||!rosterPrepared} onClick={()=>{if(parsed&&rosterValid&&rosterPrepared&&!disabled)rosterControls.onStart(parsed,rosterIds);}}>2点実什器実WebGL検証を開始</button>
  </details>}
  {ceilingControls&&ceilingChoices.length>0&&<details className="tenant-fixture-reference-controls" data-role="tenant-ceiling-reference-controls"><summary>登録天井参考（試験）</summary>
   <p>通常編集で登録した同階矩形天井1枚。原寸FL下面・厚さ・登録設計色のみ。什器なし、または原寸BL007＋BL004 2点を明示選択。未知設備・重複・未確認素材はHOLD。実仕上げ・照明・支持・施工・通常出力未認証。</p>
   <div className="tenant-depth-grid"><label>対象登録天井<select aria-label="登録天井参考 対象天井" value={ceilingId} onChange={ev=>ceilingPut(ev.target.value,ceilingFixtureIds)}><option value="">表示なし（既定）</option>{ceilingChoices.map(c=><option key={c.id} value={c.id}>{c.name} ／ FL{Math.round(c.elevation*10000)/10}mm ({c.id})</option>)}</select></label></div>
   {fixtureChoices.length===1&&<p role="status">HOLD：この天井参考は什器なし、または指定2点のみ。単体参考は別に利用できます。</p>}
   {fixtureChoices.length>=2&&<div className="tenant-depth-grid">{([0,1] as const).map(i=><label key={i}>対象登録什器 {i+1}<select aria-label={'登録天井参考 対象登録什器 '+(i+1)} value={ceilingFixtureIds[i]} onChange={ev=>{const ids:[string,string]=[ceilingFixtureIds[0],ceilingFixtureIds[1]];ids[i]=ev.target.value;ceilingPut(ceilingId,ids);}}><option value="">選択</option>{fixtureChoices.map(f=><option key={f.id} value={f.id}>{f.name} ／ {f.model??'型番未確認'} ({f.id})</option>)}</select></label>)}</div>}
   {ceilingControls.status.stage!=='idle'&&<p role="status">{ceilingControls.status.stage==='preparing'?'登録原寸と既存通常3D確認中（通常3D維持）':ceilingPrepared?'登録天井準備済み・未描画':ceilingControls.status.reason??'登録条件を再確認してください'}</p>}
   <button type="button" ref={ceilingControls.restoreRef} disabled={disabled||!ceilingValid||ceilingControls.status.stage==='preparing'} onClick={()=>{if(parsed&&ceilingValid&&!disabled)ceilingControls.onPrepare(parsed,ceilingSelected);}}>登録天井参考を準備</button>
   {(ceilingControls.status.stage==='preparing'||ceilingControls.status.stage==='ready')&&<button type="button" onClick={ceilingControls.onCancel}>登録天井参考準備を取消</button>}
   <button type="button" disabled={disabled||!ceilingValid||!ceilingPrepared} onClick={()=>{if(parsed&&ceilingValid&&ceilingPrepared&&!disabled)ceilingControls.onStart(parsed,ceilingSelected);}}>登録天井実WebGL検証を開始</button>
  </details>}
 </details>;
}
export function TenantDepthConceptReadout({depth,fixture,roster,ceiling,reveal}:{depth:TenantDepthConceptAdmission;fixture?:TenantDepthFixtureAdmission['manifest']|null;roster?:TenantDepthRosterAdmission['manifest']|null;ceiling?:TenantDepthAuthoredCeilingAdmission['manifest']|null;reveal?:TenantDepthEntranceRevealAdmission['manifest']|null}){
 const x=depth.viewpoint.camera,m=depth.interior,f=depth.floor;
 return <div className="tenant-depth-readout" data-role="tenant-depth-concept-readout"><strong className="tenant-depth-full-label">指定視点・内装奥行き参考</strong>
  <div className="tenant-depth-desktop-lines"><p>station {x.stationMm}mm ／ 距離 {x.normalOffsetMm}mm ／ 垂直{x.verticalFovDeg}° ／ FL1600参考</p><p>正面station画角内 {(depth.viewpoint.framing.stationCoverageRatio*100).toFixed(1)}%（算出参考、実視認ではない）／ {depth.viewpoint.framing.allKnownAuthoredReferencesFullyFramed?'既知面の画角内収容':'画角で切り取りあり'}</p></div>
  <div className="tenant-depth-mobile-lines"><p>station {x.stationMm}・距離 {x.normalOffsetMm}mm・{x.verticalFovDeg}°</p><p>画角内 {(depth.viewpoint.framing.stationCoverageRatio*100).toFixed(1)}%（算出）{depth.viewpoint.framing.allKnownAuthoredReferencesFullyFramed?'':'・切取'} ／ FL1600参考</p></div>
  <details><summary><span className="tenant-depth-full-label">内壁・内床元寸法と凡例</span><span className="tenant-depth-mobile-label">元寸法</span></summary><p>壁 {m.wallId} W{m.wallLengthMm} × t{m.wallThicknessMm} × H{m.wallHeightMm}mm ／ 通路 {m.passageId} W{m.aperture.widthMm} × H{m.aperture.heightMm}mm（負形、建具・開閉なし）</p><p>内床 {f.sourceGrossBoundaryAreaM2}m² 境界gross・厚0／有効・売場・賃貸面積ではない。</p><p>内壁：設計色参考 {m.materialSource.name}。内床：意味色 #67756d（仕上げでない）。未知柱・設備・光学・施工・実視認・実歩行は未確認。</p>{reveal&&<TenantEntranceRevealReadout reveal={reveal}/>}{fixture&&<p>登録什器1点：{fixture.model} ({fixture.fixtureId}) ／ W{fixture.widthMm}×D{fixture.depthMm}×H{fixture.heightMm}mm／FL0／Far原本・参考PBR照明。実材・支持・施工・操作未認証、通常出力対象外。</p>}{roster&&<><p>登録什器2点：Far原本・参考PBR照明（実験）。</p>{roster.roster.map(f=><p key={f.fixtureId}>{f.model} ({f.fixtureId}) ／ W{f.dimensionsMm[0]}×D{f.dimensionsMm[1]}×H{f.dimensionsMm[2]}mm／FL0／回転{f.rotationDeg}°。</p>)}<p>登録平面外形間：X方向 {roster.pairGap.xMm}mm ／ Y方向 {roster.pairGap.yMm}mm ／ 最短 {roster.pairGap.closestMm}mm（通行幅ではない）。</p><p>実材・支持・施工・操作・通行幅未認証、通常出力対象外。画角内・描画条件は実視認保証でない。</p></>}{ceiling&&<><p>登録天井：{ceiling.name} ({ceiling.ceilingId}) ／ W{ceiling.source.widthMm}×D{ceiling.source.depthMm}mm／下面FL{ceiling.source.undersideFlMm}・上端FL{ceiling.source.topFlMm}／t{ceiling.source.thicknessMm}mm。</p><p>平面外形 {ceiling.footprintAreaM2}m²（賃貸面積でない）／設計色 {ceiling.material.name} {ceiling.material.baseColor}。実材・施工・測光未認証、通常出力外。</p>{ceiling.roster&&<p>登録什器2点 Far：{ceiling.roster.roster.map(f=>f.model+' ('+f.fixtureId+')').join(' ／ ')}。支持・通行・実材未認証。</p>}</>}</details>
 </div>;
}
