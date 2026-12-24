/** EPD0945C-M closed transparent showcase static projection. Near model
 * only, source inner H272 separate from independent plan pane dimensions.
 * Includes no usable support plane, opening path or lighting claim. */
export function epdPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/900,Y=(v:number)=>cy+depth*v/450;
 const line=(x1:number,y1:number,x2:number,y2:number)=>({x1:X(x1),y1:Y(y1),x2:X(x2),y2:Y(y2)});
 return {
  stage:{x:X(-444),y:Y(-219),width:width*888/900,height:depth*423.8/450},
  glass:[line(-450,-222,450,-222),line(-447,-219,-447,219),line(447,-219,447,219),line(-7,216,444,216),line(-444,209,7,209)],
  lightBar:line(-423,-179,423,-179),
 };
}
