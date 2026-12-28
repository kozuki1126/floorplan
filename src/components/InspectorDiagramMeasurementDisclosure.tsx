import './InspectorDiagramMeasurementDisclosure.css';
import type {ReactNode} from 'react';
import type {measureFloorFixturePair,measureFloorFixtureWall} from '../lib/fixturePlacement';
import {formatLengthInput} from '../lib/units';

type Target={id:string;name:string};
type Pair=ReturnType<typeof measureFloorFixturePair>;
type Wall=ReturnType<typeof measureFloorFixtureWall>;
const relation=(value:NonNullable<Pair>['relation'])=>value==='overlapping'?'重なり':value==='touching'?'接触':'離隔あり';
const gap=(value:number)=>value>0&&value<.0001?'< 0.1':formatLengthInput(value,'mm');
const mm=(value:number)=>formatLengthInput(value,'mm');
const targetLabel=(target:Target)=>`${target.name||'名称未設定'}（${target.id}）`;

/** Presentation only. All measured numbers are the existing Inspector results.
 * Keep every active readout and uncertainty visible in the closed summary.
 * Child selects and existing result/status cards remain the original DOM. */
export function InspectorDiagramMeasurementDisclosure({fixtureCount,wallCount,pairTarget,pairResult,wallTarget,wallResult,nominalReference=false,children}:{
 fixtureCount:number;wallCount:number;
 pairTarget:Target|null;pairResult:Pair;
 wallTarget:Target|null;wallResult:Wall;
 nominalReference?:boolean;children:ReactNode;
}){
 if(fixtureCount===0&&wallCount===0)return null;
 return <details className="model-reference-details inspector-diagram-measurement" data-role="inspector-diagram-measurement-disclosure">
  <summary onKeyDown={event=>{
    // Native Enter/Space only. Do not take over Escape, Tab or child select keys
    // from the existing parent drawer and native controls.
    if(event.key==='Enter'||event.key===' '||event.code==='Space')event.stopPropagation();
  }}>
   <span className="inspector-diagram-measurement-summary">
    <strong>図面測定</strong>
    <span data-role="diagram-measurement-counts">什器候補 {fixtureCount} ／ 壁候補 {wallCount}</span>
    <small data-role="diagram-measurement-safety">図面外形のみ／他障害物・壁継手・開口・通行・施工安全未確認／設計変更なし</small>
    {nominalReference&&<small className="diagram-measurement-nominal" data-role="diagram-measurement-nominal">公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。</small>}
    {(pairTarget||wallTarget)&&<span className="diagram-measurement-closed-results" data-role="diagram-measurement-closed-results">
     {pairTarget&&<span data-role="diagram-measurement-pair-result">
      <strong title={targetLabel(pairTarget)}>什器：{pairTarget.name||'名称未設定'}<span className="sr-only">（ID {pairTarget.id}）</span></strong>
      {pairResult?<><span>外形最短距離 {gap(pairResult.gap)} mm ／ {relation(pairResult.relation)}</span>
       <span>中心間距離 {mm(pairResult.centerDistance)} mm</span>
       <span>中心差（対象−選択）X {mm(pairResult.centerDx)} / Y {mm(pairResult.centerDy)} mm</span></>:<span>測定未確認</span>}
     </span>}
     {wallTarget&&<span data-role="diagram-measurement-wall-result">
      <strong title={targetLabel(wallTarget)}>壁：{wallTarget.name||'名称未設定'}<span className="sr-only">（ID {wallTarget.id}）</span></strong>
      {wallResult?<><span>壁外形までの最短距離 {gap(wallResult.gap)} mm ／ {relation(wallResult.relation)}</span>
       <span>壁の長さ / 厚さ {mm(wallResult.wallLength)} / {mm(wallResult.wallThickness)} mm</span></>:<span>測定未確認</span>}
     </span>}
    </span>}
   </span>
  </summary>
  <div className="model-reference-detail-body inspector-diagram-measurement-body" data-role="diagram-measurement-expanded">{children}</div>
 </details>;
}
