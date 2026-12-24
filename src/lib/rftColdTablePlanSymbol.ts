/** RFT-120MTCJ independent static closed plan reference. Occupied envelope
 * 1200×476mm includes +26mm handle projection. Deck 1200×450mm is translated
 * 13mm rearward; local front is −Y. Pull centers/contours are independently
 * approximated, not manufacturer-measured service or operation geometry.
 * Proportional marks on edited envelopes are not dimensional verification. */
export function rftColdTablePlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1200,Y=(v:number)=>cy+depth*v/476;
 return {
  deck:{x:X(-600),y:Y(-212),width,height:depth*450/476},
  handleStrip:{x:X(-600),y:Y(-238),width,height:depth*26/476},
  handles:[-78,370].map(c=>({x1:X(c-76.5),y1:Y(-234),x2:X(c+76.5),y2:Y(-234)})),
 };
}
