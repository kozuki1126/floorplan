/** Single-sided FOS static plan: two upper shelves share one projection,
 * base projects 50mm further forward. No verified structural/support surface. */
export function fosSinglePlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/900,Y=(v:number)=>cy+depth*v/470;
 return {
  base:{x:X(-440),y:Y(-235),width:width*880/900,height:depth*410/470},
  upper:{x:X(-437.5),y:Y(-185),width:width*875/900,height:depth*360/470},
  posts:[-437.5,437.5].map(c=>({x:X(c-12.5),y:Y(174.6),width:width*25/900,height:depth*60.4/470})),
  back:{x1:X(-425),y1:Y(174.8),x2:X(425),y2:Y(174.8)},
 };
}
