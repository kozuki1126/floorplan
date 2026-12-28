import type {MrsHighReservationReadout} from './mrsHighReservationComparison';

const tuple=(a:number,b:number,c:number)=>Object.freeze([a,b,c] as const);
const pair=(a:number,b:number)=>Object.freeze([a,b] as const);
export const FS63_SOURCE=Object.freeze({
 sku:'FS-63BT3',manufacturer:'ホシザキ株式会社',productUrl:'https://www.hoshizaki.co.jp/p/rs/fs-63t3/',
 drawingUrl:'https://www.epoch88.com/wp-content/item_spec/FS-63BT3.pdf',
 drawingId:'D40385',drawingDate:'2025-01-17',priceObservedOn:'2026-12-28',
 nominalMm:tuple(625,650,1910),closedDrawingMm:tuple(625,685,1910),handleProjectionMm:35,
 illustratedOpenDepthMm:1196,illustratedOpenSideProjectionMm:4,illustratedAdjustedHeightMm:1940,
 installationSpaceNoteMm:10,installationSpaceBasis:'approximately-body-space-note-not-complete-clearance' as const,
 ratedCapacityL:266,coolingVolumeL:401,sourceTemperatureC:-20,sourceAmbientTemperatureC:30,
 excludesIceCream:true,standardSupply:'AC100V＋三相200V',optionalSupply:'単相仕様は別仕様',
 sourcePriceExTaxYen:1512000,priceBasis:'manufacturer-listed-tax-exclusive-made-to-order-not-estimate' as const,
 rawRevision:'0.1.1',rawTriangleCounts:tuple(2206,654,426),rawArchive:'evidence/20261226-fs63/off-panel-v011-raw-proof.zip',
 visualArchive:'evidence/20261226-fs63/visual/actual-proof.zip',
 sourceDossierBlob:'a03426fa2048aebb756e3e5334db9de29d222a93',
 rawScope:'raw-geometry-pass-only' as const,wholeVisual:'HOLD' as const,registered:false as const,
 hypotheticalBetweenCabinetMm:20,
});
const HOLD=Object.freeze({state:'hold',reason:'source-or-layout-unverified'} as const);
export type Fs63FreezerReadout=typeof HOLD|{
 readonly state:'source-arithmetic-only';
 readonly source:typeof FS63_SOURCE;
 readonly originalRectMm:readonly [number,number,number,number];
 readonly comparisonRunDepthMm:readonly [number,number];
 readonly closedDifferenceMm:readonly [number,number];
 readonly nominalDifferenceMm:readonly [number,number];
 readonly illustratedOpenDepthDifferenceMm:number;
 readonly widthArithmetic:{readonly count:number;readonly widthMm:number;readonly residualMm:number;readonly hypotheticalBetweenMm:number;readonly hypotheticalResidualMm:number};
 readonly placement:null;readonly actualFit:'not-assessed';readonly actualDoorSweep:'not-assessed';
 readonly fulfillsDemand:false;readonly admitsFixture:false;readonly contributesToBudget:false;
};
/** Only consumes the existing BL040 original-source guarded readout. No new
 * placement, stock choice, support, quantity, budget or operating envelope. */
export function fs63FreezerComparison(mrs:MrsHighReservationReadout):Fs63FreezerReadout{
 if(mrs.state==='hold')return HOLD;
 const cvs=mrs.scope==='cvs-rotated-long-axis',rect=cvs?[10900,2550,850,3400]:[13800,4050,3800,1000];
 const run=cvs?3400:3800,depth=cvs?850:1000;
 if((mrs.scope!=='cvs-rotated-long-axis'&&mrs.scope!=='mini-super-long-axis')||
    mrs.originalRectMm.length!==4||rect.some((n,i)=>n!==mrs.originalRectMm[i])||
    mrs.comparisonRunDepthMm[0]!==run||mrs.comparisonRunDepthMm[1]!==depth||
    mrs.comparisonOrientation!==(cvs?'rotated-axis-arithmetic-only':'original-axis-arithmetic-only'))return HOLD;
 const count=Math.floor(run/625),width=count*625,spacing=(count-1)*FS63_SOURCE.hypotheticalBetweenCabinetMm;
 return Object.freeze({state:'source-arithmetic-only',source:FS63_SOURCE,originalRectMm:mrs.originalRectMm,
  comparisonRunDepthMm:pair(run,depth),nominalDifferenceMm:pair(run-625,depth-650),closedDifferenceMm:pair(run-625,depth-685),
  illustratedOpenDepthDifferenceMm:depth-1196,widthArithmetic:Object.freeze({count,widthMm:width,residualMm:run-width,
   hypotheticalBetweenMm:spacing,hypotheticalResidualMm:run-width-spacing}),
  placement:null,actualFit:'not-assessed',actualDoorSweep:'not-assessed',fulfillsDemand:false,admitsFixture:false,contributesToBudget:false});
}
