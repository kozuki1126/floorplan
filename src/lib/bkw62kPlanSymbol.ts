/** Approximate static OPEN visual projection only, not a restraint/fit design. */
export function bkw62kPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/286,Y=(v:number)=>cy+depth*v/280;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/286,height:depth*h/280});
 const path:[number,number][]=[[-123,82],[-123,-35]];
 for(let i=1;i<=8;i++){const a=Math.PI-Math.PI*i/8;path.push([123*Math.cos(a),-35-93*Math.sin(a)]);}
 path.push([123,82]);
 const guardLines=path.slice(1).map(([x,y],i)=>({x1:X(path[i]![0]),y1:Y(path[i]![1]),x2:X(x),y2:Y(y)}));
 return {back:r(-112,96,224,44),seat:r(-106,-105,212,213),guardLines,frontCover:r(-38,-136,76,21)};
}
