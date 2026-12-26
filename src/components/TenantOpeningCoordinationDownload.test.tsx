import {describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createInitialDocument} from '../lib/storage';
import {blankCoordinationDraft,changeCoordinationPair,coordinationScope,prepareCoordinationDownload,saveCoordinationDownload,TenantOpeningCoordinationDownload,type CoordinationDownloadProps} from './TenantOpeningCoordinationDownload';
import {buildTenantOpeningCoordinationReferenceSvg} from '../lib/tenantOpeningCoordinationReferenceSvg';
import type {Opening,Point,TenantContextV1,TenantEvidenceV1,TenantFrontageLayoutV1,TenantReferenceOwnerV1,Wall} from '../types';
import type {TenantOpeningComparisonSelectionV1} from '../lib/tenantFrontageOpeningComparisonV1';
const source:TenantEvidenceV1={state:'reference',label:'合成QA参照・承認なし',documentRef:'QA-OPENING'};
const level={id:'floor-a',elevation:1.2345,height:2.8};
function fixture(points:Point[]=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}],front=2,owner:TenantReferenceOwnerV1='tenant'){
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-a',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:source,vertices,
  edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===front?'mall-front':'unknown',owner:i===front?owner:'unknown',evidence:source})),
  primaryFrontEdgeId:'e'+front,commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 const edge=context.edges[front],a=vertices[front],b=vertices[(front+1)%vertices.length];
 const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'layout-a',tenantId:context.id,levelId:level.id,edgeId:edge.id,heightMm:2600,evidence:source,elements:[{id:'entry-a',kind:'entrance',rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100},evidence:source}]};
 const wall:Wall={id:'wall-a',name:'登録壁',levelId:level.id,start:{x:a.x,y:a.y},end:{x:b.x,y:b.y},thickness:.12,height:2.8,baseOffset:0,phase:'existing',locked:false};
 const opening:Opening={id:'opening-a',name:'登録扉',kind:'door',hostWallId:wall.id,offset:2.8001,width:1.6,height:2.1,sillHeight:0,handing:'left',operation:'swing-in',locked:false};
 const scene={projectId:'project-a',activeLevelId:level.id,context,layouts:[layout],levels:[{...level}],walls:[wall],openings:[opening]};
 const choice:TenantOpeningComparisonSelectionV1={projectId:scene.projectId,tenantId:context.id,levelId:level.id,edgeId:edge.id,layoutId:layout.id,entranceId:'entry-a',wallId:wall.id,openingId:opening.id,datum:'wall-centerline-reference',targetOwner:'landlord',targetEvidence:source};
 return {scene,choice,wall,opening,layout,context};
}

function make(){
 const f=fixture(),doc=createInitialDocument();
 doc.project={...doc.project,id:f.scene.projectId,tenantContext:f.context,tenantFrontageLayouts:f.scene.layouts};
 doc.levels=f.scene.levels.map(l=>({...l,name:'参考階',locked:false}));
 doc.walls=f.scene.walls;doc.openings=f.scene.openings;
 const props:CoordinationDownloadProps={document:doc,activeLevelId:level.id,busy:false};
 const scope=coordinationScope(props);if(!scope)throw Error('scope');
 const draft={conceptKey:scope.concepts[0].key,registeredKey:scope.registered[0].key,datum:true,owner:'landlord' as const,source:source.state==='reference'?source.label:''};
 return {f,doc,props,scope,draft};
}
describe('tenant opening independent export action',()=>{
 it('scopes desktop CTA to selector specificity above stock button.secondary 34px; no disabled styling override',()=>{
  const css=readFileSync(new URL('./TenantOpeningCoordinationDownload.css',import.meta.url),'utf8');
  expect(css).toContain('.tenant-opening-coordination-content > button.tenant-opening-coordination-save{min-height:44px;overflow-wrap:anywhere;}');
  expect(css).not.toMatch(/tenant-opening-coordination-save[^}]*:disabled/);
 });
 it('only one collapsed secondary fold in valid tenant current level, no initial input/save/default',()=>{
  const {props,doc,scope}=make(),before=JSON.stringify(doc),html=renderToStaticMarkup(<TenantOpeningCoordinationDownload {...props}/>);
  expect(html).toContain('data-role="tenant-opening-coordination-disclosure"');
  expect(html).toContain('開口照合図（参考）');expect(html).toContain('1対・A3 SVG');expect(html).not.toContain('tenant-opening-coordination-form');expect(html).not.toContain('照合図SVGを保存');
  expect(scope.concepts).toHaveLength(1);expect(scope.registered).toHaveLength(1);
  expect(scope.concepts[0]).toMatchObject({edgeId:'e2',layoutId:'layout-a',entranceId:'entry-a'});expect(scope.registered[0]).toMatchObject({wallId:'wall-a',openingId:'opening-a'});
  expect(JSON.stringify(doc)).toBe(before);
  expect(renderToStaticMarkup(<TenantOpeningCoordinationDownload {...props} activeLevelId="other"/>)).toBe('');
  expect(renderToStaticMarkup(<TenantOpeningCoordinationDownload {...props} document={{...doc,project:{...doc.project,tenantContext:undefined}}}/>)).toBe('');
 });
 it('exact ready SVG from explicit pair and reference input; one download only with identical pure raw',async()=>{
  const {props,scope,draft,f,doc}=make(),before=JSON.stringify(doc),save=vi.fn<(blob:Blob,name:string)=>void>();
  expect(prepareCoordinationDownload(props,blankCoordinationDraft(),scope.key)).toMatchObject({ok:false,issue:'selection-missing'});
  const result=saveCoordinationDownload(props,draft,scope.key,save);expect(result.ok).toBe(true);if(!result.ok)throw Error(result.issue);
  const pure=buildTenantOpeningCoordinationReferenceSvg(f.scene,{...f.choice,targetEvidence:{state:'reference',label:draft.source}});
  expect(pure.ok).toBe(true);if(!pure.ok)throw Error(pure.issue);
  expect(result.svg).toBe(pure.svg);expect(result.state).toBe('same');expect(save).toHaveBeenCalledTimes(1);const [blob,name]=save.mock.calls[0];expect(blob.type).toBe('image/svg+xml;charset=utf-8');expect(name).toBe('tenant-opening-coordination-reference.svg');expect(await blob.text()).toBe(pure.svg);expect(JSON.stringify(doc)).toBe(before);
 });
 it('notifies independent actual valid save before download only; invalid/busy/stale never consume a recovery offer',async()=>{
  const {props,draft,scope,doc}=make(),events:string[]=[],before=JSON.stringify(doc);
  const onOutputStart=vi.fn(()=>events.push('invalidate')),save=vi.fn<(blob:Blob,name:string)=>void>(()=>{events.push('save');});
  const p={...props,onOutputStart};
  expect(saveCoordinationDownload(p,blankCoordinationDraft(),scope.key,save).ok).toBe(false);
  expect(saveCoordinationDownload({...p,busy:true},draft,scope.key,save).ok).toBe(false);
  expect(saveCoordinationDownload(p,draft,'wrong scope',save).ok).toBe(false);
  expect(events).toEqual([]);expect(onOutputStart).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
  const expected=prepareCoordinationDownload(props,draft,scope.key);expect(expected.ok).toBe(true);if(!expected.ok)throw Error(expected.issue);
  const valid=saveCoordinationDownload(p,draft,scope.key,save);expect(valid).toEqual(expected);
  expect(events).toEqual(['invalidate','save']);expect(onOutputStart).toHaveBeenCalledTimes(1);expect(save).toHaveBeenCalledTimes(1);
  expect(await save.mock.calls[0][0].text()).toBe(expected.svg);expect(JSON.stringify(doc)).toBe(before);
  const throwing=vi.fn(()=>{throw Error('observer only');});
  expect(saveCoordinationDownload({...props,onOutputStart:throwing},draft,scope.key,save)).toEqual(expected);
  expect(throwing).toHaveBeenCalledTimes(1);expect(save).toHaveBeenCalledTimes(2);
  expect(await save.mock.calls[1][0].text()).toBe(expected.svg);expect(JSON.stringify(doc)).toBe(before);
 });
 it('unselected/missing datum/unknown evidence or owner/fabricated keys and busy block all download',()=>{
  const {props,scope,draft}=make(),save=vi.fn();
  for(const d of [blankCoordinationDraft(),{...draft,conceptKey:'fake'},{...draft,registeredKey:'fake'},{...draft,datum:false},{...draft,owner:'unknown' as const},{...draft,source:''}]){
   expect(saveCoordinationDownload(props,d,scope.key,save).ok).toBe(false);
  }
  expect(saveCoordinationDownload({...props,busy:true},draft,scope.key,save)).toMatchObject({ok:false,issue:'busy'});expect(save).not.toHaveBeenCalled();
 });
 it('changing either actual pair choice resets datum, owner, source; old scoped draft invalid after document/level/mode/source change',()=>{
  const {props,scope,draft,doc}=make(),other='other';const save=vi.fn();
  expect(changeCoordinationPair(draft,'conceptKey',other)).toEqual({...blankCoordinationDraft(),conceptKey:other,registeredKey:draft.registeredKey});
  expect(changeCoordinationPair(draft,'registeredKey',other)).toEqual({...blankCoordinationDraft(),registeredKey:other,conceptKey:draft.conceptKey});
  const mutations=[{...props,activeLevelId:'foreign'},{...props,readOnly:true},{...props,document:{...doc,updatedAt:'new-revision'}},{...props,document:{...doc,openings:[{...doc.openings[0],width:1.6001}]}},{...props,document:{...doc,walls:[{...doc.walls[0],phase:'demolish' as const}]}},{...props,document:{...doc,project:{...doc.project,tenantContext:undefined}}}];
  for(const p of mutations)expect(saveCoordinationDownload(p,draft,scope.key,save)).toMatchObject({ok:false,issue:'stale-source'});
  expect(save).not.toHaveBeenCalled();
  expect(prepareCoordinationDownload(props,blankCoordinationDraft(),scope.key)).toMatchObject({ok:false,issue:'selection-missing'});
 });
 it('viewing and locked geometry can deliberately export the same reference without any writes, fresh selection only',()=>{
  const {props,draft,doc}=make();const read={...props,readOnly:true,document:{...doc,levels:doc.levels.map(l=>({...l,locked:true})),walls:doc.walls.map(w=>({...w,locked:true})),openings:doc.openings.map(o=>({...o,locked:true}))}};
  const scope=coordinationScope(read);expect(scope).not.toBeNull();const before=JSON.stringify(read.document),save=vi.fn();
  expect(saveCoordinationDownload(read,draft,scope!.key,save).ok).toBe(true);expect(save).toHaveBeenCalledTimes(1);expect(JSON.stringify(read.document)).toBe(before);
 });
 it('fresh mismatched geometry exports as reference difference; off-plane, same textual ID or duplicate opening never save',()=>{
  const {props,doc,draft}=make();const changed={...props,document:{...doc,openings:[{...doc.openings[0],width:1.6001}]}};
  const a=coordinationScope(changed)!;expect(prepareCoordinationDownload(changed,draft,a.key)).toMatchObject({ok:true,state:'different'});
  const plane={...props,document:{...doc,walls:doc.walls.map(w=>({...w,start:{...w.start,y:w.start.y+.0001},end:{...w.end,y:w.end.y+.0001}}))}};const b=coordinationScope(plane)!;
  expect(prepareCoordinationDownload(plane,draft,b.key)).toMatchObject({ok:false,issue:'different-plane'});
  const equal={...props,document:{...doc,openings:[{...doc.openings[0],id:'entry-a'}]}},c=coordinationScope(equal)!;
  expect(prepareCoordinationDownload(equal,{...draft,registeredKey:c.registered[0].key},c.key)).toMatchObject({ok:false,issue:'same-id'});
  const dup={...props,document:{...doc,openings:[...doc.openings,...doc.openings]}},d=coordinationScope(dup)!;
  expect(d.registered).toHaveLength(0);expect(prepareCoordinationDownload(dup,draft,d.key)).toMatchObject({ok:false,issue:'selection-missing'});
 });
});
