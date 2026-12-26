import {describe,it,expect} from 'vitest';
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
describe('tenant handoff and service coordination independent audit CSV',()=>{
 it('one row per source including unlinked and explicit return; links never repeat source capacity, preserve exact IDs and safeguards',()=>{
  const s=scene({ventilationMountReferences:[mount()]});const a=capture(utility(),s),u=utility();if(u.source.kind!=='utility-handoff')throw Error('unexpected');
  const b=capture({...u,id:'link-water-wall',source:u.source,target:{kind:'wall-location-reference',wallId:wall.id,owner:'tenant',evidence:ev}},s),c=capture(airLink(),s);
  const before=JSON.stringify([s,a,b,c]),{r,rows}=output(s,[a,b,c]);expect(r.sourceCount).toBe(5);expect(r.linkCount).toBe(3);expect(r.rowCount).toBe(8);
  const water=rows.find(x=>x['行種別']==='source'&&x['引渡しID']==='water')!;
  expect(water).toMatchObject({'引渡し名称':"'=SUM(1,2)",'記録X(mm)':'-0.1','記録Y(mm)':'0','記録階FL(mm)':'100','資料容量値':'0','資料容量単位':"'+L/min",'資料容量状態':'recorded','引渡し所有(記録)':'unknown-not-in-source-schema','引渡し資料名':"'@資料",'引渡し資料番号':'QA, "A"\nB','引渡し資料記録日':'2026-12-25','明示リンク記録数':'2'});
  const ex=rows.find(x=>x['行種別']==='source'&&x['引渡しID']==='exhaust')!;expect(ex).toMatchObject({'資料容量値':'','資料容量状態':'unknown','明示リンク記録数':'0'});
  const unknown=rows.find(x=>x['引渡しID']==='data-unknown')!;expect(unknown).toMatchObject({'位置状態':'unknown','記録X(mm)':'','記録Y(mm)':'','記録階FL(mm)':'','資料容量値':'','引渡し出典状態':'unknown'});
  const ar=rows.find(x=>x['行種別']==='source'&&x['引渡しID']==='return-a')!;expect(ar).toMatchObject({'引渡し種別':'general-air-return','記録階FL(mm)':'2500.1','資料容量状態':'not-in-source-schema','引渡し所有(記録)':'shared','明示リンク記録数':'1'});
  const old=rows.find(x=>x['引渡しID']==='return-old')!;expect(old).toMatchObject({'現在範囲':'out-of-scope','記録階ID':'level-1','参照状態':'source-out-of-scope','位置状態':'unknown'});
  const links=rows.filter(x=>x['行種別']==='link');expect(links).toHaveLength(3);
  expect(links[0]).toMatchObject({'取り合い参照ID':'link-water','引渡しID':'water','対象参照ID':'open-a','対象壁ID':'wall-a','引渡し所有(記録)':'landlord','対象所有(記録)':'tenant','参照状態':'reference-only','記録照合一致':'true','資料容量状態':'source-row-only','資料容量値':'','記録階FL(mm)':''});
  expect(links[2]).toMatchObject({'引渡し種別':'general-air-return','対象参照ID':'mount-a','引渡し所有(記録)':'source-row-only'});
  expect(rows.every(x=>x['接続状態']==='not-designed'&&x['容量評価']==='not-assessed'&&x['承認判定']==='not-assessed')).toBe(true);
  expect(JSON.stringify([s,a,b,c])).toBe(before);
 });
 it('fresh stale result, owner/source metadata preserved; other scope retained and no automatic rebind',()=>{
  const s=scene(),a=capture(utility(),s),moved=context();moved.utilityHandoffs[0]!.location!.x+=.0001;
  const out=output(scene({context:moved}),[a,{...a,id:'foreign-link',projectId:'foreign-project'}]).rows;
  expect(out.find(x=>x['取り合い参照ID']==='link-water')).toMatchObject({'参照状態':'stale','記録照合一致':'false','未確認・不一致理由':'fingerprint-mismatch','対象参照ID':'open-a','引渡し所有(記録)':'landlord'});
  expect(out.find(x=>x['取り合い参照ID']==='foreign-link')).toMatchObject({'現在範囲':'out-of-scope','記録プロジェクトID':'foreign-project','参照状態':'stale','未確認・不一致理由':'foreign-project'});
  const old=output(scene({context:undefined}),[a]).rows.find(x=>x['取り合い参照ID']==='link-water');
  expect(old).toMatchObject({'現在範囲':'out-of-scope','参照状態':'not-applicable','対象参照ID':'open-a','未確認・不一致理由':'standalone'});
 });
 it('does not omit rows due to UI page/filter; duplicate and malformed collections fail before output',()=>{
  const s=scene(),a=capture(utility(),s),rows=Array.from({length:13},(_,i)=>({...a,id:'link-'+i,target:{...a.target,kind:'wall-location-reference' as const,wallId:'missing-wall-'+i}}));
  // Explicit legal target shape (no opening-only attributes in wall link).
  const links=rows.map((l,i)=>({...l,target:{kind:'wall-location-reference' as const,wallId:'missing-wall-'+i,owner:'tenant' as const,evidence:ev}}));
  const r=output(s,links);expect(r.r.linkCount).toBe(13);expect(r.rows.filter(x=>x['行種別']==='link').map(x=>x['取り合い参照ID'])).toEqual(links.map(x=>x.id));
  expect(buildTenantServiceReferenceAuditCsv(s,[a,a])).toMatchObject({ok:false,issue:'duplicate-id'});expect(buildTenantServiceReferenceAuditCsv(s,null)).toMatchObject({ok:false,issue:'invalid-collection'});
 });
 it('distinguishes explicit empty context from standalone, rejects invalid inspection level and preserves raw data',()=>{
  const c=context();c.utilityHandoffs=[];
  const r=output(scene({context:c,airReturnHandoffs:undefined}),undefined);expect(r.r.sourceCount).toBe(0);expect(r.r.linkCount).toBe(0);expect(r.rows[0]).toMatchObject({'行種別':'summary','参照状態':'no-registered-references'});
  expect(buildTenantServiceReferenceAuditCsv(scene({context:undefined,airReturnHandoffs:undefined}),undefined)).toMatchObject({ok:false,issue:'standalone-no-reference'});
  expect(buildTenantServiceReferenceAuditCsv(scene({activeLevelId:'missing'}),undefined)).toMatchObject({ok:false,issue:'invalid-inspection-level'});
 });
});
