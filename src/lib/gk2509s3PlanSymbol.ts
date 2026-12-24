export function gk2509s3PlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*v/900,Y=(v:number)=>cy+depth*v/215;
 const r=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:width*w/900,height:depth*h/215});
 return {body:r(-450,-107.5,900,190),plate:r(-435,104.5,870,3),intake:r(-435,-65,870,130),ribs:[-261,-87,87,261].map(x=>({x1:X(x),y1:Y(-65),x2:X(x),y2:Y(65)}))};
}
