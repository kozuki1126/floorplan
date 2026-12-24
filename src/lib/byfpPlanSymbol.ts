/** Room-facing underside projection of the BYFP56D visible panel. Intakes
 * and louvers are independent visual approximations; not airflow geometry. */
export function byfpPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/620,Y=(v:number)=>cy+depth*v/620;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/620,height:depth*h/620});
 return {intake:r(-185,-185,370,370),outlets:[r(-180,-282,360,57),r(-180,225,360,57),r(-282,-180,57,360),r(225,-180,57,360)]};
}
