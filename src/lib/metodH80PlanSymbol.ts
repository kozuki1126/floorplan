/** METOD H80-5 body-only static schematic. Rear board is a projected
 * reference, not hidden-line fabrication geometry or a rail/anchor mark. */
export function metodH80PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/800,Y=(v:number)=>cy+depth*v/405;
 return {rearPanel:{x1:X(-382),y1:Y(199.5),x2:X(382),y2:Y(199.5)}};
}
