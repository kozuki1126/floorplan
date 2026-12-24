/** Static BSM1-126R model plan. Native Blender front −Y converts to app
 * front−Y with X flipped; physical front elevation bowl-left remains distinct.
 * No support, flow, drain diameter or assembly certification. */
export function bsm126rPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1200,Y=(v:number)=>cy+depth*v/600;
 return {
  backguard:{x:X(-600),y:Y(240),width,height:depth*60/600},
  bowl:{x:X(0),y:Y(-260),width:width*560/1200,height:depth*460/600},
  drainboard:{x:X(-560),y:Y(-260),width:width*560/1200,height:depth*460/600},
  drainCenter:{x:X(280),y:Y(55)},
 };
}
