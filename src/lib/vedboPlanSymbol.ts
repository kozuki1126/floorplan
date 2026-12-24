/** Independently authored approximate rounded tabletop max-projection contour.
 * Solid authored rectangular footprint remains authoritative for placement. */
export function vedboPlanMarks(cx:number,cy:number,width:number,depth:number){
 return {top:{x:cx-width/2,y:cy-depth/2,width,height:depth,rx:width*117/1600,ry:depth*117/950}};
}
