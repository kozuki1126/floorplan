/** Disposable canonical project fixture producer; not an app source change. */
import {it,expect} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {buildTenantLeaseReferenceSvg} from './tenantLeaseReferenceSvg';
import type {TenantConstraintAuditScene} from './tenantConstraintAuditV1';
import type {FloorplanDocument,TenantContextV1} from '../types';
const out=process.env.TENANT_LEASE_UI_INPUT_OUT,origin=process.env.TENANT_LEASE_ACTUAL_ORIGINAL;if(!out||!origin)throw new Error('explicit input/output directories required');
function canon(x:unknown):unknown{if(Array.isArray(x))return x.map(canon);if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canon(v)]));return x;}
const eq=(x:unknown,y:unknown)=>JSON.stringify(canon(x))===JSON.stringify(canon(y));
function write(name:string,doc:FloorplanDocument){const body=JSON.stringify(doc,null,2)+'\n';writeFileSync(resolve(out!,name+'.json'),body,{flag:'wx'});const parsed=parseDocument(body);expect(parsed).not.toBeNull();return parsed!;}
function audit(d:FloorplanDocument):TenantConstraintAuditScene{return {context:d.project.tenantContext,levels:d.levels,activeLevelId:d.levels[0].id,fixtures:d.fixtures,walls:d.walls,ceilings:d.ceilings,openings:d.openings};}
it('creates canonical import docs from the two previously audited standalone source inputs',()=>{
 for(const name of ['inline','corner']){
  const source=JSON.parse(readFileSync(resolve(origin!,name+'-input.json'),'utf8')) as TenantConstraintAuditScene;const referenceOriginal=readFileSync(resolve(origin!,name+'-reference.a3.svg'),'utf8');const level=source.levels[0],context=source.context!;
  const project={...createDefaultProject('retail'),id:'lease-ui-qa-'+name,name:'合成施設・貸区画協議図 '+name,frontage:name==='inline'?8:10,depth:name==='inline'?12:10,floorElevation:level.elevation,ceilingHeight:level.height,tenantContext:context,notes:'Synthetic UI QA only; lease/common references are separate from native project footprint. No legal, lease, construction, usable clearance or landlord approval.'};
  const raw=makeDocument(project,[],[...source.fixtures],[],{levels:[...source.levels],walls:[],openings:[],ceilings:[]});raw.updatedAt='2026-12-25T13:35:00.000Z';const actual=write(name+'-project',raw),scene=audit(actual),r=buildTenantLeaseReferenceSvg(scene);const receipt={contextExact:eq(scene.context,source.context),levelsExact:eq(scene.levels,source.levels),fixtureExact:eq(scene.fixtures,source.fixtures),inputScene:source,parsedScene:scene,referenceOriginalExact:r.ok&&r.svg===referenceOriginal,result:r.ok?{...r,svg:undefined}:r};writeFileSync(resolve(out!,name+'-input-receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});expect(receipt.contextExact).toBe(true);expect(receipt.levelsExact).toBe(true);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);expect(r.svg).toBe(referenceOriginal);writeFileSync(resolve(out!,name+'-canonical-reference.svg'),r.svg,{flag:'wx'});
  if(name==='inline'){
   const absent={...actual,project:{...actual.project}};delete absent.project.tenantContext;write('standalone-project',absent);
   const beyond:TenantContextV1={...context,commonAreas:[{...context.commonAreas[0],polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:500},{x:0,y:500}]}]};const hold=write('scale-hold-project',{...actual,project:{...actual.project,tenantContext:beyond}});expect(buildTenantLeaseReferenceSvg(audit(hold))).toMatchObject({ok:false,issue:'scale-hold'});
  }
 }
});
