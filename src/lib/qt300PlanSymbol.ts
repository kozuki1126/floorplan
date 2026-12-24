/** Static QT-300 15-inch approximate model projection. Front −Y. Full footprint
 * remains 359×280; base 265×271, screen projection approx 359×118. Not clearance
 * or manufacturing geometry. Resized registrations show proportional marks. */
export function qt300PlanMarks(cx:number,cy:number,width:number,depth:number){
  const X=(v:number)=>cx+width*v/359,Y=(v:number)=>cy+depth*v/280;
  return {base:{x:X(-132.5),y:Y(-131),width:width*265/359,height:depth*271/280},screen:{x:X(-179.5),y:Y(-140),width,height:depth*118/280}};
}
