/** Extra source-only layout readout; not a fixture, position proposal, clearance,
 * assembly join, support, physical qualification, quantities or money. */
import type {SamplePlanningReferenceV1,SamplePlanningGap,StoreProject} from '../types';
import {drawablePlanningGap,type PlanningReferenceStatus} from './planningReservationReference';
import {mbco4ePlanningReference} from './mbco4ePlanningReference';
const ORIGINS:Readonly<Record<string,string>>=Object.freeze({
 'bakery':'manifest-v1-fnv32-28bd9cd3-3935',
 'bakery-equipment-line':'manifest-v1-fnv32-fc568d88-5606',
 'bakery-mbk4-stand-trial':'manifest-v1-fnv32-7e559eb5-6608',
 'bakery-mixer-line':'manifest-v1-fnv32-742880af-5929',
 'bakery-nkb120-display-trial':'manifest-v1-fnv32-08f85599-6026',
 'bakery-tre-nb-width-trial':'manifest-v1-fnv32-374b4e90-4992',
 'bakery-workline-width-variants':'manifest-v1-fnv32-5ae6e35a-4709',
});
interface LowerSourceReference {readonly model:'MBKH-4E'|'MBK-4';readonly rectMm:readonly [number,number,number,number];}
const proofer:LowerSourceReference=Object.freeze({model:'MBKH-4E',rectMm:Object.freeze([4500,250,770,680] as const)});
const stand:LowerSourceReference=Object.freeze({model:'MBK-4',rectMm:Object.freeze([4565,3000,770,645] as const)});
const empty:readonly LowerSourceReference[]=Object.freeze([]);
const LOWER:Readonly<Record<string,readonly LowerSourceReference[]>>=Object.freeze({
 'bakery-equipment-line':Object.freeze([proofer]),
 'bakery-mixer-line':Object.freeze([proofer]),
 'bakery-mbk4-stand-trial':Object.freeze([proofer,stand]),
});
export type Mbco4eAssemblyPlanningReadout=
 | {readonly state:'hold';readonly reason:'source-or-layout-unverified'}
 | {readonly state:'source-arithmetic-only';readonly scope:'oven'|'assembly';
  readonly nominalOriginXIntervalMm:readonly [number,number];readonly nominalRearYIntervalMm:readonly [number,number];readonly negativeSpanMm:readonly [number,number];
  readonly prooferDoorDrawingMm:520;readonly hypotheticalCoincidentDepthMm:1315;readonly hypotheticalDepthShortfallMm:115;
  readonly lowerReferences:readonly LowerSourceReference[];readonly prooferDrawingUrl:string;
  readonly assemblyCoordinate:null;readonly physicalCertification:false;readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;};
const HOLD:Mbco4eAssemblyPlanningReadout=Object.freeze({state:'hold',reason:'source-or-layout-unverified'});
export function mbco4eAssemblyPlanningReadout(reference:SamplePlanningReferenceV1,selected:SamplePlanningGap,project:StoreProject,status:PlanningReferenceStatus,activeLevelId:string):Mbco4eAssemblyPlanningReadout|null{
 const source=mbco4ePlanningReference(reference,selected);
 if(!source)return null;
 // Origin exact known source revision and current original geometry gate. Not a signature
 // or equipment identity check. Lower positions are explicitly original manifest facts only.
 if(status!=='original-layout'||activeLevelId!==reference.origin.sourceLevelId||activeLevelId!=='level_ground'||
   project.id!=='business-sample-'+reference.origin.sampleId||ORIGINS[reference.origin.sampleId]!==reference.origin.sourceVersion)return HOLD;
 const oven=reference.gaps.find(g=>g.key==='oven');
 if(!oven||!mbco4ePlanningReference(reference,oven)||!oven.rectMm||!drawablePlanningGap(oven,reference,project,activeLevelId,status))return HOLD;
 const [x,y,w,d]=oven.rectMm,s=source.source;
 const xRange=[x+s.leftMaintenanceMm,x+w-s.nominalMm[0]-s.rightMaintenanceMm] as const;
 const yRange=[y+s.rearMaintenanceMm,y+d-s.nominalMm[1]-s.frontDoorDrawingMm] as const;
 // Drawing 06926 independent proofer door projection. The hypothetical arithmetic
 // assumes coincident nominal front AND rear for the two cases, not assembled geometry.
 const hypotheticalDepth=s.nominalMm[1]+s.rearMaintenanceMm+520;
 if(hypotheticalDepth!==1315||hypotheticalDepth-d!==115)return HOLD;
 return {
  state:'source-arithmetic-only',scope:source.scope,nominalOriginXIntervalMm:xRange,nominalRearYIntervalMm:yRange,
  negativeSpanMm:[xRange[0]-xRange[1],yRange[0]-yRange[1]],prooferDoorDrawingMm:520,hypotheticalCoincidentDepthMm:hypotheticalDepth,hypotheticalDepthShortfallMm:115,
  lowerReferences:LOWER[reference.origin.sampleId]??empty,prooferDrawingUrl:'https://www.epoch88.com/wp-content/item_spec/MBKH-4E%28L%29.pdf#page=1',
  assemblyCoordinate:null,physicalCertification:false,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,
 };
}
