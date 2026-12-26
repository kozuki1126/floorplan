import {it,expect} from 'vitest';
import {mkdirSync,existsSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import type {Level,Opening,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {captureGvfrMountReference,GVFR200_REFERENCE} from './gvfrMountReferenceV1';
import {prepareTenantServiceReferenceLinkV1,type TenantAirReturnHandoffReferenceV1,type TenantServiceReferenceLinkV1,type TenantServiceReferenceSceneV1} from './tenantServiceReferenceCoordinationV1';
import {buildTenantServiceReferenceAuditCsv,TENANT_SERVICE_REFERENCE_AUDIT_HEADERS} from './tenantServiceReferenceAuditCsv';
const ev:TenantEvidenceV1={state:'reference',label:'合成資料・未承認',documentRef:'QA-SERVICE',recordedOn:'2026-12-25'};
const level:Level={id:'level-2',name:'2F',elevation:4.2505,height:3.2,locked:false};
const other:Level={id:'level-1',name:'1F',elevation:0,height:3,locked:false};
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:8,y:0},thickness:.12,height:3.2,baseOffset:0,phase:'new',locked:false};
const opening:Opening={id:'open-a',name:'既存開口',hostWallId:wall.id,kind:'window',offset:1,width:.8,height:1,sillHeight:1,handing:'left',operation:'fixed',locked:false};
const context=():TenantContextV1=>{
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'区画',evidence:ev,vertices,
 edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%4]!.id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:ev})),
 primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],
 utilityHandoffs:[{id:'water',name:'=SUM(1,2)',kind:'water',location:{x:-.0001,y:0,flM:.1},capacity:{value:0,unit:'+L/min'},evidence:{state:'reference',label:'@資料',documentRef:'QA, "A"\nB',recordedOn:'2026-12-25'}},{id:'exhaust',name:'排気参考',kind:'exhaust',location:{x:4,y:0,flM:2.5},capacity:null,evidence:ev},{id:'data-unknown',name:'未確認資料',kind:'data',location:null,capacity:null,evidence:{state:'unknown'}}]};
};
const ret:TenantAirReturnHandoffReferenceV1={schemaVersion:1,id:'return-a',tenantId:'tenant-a',levelId:level.id,kind:'general-air-return',location:{x:4,y:0,flM:2.5001},owner:'shared',evidence:ev};
const oldRet:TenantAirReturnHandoffReferenceV1={...ret,id:'return-old',levelId:other.id,location:null,owner:'unknown',evidence:{state:'unknown'}};
const scene=(delta:Partial<TenantServiceReferenceSceneV1>={}):TenantServiceReferenceSceneV1=>({projectId:'project-a',activeLevelId:level.id,context:context(),levels:[level,other],walls:[wall],openings:[opening],ceilings:[],airReturnHandoffs:[ret,oldRet],ventilationMountReferences:undefined,...delta});
const utility=():TenantServiceReferenceLinkV1=>({schemaVersion:1,id:'link-water',projectId:'project-a',tenantId:'tenant-a',levelId:level.id,evidence:ev,fingerprint:null,source:{kind:'utility-handoff',handoffId:'water',utilityKind:'water',owner:'landlord'},target:{kind:'opening-location-reference',openingId:opening.id,hostWallId:wall.id,owner:'tenant',evidence:ev}});
const airLink=():TenantServiceReferenceLinkV1=>({schemaVersion:1,id:'link-return',projectId:'project-a',tenantId:'tenant-a',levelId:level.id,evidence:ev,fingerprint:null,source:{kind:'air-return-handoff',handoffId:ret.id},target:{kind:'gvfr-mount-reference',mountId:'mount-a',owner:'tenant',evidence:ev}});
function mount(){
 const s=scene();const r=captureGvfrMountReference({schemaVersion:1,coordinateUnit:'mm',id:'mount-a',projectId:s.projectId,levelId:s.activeLevelId,product:{...GVFR200_REFERENCE},
 target:{mode:'wall-reference',hostId:wall.id,side:1,stationMm:4000,bottomFlMm:2400},hostFingerprint:null,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'reference',label:'参考のみ'}},
 {projectId:s.projectId,activeLevelId:s.activeLevelId,readOnly:false,levels:s.levels,walls:s.walls,openings:s.openings,ceilings:s.ceilings});
 if(!r.ok)throw Error(r.issue);return r.reference;
}
const capture=(l:TenantServiceReferenceLinkV1,s:TenantServiceReferenceSceneV1)=>{const r=prepareTenantServiceReferenceLinkV1(l,s);if(!r.ok)throw Error(r.issue);return r.link;};
/** Independent CSV reader in tests, including escaped quotes and embedded LF. */
function records(csv:string){
 expect(csv.charCodeAt(0)).toBe(0xfeff);const input=csv.slice(1);let quoted=false,cell='',row:string[]=[],rows:string[][]=[];
 for(let i=0;i<input.length;i++){
  const c=input[i]!;
  if(c==='"'){if(quoted&&input[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;continue;}
  if(!quoted&&c===','){row.push(cell);cell='';continue;}
  if(!quoted&&c==='\r'&&input[i+1]==='\n'){row.push(cell);rows.push(row);row=[];cell='';i++;continue;}
  cell+=c;
 }
 expect(quoted).toBe(false);row.push(cell);rows.push(row);
 const head=rows.shift()!;expect(head).toEqual(TENANT_SERVICE_REFERENCE_AUDIT_HEADERS);
 expect(rows.every(r=>r.length===head.length)).toBe(true);
 return rows.map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]!])));
}
function output(s:TenantServiceReferenceSceneV1,links:unknown){const r=buildTenantServiceReferenceAuditCsv(s,links);if(!r.ok)throw Error(r.issue);return {r,rows:records(r.csv)};}

/** Disposable actual pure-source artifact proof; do not adopt this test file.
 * Set TENANT_SERVICE_AUDIT_OUT to a unique new directory. No UI/browser.
 */
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
it('emit frozen synthetic service audit CSV evidence from actual pure helper',()=>{
 const p=process.env.TENANT_SERVICE_AUDIT_OUT;if(!p)throw Error('explicit NEW output directory required');const out=resolve(p);
 if(existsSync(out)||!out.includes('tenant-service-audit'))throw Error('unique audit evidence directory required');mkdirSync(out);
 const recordsOut:Record<string,unknown>={};let pass=false;
 const emit=(key:string,s:TenantServiceReferenceSceneV1,links:unknown)=>{
  const original=JSON.stringify([s,links]),{r}=output(s,links);expect(JSON.stringify([s,links])).toBe(original);
  const raw=JSON.stringify({scene:s,links},null,2)+'\n',csv=r.csv;
  writeFileSync(join(out,key+'.json'),raw);writeFileSync(join(out,key+'.csv'),csv);
  recordsOut[key]={state:'generated',sourceSha:hash(raw),csvSha:hash(csv),sourceCount:r.sourceCount,linkCount:r.linkCount,rowCount:r.rowCount};
 };
 const refuse=(key:string,s:TenantServiceReferenceSceneV1,l:unknown)=>{
  const result=buildTenantServiceReferenceAuditCsv(s,l);if(result.ok)throw Error('unexpected export '+key);expect('csv' in result).toBe(false);
  recordsOut[key]={state:'HOLD_NO_OUTPUT',issue:result.issue};
 };
 try{
  const s=scene({ventilationMountReferences:[mount()]}),a=capture(utility(),s),u=utility();if(u.source.kind!=='utility-handoff')throw Error('unexpected');
  const b=capture({...u,id:'link-water-wall',source:u.source,target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence:ev}},s),c=capture(airLink(),s);
  emit('current',s,[a,b,c]);
  const moved=context();moved.utilityHandoffs[0]!.location!.x+=.0001;
  emit('stale',scene({context:moved}),[a,{...a,id:'foreign-link',projectId:'foreign-project'}]);
  emit('retained-without-context',scene({context:undefined}),[a]);
  const pages=Array.from({length:13},(_,i)=>({...a,id:'link-'+i,target:{kind:'wall-location-reference' as const,wallId:'missing-wall-'+i,owner:'tenant' as const,evidence:ev}}));
  emit('all-pages',s,pages);
  const empty=context();empty.utilityHandoffs=[];emit('empty',scene({context:empty,airReturnHandoffs:undefined}),undefined);
  refuse('duplicate',s,[a,a]);refuse('invalid-collection',s,null);refuse('standalone-no-reference',scene({context:undefined,airReturnHandoffs:undefined}),undefined);refuse('invalid-level',scene({activeLevelId:'missing'}),undefined);
  pass=true;
 }finally{writeFileSync(join(out,'source-proof.json'),JSON.stringify({pass,scope:'actual pure CSV helper from synthetic source only; no public UI/installation/approval qualification',records:recordsOut},null,2)+'\n');}
});
