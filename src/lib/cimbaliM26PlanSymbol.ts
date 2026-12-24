/** Draft reference to candidate geometry, not current occupied area, utility or support. */
export function cimbaliM26PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/604,Y=(v:number)=>cy+depth*v/600;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/604,height:depth*h/600});
 return {body:r(-302,-247,604,547),handles:[-95,95].map(x=>r(x-17,-300,34,79.8)),cupTable:r(-256,-94,512,318),cupRail:[r(-250,222,245,4),r(5,222,245,4)]};
}
