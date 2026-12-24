import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {Fixture} from '../types';
import {makeDocument} from './storage';
import {buildEquipmentDrawingSvg,resolveEquipmentDrawingScale} from './fixtureDrawingSvg';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
const bs2:Fixture={id:'sink-1',name:'二槽シンク',kind:'custom',manufacturer:'マルゼン',model:'BS2-126N',color:'#aaa',levelId:'level_ground',x:3,y:1,width:1.2,depth:.6,height:.8,rotation:30,placementMode:'floor',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard',locked:false};
const doc=(fixtures:Fixture[]=[bs2])=>makeDocument(createDefaultProject('retail'),[],fixtures,[]);
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];
const val=(node:SvgNode,key:string)=>Number(node.attributes[key]);
const metadata=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
describe('standalone equipment orthographic concept sheet',()=>{
 it('uses physically scaled aligned views, explicit source and separate nominal/registered dimensions',()=>{
   const d=doc();const before=JSON.stringify(d);const root=parseSvg(buildEquipmentDrawingSvg(d,bs2.id));
   expect(root.attributes.width).toBe('420mm');expect(root.attributes.height).toBe('297mm');expect(root.attributes.viewBox).toBe('0 0 420 297');
   expect(root.attributes['data-scale-denominator']).toBe('10');
   expect(root.attributes['data-conformity']).toBe('not-certified');expect(root.attributes['data-reference-status']).toBe('nominal-match');
   const m=metadata(root);expect(m.registeredDimensionsMm).toEqual({width:1200,depth:600,height:800});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
   expect(m.reference.nearSha256).toMatch(/^53d81105/);expect(m.reference.bowlOpeningMm).toEqual([545,460]);
   const views=find(root,'equipment-view');expect(views.map(v=>v.attributes['data-view'])).toEqual(['top','front','right']);
   const envelopes=views.map(v=>find(v,'equipment-registered-envelope')[0]!);
   expect(envelopes.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[120,60],[120,80],[60,80]]);
   expect(val(envelopes[0]!,'x')).toEqual(val(envelopes[1]!,'x'));expect(val(envelopes[1]!,'y')).toEqual(val(envelopes[2]!,'y'));
   expect(val(envelopes[0]!,'y')+val(envelopes[0]!,'height')).toBeLessThan(val(envelopes[1]!,'y'));
   const topTitle=find(views[0]!,'equipment-view-title')[0]!,status=find(root,'equipment-status')[0]!;
   // Independent horizontal lanes: conservative 1.2em per codepoint upper view heading.
   const titleRight=val(topTitle,'x')+Array.from(topTitle.children[0]!.text).length*val(topTitle,'font-size')*1.2;
   expect(val(status,'x')-titleRight).toBeGreaterThan(5);
   for(const [axis,expected] of [['width',1200],['depth',600],['height',800]] as const){const g=find(root,'equipment-dimension').find(n=>n.attributes['data-axis']===axis)!;expect(val(g,'data-value-mm')).toBe(expected);const l=find(g,'equipment-dimension-line')[0]!;expect(Math.hypot(val(l,'x2')-val(l,'x1'),val(l,'y2')-val(l,'y1'))*10).toBeCloseTo(expected,8);}
   const bowls=find(root,'equipment-reference-bowl');expect(bowls).toHaveLength(2);expect(bowls.map(b=>[val(b,'width')*10,val(b,'height')*10])).toEqual([[545,460],[545,460]]);
   expect((val(bowls[1]!,'x')-val(bowls[0]!,'x'))*10).toBe(575);
   expect(find(root,'equipment-reference-lines')).toHaveLength(3);expect(find(root,'equipment-scale-segment').reduce((a,b)=>a+val(b,'width'),0)*10).toBe(200);
   expect(JSON.stringify(d)).toBe(before);
 });
 it('remains local and read-only; suppresses false details on changed dimensions, shape/placement or custom assignment',()=>{
   const base=doc(),r=buildEquipmentDrawingSvg(base,bs2.id);const moved=doc([{...bs2,x:999,y:-23,rotation:137}]);moved.updatedAt=base.updatedAt;moved.project.id=base.project.id;
   expect(buildEquipmentDrawingSvg(moved,bs2.id)).toEqual(r);
   for(const f of [{...bs2,width:1.25},{...bs2,shapeKey:undefined},{...bs2,placementMode:'wall' as const}]){
    const raw=doc();raw.fixtures=[f]; // exercise the output gate without import/normalization clearing invalid authored links
  const root=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(find(root,'equipment-registered-envelope')).toHaveLength(3);expect(metadata(root).reference).toBeNull();expect(metadata(root).nominalSourceUrl).toContain('BS2-126N.pdf');
   }
   const resized=parseSvg(buildEquipmentDrawingSvg(doc([{...bs2,width:1.25}]),bs2.id));expect(resized.attributes['data-reference-status']).toBe('nominal-mismatch');
   const assigned=doc([{...bs2,fixtureTypeId:'assigned'}]);assigned.fixtureTypes=[{id:'assigned',name:'独自',width:1.2,depth:.6,height:.8,assetModelId:'custom-glb',frontClearance:0,sideClearance:0,utilities:[]}];expect(find(parseSvg(buildEquipmentDrawingSvg(assigned,bs2.id)),'equipment-reference-lines')).toHaveLength(0);
 });
 it('uses only the registered local envelope for generic fixtures and rejects ambiguous or incomplete metrology',()=>{
   const generic={...bs2,id:'generic<&>',name:'<script>例</script>',manufacturer:undefined,model:undefined,assetPresetId:undefined,shapeKey:undefined,width:.712345,depth:.43,height:.65};
   const root=parseSvg(buildEquipmentDrawingSvg(doc([generic]),generic.id));expect(root.attributes['data-reference-status']).toBe('registered-envelope-only');expect(metadata(root).registeredDimensionsMm.width).toBe(712.345);expect(metadata(root).manufacturerNominalDimensionsMm).toBeNull();expect(find(root,'equipment-registered-envelope')).toHaveLength(3);expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(root.children.some(n=>n.name==='script')).toBe(false);
   for(const invalid of [{...bs2,height:undefined},{...bs2,height:NaN},{...bs2,width:0},{...bs2,depth:-.6},{...bs2,levelId:'missing'}])expect(()=>buildEquipmentDrawingSvg(doc([invalid]),invalid.id)).toThrow();
   expect(()=>buildEquipmentDrawingSvg(doc([bs2,bs2]),bs2.id)).toThrow();expect(()=>buildEquipmentDrawingSvg(doc(), 'missing')).toThrow();
   expect(()=>resolveEquipmentDrawingScale({width:1e12,depth:100,height:100})).toThrow();
 });
});

const lateral:Fixture={...bs2,id:'lateral-1',name:'61-830-39-2',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-830-39-2',assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed',width:.954,depth:.419,height:1.8,placementMode:'floor',phase:'new'};
it('draws the exact closed lateral in three aligned 1:20 views, separating official interior/material facts from model-derived shelf/door/leg reference lines',()=>{
 const d=doc([lateral]);const before=JSON.stringify(d);const root=parseSvg(buildEquipmentDrawingSvg(d,lateral.id));const m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:954,depth:419,height:1800});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
 expect(m.manufacturerNominalDetailsMm).toEqual({interiorMm:{width:904,depth:369,height:1422},shelfMm:{width:898,depth:348,thickness:5,count:4},glassThicknessMm:{side:3,doorAndTop:5},backPanelMm:5,bottomPanelMm:12});
 expect(m.reference.nearSha256).toBe('4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2');expect(m.reference.modelReferenceMm.shelfCentersFromFloorMm).toEqual([637.4,921.8,1206.2,1490.6]);expect(m.reference.kind).toContain('not manufacturer fixed');
 const views=find(root,'equipment-view');expect(views.map(v=>v.attributes['data-view'])).toEqual(['top','front','right']);const outline=views.map(v=>find(v,'equipment-registered-envelope')[0]!);
 expect(outline.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[47.7,20.95],[47.7,90],[20.95,90]]);expect(val(outline[0]!,'x')).toBe(val(outline[1]!,'x'));expect(val(outline[1]!,'y')).toBe(val(outline[2]!,'y'));
 const doors=find(views[1]!,'equipment-reference-lateral-door');expect(doors).toHaveLength(2);expect(doors.map(x=>[val(x,'width')*20,val(x,'height')*20])).toEqual([[462,1418],[462,1418]]);
 expect(find(views[0]!,'equipment-reference-lateral-door-track')).toHaveLength(2);expect(find(views[2]!,'equipment-reference-lateral-door-track')).toHaveLength(2);
 for(const [index,span] of [[1,898],[2,348]] as const){const shelves=find(views[index]!,'equipment-reference-lateral-shelf');expect(shelves).toHaveLength(4);for(const [i,s] of shelves.entries()){
  expect((val(s,'x2')-val(s,'x1'))*20).toBeCloseTo(span,6);
  expect((val(outline[index]!,'y')+val(outline[index]!,'height')-val(s,'y1'))*20).toBeCloseTo(m.reference.modelReferenceMm.shelfCentersFromFloorMm[i],6);
 }}
 expect(find(root,'equipment-reference-lateral-back')).toHaveLength(2);expect(find(root,'equipment-reference-lateral-foot')).toHaveLength(4);expect(find(root,'equipment-lateral-nominal-facts')).toHaveLength(1);
 for(const view of views){const children=view.children;expect(children.at(-1)?.attributes['data-role']).toBe('equipment-registered-envelope');}
 expect(JSON.stringify(d)).toBe(before);
});
it('never upgrades old shelf-glass, incorrect envelope, unsupported placement or assigned shapes into lateral reference geometry',()=>{
 const controls:Fixture[]=[{...lateral,shapeKey:'shelf-glass'},{...lateral,width:1},{...lateral,height:undefined},{...lateral,kind:'custom'},{...lateral,placementMode:'surface'},{...lateral,phase:'demolish'},{...lateral,supportFixtureId:'wrong'},{...lateral,hostWallId:'wrong'},{...lateral,assetPresetId:undefined}];
 for(const f of controls){if(f.height===undefined){expect(()=>buildEquipmentDrawingSvg(doc([f]),f.id)).toThrow('登録W/D/H');continue;}
  const raw=doc();raw.fixtures=[f]; // exercise the output gate without import/normalization clearing invalid authored links
  const root=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(find(root,'equipment-lateral-nominal-facts')).toHaveLength(0);expect(metadata(root).reference).toBeNull();expect(find(root,'equipment-registered-envelope')).toHaveLength(3);
 }
 const assigned=doc([{...lateral,fixtureTypeId:'assigned'}]);assigned.fixtureTypes=[{id:'assigned',name:'独自',width:.954,depth:.419,height:1.8,assetModelId:'arbitrary',frontClearance:0,sideClearance:0,utilities:[]}];expect(metadata(parseSvg(buildEquipmentDrawingSvg(assigned,lateral.id))).reference).toBeNull();
});
