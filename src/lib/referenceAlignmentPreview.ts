import type {Fixture,Selection,EntitySelection} from '../types';
import {planFloorFixtureReferenceAlignment,type FloorFixtureReferenceDatum} from './fixturePlacement';
import {planExactFloorFixtureCenter,type FixturePlacementContext,type ExactFloorCenterResult} from './fixtureAutoPlacement';

type WarningReason=Extract<ExactFloorCenterResult,{ok:false}>['reason'];
export type ReferenceAlignmentPreview=
 | {status:'invalid'}
 | {status:'unchanged'|'clear';patch:Partial<Fixture>}
 | {status:'warning';patch:Partial<Fixture>;reason:WarningReason;blocker?:string};

/** Advisory preflight only. Retain the exact old one-axis patch even when the separate
 * planar checker warns; never substitute its candidate or imply construction safety. */
export function previewFloorReferenceAlignment(source:Fixture,reference:Fixture,datum:FloorFixtureReferenceDatum,context:FixturePlacementContext):ReferenceAlignmentPreview {
 if(source.levelId!==context.levelId||reference.levelId!==context.levelId
  ||context.fixtures.filter(f=>f.id===source.id).length!==1||context.fixtures.filter(f=>f.id===reference.id).length!==1
  ||!context.levels.some(l=>l.id===context.levelId&&!l.locked))return {status:'invalid'};
 const patch=planFloorFixtureReferenceAlignment(source,context.fixtures,reference,datum);
 if(!patch)return {status:'invalid'};
 const x=patch.x??source.x,y=patch.y??source.y;
 if(Math.abs(x-source.x)<1e-9&&Math.abs(y-source.y)<1e-9)return {status:'unchanged',patch};
 const result=planExactFloorFixtureCenter(source,{x:x+source.width/2,y:y+source.depth/2},context);
 return result.ok?{status:'clear',patch}:{status:'warning',patch,reason:result.reason,blocker:result.blocker};
}
export function referenceAlignmentWarningMessage(value:Extract<ReferenceAlignmentPreview,{status:'warning'}>):string{
 const names={invalid:'幾何判定未確認',outside:'建物外形・空洞の外側',fixture:'他の床置き什器と重なり',wall:'壁外形と重なり',obstacle:'障害物と重なり',core:'階段・EV等と重なり'} as const;
 return names[value.reason]+(value.blocker?'：'+value.blocker:'');
}
/** Immutable document ownership and exact selection/tab/level/mode generations at preflight. */
export interface ReferenceAlignmentOwnership {
 document:object;selection:Selection;selections:readonly EntitySelection[];levelId:string;levelGeneration:number;modeGeneration:number;editing:boolean;topologyPending:boolean;editTab:boolean;
}
export function referenceAlignmentStillCurrent(before:ReferenceAlignmentOwnership,after:ReferenceAlignmentOwnership,id:string):boolean{
 return before.document===after.document&&before.selection===after.selection&&before.selections===after.selections
 &&before.levelId===after.levelId&&before.levelGeneration===after.levelGeneration&&before.modeGeneration===after.modeGeneration
 &&after.editing&&!after.topologyPending&&after.editTab
 &&after.selection?.type==='fixture'&&after.selection.id===id&&after.selections.length===1&&after.selections[0]?.type==='fixture'&&after.selections[0]?.id===id;
}
export function referenceAlignmentSameWarning(a:ReferenceAlignmentPreview,b:ReferenceAlignmentPreview):boolean{
 return a.status==='warning'&&b.status==='warning'&&a.reason===b.reason&&a.blocker===b.blocker&&a.patch.x===b.patch.x&&a.patch.y===b.patch.y;
}
