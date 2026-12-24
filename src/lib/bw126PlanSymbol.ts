/** BW-126 static reference. Flat deck excludes two modeled R5 transitions;
 * this geometry is NOT an admitted support plane or a load certificate. */
export function bw126PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1200,Y=(v:number)=>cy+depth*v/600;
 return {
  backguard:{x:X(-600),y:Y(240),width,height:depth*60/600},
  flatDeck:{x:X(-600),y:Y(-295),width,height:depth*530/600},
 };
}
