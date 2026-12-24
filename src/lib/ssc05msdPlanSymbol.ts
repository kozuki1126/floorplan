/** SSC-05MSD 2020.12 fixed-component reference only. Body and projections
 * within conservative whole envelope, not current occupied extent or utility
 * routing. Native X flips in authored floor plan. */
export function ssc05msdPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/740,Y=(v:number)=>cy+depth*v/625;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/740,height:depth*h/625});
 const e=(x:number,y:number,radius:number)=>({cx:X(x),cy:Y(y),rx:width*radius/740,ry:depth*radius/625});
 return {
  body:r(-370,-247.5,680,560),
  handle:r(56,-312.5,60,20.5),
  sideValve:r(310.2,-165,59.8,25),
  topCaps:[e(185,272.5,19),e(260,285,8)],
 };
}
