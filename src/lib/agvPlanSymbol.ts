/** Static AGV-G390X body and handle plus schematic pane/rear projections.
 * Native front handle x−194 maps to app plan x+194. The roof is opaque;
 * projected pane lines are explicitly schematic, not hidden geometry. */
export function agvPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/423,Y=(v:number)=>cy+depth*v/474.5;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/423,height:depth*h/474.5});
 const l=(x1:number,y1:number,x2:number,y2:number)=>({x1:X(x1),y1:Y(y1),x2:X(x2),y2:Y(y2)});
 return {
  body:r(-211.5,-222.75,423,460),handleStrip:r(-211.5,-237.25,423,14.5),
  handle:l(186,-233.125,202,-233.125),
  glass:[l(-174.3,-213.75,174.3,-213.75),l(-194,-192.55,-194,202.55),l(194,-192.55,194,202.55)],
  mirror:l(-189.8,210.25,189.8,210.25),
 };
}
