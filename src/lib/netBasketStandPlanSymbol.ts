/** Co-spatial top projection of three baskets: schematic wires, not pitch. */
export function netBasketStandPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/320,Y=(v:number)=>cy+depth*v/345;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/320,height:depth*h/345});
 const l=(x1:number,y1:number,x2:number,y2:number)=>({x1:X(x1),y1:Y(y1),x2:X(x2),y2:Y(y2)});
 return {basket:r(-145,-165,290,330),gridLines:[...[-87,-29,29,87].map(x=>l(x,-165,x,165)),...[-82.5,0,82.5].map(y=>l(-145,y,145,y))],feet:[-154,154].flatMap(x=>[-172.5,155.5].map(y=>r(x-6,y,12,17)))};
}
