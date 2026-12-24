/** Static MSHC-30SE diagram-installed reference example. Pose is local −Y
 * front. Full occupied 1350×1300; nominal closed body D1000 and front 300
 * ramp separately identified. Ramp inclusion/attachment/clearance and rise
 * are not verified manufacturer installation conditions.
 * Resized marks are proportional only, never a dimensional certification. */
export function mshcRampPlanMarks(cx:number,cy:number,width:number,depth:number){
  const x=cx-width/2,front=cy-depth/2,split=cy-depth*350/1300;
  return {
    body:{x,y:split,width,height:depth*1000/1300},
    ramp:{x,y:front,width,height:depth*300/1300},
    bodyFront:{x1:x,y1:split,x2:x+width,y2:split},
  };
}
