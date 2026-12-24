/** FRBC121EB static opaque-top projection. Cap footprint and projected front
 * facade divider are schematic, not a visible roof seam or door-swing path.
 * Renderer yaw180 converts native +Z front to app front −Y and reverses X. */
export function frbcClosedPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/840,Y=(v:number)=>cy+depth*v/880;
 return {frontBand:{x:X(-413),y:Y(-440),width:width*826/840,height:depth*46/880},divider:{x1:X(140),y1:Y(-440),x2:X(140),y2:Y(-394)}};
}
