/** Visible empty-hopper/lid, tray and bezel projections. No hidden blades or fork. */
export function mod2PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/215,Y=(v:number)=>cy+depth*v/405;
 const e=(x:number,y:number,r:number)=>({cx:X(x),cy:Y(y),rx:width*r/215,ry:depth*r/405});
 return {hopper:e(0,98.5,95),tray:e(0,-117.5,80),bezel:{x:X(-55),y:Y(-69),width:width*110/215,height:depth*81/405}};
}
