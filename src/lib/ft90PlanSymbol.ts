/** Static FT-90SNJ plan. Width900 and body depth600 versus closed
 * conservative envelope626 (handle +26). Native +X maps to app −X.
 * No shelf/leg or machinery seam is projected from beneath the top. */
export function ft90PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/900,Y=(v:number)=>cy+depth*v/626;
 return {
  body:{x:X(-450),y:Y(-287),width,height:depth*600/626},
  handleStrip:{x:X(-450),y:Y(-313),width,height:depth*26/626},
  handle:{x1:X(-388),y1:Y(-309),x2:X(-202),y2:Y(-309)},
 };
}
