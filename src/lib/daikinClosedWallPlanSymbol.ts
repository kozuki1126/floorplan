/** Authored static closed E-series housing, not mounting plate or opening
 * clearance. Native +Z front maps to local plan −Y after wrapper yaw180. */
export function daikinClosedWallPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/770,Y=(v:number)=>cy+depth*v/233;
 return {fascia:{x1:X(-379),y1:Y(-68),x2:X(379),y2:Y(-68)},grille:{x:X(-355),y:Y(-23),width:width*710/770,height:depth*136/233}};
}
