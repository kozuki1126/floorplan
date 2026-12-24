/** MEHX-T126 independently authored static closed plan. Nominal top/body
 * 1200×600, +32 front closed-handle projection. Upper surface is NOT a
 * support plane. Local front −Y and yaw180 reverses native Blender X.
 * Proportional marks are display approximations, not install clearance. */
export function mehxClosedPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1200,Y=(v:number)=>cy+depth*v/632;
 return {
  body:{x:X(-600),y:Y(-284),width,height:depth*600/632},
  handleStrip:{x:X(-600),y:Y(-316),width,height:depth*32/632},
  handles:[205,108].map(c=>({x1:X(c-7),y1:Y(-316),x2:X(c+7),y2:Y(-316)}))
 };
}
