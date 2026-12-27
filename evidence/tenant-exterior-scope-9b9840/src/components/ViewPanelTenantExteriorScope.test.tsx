import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from '../lib/storage';
import type {Level,Point,ProjectFootprintV4,StoreProject,TenantContextV1} from '../types';
import {ViewPanel} from './ViewPanel';

const rect=(w:number,d:number):Point[]=>[{x:0,y:0},{x:w,y:0},{x:w,y:d},{x:0,y:d}];
const footprint=(w=8.4,d=10.8):ProjectFootprintV4=>({schemaVersion:4,coordinateUnit:'m',base:{id:'set',regions:[{id:'region',outer:{id:'ring',points:rect(w,d)},holes:[]}]},levelOverrides:[]});
const context=(owner:TenantContextV1['edges'][number]['owner']='unknown'):TenantContextV1=>{
 const vertices=rect(8.4,10.8).map((p,i)=>({...p,id:'v'+i}));const evidence={state:'unknown'} as const;
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:'l2',facilityName:'架空駅ビル',unitName:'A-08',evidence,vertices,
  edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:i===2?owner:'unknown',evidence})),
  primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const doc=makeDocument(createDefaultProject('apparel'),[],[],[]);
const levels:Level[]=[{id:'l1',name:'1F',elevation:0,height:2.8,locked:false},{id:'l2',name:'2F（架空）',elevation:4.2,height:2.8,locked:false}];
function markup(project:StoreProject,activeLevelId='l2',readOnly=false){
 const noop=vi.fn(),before=JSON.stringify(project);
 const html=renderToStaticMarkup(<ViewPanel project={project} levels={levels} activeLevelId={activeLevelId} readOnly={readOnly}
  onActiveLevel={noop} verticalConnections={[]} assets={[]} underlays={[]} settings={doc.viewSettings} onUpdate={noop} onUpdateProject={noop} onTemplate={noop}
  onImportAsset={async()=>{}} modelImportDisabled={true} assetUsage={{}} onAssignModelAsset={noop} onDeleteModelAsset={async()=>false}
  onUpdateUnderlay={noop} onDeleteUnderlay={noop} onAddLevel={noop} onUpdateLevel={noop} onAddVerticalConnection={noop} onUpdateVerticalConnection={noop} onDeleteVerticalConnection={noop}/>);
 expect(noop).not.toHaveBeenCalled();expect(JSON.stringify(project)).toBe(before);
 const section=html.slice(html.indexOf('data-role="facade-elevation-summary"'));return section.slice(0,section.indexOf('</section>'));
}
const base={...doc.project,frontage:8.4,depth:10.8,footprint:footprint()};
describe('ordinary facade display scope for tenant plans',()=>{
 it('standalone and current non-tenant level keep the existing facade controls and reference wording',()=>{
  const normal=markup(base);expect(normal).toContain('立面正本');expect(normal).toContain('外形、開口、ベイ、サイン帯、庇、腰壁を同じ安定IDで2D/3D/出力へ反映します。');expect(normal).not.toContain('tenant-exterior-scope-notice');
  const foreign=markup({...base,tenantContext:context()},'l1');expect(foreign).toContain('立面正本');expect(foreign).not.toContain('tenant-exterior-scope-notice');
 });
 it.each(['unknown','shared'] as const)('keeps the ordinary exterior as reference for coincident fictional %s owner',owner=>{
  const normal=markup(base),tenant=markup({...base,tenantContext:context(owner)});
  expect(tenant).toContain('建物外装参考');expect(tenant).not.toContain('立面正本');
  expect(tenant).toContain('data-scope="coincident"');expect(tenant).toContain('貸区画と建物外形は座標一致。通常外装は施設図ではありません。正面辺は2D「表示」で選択。');
  // Same ordinary facade configuration/options/KPIs, only label/notice shortened.
  const select=(x:string)=>x.match(/<select[\s\S]*?<\/select>/)?.[0];
  const kpis=(x:string)=>x.match(/<div class="facade-design-kpis"[\s\S]*?<\/div>/g);
  expect(select(tenant)).toBe(select(normal));expect(kpis(tenant)).toEqual(kpis(normal));
  expect(tenant).toContain('（通常外装）');expect(tenant).not.toContain('同じ安定IDで2D/3D/出力へ反映');
  expect(markup({...base,tenantContext:context(owner)},'l2',true)).toContain('<select disabled=""');
 });
 it('different or unconfirmed scope never asserts exact coincidence',()=>{
  const different=markup({...base,footprint:footprint(12,14),tenantContext:context()});expect(different).toContain('data-scope="not-identical"');expect(different).not.toContain('座標一致');
  const unknown=markup({...base,footprint:undefined,tenantContext:context()});expect(unknown).toContain('data-scope="unconfirmed"');expect(unknown).not.toContain('座標一致');
 });
});
