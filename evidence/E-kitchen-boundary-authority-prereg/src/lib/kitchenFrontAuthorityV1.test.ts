import { describe,expect,it } from 'vitest';
import {createDefaultProject} from '../data/templates';
import {DEFAULT_MATERIALS} from '../data/architecture';
import type {FloorplanDocument,Wall,Opening,Zone} from '../types';
import {admitKitchenFrontAuthorityEditV1,inspectKitchenFrontAuthorityV1,type KitchenFrontAuthorityV1} from './kitchenFrontAuthorityV1';

type Source=Pick<FloorplanDocument,'project'|'levels'|'zones'|'walls'|'openings'|'materials'>;
const ref:KitchenFrontAuthorityV1={schemaVersion:1,basis:'authored-design-reference',zoneId:'kitchen',levelId:'ground',edge:{startX01mm:0,endX01mm:90000,y01mm:32500},wallId:'kitchen-front',openingId:'kitchen-portal',trim:{appearance:'legacy-portal-illustrative',jamb01mm:550,head01mm:550,outerHeight01mm:21200,depth01mm:1215}};
function source():Source {
 const zone:Zone={id:'kitchen',name:'kitchen',kind:'kitchen',levelId:'ground',x:0,y:0,width:9,depth:3.25,color:'#82938c',locked:false,required:false,notes:'fictional source reference'};
 const wall:Wall={id:'kitchen-front',name:'authored kitchen front',levelId:'ground',start:{x:0,y:3.25},end:{x:9,y:3.25},height:2.8,thickness:.09,baseOffset:0,materialId:'mat_wall_white',phase:'new',locked:false};
 const portal:Opening={id:'kitchen-portal',name:'authored portal',kind:'passage',hostWallId:wall.id,offset:4.5,width:3.24,height:2.8,sillHeight:0,handing:'left',operation:'none',locked:false};
 return {project:{...createDefaultProject('cafe'),frontage:9,depth:11.5,ceilingHeight:2.8,footprint:{schemaVersion:4,coordinateUnit:'m',base:{id:'fp',regions:[{id:'reg',outer:{id:'ring',points:[{x:0,y:0},{x:9,y:0},{x:9,y:11.5},{x:0,y:11.5}]},holes:[]}]},levelOverrides:[]}},levels:[{id:'ground',name:'1F',height:2.8,elevation:0,locked:false}],zones:[zone],walls:[wall],openings:[portal],materials:structuredClone(DEFAULT_MATERIALS)};
}
describe('KPA1 exact authored rectangular kitchen front reference (pure, not geometry admission)',()=>{
 it('preserves absence as source reference only and does not infer or mutate',()=>{
  const s=source();const before=JSON.stringify(s);expect(inspectKitchenFrontAuthorityV1(undefined,s)).toEqual({ok:true,scope:'source-reference-only'});expect(JSON.stringify(s)).toBe(before);
 });
 it('reports gross 3240mm, framed clear 3130mm H2065 and upper void 2120..2800 exactly',()=>{
  const s=source(),before=JSON.stringify(s),record=JSON.stringify(ref);expect(inspectKitchenFrontAuthorityV1(ref,s)).toEqual({ok:true,reference:ref,gross:{fromX01mm:28800,toX01mm:61200,height01mm:28000},clear:{fromX01mm:29350,toX01mm:60650,width01mm:31300,height01mm:20650,upperVoidFrom01mm:21200,upperVoidTo01mm:28000},scope:'source-reference-only'});expect(JSON.stringify(s)).toBe(before);expect(JSON.stringify(ref)).toBe(record);
 });
 it('normalizes reversed host direction in the readout only',()=>{
  const s=source();const w=s.walls[0];[w.start,w.end]=[w.end,w.start];expect(inspectKitchenFrontAuthorityV1(ref,s)).toEqual(inspectKitchenFrontAuthorityV1(ref,source()));
 });
 it('rejects unknown schema or key and noninteger 0.1mm trim',()=>{
  const s=source();for(const row of [{...ref,schemaVersion:2},{...ref,extra:1},{...ref,trim:{...ref.trim,head01mm:550.1}},{...ref,trim:{...ref.trim,depth01mm:Infinity}}])expect(inspectKitchenFrontAuthorityV1(row,s)).toEqual({ok:false,issue:'invalid-record'});
 });
 it('rejects stale rect edge, exact 0.1mm difference and partial host',()=>{
  const s=source();s.zones[0].depth=3.2501;expect(inspectKitchenFrontAuthorityV1(ref,s)).toEqual({ok:false,issue:'stale-edge'});
  const p=source();p.walls[0].end.x=8.9999;expect(inspectKitchenFrontAuthorityV1(ref,p)).toEqual({ok:false,issue:'invalid-host'});
 });
 it('rejects wrong-level, generated, duplicate and overlapping authority',()=>{
  const s=source();s.walls[0].levelId='other';expect(inspectKitchenFrontAuthorityV1(ref,s)).toEqual({ok:false,issue:'invalid-host'});
  const g=source();g.walls.push({...g.walls[0],id:'za-wall-test'});expect(inspectKitchenFrontAuthorityV1(ref,g)).toEqual({ok:false,issue:'generated-conflict'});
  const d=source();d.walls.push({...d.walls[0]});expect(inspectKitchenFrontAuthorityV1(ref,d)).toEqual({ok:false,issue:'invalid-host'});
  const o=source();o.walls.push({...o.walls[0],id:'second',start:{x:1,y:3.25},end:{x:2,y:3.25}});expect(inspectKitchenFrontAuthorityV1(ref,o)).toEqual({ok:false,issue:'boundary-conflict'});
 });
 it('rejects material, leaf or ordinary header and extra opening ambiguity',()=>{
  const s=source();s.walls[0].materialId='missing';expect(inspectKitchenFrontAuthorityV1(ref,s)).toEqual({ok:false,issue:'invalid-material'});
  const h=source();h.openings[0].height=2.12;expect(inspectKitchenFrontAuthorityV1(ref,h)).toEqual({ok:false,issue:'invalid-opening'});
  const d=source();d.openings[0].kind='door';expect(inspectKitchenFrontAuthorityV1(ref,d)).toEqual({ok:false,issue:'invalid-opening'});
  const x=source();x.openings.push({...x.openings[0],id:'another'});expect(inspectKitchenFrontAuthorityV1(ref,x)).toEqual({ok:false,issue:'invalid-opening'});
 });
 it('rejects trim that consumes frame or closes upper void',()=>{
  const s=source();expect(inspectKitchenFrontAuthorityV1({...ref,trim:{...ref.trim,jamb01mm:16200}},s)).toEqual({ok:false,issue:'invalid-trim'});expect(inspectKitchenFrontAuthorityV1({...ref,trim:{...ref.trim,outerHeight01mm:28000}},s)).toEqual({ok:false,issue:'invalid-trim'});
 });
 it('does not infer edit permission from inspection; read-only, lock, wrong active level reject edit',()=>{
  const s=source();expect(admitKitchenFrontAuthorityEditV1(ref,s,'ground',true)).toEqual({ok:false,issue:'read-only'});expect(admitKitchenFrontAuthorityEditV1(ref,s,'other',false)).toEqual({ok:false,issue:'wrong-scope'});s.openings[0].locked=true;expect(inspectKitchenFrontAuthorityV1(ref,s).ok).toBe(true);expect(admitKitchenFrontAuthorityEditV1(ref,s,'ground',false)).toEqual({ok:false,issue:'locked'});
 });
 it('rejects a nonrectangular footprint rather than using overall bounds',()=>{
  const s=source();s.project.footprint!.base.regions[0].outer.points[1]={x:8,y:1};expect(inspectKitchenFrontAuthorityV1(ref,s)).toEqual({ok:false,issue:'wrong-scope'});
 });
});
