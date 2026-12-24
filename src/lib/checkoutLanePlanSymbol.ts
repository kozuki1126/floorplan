/** Shared schematic for WebSpeezaSL-S static standalone 1700×450 envelope.
 * Native original GLB +Z front maps to local plan −Y; counter at 630mm,
 * central static upper tower 750mm tall. The 480×170 bounding reference is
 * not an installed footprint, service clearance or manufactured outline.
 * Resized fixtures retain proportional marks, never dimensional validation. */
export function checkoutLanePlanMarks(cx:number,cy:number,width:number,depth:number){
  const X=(v:number)=>cx+width*v/1700,Y=(v:number)=>cy+depth*v/450;
  return {
    tower:{x:X(-240),y:Y(-85),width:width*480/1700,height:depth*170/450},
    monitorFront:{x1:X(-240),y1:Y(-85),x2:X(240),y2:Y(-85)},
  };
}
