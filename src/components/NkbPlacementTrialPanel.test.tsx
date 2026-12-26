import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {nkb120PlacementTrial} from '../lib/nkb120PlacementTrial';
import {NkbPlacementTrialPanel,type NkbPlacementTrialControls} from './NkbPlacementTrialPanel';
import {PlanningReservationOverlay} from './PlanningReservationReference';
const nop=()=>{};
async function load():Promise<FloorplanDocument>{let result:FloorplanDocument|null=null;expect(await loadBusinessSample('bakery',false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);if(!result)throw Error('sample failed');return result;}
describe('NKB trial explicit button and separate ghost',()=>{
 it('preview-only not yet committed, negative rotation disabled, original reservation retained',async()=>{
  const doc=await load(),before=JSON.stringify(doc),request={activeLevelId:'level_ground',gapKey:'bread1',rotationDeg:0,readOnly:false};
  const a=nkb120PlacementTrial(doc,request),b=nkb120PlacementTrial(doc,{...request,rotationDeg:90});
  expect(a.state).toBe('preview-only');expect(b.state).toBe('hold');
  const controls:NkbPlacementTrialControls={readOnly:false,rotation:0,trial:a,pending:false,notice:null,onRotation:nop,onPreview:nop,onCancel:nop,onCommit:nop};
  const ui=renderToStaticMarkup(<NkbPlacementTrialPanel controls={controls}/>);expect(ui).toContain('残 +200 / +50 mm');expect(ui).toContain('価格 見積必要');expect(ui).toContain('候補1台・未計上');expect(ui).toContain('要求充足／施工未確認');
  expect(ui.match(/<button[^>]+data-role="nkb-trial-commit"[^>]*>/)?.[0]).not.toContain('disabled');
  expect(ui).toMatch(/data-role="nkb-trial-preview" class="secondary"/);expect(ui).toMatch(/data-role="nkb-trial-cancel" class="secondary"/);expect(ui).toMatch(/data-role="nkb-trial-commit" class="primary"/);expect(ui).toContain('color-scheme:dark');
  const negative=renderToStaticMarkup(<NkbPlacementTrialPanel controls={{...controls,trial:b,rotation:90}}/>);expect(negative).toContain('−550 mm');expect(negative.match(/<button[^>]+data-role="nkb-trial-commit"[^>]*>/)?.[0]).toContain('disabled');
  const readonly=renderToStaticMarkup(<NkbPlacementTrialPanel controls={{...controls,readOnly:true}}/>);expect(readonly.match(/<button[^>]+data-role="nkb-trial-commit"[^>]*>/)?.[0]).toContain('disabled');
  const overlay=(key:string,status:'original-layout'|'edited-layout',trial:typeof a)=>renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:doc.project.planningReference!,status,selectedKey:key,nkbTrial:trial}} project={doc.project} activeLevelId="level_ground" scale={100}/></svg>);
  expect(overlay('bread1','original-layout',a)).toContain('data-role="nkb-trial-ghost"');expect(overlay('bread2','original-layout',a)).not.toContain('data-role="nkb-trial-ghost"');expect(overlay('bread1','edited-layout',a)).not.toContain('data-role="nkb-trial-ghost"');
  expect(overlay('bread1','original-layout',a)).toContain('data-rect-mm="350,6500,1400,650"');expect(JSON.stringify(doc)).toBe(before);
 });
});
