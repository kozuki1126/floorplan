import {normalizeProjectFootprintV4,resolveFootprintSetV4} from './projectFootprintV4';
import type {RecoveryRasterInput} from './a3RecoveryRasterCore';
function require(condition:unknown,message:string):asserts condition{if(!condition)throw Error('recovery PNG HOLD: '+message);}
function exactOwnKeys(value:unknown,keys:readonly string[]):value is Record<string,unknown>{
 if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const own=Reflect.ownKeys(value);return own.length===keys.length&&own.every(k=>typeof k==='string'&&keys.includes(k)&&!!Object.getOwnPropertyDescriptor(value,k)?.enumerable&&Object.prototype.hasOwnProperty.call(Object.getOwnPropertyDescriptor(value,k),'value'));
}
/** First qualified shape only, same strict orthogonal rectangle rule as existing repeat-cache gate.
 * This is eligibility, not a second geometry model or an alteration to source.
 */
export function admitRecoveryRasterSource(input:RecoveryRasterInput):void{
 const {document,options,metadata,creationDate}=input;
 require(exactOwnKeys(options,['levelId','drawingScaleMode'])&&typeof options.levelId==='string'&&options.levelId.trim()!==''&&options.drawingScaleMode==='jis','not exact explicit ordinary A3 options');
 require(Array.isArray(document.levels)&&document.levels.filter(l=>l.id===options.levelId).length===1,'unknown or duplicate level');
 require(Array.isArray(document.underlays)&&document.underlays.length===0,'underlay not supported');
 const normalized=normalizeProjectFootprintV4(document.project,{knownLevelIds:document.levels.map(l=>l.id)});
 require(normalized.ok,'footprint invalid');
 const set=resolveFootprintSetV4(normalized.model,options.levelId),r=set.regions[0];
 require(set.regions.length===1&&r&&r.holes.length===0,'nonrectangle/holes unsupported');
 const points=r.outer.points;require(points.length===4&&points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)),'outer points');
 require(new Set(points.map(p=>p.x)).size===2&&new Set(points.map(p=>p.y)).size===2&&new Set(points.map(p=>p.x+','+p.y)).size===4
   &&points.every((p,i)=>{const n=points[(i+1)%4]!;return (p.x===n.x)!==(p.y===n.y);}), 'non-orthogonal rectangle');
 require(exactOwnKeys(metadata,['fileId','title','subject','keywords','creator'])&&Object.values(metadata).every(v=>typeof v==='string'&&v.length>0&&v.length<=4096),'metadata shape');
 require(/^[0-9a-f]{32}$/i.test(metadata.fileId)&&/^D:\d{14}\+00'00'$/.test(creationDate),'metadata identity/date');
 require(metadata.creator==='floorplan v3.0','creator mismatch');
}
