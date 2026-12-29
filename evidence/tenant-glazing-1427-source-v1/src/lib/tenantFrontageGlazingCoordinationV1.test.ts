import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {FloorplanDocument} from '../types';
import {deriveWalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {compareTenantGlazingWindowV1,type TenantGlazingPairSelectionV1} from './tenantFrontageGlazingCoordinationV1';
const raw=(name:string)=>readFileSync(new URL('../../assets/samples/fictional-projects/'+name+'.floorplan.json',import.meta.url));
const load=(name='atelier-facility')=>JSON.parse(raw(name).toString('utf8')) as FloorplanDocument;
const selected=(doc:FloorplanDocument,panelId='atelier-glass-right',windowId='opening-atelier-right-glass'):TenantGlazingPairSelectionV1=>({projectId:doc.project.id,tenantId:'tenant-atelier',levelId:'level_ground',edgeId:'atelier-e2',layoutId:'frontage-atelier',wallId:'wall-atelier-front',panelId,windowId,datum:'wall-centerline-reference'});
const link=async(d:FloorplanDocument)=>{const x=await deriveWalkthroughSourceLinkV1(d);expect(x).not.toBeNull();return x!;};
const compare=async(d:FloorplanDocument,s=selected(d))=>compareTenantGlazingWindowV1(d,await link(d),s);
describe('actual fictional ATELIER glazing pair coordination, no approval',()=>{
 it('pins actual native sample, explicit two glass pairs exact on reversed station, no entrance conflation',async()=>{
  expect(createHash('sha256').update(raw('atelier-facility')).digest('hex')).toBe('464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0');
  const d=load(),before=JSON.stringify(d);for(const [side,start,end]of [['right',300,2700],['left',5700,8100]] as const){
   const q=await compare(d,selected(d,'atelier-glass-'+side,'opening-atelier-'+side+'-glass'));
   expect(q).toMatchObject({state:'reference-comparison',geometry:'same-authored-envelope-reference',edgeOwner:'shared',targetOwner:'unknown',targetEvidence:'unconfirmed',levelElevationMm:4200,edgeLengthMm:8400,referenceReviewRequired:true,walkthroughAdmission:false,exportAdmission:false});
   if(q.state!=='reference-comparison')throw Error(q.issue);
   expect(q.window.startStationMm).toBeCloseTo(start,7);expect(q.window.endStationMm).toBeCloseTo(end,7);expect(q.window.bottomFlMm).toBeCloseTo(200,7);expect(q.window.topFlMm).toBeCloseTo(2250,7);expect(Object.values(q.delta)).toEqual([0,0,0,0,0,0,0]);
  }expect(JSON.stringify(d)).toBe(before);
 });
 it('cross-pair is measured difference, never inferred nearest or linked',async()=>{
  const d=load(),q=await compare(d,selected(d,'atelier-glass-right','opening-atelier-left-glass'));expect(q).toMatchObject({state:'reference-comparison',geometry:'different-envelope-reference'});
  if(q.state!=='reference-comparison')throw Error(q.issue);expect(q.delta.startStationMm).toBeCloseTo(5400,7);expect(q.delta.widthMm).toBe(0);
 });
 it('does not treat a native entrance, conceptual entrance or sign as glass',async()=>{
  const d=load();expect(await compare(d,selected(d,'atelier-entry-concept','opening-atelier-right-glass'))).toMatchObject({state:'hold',issue:'not-explicit-glass-panel'});
  expect(await compare(d,selected(d,'atelier-sign-concept','opening-atelier-right-glass'))).toMatchObject({state:'hold',issue:'not-explicit-glass-panel'});
  expect(await compare(d,selected(d,'atelier-glass-right','opening-atelier-entry'))).toMatchObject({state:'hold',issue:'not-fixed-window'});
 });
 it('stale native source fails even for a 0.1mm window change; fresh source shows exact difference',async()=>{
  const d=load(),s=selected(d),old=await link(d);d.openings.find(x=>x.id===s.windowId)!.offset+=.0001;
  expect(await compareTenantGlazingWindowV1(d,old,s)).toMatchObject({state:'hold',issue:'source-stale'});
  const q=await compare(d,s);expect(q).toMatchObject({state:'reference-comparison',geometry:'different-envelope-reference'});
  if(q.state!=='reference-comparison')throw Error(q.issue);expect(q.delta.startStationMm).toBeCloseTo(-.1,7);expect(q.delta.widthMm).toBe(0);
 });
 it('datum, original unknown owner, and standalone remain distinctly held/not applicable',async()=>{
  const d=load();expect(await compare(d,{...selected(d),datum:'unknown'})).toMatchObject({state:'reference-comparison',geometry:'datum-unconfirmed',referenceReviewRequired:true});
  const original=load('atelier-original');expect(await compare(original)).toMatchObject({state:'hold',issue:'layout-not-current'});
  delete d.project.tenantContext;expect(await compare(d)).toMatchObject({state:'not-applicable',issue:'standalone'});
 });
 it('native clamp, duplicate IDs, nonparallel/offset planes and FL bounds are not hidden',async()=>{
  const d=load(),s=selected(d),w=d.walls.find(x=>x.id===s.wallId)!,o=d.openings.find(x=>x.id===s.windowId)!;
  o.offset=0;expect(await compare(d,s)).toMatchObject({state:'hold',issue:'raw-opening-clamped'});o.offset=6.9;
  d.openings.push({...o});expect(await compare(d,s)).toMatchObject({state:'hold',issue:'native-id-missing-or-ambiguous'});d.openings.pop();
  w.start.y+=.0001;w.end.y+=.0001;const q=await compare(d,s);expect(q).toMatchObject({state:'reference-comparison',geometry:'different-plane-reference'});
  if(q.state!=='reference-comparison')throw Error(q.issue);expect(q.window.startNormalMm).toBeCloseTo(.1,7);
  w.start.y-=.0001;w.end.y-=.0001;w.baseOffset=.7;const x=await compare(d,s);expect(x).toMatchObject({state:'reference-comparison',geometry:'different-envelope-reference'});if(x.state!=='reference-comparison')throw Error(x.issue);expect(x.issues).toContain('outside-frontage-domain');
 });
});
