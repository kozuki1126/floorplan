import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {TenantFrontageReference} from './TenantFrontageReference';
import {TenantFrontageElevationDownload} from './TenantFrontageElevationDownload';
import {prepareTenantElevationDownload,downloadTenantElevationSvg,TENANT_CONCEPT_SVG_LABEL,type TenantElevationDownloadInput} from '../lib/tenantFrontageElevationDownload';

const level:Level={id:'ground',name:'1階',height:3.5,elevation:1.2345,locked:false};
const evidence={state:'reference',label:'合成参考'} as const;
const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
const context:TenantContextV1={id:'qa-tenant',mode:'commercial-tenant',schemaVersion:1,coordinateUnit:'m',levelId:level.id,facilityName:'合成施設',unitName:'QA',evidence,vertices,edges:vertices.map((v,i)=>({id:'edge-'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence})),primaryFrontEdgeId:'edge-2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
const layout:TenantFrontageLayoutV1={id:'qa-front',tenantId:context.id,levelId:level.id,edgeId:'edge-2',schemaVersion:1,coordinateUnit:'mm',heightMm:2600,evidence,elements:[
{id:'glass',kind:'panel',panelKind:'glass',evidence,rect:{startStationMm:0,endStationMm:2000.1,bottomFlMm:0,topFlMm:2600}},
{id:'opening',kind:'entrance',evidence,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100}},
{id:'shutter',kind:'security-shutter',entranceId:'opening',pose:'closed-reference',evidence,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100}},
{id:'unknown',kind:'unknown',evidence:{state:'unknown'},rect:null},
]};
const base:TenantElevationDownloadInput={context,layouts:[layout],selectedEdgeId:'edge-2',activeLevelId:level.id,levels:[level]};
const ui=(input:TenantElevationDownloadInput)=>renderToStaticMarkup(<TenantFrontageElevationDownload {...input}/>);
describe('explicit saved edge conceptual SVG download only',()=>{
 it('reports ready for current selected saved edge, source and rows retained, no normal PDF/DXF/CSV action, no automatic save',()=>{
  const before=JSON.stringify(base),html=ui(base);
  expect(html).toContain('data-output-state="ready"');expect(html).toContain('概念・施工承認未確認');
  expect(html).toContain('未確認1件は図示なし・一覧に記載');expect(html).toContain('1:50');
  expect(html).toContain('A3概念SVGを保存');expect(html).not.toContain('disabled=""');
  expect(html).not.toContain('data-profile="tenant-frontage-concept-elevation-a3-v2"');
  expect(JSON.stringify(base)).toBe(before);
  const panel=renderToStaticMarkup(<TenantFrontageReference context={context} levels={[level]} activeLevelId={level.id} selectedEdgeId="edge-2" layouts={[layout]}/>);
  expect(panel).toContain('data-role="tenant-frontage-svg-download"');expect(panel).toContain('正面展開の参考図を開く');
 });
 it('one explicit click triggers only one SVG blob with scope filename and exact canonical bytes; no mutation',async()=>{
  const before=JSON.stringify(base),save=vi.fn<(blob:Blob,name:string)=>void>();
  const r=downloadTenantElevationSvg(base,save);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(save).toHaveBeenCalledTimes(1);const [blob,name]=save.mock.calls[0]!;
  expect(blob.type).toBe('image/svg+xml;charset=utf-8');
  expect(name).toMatch(/^tenant-frontage_ground_edge-2_A3_1-50_概念・施工承認未確認\.svg$/);
  expect(name).toContain(TENANT_CONCEPT_SVG_LABEL);expect(await blob.text()).toBe(r.svg);
  expect(r.svg).toContain('data-role="station-chain"');expect(r.svg).toContain('data-component-id="unknown"');
  expect(r.svg).not.toMatch(/data-role="component"[^>]+data-component-id="unknown"/);
  expect(JSON.stringify(base)).toBe(before);
 });
 it('all explicit invalid/unknown ownership/active level/height/collection/unsaved selection are disabled and cannot save',()=>{
  const save=vi.fn();
  const cases:Partial<TenantElevationDownloadInput>[]=[
   {selectedEdgeId:null},{selectedEdgeId:'stale'},{selectedEdgeId:'edge-0'},{activeLevelId:'other'},{levels:[level,level]},
   {layouts:[]},{layouts:[layout,layout]},{layouts:[{...layout,heightMm:null}]},{layouts:[{...layout,tenantId:'foreign'}]},
   {context:{...context,edges:context.edges.map(e=>e.id==='edge-2'?{...e,owner:'landlord'}:e)}},
   {context:{...context,edges:context.edges.map(e=>e.id==='edge-2'?{...e,owner:'unknown'}:e)}},
  ];
  for(const delta of cases){
   const input={...base,...delta},r=downloadTenantElevationSvg(input,save);
   expect(r.ok).toBe(false);expect(ui(input)).toContain('data-output-state="hold"');expect(ui(input)).toContain('disabled=""');
  }
  expect(save).not.toHaveBeenCalled();
 });
 it('recheck after a previously valid selection changes: never export the old prepared SVG',()=>{
  const old=prepareTenantElevationDownload(base);expect(old.ok).toBe(true);
  const save=vi.fn();
  const now={...base,selectedEdgeId:null};expect(downloadTenantElevationSvg(now,save)).toMatchObject({ok:false,issue:'invalid-selection'});
  expect(save).not.toHaveBeenCalled();
 });
});
