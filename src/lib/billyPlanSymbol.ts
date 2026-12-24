/** BILLY static bookcase nominal exterior 800×280. Top board hides shelves.
 * Rear back-board center reference only, not an anchoring line/fastener.
 * Proportional edited footprint marks do not imply measured component sizes. */
export function billyPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/800,Y=(v:number)=>cy+depth*v/280;
 return {back:{x1:X(-380),y1:Y(132),x2:X(380),y2:Y(132)}};
}
