import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageFrame,type TenantFrontageFrame} from './tenantFrontageFrame';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';

export interface FrontageAuthoringState {
 projectId:string;context:TenantContextV1|undefined;levels:readonly Level[];
 activeLevelId:string;selectedEdgeId:string|null;layouts:unknown;readOnly:boolean;
}
export interface FrontageAuthoringSession {
 /** Deliberately strict concurrency token; no rebinding if context/edge/level/collection changes. */
 baseline:string;frame:TenantFrontageFrame;layout:TenantFrontageLayoutV1;isNew:boolean;
}
export type AuthoringIssue='read-only'|'locked-level'|'unselected'|'frame-hold'|'invalid-collection'|'stored-hold'|'stale'|'identity-changed'|'invalid-draft'|'unchanged';
type Failed={ok:false;issue:AuthoringIssue};
const fail=(issue:AuthoringIssue):Failed=>({ok:false,issue});
const fingerprint=(s:FrontageAuthoringState)=>JSON.stringify([s.projectId,s.context,s.levels,s.activeLevelId,s.selectedEdgeId,s.layouts,s.readOnly]);
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
function admit(s:FrontageAuthoringState){
 if(s.readOnly)return fail('read-only');
 if(!s.selectedEdgeId)return fail('unselected');
 const levels=s.levels.filter(l=>l.id===s.activeLevelId);
 if(levels.length!==1)return fail('frame-hold');
 const level=levels[0];if(level.locked)return fail('locked-level');
 const frame=deriveTenantFrontageFrame(s.context,level,s.selectedEdgeId);
 if(!frame.ok)return fail('frame-hold');
 const collection=inspectTenantFrontageLayoutsV1(s.layouts,s.context,s.levels);
 if(!collection.ok)return fail('invalid-collection');
 const row=collection.rows.find(r=>r.layout.edgeId===s.selectedEdgeId);
 if(row?.state==='hold')return fail('stored-hold');
 return {ok:true as const,frame:frame.frame,collection,row};
}
/** Exact endpoint exception; raw blank and exponent notation never become zero.
 * For irrational edges only a preserved/explicit exact endpoint string is accepted. */
export function parseAuthoringMm(raw:string,endsAt?:number):number|null{
 if(!/^\d+(\.\d+)?$/.test(raw))return null;
 const n=Number(raw);
 if(!Number.isFinite(n)||n<0||n>2_000_000)return null;
 if(endsAt!==undefined&&n===endsAt&&raw===String(endsAt))return n;
 return Math.abs(n*10-Math.round(n*10))<=1e-6?n:null;
}
export function beginTenantFrontageAuthoring(s:FrontageAuthoringState,newId:string):{ok:true;session:FrontageAuthoringSession}|Failed{
 const a=admit(s);if(!a.ok)return a;
 const existing=a.row?.layout;
 const layout:TenantFrontageLayoutV1=existing?clone(existing):{
  schemaVersion:1,coordinateUnit:'mm',id:newId,tenantId:a.frame.tenantId,levelId:a.frame.levelId,edgeId:a.frame.edgeId,
  heightMm:null,evidence:{state:'unknown'},elements:[]
 };
 const candidate=[...(a.collection.layouts??[]),...(existing?[]:[layout])];
 const checked=inspectTenantFrontageLayoutsV1(candidate,s.context,s.levels);
 if(!checked.ok||!checked.rows.some(r=>r.state==='concept-valid'&&r.layout.id===layout.id))return fail('invalid-draft');
 return {ok:true,session:{baseline:fingerprint(s),frame:a.frame,layout,isNew:!existing}};
}
/** Validate on actual current App state, not the UI closure. Other edge data is retained exactly.
 * The caller must commit the returned collection once with no coalescing and no geometry mutation. */
export function prepareTenantFrontageAuthoringSave(s:FrontageAuthoringState,session:FrontageAuthoringSession,draft:TenantFrontageLayoutV1):{ok:true;layouts:TenantFrontageLayoutV1[]}|Failed{
 const a=admit(s);if(!a.ok)return a;
 if(fingerprint(s)!==session.baseline)return fail('stale');
 const expected=session.layout;
 if(draft.id!==expected.id||draft.tenantId!==expected.tenantId||draft.edgeId!==expected.edgeId||draft.levelId!==expected.levelId||draft.schemaVersion!==1||draft.coordinateUnit!=='mm')return fail('identity-changed');
 if(!session.isNew&&JSON.stringify(draft)===JSON.stringify(expected))return fail('unchanged');
 const layouts=a.collection.layouts??[];
 const candidate=session.isNew?[...layouts,draft]:layouts.map(v=>v.id===expected.id?draft:v);
 const checked=inspectTenantFrontageLayoutsV1(candidate,s.context,s.levels);
 if(!checked.ok||!checked.rows.some(r=>r.state==='concept-valid'&&r.layout.id===draft.id))return fail('invalid-draft');
 return {ok:true,layouts:checked.layouts!};
}
