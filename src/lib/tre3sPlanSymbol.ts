/** Independent TRE-3S-120 static visual estimate. Three open bowls and rear
 * backguard; no certified bowl W/D/centers or operating drain geometry. */
export function tre3sPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1200,Y=(v:number)=>cy+depth*v/600;
 return {
  backguard:{x:X(-600),y:Y(240),width,height:depth*60/600},
  bowls:[-380,0,380].map(c=>({x:X(c-173),y:Y(-250),width:width*346/1200,height:depth*440/600})),
  drains:[-380,0,380].map(c=>({x:X(c),y:Y(15)})),
 };
}
