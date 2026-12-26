/** Compact read-only nominal pose comparison. No document, draft, sidecar,
 * placement, registry, export or edit callback accepted. New sources need a
 * separately validated pure adapter; only NORDEN birch is currently exposed.
 */
import {compareNordenBirchBodyAnchoredPoses,NORDEN_BIRCH_REFERENCE_SKU,type NordenBirchPose}from '../lib/nordenBirchBodyAnchorReference';
import './DimensionNominalPoseReference.css';

type PoseRow=Readonly<{id:string;label:string;widthMm:number;minXMm:number;maxXMm:number;centerXMm:number;rawReference:boolean;syntheticOverlapMm2:number;syntheticRelation:string;bodyShiftMm:number}>;
type NominalPosePresentation=Readonly<{id:string;title:string;sku:string;depthMm:number;heightMm:number;bodyX:number;bodyY:number;rows:readonly PoseRow[];syntheticDescription:string;sourceUrl:string;assemblyUrl:string}>;
const byPose:Readonly<Record<NordenBirchPose,string>>=Object.freeze({folded:'折畳み','left-open':'左片翼','right-open':'右片翼','both-open':'両翼'});
const fmt=(x:number)=>new Intl.NumberFormat('ja-JP',{maximumFractionDigits:1}).format(x);
const signed=(x:number)=>x===0?'0':x>0?'+'+fmt(x):fmt(x);
function sourceNordenBirch():NominalPosePresentation|null{
 const r=compareNordenBirchBodyAnchoredPoses({sku:NORDEN_BIRCH_REFERENCE_SKU,scope:'synthetic-reference-only',bodyReferenceMm:{x:0,y:0},quarterTurnCCW:0,
  exteriorCenterReferencePose:'right-open',obstacles:[{id:'synthetic-right',scope:'synthetic-assumption-only',bounds:{minX:400,minY:-100,maxX:550,maxY:100}}]});
 if(!r.ok)return null;
 const m=r.manifest;
 if(m.rows.length!==4||m.rows.some(row=>row.worldBodyReferenceMm.x!==0||row.worldBodyReferenceMm.y!==0||row.syntheticObstacleRelations.length!==1||row.hypotheticalBodyShiftIfReferenceExteriorCenterHeldMm===null||row.sourceNominalWidthDepthHeightMm[1]!==800||row.sourceNominalWidthDepthHeightMm[2]!==740))return null;
 return Object.freeze({id:'norden-birch-80423883',title:'NORDEN バーチ',sku:m.sku,depthMm:m.rows[0]!.sourceNominalWidthDepthHeightMm[1],heightMm:m.rows[0]!.sourceNominalWidthDepthHeightMm[2],bodyX:m.worldBodyReferenceMm.x,bodyY:m.worldBodyReferenceMm.y,rows:Object.freeze(m.rows.map(row=>Object.freeze({
  id:row.pose,label:byPose[row.pose],widthMm:row.sourceNominalWidthDepthHeightMm[0],minXMm:row.worldNominalBoundsMm.minX,maxXMm:row.worldNominalBoundsMm.maxX,centerXMm:row.worldExteriorCenterMm.x,
  rawReference:row.rawReference!==null,syntheticOverlapMm2:row.syntheticObstacleRelations[0]!.overlapAreaMm2,syntheticRelation:row.syntheticObstacleRelations[0]!.kind,bodyShiftMm:row.hypotheticalBodyShiftIfReferenceExteriorCenterHeldMm!.x,
 }))),syntheticDescription:'X +400〜+550 / Y -100〜+100 mm',sourceUrl:m.source.product,assemblyUrl:m.source.assembly});
}
const norden=sourceNordenBirch();
/** View-only display, semantic list plus schematic X projection; data is
 * derived by source adapter, never a document or editable placement model.
 */
function NominalPoseComparisonDisclosure({model:m}:{model:NominalPosePresentation}){
 const minX=Math.min(...m.rows.map(r=>r.minXMm)),maxX=Math.max(...m.rows.map(r=>r.maxXMm)),pad=Math.max(30,(maxX-minX)*.04);
 const overlaps=m.rows.filter(r=>r.syntheticOverlapMm2>0),separated=m.rows.filter(r=>r.syntheticRelation==='separated-nominal-envelopes'),touching=m.rows.filter(r=>r.syntheticRelation==='touching-nominal-envelopes'),shift=m.rows.filter(r=>r.bodyShiftMm!==0);
 return <details className="drw-pose-reference" data-nominal-pose-reference={m.id}>
  <summary>家具：姿勢別の公称外形比較（{m.title}）</summary>
  <div className="drw-pose-content">
   <div className="drw-pose-head"><strong>{m.title} {m.sku}</strong><small>奥行 {fmt(m.depthMm)} / 高さ {fmt(m.heightMm)} mm（全姿勢の公称）</small></div>
   <p className="drw-pose-anchor">本体基準 X {signed(m.bodyX)} / Y {signed(m.bodyY)} mm 固定 <small>（公称の折畳み外形中心）</small></p>
   <figure className="drw-pose-bars" aria-label="本体基準と各姿勢のX公称外形の比較">
    <svg viewBox={`${minX-pad} 0 ${maxX-minX+2*pad} 224`} preserveAspectRatio="none" role="img" aria-label="X外形模式：中心線は本体基準、点は各外形中心。奥行は共通。">
     <line x1={m.bodyX} x2={m.bodyX} y1={6} y2={218} className="drw-pose-axis" vectorEffect="non-scaling-stroke"/>
     {m.rows.map((r,i)=><g key={r.id} data-nominal-pose-bar={r.id}>
      <rect x={r.minXMm} y={12+i*54} width={r.widthMm} height={36} rx={3} className="drw-pose-envelope" vectorEffect="non-scaling-stroke"/>
      <circle cx={r.centerXMm} cy={30+i*54} r={14} className="drw-pose-center" vectorEffect="non-scaling-stroke"/>
     </g>)}
    </svg>
    <figcaption>上から折畳み・左片翼・右片翼・両翼／線：本体基準　点：外形中心（X方向のみ）</figcaption>
   </figure>
   <ul className="drw-pose-rows" aria-label="姿勢別公称外形と中心">
    {m.rows.map(r=><li key={r.id} data-nominal-pose-row={r.id}>
     <div className="drw-pose-rowhead"><strong>{r.label}</strong><strong>{fmt(r.widthMm)} mm</strong></div>
     <div className="drw-pose-extent">X {signed(r.minXMm)}〜{signed(r.maxXMm)} / 外形中心 {signed(r.centerXMm)} mm</div>
     <small className="drw-pose-model">{r.rawReference?'右片翼の静止原寸候補あり・未登録・視覚HOLD':'公称外形のみ・モデル未生成'}</small>
    </li>)}
   </ul>
   <section className="drw-pose-synthetic" aria-label="仮想矩形の算術比較のみ">
    <strong>仮想矩形（元図面・実障害物ではない）</strong>
    <small>{m.syntheticDescription}</small>
    <span>{overlaps.map(r=>`${r.label} ${fmt(r.syntheticOverlapMm2)} mm²`).join(' / ')} 公称矩形重複</span>
    {separated.length>0&&<span>{separated.map(r=>r.label).join('・')}　公称矩形重複なし</span>}{touching.length>0&&<span>{touching.map(r=>r.label).join('・')}　公称矩形接触（離隔ではない）</span>}
   </section>
   <p className="drw-pose-warning">右片翼の外形中心を固定した場合の仮想的な本体ずれ：{shift.map(r=>`${r.label} ${signed(r.bodyShiftMm)}`).join(' / ')} mm。移動は実行しません。</p>
   <p className="drw-pose-note">姿勢・片翼左右は公称外形の算術参考。実配置・動作・干渉・通路・支持・施工・安全・価格は未確認。元図面・既存白SKU・参照試験JSONを変更しません。</p>
   <div className="drw-pose-links"><a href={m.sourceUrl} target="_blank" rel="noreferrer">公称寸法資料</a><a href={m.assemblyUrl} target="_blank" rel="noreferrer">組立資料</a></div>
  </div>
 </details>;
}
export function NordenBirchNominalPoseReference(){
 // Adapter is exact fixed source/synthetic inputs above; no dynamic input.
 return norden?<NominalPoseComparisonDisclosure model={norden}/>:null;
}
