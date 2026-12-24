/** Static QT-30H 12.1-in fixed18° plan reference, outer 295×265.
 * Active display aperture derives from independent 4:3 approximation,
 * not a manufacturer component dimension. +3mm rearward offset.
 * Base/pads hidden under display omitted from ordinary plan. */
export function qt30hPlanMarks(cx:number,cy:number,width:number,depth:number){
 const screenW=245.872,screenD=175.37862583089148;
 const X=(v:number)=>cx+width*v/295,Y=(v:number)=>cy+depth*v/265;
 return {screen:{x:X(-screenW/2),y:Y(3-screenD/2),width:width*screenW/295,height:depth*screenD/265}};
}
