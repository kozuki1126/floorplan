/** Static, unenergized underside cover reference of XFX450DEN LE9. Full
 * registered envelope is separately 1250×230mm. The 1210×76mm cover is an
 * independent approximate sub-dimension, not a manufacturer measurement,
 * lighting distribution, electrical, cutout or installation specification.
 * Resized marks remain proportional schematic only. */
export function xfxLinearLightPlanMarks(cx:number,cy:number,width:number,depth:number){
  return {cover:{x:cx-width*605/1250,y:cy-depth*38/230,width:width*1210/1250,height:depth*76/230}};
}
