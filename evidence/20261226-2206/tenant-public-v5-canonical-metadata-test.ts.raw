import {describe,expect,it} from 'vitest';
import type {Opening,Point,TenantContextV1,TenantEvidenceV1,TenantFrontageLayoutV1,TenantReferenceOwnerV1,Wall} from '../types';
import type {TenantOpeningComparisonSelectionV1} from './tenantFrontageOpeningComparisonV1';
import {buildTenantOpeningCoordinationReferenceSvg,canonicalTenantOpeningMetadataJson} from './tenantOpeningCoordinationReferenceSvg';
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
const decode=(s:string)=>s.replace(/&(amp|lt|gt|quot|apos);/g,(_,k:string)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[k]!));
function success(f:ReturnType<typeof fixture>){
 const before=JSON.stringify([f.scene,f.choice]);const r=buildTenantOpeningCoordinationReferenceSvg(f.scene,f.choice);
 expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
 expect(JSON.stringify([f.scene,f.choice])).toBe(before);
 const match=r.svg.match(/<metadata data-role="coordination-contract">([^<]+)<\/metadata>/);expect(match).not.toBeNull();
 return {r,m:JSON.parse(decode(match![1]))};
}
function attrs(svg:string,role:string){
 const start=svg.match(new RegExp('<(?:line|rect)[^>]*data-role="'+role+'"[^>]*>','g'));expect(start?.length).toBe(1);
 return Object.fromEntries([...start![0].matchAll(/([a-zA-Z0-9-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
}
describe('dedicated tenant opening coordination reference A3 only',()=>{
 it('saved JSON sorted-key source and original imported insertion order yield exact same SVG bytes',()=>{
  const f=fixture(),original=success(f).r;
  const reordered=JSON.parse(canonicalTenantOpeningMetadataJson(f.scene)) as typeof f.scene;
  const result=buildTenantOpeningCoordinationReferenceSvg(reordered,f.choice);expect(result.ok).toBe(true);if(!result.ok)throw Error(result.issue);
  expect(result.svg).toBe(original.svg);
  expect(JSON.stringify(reordered)).not.toBe(JSON.stringify(f.scene));
 });
 it('metadata-only canonical serialization preserves arrays, exact numeric values, null, and safe object keys',()=>{
  const v={z:undefined,a:[3,-0,0.00005,null,{y:2,x:1}],b:'x'};
  expect(canonicalTenantOpeningMetadataJson(v)).toBe('{"a":[3,0,0.00005,null,{"x":1,"y":2}],"b":"x"}');
  expect(canonicalTenantOpeningMetadataJson(JSON.parse('{"z":2,"__proto__":{"b":1}}'))).toBe('{"__proto__":{"b":1},"z":2}');
  for(const bad of [NaN,Infinity,[undefined],Array(1),new Date(),{x:()=>0}])expect(()=>canonicalTenantOpeningMetadataJson(bad)).toThrow();
  const cyclic:Record<string,unknown>={};cyclic.self=cyclic;expect(()=>canonicalTenantOpeningMetadataJson(cyclic)).toThrow();
 });
 it('preserves complete explicit IDs, same P01, canonical station/FL/physical A3, current wall phase not opening phase',()=>{
  const f=fixture(),{r,m}=success(f);expect(r.scale).toBe(50);
  expect(r.svg).toContain('width="420mm" height="297mm" viewBox="0 0 420 297"');
  expect(m.ids).toEqual({projectId:'project-a',tenantId:'tenant-a',levelId:'floor-a',edgeId:'e2',layoutId:'layout-a',entranceId:'entry-a',wallId:'wall-a',openingId:'opening-a'});
  expect(m).toMatchObject({mark:'P01',edgeLengthMm:8000,frontageHeightMm:2600,levelDatumMm:1234.5,wall:{phase:'existing',heightMm:2800,thicknessMm:120},buildingOpening:{phase:'not-recorded'},conceptOpeningPhase:'not-recorded'});
  expect(Object.values(m.delta)).toEqual([0,0,0,0,0,0,0]);expect(r.svg).toContain('既存壁上の登録開口');expect(r.svg).toContain('開口工事区分：未記録');expect(r.svg).toContain('P01-C entrance entry-a');expect(r.svg).toContain('P01-R wall wall-a ／ opening opening-a');
  for(const [kind,id]of [['C','entry-a'],['R','opening-a']]){
   const p=attrs(r.svg,'plan-'+kind),e=attrs(r.svg,'elevation-'+kind);
   expect(p['data-id']).toBe(id);expect(e['data-id']).toBe(id);expect(p['data-mark']).toBe('P01');expect(e['data-mark']).toBe('P01');
   expect(Number(p.x2)-Number(p.x1)).toBeCloseTo(32,9);expect(Number(e.width)).toBeCloseTo(32,9);expect(Number(e.height)).toBeCloseTo(42,9);
   expect(Number(p.x1)).toBeCloseTo(Number(e.x),9);expect(Number(e['data-station-start-mm'])).toBeCloseTo(2000.1,8);
   expect(Number(e.y)+Number(e.height)).toBeCloseTo(m.flY,8);
  }
  const wr=attrs(r.svg,'edge-width-rail'),hr=attrs(r.svg,'frontage-height-rail');expect(Number(wr.x2)-Number(wr.x1)).toBeCloseTo(160,9);expect(Number(hr.y2)-Number(hr.y1)).toBeCloseTo(52,9);expect(r.svg).toContain('data-role="edge-width-label">W 8000<');expect(r.svg).toContain('H 2600<');
  const n=attrs(r.svg,'common-normal-direction');expect(Number(n.y2)).toBeLessThan(Number(n.y1));
  const ruler=attrs(r.svg,'paper-scale-50mm');expect(Number(ruler.x2)-Number(ruler.x1)).toBe(50);
  for(const k of ['approval','construction','egress','fire','usableOpeningWidth','operation'])expect(m[k]).toBe('not-assessed');
 });
 it('prints same-scale isolated C/R opening dimension rails tied to own corners, not central station positions',()=>{
  const f=fixture();f.opening.width+=.0001;f.opening.height+=.0001;f.opening.offset+=.0001;f.opening.sillHeight=.0001;
  const {r,m}=success(f);expect(m.detailSpecimens).toHaveLength(2);const central=attrs(r.svg,'concept-frontage-outline'),cx=Number(central.x),cr=cx+Number(central.width);
  for(const spec of m.detailSpecimens){
   const kind=spec.kind;const q=attrs(r.svg,'detail-'+kind+'-rect'),wm=attrs(r.svg,'detail-'+kind+'-width-rail'),hm=attrs(r.svg,'detail-'+kind+'-height-rail');
   const x=Number(q.x),y=Number(q.y),w=Number(q.width),h=Number(q.height),right=x+w,bottom=y+h;
   expect(q['data-id']).toBe(spec.id);expect(q['data-mark']).toBe('P01');expect(spec.scale).toBe(r.scale);expect(spec.stationPosition).toBe('central-drawing-only');
   expect(w).toBeCloseTo((kind==='C'?1600:1600.1)/r.scale,8);expect(h).toBeCloseTo((kind==='C'?2100:2100.1)/r.scale,8);
   expect(bottom).toBeCloseTo(m.flY-(kind==='C'?0:.1)/r.scale,8);
   expect(Number(wm.x1)).toBeCloseTo(x,8);expect(Number(wm.x2)).toBeCloseTo(right,8);expect(Number(wm.y1)).toBeCloseTo(y-4,8);
   expect(Number(hm.y1)).toBeCloseTo(y,8);expect(Number(hm.y2)).toBeCloseTo(bottom,8);expect(Number(hm.x1)).toBeCloseTo(right+5,8);
   for(const [role,point]of [['width-start-extension',[x,y]],['width-end-extension',[right,y]],['height-top-extension',[right,y]],['height-bottom-extension',[right,bottom]]]as const){
    const a=attrs(r.svg,'detail-'+kind+'-'+role);expect(a['data-id']).toBe(spec.id);expect(Number(a.x1)).toBeCloseTo(point[0],8);expect(Number(a.y1)).toBeCloseTo(point[1],8);
   }
   expect(kind==='C'?spec.paper.slotRight<cx-9:spec.paper.slotLeft>cr).toBe(true);
  }
  expect(r.svg.match(/同尺度／位置は中央図/g)).toHaveLength(2);
  expect(r.svg).toContain('W 1600.1');expect(r.svg).toContain('H 2100.1');
  expect(r.svg).toContain('照合元・参照ID（全件）');expect(r.svg).toContain('根拠資料（参考）');
 });
 it('fails closed if separate dimension specimens or anchored labels cannot fit side whitespace',()=>{
  const f=fixture([{x:0,y:0},{x:16,y:0},{x:16,y:12},{x:0,y:12}]);expect(buildTenantOpeningCoordinationReferenceSvg(f.scene,f.choice)).toMatchObject({ok:false,issue:'opening-detail-rail-fit'});
  const g=fixture();g.scene.levels[0].height=3.5;g.layout.heightMm=3300;g.wall.height=3.5;g.opening.height=3.2;g.layout.elements[0].rect!.topFlMm=3200;
  expect(buildTenantOpeningCoordinationReferenceSvg(g.scene,g.choice)).toMatchObject({ok:false,issue:'opening-detail-rail-fit'});
 });
 it('reports 0.1 mm width/height/offset and 0.05 mm endpoint differences without hiding them; host new, opening phase unknown',()=>{
  const f=fixture();f.wall.phase='new';f.wall.thickness=.3;f.wall.height=2.7;f.wall.baseOffset=.0001;f.opening.offset+=.0001;f.opening.width+=.0001;f.opening.height+=.0001;f.opening.sillHeight=.0001;
  const {r,m}=success(f);expect(m.geometry).toBe('different-envelope-reference');expect(m.delta.widthMm).toBeCloseTo(.1,8);expect(m.delta.startStationMm).toBeCloseTo(.05,8);expect(m.delta.endStationMm).toBeCloseTo(.15,8);expect(m.delta.bottomFlMm).toBeCloseTo(.2,8);expect(m.delta.topFlMm).toBeCloseTo(.3,8);
  expect(m.wall.phase).toBe('new');expect(m.buildingOpening.phase).toBe('not-recorded');expect(r.svg).toContain('新設壁上の登録開口');for(const v of ['+0.05','+0.15','+0.1','+0.2','+0.3'])expect(r.svg).toContain('>'+v+'<');
  expect(Number(attrs(r.svg,'registered-wall-envelope').height)).toBeCloseTo(6,8);
 });
 it('explicit L-shaped edge and reversed wall project the same raw station, not viewed mirror or primary default',()=>{
  const f=fixture([{x:0,y:0},{x:8,y:0},{x:8,y:5},{x:5,y:5},{x:5,y:12},{x:0,y:12}],3,'shared');
  f.context.primaryFrontEdgeId=null;const before=success(f).m;[f.wall.start,f.wall.end]=[f.wall.end,f.wall.start];f.opening.offset=7-f.opening.offset;
  const after=success(f).m;expect(after.ids.edgeId).toBe('e3');expect(after.edgeOwner).toBe('shared');expect(after.opening.startStationMm).toBeCloseTo(before.opening.startStationMm,8);expect(after.opening.endStationMm).toBeCloseTo(before.opening.endStationMm,8);expect(after.axis).toBe('canonical-edge-start-to-end-not-common-side-view');
 });
 it('diagonal frame retains real unrounded edge length and signed normal; exact paper projection no integer-mm shortcut',()=>{
  const f=fixture([{x:.0001,y:.0002},{x:5.1234,y:3.9876},{x:2,y:7}],0),{r,m}=success(f);
  expect(m.edgeLengthMm).toBeCloseTo(Math.hypot(5.1233,3.9874)*1000,8);expect(m.edgeLengthMm).not.toBe(Math.round(m.edgeLengthMm));expect(r.svg).toContain('≈');
  expect(m.opening.startStationMm).toBeCloseTo(2000.1,8);expect(m.opening.startNormalMm).toBeCloseTo(0,8);
  expect(Number(attrs(r.svg,'concept-frontage-outline').width)).toBeCloseTo(m.edgeLengthMm/r.scale,8);
 });
 it('closed-shutter reference is not a passable-entrance claim',()=>{
  const f=fixture();f.layout.elements.push({id:'shutter-a',kind:'security-shutter',pose:'closed-reference',entranceId:'entry-a',rect:{...f.layout.elements[0].rect!},evidence:source});
  const {r,m}=success(f);expect(m.closedShutterIds).toEqual(['shutter-a']);expect(r.svg).toContain('C関連閉シャッター shutter-a（通過・開閉未評価）');
 });
 it('rejects absent/foreign/duplicate/changed host, stale IDs, unknown data and off-plane 0.1mm without fallback or SVG',()=>{
  const f=fixture();
  const check=(s:Parameters<typeof buildTenantOpeningCoordinationReferenceSvg>[0],c:TenantOpeningComparisonSelectionV1|null)=>expect(buildTenantOpeningCoordinationReferenceSvg(s,c)).toEqual(expect.objectContaining({ok:false}));
  check({...f.scene,context:undefined},f.choice);check(f.scene,null);check(f.scene,{...f.choice,levelId:'other'});check(f.scene,{...f.choice,edgeId:'e0'});check(f.scene,{...f.choice,openingId:'removed'});check({...f.scene,walls:[f.wall,f.wall]},f.choice);check({...f.scene,openings:[f.opening,f.opening]},f.choice);
  check({...f.scene,openings:[{...f.opening,hostWallId:'changed'}]},f.choice);check({...f.scene,openings:[{...f.opening,offset:0}]},f.choice);check({...f.scene,openings:[{...f.opening,kind:'window'}]},f.choice);
  check(f.scene,{...f.choice,datum:'unknown'});check(f.scene,{...f.choice,targetOwner:'unknown'});check(f.scene,{...f.choice,targetEvidence:{state:'unknown'}});
  check({...f.scene,walls:[{...f.wall,phase:'demolish'}]},f.choice);check({...f.scene,walls:[{...f.wall,start:{...f.wall.start,y:f.wall.start.y+.0001},end:{...f.wall.end,y:f.wall.end.y+.0001}}]},f.choice);
  check({...f.scene,layouts:[{...f.layout,heightMm:null}]},f.choice);
  check({...f.scene,layouts:[{...f.layout,heightMm:2000}]},f.choice);
 });
 it('rejects page-scale overrun and out-of-frontage source wall, rather than silently clipping',()=>{
  const f=fixture([{x:0,y:0},{x:40,y:0},{x:40,y:12},{x:0,y:12}]);
  expect(buildTenantOpeningCoordinationReferenceSvg(f.scene,f.choice)).toMatchObject({ok:false,issue:'scale-hold'});
  const g=fixture();g.wall.start.x=9;expect(buildTenantOpeningCoordinationReferenceSvg(g.scene,g.choice)).toMatchObject({ok:false,issue:'outside-reference-domain'});
 });
 it('escapes provenance/metadata as text and rejects unsafe or impossible long content; no fabricated identifiers',()=>{
  const f=fixture();f.choice.targetEvidence={state:'reference',label:'<script>bad()</script> & "quote"'};
  const {r,m}=success(f);expect(m.evidence.target.label).toBe(f.choice.targetEvidence.label);expect(r.svg).not.toContain('<script>');expect(r.svg).toContain('&lt;script&gt;');
  expect(buildTenantOpeningCoordinationReferenceSvg(f.scene,{...f.choice,openingId:'fake<script>'})).toMatchObject({ok:false});
  f.choice.targetEvidence={state:'reference',label:'abc\u0001def'};expect(buildTenantOpeningCoordinationReferenceSvg(f.scene,f.choice)).toMatchObject({ok:false,issue:'identity-source-overflow'});
 });
});
