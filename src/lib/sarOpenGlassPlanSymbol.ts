/** SAR-ES120FU empty static open top. Local front -Y.
 * Inner tray W1090 D697 is the nominal load-space bottom, not glazing
 * dimension or top support. Four independently authored glass centerlines.
 * Caster centers from official pitch/offset; ellipse sizes schematic only.
 * Edited envelope marks are proportional, not dimensional verification. */
export function sarOpenGlassPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1170,Y=(v:number)=>cy+depth*v/870;
 const l=(x1:number,y1:number,x2:number,y2:number)=>({x1:X(x1),y1:Y(y1),x2:X(x2),y2:Y(y2)});
 return {
  inner:{x:X(-545),y:Y(-348.5),width:width*1090/1170,height:depth*697/870},
  glass:[l(-560,-416,560,-416),l(-560,416,560,416),l(-562.5,-413.5,-562.5,413.5),l(562.5,-413.5,562.5,413.5)],
  casters:[-446,446].flatMap(x=>[-247,259].map(y=>({cx:X(x),cy:Y(y),rx:width*12/1170,ry:depth*12/870}))),
 };
}
