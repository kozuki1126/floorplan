import type {NoodlePlanningComparison} from './noodlePlanningComparison';

/** Individual manufacturer approval drawings only, conditional on actual adjacent materials.
 * Never a project clearance rule, equipment permission, installation or physical envelope. */
const source=(sku:string,nominalBodyMm:readonly [number,number,number],sideEachMm:number,rearMm:number,drawingNo:string,sourceDrawing:string)=>Object.freeze({
 sku,nominalBodyMm:Object.freeze([...nominalBodyMm] as [number,number,number]),sideEachMm,rearMm,drawingNo,sourceDrawing,
});
export const NOODLE_COMBUSTIBLE_DRAWING_REFERENCES=Object.freeze([
 source('MRY-CL04',[600,600,800],200,150,'06796','https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MRY-CL04.pdf'),
 source('MRY-CL06',[600,700,800],200,150,'06797','https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MRY-CL06.pdf'),
 source('MREY-L06',[600,600,800],0,50,'06787','https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-L06.pdf'),
 source('MREY-L04W',[400,600,800],0,50,'06800','https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-L04W.pdf'),
]);
const HOLD=Object.freeze({state:'hold',reason:'exact-source-comparison-required'} as const);
type Source=typeof NOODLE_COMBUSTIBLE_DRAWING_REFERENCES[number];
type ConditionalRow={readonly source:Source;readonly assumedBodyPlusSideRearMm:readonly [number,number];readonly nominalFrameDifferenceMm:readonly [number,number];readonly physicalClearanceVerified:false;readonly fulfillsDemand:false;readonly installationVerified:false};
export type NoodleCombustibleReference=typeof HOLD|{
 readonly state:'conditional-drawing-arithmetic';readonly condition:'both-sides-and-rear-assumed-drawing-target';readonly originalFrameMm:readonly [number,number];
 readonly actualWallMaterial:null;readonly actualHeatSource:null;readonly actualFacilityServices:null;readonly physicalClearanceVerified:false;readonly installationVerified:false;readonly fulfillsDemand:false;
 readonly rows:readonly ConditionalRow[];
};
const same=(a:readonly number[],b:readonly number[])=>a.length===b.length&&b.every((v,i)=>a[i]===v);
/** Run only after existing exact seven-source admission. Missing/altered individual SKU -> no numbers. */
export function noodleCombustibleReference(r:NoodlePlanningComparison):NoodleCombustibleReference|null {
 if(r.state==='hold')return null;
 if(r.actual.scenario.kind!=='original-reservation-reference'||!same(r.actual.scenario.nominalWidthDepthMm,[900,650])||
    r.actualRequirements.heatSource!==null||r.actualRequirements.facilityServices!==null)return HOLD;
 for(const d of NOODLE_COMBUSTIBLE_DRAWING_REFERENCES){
  const rr=r.actual.rows.filter(x=>x.source.sku===d.sku);
  if(rr.length!==1||!same(rr[0].source.nominalBodyMm,d.nominalBodyMm)||rr[0].source.sourceDrawingNo!==d.drawingNo||rr[0].source.sourceDrawing!==d.sourceDrawing)return HOLD;
 }
 const originalFrameMm=Object.freeze([900,650] as const);
 const rows=Object.freeze(NOODLE_COMBUSTIBLE_DRAWING_REFERENCES.map(d=>{
  const assumedBodyPlusSideRearMm=Object.freeze([d.nominalBodyMm[0]+2*d.sideEachMm,d.nominalBodyMm[1]+d.rearMm] as const);
  const nominalFrameDifferenceMm=Object.freeze([originalFrameMm[0]-assumedBodyPlusSideRearMm[0],originalFrameMm[1]-assumedBodyPlusSideRearMm[1]] as const);
  return Object.freeze({source:d,assumedBodyPlusSideRearMm,nominalFrameDifferenceMm,physicalClearanceVerified:false as const,fulfillsDemand:false as const,installationVerified:false as const});
 }));
 return Object.freeze({state:'conditional-drawing-arithmetic',condition:'both-sides-and-rear-assumed-drawing-target',originalFrameMm,
  actualWallMaterial:null,actualHeatSource:null,actualFacilityServices:null,physicalClearanceVerified:false,installationVerified:false,fulfillsDemand:false,rows} as const);
}
