import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {SAR350_TRIAL_SAMPLE_IDS,sar350PlacementTrial,type Sar350PlacementTrial} from '../lib/sar350PlacementTrial';
import {PlanningReservationPanel,PlanningReservationOverlay} from './PlanningReservationReference';
import {Sar350PlacementPreviewPanel,sar350PreviewRoute1,type Sar350PlacementPreviewControls} from './Sar350PlacementPreviewPanel';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);
 if(!doc)throw Error('sample failed');return doc;
}
const noop=()=>{};
const req=(rotationDeg=180)=>({activeLevelId:'level_ground',gapKey:'chilled',rotationDeg,readOnly:false});
const controls=(trial:Sar350PlacementTrial|null=null,readOnly=false):Sar350PlacementPreviewControls=>({trial,rotation:trial?.candidate?.rotationDeg??180,readOnly,onRotation:noop,onPreview:noop,onCancel:noop});
const panel=(d:FloorplanDocument,key:string,c=controls(),visible=true,status:'original-layout'|'edited-layout'='original-layout')=>renderToStaticMarkup(<PlanningReservationPanel reference={d.project.planningReference!} status={status} project={d.project} activeLevelId="level_ground" visible={visible} selectedKey={key} onToggle={noop} onSelect={noop} sar350PreviewControls={c}/>);
describe('SAR350 native registered unit preview and original route overlay only',()=>{
 it.each(SAR350_TRIAL_SAMPLE_IDS)('%s source case 180° preview, route1 source rect, no insertion',async id=>{
  const d=await load(id),before=JSON.stringify(d),reference=d.project.planningReference!,trial=sar350PlacementTrial(d,req()),cvs=id==='convenience';
  expect(trial.state).toBe('preview-only');const html=panel(d,'chilled',controls(trial));
  for(const t of ['sar350-placement-preview','sar350-preview-rotation','sar350-preview-result','sar350-preview-cancel',cvs?'残 +7510 / +250 mm':'残 +7610 / +350 mm','図上の干渉 0件',cvs?'元動線1まで 175 mm（図上）':'元動線1まで 275 mm（図上）','前開口','候補1台・未計上','¥1,373,000'])expect(html).toContain(t);
  expect(html).not.toContain('この位置で試験追加');expect(html).not.toContain('sar350-preview-commit');
  // Existing readout remains read-only; controls are a sibling after its disclosure, not injected inside the original arithmetic.
  const disclosure=html.match(/<details data-role="bl008-chilled-comparison"[\s\S]*?<\/details>/)?.[0];expect(disclosure).toBeTruthy();expect(disclosure).not.toMatch(/<(button|input|select|form|textarea)\b/);
  const overlay=(level='level_ground',selectedKey='chilled',status:'original-layout'|'edited-layout'='original-layout')=>renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference,status,selectedKey,sar350Trial:trial}} project={d.project} activeLevelId={level} scale={100}/></svg>);
  expect(overlay()).toContain('data-role="sar350-preview-ghost" data-state="preview-only" aria-hidden="true" pointer-events="none"');
  const route=cvs?[3300,1150,8500,1250]:[300,5100,17400,1050];expect(sar350PreviewRoute1(reference,trial)).toEqual(route);
  expect(overlay()).toContain('data-role="sar350-preview-source-route1" data-rect-mm="'+route.join(',')+'"');
  const arrow=overlay().match(/data-role="sar350-preview-front-arrow" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/);
  expect(arrow).not.toBeNull();(cvs?[7.5,.675,7.5,.915]:[9.15,4.525,9.15,4.765]).forEach((v,i)=>expect(Number(arrow?.[i+1])).toBeCloseTo(v,12));
  expect(overlay('other')).not.toContain('sar350-preview-ghost');expect(overlay('level_ground','deli')).not.toContain('sar350-preview-ghost');expect(overlay('level_ground','chilled','edited-layout')).not.toContain('sar350-preview-ghost');
  expect(JSON.stringify(d)).toBe(before);
 });
 it('explicit wrong direction and nominal overrun have distinct HOLD, no false route clearance',async()=>{
  const a=await load('convenience'),b=await load('mini-super');
  for(const [doc,angle,reason,text] of [[a,0,'source-run-front-orientation','向きHOLD'],[a,90,'outside-or-touching-reservation','仮枠超過'],[b,90,'source-run-front-orientation','向きHOLD']] as const){
   const trial=sar350PlacementTrial(doc,req(angle));expect(trial).toMatchObject({state:'hold',reason});
   const html=renderToStaticMarkup(<Sar350PlacementPreviewPanel controls={controls(trial)}/>);expect(html).toContain(text);expect(html).not.toContain('図上の干渉 0件');expect(html).not.toContain('sar350-preview-route-distance');expect(html).not.toContain('試験追加');
   const reference=doc.project.planningReference!,ghost=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference,status:'original-layout',selectedKey:'chilled',sar350Trial:trial}} project={doc.project} activeLevelId="level_ground" scale={100}/></svg>);
   expect(ghost).toContain('data-role="sar350-preview-ghost" data-state="hold"');expect(ghost).toContain('stroke="#b45309"');expect(ghost).toContain('sar350-preview-source-route1');
  }
  const closed=renderToStaticMarkup(<Sar350PlacementPreviewPanel controls={controls(null,true)}/>);expect(closed).not.toContain('sar350-preview-result');expect(closed).not.toContain('sar350-preview-cancel');expect(closed.match(/disabled=""/g)).toHaveLength(2);
 });
 it('deli/other cases/derived nine-SAR no chilled / stale / invisible controls and route absent',async()=>{
  const mini=await load('mini-super'),nine=await load('convenience-open-chilled-trial'),cvs=await load('convenience');
  expect(panel(mini,'deli')).not.toContain('sar350-placement-preview');expect(panel(nine,'chilled')).not.toContain('sar350-placement-preview');expect(panel(cvs,'cash')).not.toContain('sar350-placement-preview');expect(panel(cvs,'chilled',controls(),false)).not.toContain('sar350-placement-preview');expect(panel(cvs,'chilled',controls(),true,'edited-layout')).not.toContain('sar350-placement-preview');
  const trial=sar350PlacementTrial(cvs,req());expect(sar350PreviewRoute1(mini.project.planningReference!,trial)).toBeNull();
  expect(nine.fixtures.filter(f=>f.assetPresetId==='panasonic-sar350tvc-open-three-shelf-glass-sides')).toHaveLength(9);
 });
});
