/** A25706 single starter mesh model: included base only, optional
 * shelves/hooks excluded. All projected detail dimensions independent;
 * no upper or base support plane admitted by the drawing. */
export function zapA25706PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/925,Y=(v:number)=>cy+depth*v/515;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/925,height:depth*h/515});
 return {stage:r(-437.5,-237.5,875,450),priceRail:r(-450,-257.5,900,20),posts:[r(-462.5,212.5,25,45),r(437.5,212.5,25,45)],mesh:{x1:X(-437.2),y1:Y(234.55),x2:X(437.2),y2:Y(234.55)}};
}
