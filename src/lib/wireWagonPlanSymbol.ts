/** Sparse bottom shelf projection, not manufacturer wire pitch/count/fit. */
export function wireWagonPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/600,Y=(v:number)=>cy+depth*v/450;
 const shelf={x:X(-289.5),y:Y(-215),width:width*579/600,height:depth*430/450};
 const l=(x1:number,y1:number,x2:number,y2:number)=>({x1:X(x1),y1:Y(y1),x2:X(x2),y2:Y(y2)});
 const gridLines=[...[-210,-126,-42,42,126,210].map(x=>l(x,-215,x,215)),...[-129,-43,43,129].map(y=>l(-289.5,y,289.5,y))];
 return {shelf,gridLines};
}
