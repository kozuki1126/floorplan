/** Static single-unit top projection. Catalogue W1200/linked is not the
 * standalone W1240 envelope; deck geometry is not an admitted support plane. */
export function okamura6hPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/1240,Y=(v:number)=>cy+depth*v/450;
 return {
  deck:{x:X(-580),y:Y(-225),width:width*1160/1240,height:depth},
  posts:[-600,600].flatMap(x=>[-205,205].map(y=>({x:X(x-20),y:Y(y-20),width:width*40/1240,height:depth*40/450}))),
 };
}
