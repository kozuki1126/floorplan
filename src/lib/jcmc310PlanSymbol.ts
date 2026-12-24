/** Opaque closed-lid projection with static approximate rear hinge housings. */
export function jcmc310PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1104,Y=(v:number)=>cy+depth*v/743;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/1104,height:depth*h/743});
 return {lid:r(-552,-371.5,1104,703),hinges:[-435,435].map(x=>r(x-34,331.7,68,39.8))};
}
