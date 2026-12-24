/** Static illustrative top view of AS-X404R2-W 798×396 mm. The independently
 * authored original GLB +Z front maps to local plan -Y. Pod seams/closed fascia
 * and upper grille are normalized inside the authored envelope; no opening
 * travel, wall gap, construction or service clearance geometry is inferred. */
export function nocriaWallPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/798,Y=(v:number)=>cy+depth*v/396;
 return {pods:[-350,350].map(v=>({x1:X(v),y1:Y(-198),x2:X(v),y2:Y(198)})),fascia:{x1:X(-344),y1:Y(-170),x2:X(344),y2:Y(-170)},grille:{x:X(-295),y:Y(-90),width:width*590/798,height:depth*241/396}};
}
