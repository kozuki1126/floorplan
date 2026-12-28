/** Separate opt-in reference workspace. Parent explicitly mounts route and retains
 * normal editor; close callback only. No normal export/registry/document callbacks. */
import {useEffect,useImperativeHandle,useRef,useState,type FormEvent,type ChangeEvent,type RefObject} from 'react';
import type {FloorplanDocument} from '../types';
import {resolveProjectFootprintRegions2D,fixturePolygon} from '../lib/geometry';
import {dimensionReferenceCandidates,modelSize,exportDimensionReferenceSidecar,type ReferenceMeasurement,type ReferenceCandidateKey} from '../lib/dimensionReferenceSidecar';
import {blankReferenceDraft,draftFromEntry,entryFromDraft,nextReferenceId,eligibleComparisonFixtures,draftAtComparison,pilotDraft,referenceVersionForEntries,referenceVersionFromFile,pushReferenceVersion,undoReferenceVersion,referenceDocumentMatches,referenceFailureLabel,type ReferenceDraft,type WorkspaceHistory,type WorkspaceVersion} from '../lib/dimensionReferenceWorkspaceState';
import {NordenBirchNominalPoseReference}from './DimensionNominalPoseReference';
import {SwdTabletopReference} from './SwdTabletopReference';
import {UdsTabletopReference} from './UdsTabletopReference';
import {openUdsReferenceSession} from '../lib/uds211w10TabletopReference';
import {Checkout1800Reference} from './Checkout1800Reference';
import './DimensionReferenceWorkspace.css';
const mm=(v:number)=>new Intl.NumberFormat('ja-JP',{maximumFractionDigits:1}).format(Math.abs(v)<.05?0:v);
const signed=(v:number)=>Math.abs(v)<.05?'±0':v>0?'+'+mm(v):mm(v);
const yen=(v:number)=>new Intl.NumberFormat('ja-JP').format(v)+'円';
const current=(h:WorkspaceHistory)=>h[h.length-1];
function ReferencePlan({doc,levelId,version}:{doc:Readonly<FloorplanDocument>;levelId:string;version?:WorkspaceVersion}){
 const r=resolveProjectFootprintRegions2D(doc.project,levelId);
 if(!levelId||!r.ok||!r.regions.length)return <p>対象階の外形を確認できません。</p>;
 const ps=r.regions.flatMap(x=>x.outer),x0=Math.min(...ps.map(p=>p.x))*1000,y0=Math.min(...ps.map(p=>p.y))*1000,x1=Math.max(...ps.map(p=>p.x))*1000,y1=Math.max(...ps.map(p=>p.y))*1000,m=Math.max(100,Math.max(x1-x0,y1-y0)*.035);
 const path=(p:readonly {x:number;y:number}[])=>'M'+p.map(q=>(q.x*1000)+','+(q.y*1000)).join(' L')+' Z';
 return <figure className="drw-plan"><svg viewBox={[x0-m,y0-m,x1-x0+2*m,y1-y0+2*m].join(' ')} role="img" aria-label="対象階の模式平面・未採用寸法参考（実占有や通路保証ではない）">
 {r.regions.map(x=><path key={x.id} d={[path(x.outer),...x.holes.map(path)].join(' ')} fillRule="evenodd" className="drw-footprint" vectorEffect="non-scaling-stroke"/>)}
 {doc.fixtures.filter(f=>f.levelId===levelId&&f.phase!=='demolish').map(f=><polygon key={f.id} points={fixturePolygon(f).map(p=>p.x*1000+','+p.y*1000).join(' ')} className="drw-existing" vectorEffect="non-scaling-stroke"><title>{`${f.name}（元配置）`}</title></polygon>)}
 {version?.sidecar.entries.filter(e=>e.levelId===levelId&&e.frameMm).map(e=>{const [x,y,w,d]=e.frameMm!;return <rect key={e.id} x={x} y={y} width={w} height={d} className="drw-frame" vectorEffect="non-scaling-stroke"><title>別仮枠（離隔保証なし）</title></rect>;})}
 {version?.measured.filter(e=>e.levelId===levelId).map(e=><polygon key={e.id} data-reference-id={e.id} points={e.polygonMm.map(p=>p.x+','+p.y).join(' ')} className="drw-candidate" vectorEffect="non-scaling-stroke"><title>{`${e.candidate.model} 未採用・${e.candidate.modelPoseStatus==='assumed-closed'?'閉姿勢は推定':e.candidate.modelPoseStatus==='open-front-empty'?'前面開放・空':'閉参考'}`}</title></polygon>)}
 </svg><figcaption>灰：元配置　黄破線：未採用候補　細破線：別仮枠。模式平面。元配置は消去しません。外形外の候補は表示範囲外になる場合があります。</figcaption></figure>;
}
export function DimensionReferenceMeasurementCard({measurement:m}:{measurement:ReferenceMeasurement}){
 const a=m.aabbMm,compare=m.comparison,positives=m.overlaps.filter(x=>x.polygonPositiveAreaMm2>0&&x.relation==='other-geometry'),assumed=m.candidate.modelPoseStatus==='assumed-closed',open=m.candidate.modelPoseStatus==='open-front-empty',usf=m.candidate.candidateKey==='usf120at3',dimensions=modelSize(m.candidate),price=m.candidateReferencePrice;
 return <article className="drw-result" data-reference-result={m.id} aria-label={m.candidate.model+' 寸法参考結果'}>
  <header><h3>{m.candidate.model}</h3><strong className="drw-badge">{assumed||open?'未登録・視覚HOLD':'未採用・視覚HOLD'}</strong></header><p className="drw-maker-line">{m.candidate.maker} / {m.candidate.sku}</p>
  <dl className="drw-summary-grid" aria-label="重要な寸法と価格の参考">
   <div data-reference-summary={open?'open-dimensions':'closed-dimensions'}><dt>{assumed||open?'原寸参考 W×D×H':'閉参考 W×D×H'}</dt><dd><strong>{dimensions.map(mm).join('×')}</strong><small>{assumed?'mm（閉姿勢は推定）':open?'mm（前面開放・空・消灯）':'mm（静止モデル原寸）'}</small>{open&&<small>公称D650 / 上部＋20mm</small>}{usf&&<small>公称D700 / 閉取手＋35mm</small>}</dd></div>
   <div data-reference-summary="comparison-delta"><dt>元SKUとの差 W / D / H</dt><dd>{compare?<><strong>{compare.deltaMm.map(signed).join(' / ')}</strong><small>mm・置換しない</small></>:<><strong>比較元なし</strong><small>差寸法未設定</small></>}</dd></div>
   <div data-reference-summary="frame-residual"><dt>別仮枠の残寸法 幅 / 奥行</dt><dd>{m.frame?<><strong>{m.frame.sizeResidualMm.map(signed).join(' / ')}</strong><small>mm・離隔ではない</small></>:<><strong>仮枠未指定</strong><small>残寸法未設定</small></>}</dd></div>
   <div data-reference-summary="reference-price"><dt>{price.scope==='unknown-not-budget'?'メーカー資料参考価格':'メーカー資料参考（税抜・通常積算と別枠）'}</dt><dd>{price.scope==='unknown-not-budget'?<><strong>{usf?'価格は別資料':'価格未確認'}</strong><small>積算対象外</small></>:<><strong>{yen(price.yen)}</strong><small>{price.dateJst} JST</small></>}</dd></div>
  </dl>
  <div className="drw-constant-status" aria-label="閉じても表示する参考判定">
   <p className={m.footprint==='outside-reference'?'drw-warn':''}>{m.footprint==='inside-reference'?'参考外形内':'参考外形外'}（図上のみ） / 元什器・障害物との正面積重複 {positives.length}件{m.frame&&!m.frame.containsAabb?<strong className="drw-warn"> / 仮枠外</strong>:null}</p>
   <p className="drw-muted">実最大占有・可動・施工・支持・荷重未確認。元の設備要求は未充足。</p>{usf&&<p className="drw-muted">資料上2電源が必要。アイスクリームは専用冷凍庫。{m.sourceOpenEnvelopeArithmetic?.frameResidualMm.some(n=>n<0)&&<strong className="drw-warn" data-reference-open-deficit> 開図残 {m.sourceOpenEnvelopeArithmetic.frameResidualMm.map((n,i)=>n<0?`${i===0?'幅':'奥行'} ${mm(n)} mm`:'').filter(Boolean).join(' / ')}（作動余裕未確認）</strong>}</p>}
  </div>
  <details className="drw-result-details" data-reference-details={m.id}>
   <summary>詳細：公称・座標・重複・出典・未確認事項</summary>
   <dl className="drw-rows">
    <div><dt>公称 W×D×H</dt><dd>{m.candidate.nominalMm.map(mm).join(' × ')} mm</dd></div>
    <div><dt>{assumed?'推定閉静止モデル W×D×H':open?'前面開放・静止モデル W×D×H':'閉静止モデル W×D×H'}</dt><dd>{dimensions.map(mm).join(' × ')} mm</dd></div>
    {(assumed||open)&&m.candidate.sourceBodyWdMm&&<div><dt>胴部 W×D（資料）</dt><dd>{m.candidate.sourceBodyWdMm.map(mm).join(' × ')} mm</dd></div>}
    {open&&<div><dt>図面上部奥行（離隔ではない）</dt><dd>{mm(m.candidate.sourceCanopyDepthMm!)} mm（公称D650との差＋20mm）</dd></div>}
    {usf&&<><div data-reference-source-anchor><dt>モデルローカル公称中心 → 閉外形中心</dt><dd>X {mm(m.candidate.sourceClosedCenterOffsetMm![0])} / Y {mm(m.candidate.sourceClosedCenterOffsetMm![1])} mm（入力は回転前の閉参考矩形左上）</dd></div>
     <div data-reference-source-open><dt>開図資料値（離隔ではない）</dt><dd>{mm(m.candidate.sourceOpenDrawingWidthMm!)} × {mm(m.candidate.sourceOpenDrawingDepthMm!)} mm（幅は左右各11mm資料値を含む。開閉未実装）</dd></div>
     {m.sourceOpenEnvelopeArithmetic&&<div data-reference-open-arithmetic><dt>開図外接寸法の仮枠残（作動余裕ではない）</dt><dd>{m.sourceOpenEnvelopeArithmetic.frameResidualMm.map(signed).join(' / ')} mm</dd></div>}
     <div><dt>調整高資料値（未実装）</dt><dd>{mm(m.candidate.sourceAdjustHeightMinMm!)}〜{mm(m.candidate.sourceAdjustHeightMaxMm!)} mm</dd></div></>}
    {!usf&&m.candidate.sourceOpenDrawingDepthMm!==undefined&&<>
     <div data-reference-source-open><dt>開図資料値（離隔ではない）</dt><dd>奥行 {mm(m.candidate.sourceOpenDrawingDepthMm)} mm / {m.candidate.sourceOpenDrawingAngleDeg}° / 横方向資料 {mm(m.candidate.sourceOpenLateralReferenceMm!)} mm</dd></div>
     <div><dt>調整高資料値（未実装）</dt><dd>{mm(m.candidate.sourceAdjustHeightMinMm!)}〜{mm(m.candidate.sourceAdjustHeightMaxMm!)} mm</dd></div>
    </>}
    <div><dt>回転後図面外接矩形</dt><dd>{mm(a.maxX-a.minX)} × {mm(a.maxY-a.minY)} mm</dd></div>
    <div><dt>図面X範囲 / Y範囲</dt><dd>{mm(a.minX)}〜{mm(a.maxX)} / {mm(a.minY)}〜{mm(a.maxY)} mm</dd></div>
    <div><dt>床置モデル参考FL</dt><dd>{mm(m.flBottomMm)}〜{mm(m.flTopMm)} mm</dd></div>
    <div><dt>外形内判定（図上のみ）</dt><dd className={m.footprint==='outside-reference'?'drw-warn':''}>{m.footprint==='inside-reference'?'参考外形内':'参考外形外'}</dd></div>
    <div><dt>実最大占有 / 作動・保守余裕</dt><dd>未確認 / 未確認</dd></div>
   </dl>
   {compare&&<section className="drw-subsection" aria-label="既存SKU寸法比較"><h4>元SKUとの別製品比較</h4><p>{compare.originalMaker??'メーカー未確認'} / {compare.originalModel??'型番未確認'}　{compare.originalMm.map(mm).join(' × ')} mm</p><dl className="drw-rows"><div><dt>候補−元 W / D / H</dt><dd>{compare.deltaMm.map(signed).join(' / ')} mm</dd></div><div><dt>元の入力単価（概算用）</dt><dd>{compare.originalUserUnitCostYen===null?'入力資料未確認':yen(compare.originalUserUnitCostYen)}</dd></div><div><dt>元メーカー参考価格</dt><dd>未照合（差額・節約額は算出しない）</dd></div></dl><p>元の配置を置換・変更しません。</p></section>}
   {m.frame&&<section className="drw-subsection" aria-label="別仮枠参考寸法"><h4>別仮枠（施工離隔ではない）</h4><dl className="drw-rows"><div><dt>幅 / 奥行 残寸法</dt><dd>{m.frame.sizeResidualMm.map(signed).join(' / ')} mm</dd></div><div><dt>左 / 右 / 上 / 下</dt><dd>{m.frame.sideResidualMm.map(signed).join(' / ')} mm</dd></div><div><dt>図上外接矩形</dt><dd>{m.frame.containsAabb?'仮枠内':'仮枠外'}</dd></div></dl></section>}
   <section className="drw-subsection" aria-label="参考図上重複"><h4>図上重複の参考</h4><p>{positives.length}件の元什器・障害物との正面積重複（比較元・区画・未配置枠は別）</p>{m.overlaps.length>0&&<details><summary>外接矩形と回転矩形の内訳（{m.overlaps.length}件）</summary><ul className="drw-overlaps">{m.overlaps.map(h=><li key={h.kind+'-'+h.id}>{h.kind==='fixture'?'元什器':h.kind==='obstacle'?'元障害物':h.kind==='zone'?'区画参照':h.kind==='reference'?'別候補':'未配置枠参照'} {h.id}<small>{h.relation==='comparison-original'?'比較元・置換なし / ':''}外接矩形 {mm(h.aabbPositiveAreaMm2)} mm²・回転矩形 {mm(h.polygonPositiveAreaMm2)} mm²</small></li>)}</ul></details>}</section>
   <section className="drw-price" aria-label="候補メーカー参考価格の出典">{price.scope==='unknown-not-budget'?<><h4>メーカー資料参考価格</h4><strong>{usf?'価格は本寸法参考に含めません（積算対象外）':'価格未確認（積算対象外）'}</strong></>:<><h4>メーカー資料参考（税抜・通常積算と別枠）</h4><strong>{yen(price.yen)}</strong><span>{price.dateJst} JST</span><a href={price.sourceUrl} target="_blank" rel="noreferrer">価格資料</a></>}<small>税・送料・搬入・施工・実見積未確認。数量、概算、書類の合計へ追加しません。</small></section>
   <p><a href={m.candidate.sourceUrl} target="_blank" rel="noreferrer">製品・寸法資料</a>　{m.candidate.uncertainty}{assumed&&m.candidate.sourceFamilyPhotoUrl&&<>　<a href={m.candidate.sourceFamilyPhotoUrl} target="_blank" rel="noreferrer">系列写真・寸法図（部分開）</a></>}{(open||usf)&&m.candidate.sourceDrawingUrl&&<>　<a href={m.candidate.sourceDrawingUrl} target="_blank" rel="noreferrer">メーカー個別寸法図</a></>}</p><p className="drw-muted">{m.sourceRoutes==='not-materialized-in-project'?'保存図面に動線ルートは実体化されていません。':'動線の追加データは未検証です。'} 通路・開閉・支持・荷重・物理的適合・施工は未検証。元の設備要求は未充足のまま。</p>
  </details>
 </article>;
}
interface ViewProps {
 doc:Readonly<FloorplanDocument>;draft:ReferenceDraft;version?:WorkspaceVersion;selectedId?:string;loading:boolean;stale:boolean;error:string;canUndo:boolean;confirmClose:boolean;
 onDraft:(d:ReferenceDraft)=>void;onSubmit:(e:FormEvent)=>void;onSelect:(id:string)=>void;onNew:()=>void;onUndo:()=>void;onDelete:()=>void;onClose:()=>void;onDiscardClose:()=>void;onStay:()=>void;onExport:()=>void;onImport:(e:ChangeEvent<HTMLInputElement>)=>void;
}
export function DimensionReferenceWorkspaceView(p:ViewProps){
 const {doc,draft,version}=p,disabled=p.loading||p.stale||p.confirmClose||!version,c=dimensionReferenceCandidates().find(x=>x.candidateKey===draft.candidateKey);
 const udsScopeReady=!disabled&&openUdsReferenceSession(doc,draft.levelId).state==='ready-for-explicit-selection',openDraft=c?.modelPoseStatus==='open-front-empty',openReferenceVisible=openDraft||!!version?.measured.some(m=>m.candidate.modelPoseStatus==='open-front-empty');
 const patch=(v:Partial<ReferenceDraft>)=>p.onDraft({...draft,...v});
 const field=(label:string,key:'xMm'|'yMm'|'rotationDeg'|'frameX'|'frameY'|'frameW'|'frameD')=><label>{label}<input inputMode="decimal" value={draft[key]} onChange={e=>patch({[key]:e.target.value})} required/></label>;
 return <section className="drw-workspace" aria-label="未採用の寸法参考ワークスペース">
  <header className="drw-head"><div><p className="drw-muted">別ワークスペース / 原寸確認のみ</p><h2>寸法参考候補</h2><p>{doc.project.name}　元図面・通常什器・BOM・通常書類を変更しません。</p></div><button type="button" onClick={p.onClose}>閉じる</button></header>
  {p.confirmClose&&<div className="drw-confirm" role="alert"><p>未保存の参考試験を閉じますか？ 元の図面は変更されません。</p><button type="button" onClick={p.onStay}>続ける</button><button type="button" onClick={p.onDiscardClose}>参照だけ破棄して閉じる</button></div>}
  <p className="drw-notice">{udsScopeReady?'未採用候補のみ未登録・視覚HOLD。既登録秤は参考位置のみ。':'候補は未登録・視覚HOLD。'}{openReferenceVisible?'図上静止参考のみ':'図上閉静止参考のみ'}（実占有・施工・機能・支持・AAA品質は未確認）。通常の見積・図面・要求充足とは別です。</p>
  {p.stale&&<p role="alert" className="drw-error">基準図面が更新されました。保存・変更を停止しています。閉じて最新の図面から開き直してください。</p>}{p.error&&<p role="alert" className="drw-error">{p.error}</p>}{p.loading&&<p role="status">参照条件を確認中…</p>}
  {!disabled&&<SwdTabletopReference doc={doc} levelId={draft.levelId}/>}
  {!disabled&&<UdsTabletopReference doc={doc} levelId={draft.levelId}/>}
  <div className="drw-layout"><aside className="drw-controls"><form onSubmit={p.onSubmit}><fieldset disabled={disabled}><legend>{p.selectedId?'参考候補を編集':'参考候補を明示選択'}</legend>
   <label>候補（未採用）<select value={draft.candidateKey} onChange={e=>patch({candidateKey:e.target.value as ReferenceCandidateKey|''})} required><option value="">候補を選択</option>{dimensionReferenceCandidates().map(x=><option key={x.candidateKey} value={x.candidateKey}>{x.model} {modelSize(x).join('×')} mm{(x.candidateKey==='hr120b3'||x.candidateKey==='mrs180fwtr2'||x.candidateKey==='usf120at3')?'（閉参考）':x.modelPoseStatus==='assumed-closed'?'（原寸参考・閉推定）':x.modelPoseStatus==='open-front-empty'?'（前面開放・原寸参考）':''}</option>)}</select></label>
   {c&&<div className="drw-draft-source"><strong>{c.maker}　{c.sku}</strong><span>{(c.modelPoseStatus==='assumed-closed'||openDraft)?'原寸参考':'閉参考'} {modelSize(c).map(mm).join('×')} mm</span>{c.candidateKey==='hr120b3'&&<span>公称 {c.nominalMm.map(mm).join('×')} mm（固定閉取手＋33mm）</span>}{c.candidateKey==='mrs180fwtr2'&&<span>公称 {c.nominalMm.map(mm).join('×')} mm / 開図D {mm(c.sourceOpenDrawingDepthMm!)} mm（資料）</span>}{c.candidateKey==='usf120at3'&&<span>公称 {c.nominalMm.map(mm).join('×')} mm / 開図D {mm(c.sourceOpenDrawingDepthMm!)} mm（資料、作動余裕ではない）</span>}{openDraft&&<span>公称D650 / 図面上部D670（＋20mm）</span>}{c.referencePriceExTaxYen===null?<span>{c.candidateKey==='usf120at3'?'閉静止・視覚HOLD・価格は別資料（積算対象外）':<>{openDraft?'前面開放・空・消灯':'閉姿勢は推定'}・視覚HOLD・価格未確認（積算対象外）</>}</span>:<span>メーカー税抜資料 {yen(c.referencePriceExTaxYen)}（{c.priceObservedJst}）</span>}<a href={c.sourceUrl} target="_blank" rel="noreferrer">原寸の製品資料</a> {c.priceSourceUrl!==null&&<a href={c.priceSourceUrl} target="_blank" rel="noreferrer">価格資料</a>}</div>}
   <label>対象階<select value={draft.levelId} onChange={e=>patch({levelId:e.target.value,comparisonId:''})} required>{doc.levels.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
   <label>元SKU比較（置換しない）<select value={draft.comparisonId} onChange={e=>patch({comparisonId:e.target.value})}><option value="">比較元なし</option>{eligibleComparisonFixtures(doc,draft.levelId).map(f=><option key={f.id} value={f.id}>{f.name} ({f.model??'型番不明'})</option>)}</select></label>
   <button type="button" disabled={!draft.comparisonId} onClick={()=>p.onDraft(draftAtComparison(draft,doc))}>元配置のX/Y・回転を入力</button><div className="drw-input-grid">{field('X (mm)','xMm')}{field('Y (mm)','yMm')}{field('回転 (度)','rotationDeg')}</div>
   <label className="drw-check"><input type="checkbox" checked={draft.frameEnabled} onChange={e=>patch({frameEnabled:e.target.checked})}/>別仮枠を参考入力</label>
   {draft.frameEnabled&&<div className="drw-input-grid">{field('仮枠 X (mm)','frameX')}{field('仮枠 Y (mm)','frameY')}{field('仮枠 幅 (mm)','frameW')}{field('仮枠 奥行 (mm)','frameD')}</div>}
   <div className="drw-actions"><button type="submit" className="drw-primary" disabled={!c}>{p.selectedId?'参考だけ更新':'寸法参考に追加'}</button>{p.selectedId&&<button type="button" onClick={p.onNew}>新規入力</button>}</div></fieldset></form>
   <div className="drw-pilots">{(['bw186n','to500-sa1208','hr120b3','mrs180fwtr2','usf120at3'] as const).map(k=>{const d=pilotDraft(doc,k);return d&&<button type="button" key={k} disabled={disabled} onClick={()=>{p.onNew();p.onDraft(d);}}>{k==='bw186n'?'BW 天板高の比較を入力':k==='to500-sa1208'?'TO-500 別仮枠の試験を入力':k==='hr120b3'?'HR-120B3 深型比較を入力':k==='usf120at3'?'USF-120AT3 冷凍枠の参考を入力':'MRS-180FWTR2 冷凍枠の参考を入力'}（追加前）</button>;})}</div></aside>
   <section className="drw-main" aria-label="参考図と寸法結果"><div className="drw-tools"><h3>参考図・{version?.sidecar.entries.length??0}件</h3><div><button type="button" disabled={disabled||!p.canUndo} onClick={p.onUndo}>参考の元に戻す</button><button type="button" disabled={disabled||!p.selectedId} onClick={p.onDelete}>選択した参考を削除</button></div></div>
   <ReferencePlan doc={doc} levelId={draft.levelId} version={version}/>
   <div className="drw-gaps"><strong>既存未配置要件 {doc.project.planningReference?.gaps.length??0}件（状態を変更しない）</strong>{doc.project.planningReference?.gaps.length?<details><summary>元の不足一覧</summary><ul>{doc.project.planningReference.gaps.map(g=><li key={g.key}>{g.label} — 未配置参考</li>)}</ul></details>:null}</div>
   {!disabled&&<Checkout1800Reference doc={doc} levelId={draft.levelId}/>}
   {version?.measured.length?version.measured.map(m=><div key={m.id} className={p.selectedId===m.id?'drw-selected':'drw-card-shell'}><button type="button" disabled={disabled} aria-pressed={p.selectedId===m.id} onClick={()=>p.onSelect(m.id)}>この参考を選択・編集</button><DimensionReferenceMeasurementCard measurement={m}/></div>):<p className="drw-empty">まだ候補はありません。選択して「寸法参考に追加」を押してください。</p>}{!disabled&&<NordenBirchNominalPoseReference/>}</section></div>
  <footer className="drw-footer"><div><strong>寸法参考試験だけのファイル</strong><p>元図面の保存・読込・書類出力とは別です。現在図面と完全一致する参照試験だけ復元します。</p></div><button type="button" disabled={disabled} onClick={p.onExport}>参照試験JSONを保存</button><label className="drw-file">参照試験JSONを読み込む（参照のみ置換）<input type="file" aria-label="参照試験JSONを読み込む" accept=".json,application/json" disabled={disabled} onChange={p.onImport}/></label></footer>
 </section>;
}
export interface DimensionReferenceWorkspaceProps {readonly document:Readonly<FloorplanDocument>;readonly rawDocument:string;readonly initialLevelId?:string;readonly onClose:()=>void;readonly requestCloseRef?:RefObject<(()=>void)|null>;}
export function DimensionReferenceWorkspace({document,rawDocument,initialLevelId,onClose,requestCloseRef}:DimensionReferenceWorkspaceProps){
 const [base]=useState(()=>({raw:rawDocument,doc:referenceDocumentMatches(rawDocument,document)?JSON.parse(rawDocument) as Readonly<FloorplanDocument>:null}));
 const valid=!!base.doc&&referenceDocumentMatches(base.raw,document)&&base.raw===rawDocument;
 const [history,setHistory]=useState<WorkspaceHistory>([]),[draft,setDraft]=useState<ReferenceDraft>(()=>blankReferenceDraft(document.levels.some(l=>l.id===initialLevelId)?initialLevelId!:document.levels[0]?.id??'')),[selected,setSelected]=useState<string|undefined>();
 const [busy,setBusy]=useState(true),[error,setError]=useState(''),[confirmClose,setConfirmClose]=useState(false),[saved,setSaved]=useState('');
 const active=useRef(false),seq=useRef(0),busyRef=useRef(true),validRef=useRef(valid);validRef.current=valid;const version=current(history);
 useEffect(()=>{
  active.current=true;busyRef.current=true;const ticket=++seq.current;
  if(!base.doc){setError(referenceFailureLabel('invalid-base'));setBusy(false);busyRef.current=false;}
  else void referenceVersionForEntries(base.raw,base.doc,[]).then(r=>{if(!active.current||seq.current!==ticket)return;if(r.ok&&validRef.current)setHistory([r.value]);else setError(referenceFailureLabel(r.ok?'base-mismatch':r.reason));setBusy(false);busyRef.current=false;});
  return()=>{active.current=false;++seq.current;};
 },[base]);
 const isCurrent=(ticket:number)=>active.current&&seq.current===ticket&&validRef.current;
 const begin=()=>{if(busyRef.current||!validRef.current||!base.doc||!version)return undefined;busyRef.current=true;setBusy(true);setError('');return ++seq.current;};
 const end=(ticket:number)=>{if(active.current&&seq.current===ticket){busyRef.current=false;setBusy(false);}};
 function resetDraft(){setSelected(undefined);setDraft(blankReferenceDraft(draft.levelId));}
 async function change(entries:unknown,after?:()=>void){const ticket=begin();if(ticket===undefined||!base.doc)return;try{const r=await referenceVersionForEntries(base.raw,base.doc,entries);if(!isCurrent(ticket))return;if(r.ok){setHistory(h=>pushReferenceVersion(h,r.value));after?.();}else setError(referenceFailureLabel(r.reason));}catch{if(isCurrent(ticket))setError(referenceFailureLabel('invalid-sidecar'));}finally{end(ticket);}}
 function submit(e:FormEvent){e.preventDefault();if(!version)return;const id=selected??nextReferenceId(version.sidecar.entries),r=entryFromDraft(draft,id);if(!r.ok){setError(referenceFailureLabel(r.reason));return;}const entries=selected?version.sidecar.entries.map(v=>v.id===selected?r.value:v):[...version.sidecar.entries,r.value];void change(entries,()=>{setSelected(id);setDraft(draftFromEntry(r.value));});}
 function select(id:string){const e=version?.sidecar.entries.find(x=>x.id===id);if(e){setSelected(id);setDraft(draftFromEntry(e));}}
 function remove(){if(version&&selected)void change(version.sidecar.entries.filter(x=>x.id!==selected),resetDraft);}
 function undo(){if(busyRef.current||!validRef.current)return;setHistory(h=>undoReferenceVersion(h));resetDraft();setError('');}
 async function loadFile(e:ChangeEvent<HTMLInputElement>){const file=e.target.files?.[0];e.target.value='';if(!file)return;if(file.size>256000){setError(referenceFailureLabel('invalid-sidecar'));return;}const ticket=begin();if(ticket===undefined||!base.doc)return;try{const r=await referenceVersionFromFile(await file.text(),base.raw,base.doc);if(!isCurrent(ticket))return;if(r.ok){setHistory(h=>pushReferenceVersion(h,r.value));setSaved(JSON.stringify(r.value.sidecar));resetDraft();}else setError(referenceFailureLabel(r.reason));}catch{if(isCurrent(ticket))setError(referenceFailureLabel('invalid-sidecar'));}finally{end(ticket);}}
 async function saveFile(){const ticket=begin();if(ticket===undefined||!version||!base.doc)return;try{const r=await exportDimensionReferenceSidecar(version.sidecar,base.raw,base.doc);if(!isCurrent(ticket))return;if(!r.ok){setError(referenceFailureLabel(r.reason));return;}const url=URL.createObjectURL(new Blob([r.value],{type:'application/json'}));const a=window.document.createElement('a');a.href=url;a.download='floorplan-dimension-reference.json';window.document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setSaved(JSON.stringify(version.sidecar));}catch{if(isCurrent(ticket))setError('参照試験JSONをダウンロードできませんでした。元図面は変更していません。');}finally{end(ticket);}}
 function discardClose(){++seq.current;onClose();}
 function requestClose(){const entry=version?.sidecar.entries.find(e=>e.id===selected);const draftDirty=JSON.stringify(draft)!==JSON.stringify(entry?draftFromEntry(entry):blankReferenceDraft(draft.levelId));const planDirty=saved?JSON.stringify(version?.sidecar)!==saved:(version?.sidecar.entries.length??0)>0;if(planDirty||draftDirty||busyRef.current)setConfirmClose(true);else discardClose();}
 useImperativeHandle(requestCloseRef,()=>requestClose);
 return <DimensionReferenceWorkspaceView doc={base.doc??document} draft={draft} version={version} selectedId={selected} loading={busy} stale={!valid} error={error} canUndo={history.length>1} confirmClose={confirmClose} onDraft={setDraft} onSubmit={submit} onSelect={select} onNew={resetDraft} onUndo={undo} onDelete={remove} onClose={requestClose} onDiscardClose={discardClose} onStay={()=>setConfirmClose(false)} onExport={()=>void saveFile()} onImport={e=>void loadFile(e)}/>;
}
