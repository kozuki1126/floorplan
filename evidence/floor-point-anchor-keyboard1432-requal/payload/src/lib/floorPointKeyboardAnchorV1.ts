import {floorPointTicksFromNumeric,floorPointTicksFromPointer,type FloorPointTicks} from './floorPointPlacementIntentV1';

/** Explicit draft acquisition only. Never search for a different valid location,
 * commit, infer physical fit, or overwrite unapplied numeric text. */
export function floorPointVisibleCenterV1(
 dirty:boolean, rect:Readonly<{left:number;top:number;width:number;height:number}>|null,
 toMeters:(x:number,y:number)=>Readonly<{x:number;y:number}>,snapStep:number|null
):FloorPointTicks|null{
 if(dirty||!rect||![rect.left,rect.top,rect.width,rect.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)return null;
 const p=toMeters(rect.left+rect.width/2,rect.top+rect.height/2);
 return floorPointTicksFromPointer(p.x,p.y,snapStep);
}
/** 10 mm keyboard nudge (Shift 100 mm); exact 0.1 mm numeric and button
 * adjustments remain unchanged. Arrow key never invents an initial point. */
export function floorPointKeyboardNudgeV1(
 point:FloorPointTicks|null,dirty:boolean,event:Readonly<{key:string;shiftKey:boolean;ctrlKey:boolean;metaKey:boolean;altKey:boolean}>
):FloorPointTicks|null{
 if(dirty||!point||event.ctrlKey||event.metaKey||event.altKey||!floorPointTicksFromNumeric(point.xDeciMm,point.yDeciMm))return null;
 const n=event.shiftKey?1000:100;
 const dx=event.key==='ArrowLeft'?-n:event.key==='ArrowRight'?n:0,dy=event.key==='ArrowUp'?-n:event.key==='ArrowDown'?n:0;
 return dx||dy?floorPointTicksFromNumeric(point.xDeciMm+dx,point.yDeciMm+dy):null;
}
