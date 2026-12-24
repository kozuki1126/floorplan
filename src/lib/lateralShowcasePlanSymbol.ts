/** Shared illustrative top-view reference for the closed 954×419 showcase.
 * Asset original +Z front maps to local plan −Y after the 180° correction.
 * Single lines mark glass/back center references, NOT physical wall thickness,
 * opening travel or installation clearance. Resized fixtures only retain a
 * proportional schematic, never a verified measurement. */
export function lateralShowcasePlanMarks(cx:number,cy:number,width:number,depth:number,detailed:boolean){
  const X=(mm:number)=>cx+width*mm/954,Y=(mm:number)=>cy+depth*mm/419;
  const bright='#c4dce1',dark='#10181b';
  const lines=[
    {role:'fixture-lateral-front-door',x1:X(-10),y1:Y(-197),x2:X(452),y2:Y(-197),stroke:bright},
    {role:'fixture-lateral-front-door',x1:X(-452),y1:Y(-187),x2:X(10),y2:Y(-187),stroke:bright},
    {role:'fixture-lateral-black-back',x1:X(-452),y1:Y(187),x2:X(452),y2:Y(187),stroke:dark},
    ...[-453.5,453.5].map(mm=>({role:'fixture-lateral-side-glass',x1:X(mm),y1:Y(-184.5),x2:X(mm),y2:Y(184.5),stroke:bright})),
  ];
  // Four vertically stacked shelves share one top-view reference outline. Omit
  // it when all the marks would collapse together at small drawing scales.
  const shelf=detailed?{x:X(-449),y:Y(-174),width:width*898/954,height:depth*348/419,stroke:'#91a8ae'}:null;
  return {lines,shelf};
}
