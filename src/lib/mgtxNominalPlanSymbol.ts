/** Static nominal MGTX-126F display, not full actual occupied envelope:
 * actual front control protrusion is unknown. Native +Z front yaw180 flips X;
 * local plan front −Y. Preliminary until final raw GLB orientation confirmed.
 * Ring center/diameter are external visual reference only, no function. */
export function mgtxNominalPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1200,Y=(v:number)=>cy+depth*v/600;
 const ring=(x:number,y:number,d:number)=>({cx:X(x),cy:Y(y),rx:width*d/2400,ry:depth*d/1200});
 return {guard:{x:X(-600),y:Y(280),width,height:depth*20/600},
  large:[350,-150].map(x=>ring(x,-80,165)),
  small:[100,-400].map(x=>ring(x,155,80)),
  legs:[-551,551].flatMap(x=>[-222,243].map(y=>({cx:X(x),cy:Y(y)})))};
}
