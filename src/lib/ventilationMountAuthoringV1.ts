import {
 captureGvfrMountReference,inspectGvfrMountReference,GVFR200_REFERENCE,
 type GvfrMountReferenceV1,type GvfrMountReferenceScene,type GvfrMountTarget,type GvfrReferenceIssue,type GvfrReferencePose,
} from './gvfrMountReferenceV1';
import {sanitizeVentilationMountReferencesV1} from './ventilationMountReferencesV1';

export type VentilationAuthoringHost={mode:GvfrMountTarget['mode'];hostId:string};
export interface VentilationAuthoringState {
 scene:GvfrMountReferenceScene;references:unknown;
 /** UI selection only. Never use first/nearby/tenant utility or room automatically. */
 selectedHost:VentilationAuthoringHost|null;planViewActive:boolean;
}
export type VentilationAuthoringIssue='read-only'|'host-unselected'|'host-hold'|'invalid-collection'|'invalid-id'|'duplicate-id'
 |'reference-missing'|'reference-hold'|'host-mismatch'|'stale'|'invalid-draft'|'unchanged';
export interface VentilationAuthoringSession {
 baseline:string;host:VentilationAuthoringHost;projectId:string;levelId:string;referenceId:string;
 original:GvfrMountReferenceV1|null;
}
type Failure={ok:false;issue:VentilationAuthoringIssue;referenceIssue?:GvfrReferenceIssue};
const fail=(issue:VentilationAuthoringIssue,referenceIssue?:GvfrReferenceIssue):Failure=>({ok:false,issue,...(referenceIssue?{referenceIssue}:{})});
const id=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=128&&/^[a-zA-Z0-9_.:-]+$/.test(v);
const equalHost=(a:VentilationAuthoringHost,b:VentilationAuthoringHost)=>a.mode===b.mode&&a.hostId===b.hostId;
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
const fingerprint=(s:VentilationAuthoringState)=>JSON.stringify([
 s.scene.projectId,s.scene.activeLevelId,s.scene.readOnly,s.planViewActive,s.selectedHost,s.scene.levels,s.scene.walls,s.scene.ceilings,s.scene.openings,
 s.references===undefined?['absent']:['present',s.references]
]);
function admit(s:VentilationAuthoringState){
 if(s.scene.readOnly||!s.planViewActive)return fail('read-only');
 const h=s.selectedHost;
 if(!h||!id(h.hostId)||(h.mode!=='wall-reference'&&h.mode!=='ceiling-reference'))return fail('host-unselected');
 const levels=s.scene.levels.filter(l=>l.id===s.scene.activeLevelId);
 if(levels.length!==1)return fail('host-hold','foreign-level');
 if(levels[0].locked)return fail('host-hold','locked');
 const walls=s.scene.walls.filter(w=>w.id===h.hostId),ceilings=s.scene.ceilings.filter(c=>c.id===h.hostId);
 if(walls.length+ceilings.length===0)return fail('host-hold','missing-host');
 if(walls.length+ceilings.length!==1)return fail('host-hold','ambiguous-host');
 const host=h.mode==='wall-reference'?walls[0]:ceilings[0];
 if(!host)return fail('host-hold','invalid-host');
 if(host.levelId!==s.scene.activeLevelId)return fail('host-hold','foreign-level');
 if(host.locked)return fail('host-hold','locked');
 if(h.mode==='wall-reference'&&walls[0].phase==='demolish')return fail('host-hold','invalid-host');
 const c=sanitizeVentilationMountReferencesV1(s.references);
 if(!c.ok)return fail('invalid-collection');
 return {ok:true as const,host:h,references:c.references??[]};
}
/** Blank coordinates are authored explicitly; creating a draft does not capture a guessed position. */
export function beginVentilationAuthoring(s:VentilationAuthoringState,request:{kind:'new';newId:string}|{kind:'edit';referenceId:string}):{ok:true;session:VentilationAuthoringSession}|Failure{
 const a=admit(s);if(!a.ok)return a;
 let original:GvfrMountReferenceV1|null=null,referenceId:string;
 if(request.kind==='edit'){
  referenceId=request.referenceId;const existing=a.references.find(r=>r.id===referenceId);
  if(!existing)return fail('reference-missing');
  if(!equalHost(existing.target,a.host))return fail('host-mismatch');
  const r=inspectGvfrMountReference(existing,s.scene);
  if(!r.ok)return fail('reference-hold',r.issue);
  original=clone(existing);
 }else{
  referenceId=request.newId;
  if(!id(referenceId)||[s.scene.projectId,s.scene.activeLevelId,...s.scene.levels.map(l=>l.id),...s.scene.walls.map(w=>w.id),...s.scene.ceilings.map(c=>c.id),...s.scene.openings.map(o=>o.id)].includes(referenceId))return fail('invalid-id');
  if(a.references.some(r=>r.id===referenceId))return fail('duplicate-id');
 }
 return {ok:true,session:{baseline:fingerprint(s),host:clone(a.host),projectId:s.scene.projectId,levelId:s.scene.activeLevelId,referenceId,original}};
}
const sameTarget=(a:GvfrMountTarget,b:GvfrMountTarget)=>a.mode==='wall-reference'&&b.mode==='wall-reference'
 ?a.hostId===b.hostId&&a.side===b.side&&a.stationMm===b.stationMm&&a.bottomFlMm===b.bottomFlMm
 :a.mode==='ceiling-reference'&&b.mode==='ceiling-reference'&&a.hostId===b.hostId&&a.centerXMm===b.centerXMm&&a.centerYMm===b.centerYMm&&a.headingDeg===b.headingDeg;
/** Pure preflight and commit preparation. The caller must commit the entire returned collection once.
 * Host changes cannot be recaptured silently. A changed saved position resets all site-specific
 * reference/evidence fields to unknown; source dimensions/identity are immutable. */
export function prepareVentilationAuthoringSave(s:VentilationAuthoringState,session:VentilationAuthoringSession,target:GvfrMountTarget):{ok:true;references:GvfrMountReferenceV1[];reference:GvfrMountReferenceV1;pose:GvfrReferencePose;nativeAdmission:false;installation:'hold'}|Failure{
 const a=admit(s);if(!a.ok)return a;
 if(fingerprint(s)!==session.baseline||session.projectId!==s.scene.projectId||session.levelId!==s.scene.activeLevelId||!equalHost(a.host,session.host))return fail('stale');
 if(!target||!equalHost(target,session.host))return fail('host-mismatch');
 const current=a.references.find(r=>r.id===session.referenceId);
 if(session.original){
  if(!current||JSON.stringify(current)!==JSON.stringify(session.original))return fail('stale');
  if(!equalHost(current.target,a.host))return fail('host-mismatch');
  const old=inspectGvfrMountReference(current,s.scene);if(!old.ok)return fail('reference-hold',old.issue);
 }else if(current)return fail('duplicate-id');
 const uncaptured:GvfrMountReferenceV1={
  schemaVersion:1,coordinateUnit:'mm',id:session.referenceId,projectId:session.projectId,levelId:session.levelId,
  product:{...GVFR200_REFERENCE},target,hostFingerprint:null,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'unknown'},
 };
 const result=captureGvfrMountReference(uncaptured,s.scene);
 if(!result.ok)return fail('invalid-draft',result.issue);
 if(current&&sameTarget(current.target,result.reference.target))return fail('unchanged');
 const candidate=current?a.references.map(r=>r.id===current.id?result.reference:r):[...a.references,result.reference];
 const checked=sanitizeVentilationMountReferencesV1(candidate);
 if(!checked.ok||checked.references===undefined)return fail('invalid-collection');
 return {ok:true,references:checked.references,reference:result.reference,pose:result.pose,nativeAdmission:false,installation:'hold'};
}

export type VentilationAuthoringDraft=
 |{mode:'wall-reference';side:''|'1'|'-1';station:string;bottomFl:string}
 |{mode:'ceiling-reference';centerX:string;centerY:string;heading:string};
function decimalString(value:number):string{
 const s=String(value),m=/^(-?)(\d+)(?:\.(\d+))?e([+-]?\d+)$/i.exec(s);
 if(!m)return s;
 const digits=m[2]+(m[3]??''),n=m[2].length+Number(m[4]);
 return m[1]+(n<=0?'0.'+'0'.repeat(-n)+digits:n>=digits.length?digits+'0'.repeat(n-digits.length):digits.slice(0,n)+'.'+digits.slice(n));
}
export function initialVentilationAuthoringDraft(s:VentilationAuthoringSession):VentilationAuthoringDraft{
 const t=s.original?.target;
 if(s.host.mode==='wall-reference')return t?.mode==='wall-reference'
  ?{mode:t.mode,side:t.side===1?'1':'-1',station:decimalString(t.stationMm),bottomFl:decimalString(t.bottomFlMm)}
  :{mode:'wall-reference',side:'',station:'',bottomFl:''};
 return t?.mode==='ceiling-reference'
  ?{mode:t.mode,centerX:decimalString(t.centerXMm),centerY:decimalString(t.centerYMm),heading:decimalString(t.headingDeg)}
  :{mode:'ceiling-reference',centerX:'',centerY:'',heading:''};
}
export function parseVentilationAuthoringMm(raw:string,signed=false):number|null{
 if(!(signed?/^-?\d+(\.\d0*)?$/:/^\d+(\.\d0*)?$/).test(raw))return null;
 const n=Number(raw);return Number.isFinite(n)&&Math.abs(n)<=2_000_000&&Math.abs(n*10-Math.round(n*10))<=1e-6?n:null;
}
export function parseVentilationAuthoringHeading(raw:string):number|null{
 if(!/^\d+(\.\d+)?$/.test(raw))return null;
 const n=Number(raw);return Number.isFinite(n)&&n>=0&&n<360?n:null;
}
/** Raw text inputs: blank and malformed values never become zero, half-grid or default side. */
export function parseVentilationAuthoringDraft(session:VentilationAuthoringSession,draft:VentilationAuthoringDraft):GvfrMountTarget|null{
 if(draft.mode!==session.host.mode)return null;
 if(draft.mode==='wall-reference'){
  const stationMm=parseVentilationAuthoringMm(draft.station),bottomFlMm=parseVentilationAuthoringMm(draft.bottomFl);
  if((draft.side!=='1'&&draft.side!=='-1')||stationMm===null||bottomFlMm===null)return null;
  return {mode:draft.mode,hostId:session.host.hostId,side:draft.side==='1'?1:-1,stationMm,bottomFlMm};
 }
 const centerXMm=parseVentilationAuthoringMm(draft.centerX,true),centerYMm=parseVentilationAuthoringMm(draft.centerY,true),headingDeg=parseVentilationAuthoringHeading(draft.heading);
 return centerXMm===null||centerYMm===null||headingDeg===null?null:{mode:draft.mode,hostId:session.host.hostId,centerXMm,centerYMm,headingDeg};
}
