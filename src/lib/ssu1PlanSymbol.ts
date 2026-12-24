/** Static SS-U1 fixed20 display projection, no fixture load or verified support
 * plane inferred from the narrower 150mm manufacturer base footprint. */
export function ssu1PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/237,Y=(v:number)=>cy+depth*v/200;
 return {base:{x:X(-75),y:Y(-100),width:width*150/237,height:depth},screen:{x:X(-97.13056),y:Y(-53.82526),width:width*194.26112/237,height:depth*118.11772/200}};
}
