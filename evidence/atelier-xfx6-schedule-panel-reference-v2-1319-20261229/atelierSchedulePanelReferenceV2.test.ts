import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildAtelierSchedulePanelReferenceV2,ATELIER_SCHEDULE_PANEL_REFERENCE_V2} from './atelierSchedulePanelReferenceV2';

describe('private, exact-source ATELIER right schedule panel reference only',()=>{
 it('generates the pinned 13-fixture baseline and reverses every local edit without losing schedule rows or safety',async()=>{
  const d=parseDocument(readFileSync('assets/samples/fictional-projects/atelier-facility.floorplan.json','utf8'));
  if(!d)throw Error('ATELIER source parse HOLD');
  const levelId='level_ground',before=captureCanonicalDocument(d);
  const ordinary=buildPlanSvg(d,{levelId}),canonical=walkthroughSourceCanonicalV1(d)!;
  expect(await recoverySha(ordinary)).toBe('0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42');
  expect(await recoverySha(canonical)).toBe('e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4');
  const result=await buildAtelierSchedulePanelReferenceV2(ordinary,canonical);
  expect(result.ok).toBe(true);if(!result.ok)throw Error(result.issue);
  expect(result).toMatchObject({case:'baseline13',sourceRowsUnchanged:true,sourcePlanGeometryUnchanged:true,ordinarySourceUnchanged:true,physicalAdmission:false,publicExport:false,jisCertification:false,wholeDrawingSetComplete:false,entranceRailHold:false,layout:{deltaSVG:72,panelBottom:848,detailBottom:700,ceilingCardTop:703,ceilingCardBottom:772,ceilingShiftSVG:4,phaseShiftSVG:68,footerShiftSVG:72,ceilingBottomClearanceSVG:9,titleBoundaryClearanceSVG:10,fontSizeUnchanged:true,scaleUnchanged:true}});
  expect(result.outputSHA256).toBe('83d5158e6d3548fc90a8c9a6f4a8123fc1fff7d6974a97b9e1b4ce7be0db9212');
  expect(result.svg).toContain('data-drawing-profile="'+ATELIER_SCHEDULE_PANEL_REFERENCE_V2+'"');
  expect(result.svg).toContain('data-detail-top="424" data-detail-bottom="700" data-reference-ceiling-card-top="703" data-reference-ceiling-card-bottom="772"');
  expect(result.svg).toContain('x="940" y="70" width="390" height="778"');
  expect(result.svg).toContain('x="956" y="424" width="358" height="276"');
  expect(result.svg).toContain('data-role="private-ceiling-continuation-card" x="956" y="703" width="358" height="69"');
  expect(result.svg).toContain('id="ceiling-schedule" data-reference-shift-y="4" transform="translate(0 4)"');
  expect(result.svg).toContain('x="960" y="793" width="28" height="11"');
  expect(result.svg).toContain('x="995" y="806"');
  expect(result.svg).toContain('data-row-bottom="759" x="970" y="737" font-size="14"');
  expect([...result.svg.matchAll(/data-schedule-zone="[1-7]"/g)]).toHaveLength(7);
  expect([...result.svg.matchAll(/data-ceiling-schedule-row="C01"/g)]).toHaveLength(1);
  expect([...result.svg.matchAll(/data-opening-schedule-row="([^"]+)"/g)].map(m=>m[1])).toEqual(['D01','P01','W01','W02']);
  expect(result.svg).toContain('data-role="title-kallax-anchoring-warning"');
  let inverse=result.svg;
  for(const [a,b]of [...result.edits].reverse()){expect(inverse.indexOf(b)).toBe(inverse.lastIndexOf(b));inverse=inverse.replace(b,()=>a);}
  expect(inverse).toBe(ordinary);
  expect(await recoverySha(inverse)).toBe(result.sourceOrdinarySHA256);
  expect(buildPlanSvg(d,{levelId})).toBe(ordinary);
  expect(captureCanonicalDocument(d)).toEqual(before);
  expect(await buildAtelierSchedulePanelReferenceV2(ordinary,canonical)).toEqual(result);
  // Unchanged ordinary strings cannot accidentally be replaced on unsupported input.
  expect(await buildAtelierSchedulePanelReferenceV2(result.svg,canonical)).toMatchObject({ok:false,issue:'exact-source-pair-not-admitted'});
  expect(await buildAtelierSchedulePanelReferenceV2(ordinary+'\n',canonical)).toMatchObject({ok:false,issue:'exact-source-pair-not-admitted'});
  expect(await buildAtelierSchedulePanelReferenceV2(ordinary,canonical+'\n')).toMatchObject({ok:false,issue:'exact-source-pair-not-admitted'});
 },30000);
 it('fails closed with no SVG on unrelated, empty or oversized inputs',async()=>{
  for(const [svg,canonical] of [['<svg/>','{}'],['','{}'],['x'.repeat(2*1024*1024+1),'{}']]){
   const r=await buildAtelierSchedulePanelReferenceV2(svg!,canonical!);
   expect(r.ok).toBe(false);expect(Object.hasOwn(r,'svg')).toBe(false);
  }
 });
});
