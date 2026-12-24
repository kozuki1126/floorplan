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

const meg:Fixture={...bs2,id:'meg-1',name:'MEG-066',kind:'custom',manufacturer:'マルゼン',model:'MEG-066',assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',width:.6,depth:.63,height:.4,placementMode:'surface',phase:'new'};
it('distinguishes MEG official body from the fixed protruding reference envelope in all three 1:10 views',()=>{
 const d=doc([meg]),before=JSON.stringify(d);const root=parseSvg(buildEquipmentDrawingSvg(d,meg.id));const m=metadata(root);
 expect(m.status).toBe('fixed-envelope-match');expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:600,depth:630,height:400});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDimensionsMm).toEqual({width:600,depth:600,height:300});
 expect(m.manufacturerNominalDetailsMm).toMatchObject({sourceDrawingNumber:'03237',frontGuardExtensionMm:30,backGuardRiseMm:100,plateOuterMm:{width:550,depth:470,thickness:20},plateEffectiveMm:{width:540,depth:460},footPitchMm:{width:496,depth:497},undersideMm:60,powerCordIncluded:false});
 expect(m.reference.nearSha256).toBe('a1a250981dd59090ececa89ea2aa987f872137fcd63764adb894ff3eacb42043');expect(find(root,'equipment-meg-nominal-facts')).toHaveLength(1);
 const views=find(root,'equipment-view');expect(views.map(v=>v.attributes['data-view'])).toEqual(['top','front','right']);const outline=views.map(v=>find(v,'equipment-registered-envelope')[0]!);const body=views.map(v=>find(v,'equipment-meg-nominal-body')[0]!);
 expect(outline.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[60,63],[60,40],[63,40]]);expect(body.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[60,60],[60,30],[60,30]]);
 expect((val(body[1]!,'y')-val(outline[1]!,'y'))*10).toBe(100);expect((val(body[2]!,'x')-val(outline[2]!,'x'))*10).toBe(30);expect(body.every(b=>b.attributes['stroke-dasharray']==='.5 1')).toBe(true);
 const plate=find(root,'equipment-reference-meg-plate');expect(plate.map(e=>[val(e,'width')*10,val(e,'height')*10])).toEqual([[550,470],[550,20],[470,20]]);
 expect(find(root,'equipment-reference-meg-backguard')).toHaveLength(3);expect(find(root,'equipment-reference-meg-frontguard')).toHaveLength(7);expect(find(root,'equipment-reference-meg-grease')).toHaveLength(1);expect(find(root,'equipment-reference-meg-control')).toHaveLength(2);
 const frontFeet=find(views[1]!,'equipment-reference-meg-foot-pad'),rightFeet=find(views[2]!,'equipment-reference-meg-foot-pad');expect(frontFeet).toHaveLength(2);expect(rightFeet).toHaveLength(2);expect((val(frontFeet[1]!,'x')-val(frontFeet[0]!,'x'))*10).toBeCloseTo(496,8);expect((val(rightFeet[1]!,'x')-val(rightFeet[0]!,'x'))*10).toBeCloseTo(497,8);
 for(const v of views){expect(v.children.at(-1)?.attributes['data-role']).toBe('equipment-registered-envelope');expect(find(v,'equipment-reference-lines')).toHaveLength(1);}
 expect(JSON.stringify(d)).toBe(before);
});
it('refuses MEG official body-only size as a fixed-envelope match, and suppresses old/ineligible shape reference',()=>{
 const bodyOnly={...meg,depth:.6,height:.3};const raw=doc();raw.fixtures=[bodyOnly];const body=parseSvg(buildEquipmentDrawingSvg(raw,meg.id));expect(metadata(body).status).toBe('fixed-envelope-mismatch');expect(metadata(body).manufacturerNominalDimensionsMm).toEqual(metadata(body).registeredDimensionsMm);expect(metadata(body).fixedReferenceEnvelopeDimensionsMm).toEqual({width:600,depth:630,height:400});expect(find(body,'equipment-reference-lines')).toHaveLength(0);expect(find(body,'equipment-meg-nominal-body')).toHaveLength(0);
 const status=find(body,'equipment-status')[0]!;const statusText=status.children[0]!.text;expect(statusText).toContain('W600×D630×H400mm と不一致');expect(val(status,'x')+Array.from(statusText).length*val(status,'font-size')*1.2).toBeLessThan(400);
 const controls:Fixture[]=[{...meg,shapeKey:'stove-tabletop'},{...meg,placementMode:'floor'},{...meg,phase:'demolish'},{...meg,hostWallId:'invalid'},{...meg,kind:'stove'},{...meg,assetPresetId:undefined}];
 for(const fixture of controls){const raw=doc();raw.fixtures=[fixture];const root=parseSvg(buildEquipmentDrawingSvg(raw,fixture.id));expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(find(root,'equipment-meg-nominal-body')).toHaveLength(0);expect(metadata(root).reference).toBeNull();}
 const assigned=doc([{...meg,fixtureTypeId:'assigned'}]);assigned.fixtureTypes=[{id:'assigned',name:'独自',width:.6,depth:.63,height:.4,assetModelId:'arbitrary',frontClearance:0,sideClearance:0,utilities:[]}];expect(metadata(parseSvg(buildEquipmentDrawingSvg(assigned,meg.id))).reference).toBeNull();
 // The reference is the isolated static object. Support state is a separate
 // geometric check in the placement/ledger workflow, not implied by this sheet.
 const floating=doc([meg]);expect(metadata(parseSvg(buildEquipmentDrawingSvg(floating,meg.id))).status).toBe('fixed-envelope-match');
});

const nocria:Fixture={...bs2,id:'nocria-1',name:'AS-X404R2W',kind:'aircon',manufacturer:'富士通ゼネラル',model:'AS-X404R2W',assetPresetId:'fujitsu-as-x404r2',shapeKey:'aircon-wall-dual-side-pods',width:.798,depth:.396,height:.293,placementMode:'wall',phase:'new'};
it('shows static Nocria body at 1:5 and separates installed and dynamic facts from model geometry',()=>{
 const d=doc([nocria]),before=JSON.stringify(d);const root=parseSvg(buildEquipmentDrawingSvg(d,nocria.id)),m=metadata(root);
 expect(m.registeredDimensionsMm).toEqual({width:798,depth:396,height:293});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
 expect(m.manufacturerNominalDetailsMm).toMatchObject({installedProjectionMm:401,additionalNominalWallOffsetMm:5,maximumOpenProjectionMm:550,sideFanMovementCalloutsMm:[30,40],dynamicDimensionsAreNotClearanceCertification:true});
 expect(m.scaleDenominator).toBe(5);expect(m.reference.nearSha256).toBe('95d205080952266cd5aad273ad3782d885832f0160400012aea67fed0e5f3a93');
 const views=find(root,'equipment-view'),envelopes=views.map(v=>find(v,'equipment-registered-envelope')[0]!);
 expect(envelopes.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[159.6,79.2],[159.6,58.6],[79.2,58.6]]);
 const panel=find(views[1]!,'equipment-reference-nocria-front-panel')[0]!,grille=find(views[0]!,'equipment-reference-nocria-upper-grille')[0]!;
 expect([val(panel,'width')*5,val(panel,'height')*5]).toEqual([688,205]);expect([val(grille,'width')*5,val(grille,'height')*5]).toEqual([590,241]);
 expect((val(grille,'y')-val(envelopes[0]!,'y'))*5).toBeCloseTo(47,8);
 const pods=find(root,'equipment-reference-nocria-pod-seam');expect(pods).toHaveLength(4);expect((val(pods[0]!,'x1')-val(envelopes[0]!,'x'))*5).toBeCloseTo(49,8);
 const oval=find(views[2]!,'equipment-reference-nocria-side-grille');expect(oval).toHaveLength(16);
 const xs=oval.flatMap(n=>[val(n,'x1'),val(n,'x2')]),ys=oval.flatMap(n=>[val(n,'y1'),val(n,'y2')]);
 expect((Math.max(...xs)-Math.min(...xs))*5).toBeCloseTo(224,6);expect((Math.max(...ys)-Math.min(...ys))*5).toBeCloseTo(210,6);
 for(const view of views){const e=find(view,'equipment-registered-envelope')[0]!,a=val(e,'x'),b=val(e,'y'),c=a+val(e,'width'),g=b+val(e,'height');for(const ref of find(view,'equipment-reference-lines')[0]!.children){if(ref.name==='line'){for(const xx of ['x1','x2'])expect(val(ref,xx)).toBeGreaterThanOrEqual(a-.00001),expect(val(ref,xx)).toBeLessThanOrEqual(c+.00001);for(const yy of ['y1','y2'])expect(val(ref,yy)).toBeGreaterThanOrEqual(b-.00001),expect(val(ref,yy)).toBeLessThanOrEqual(g+.00001);} }}
 expect(find(root,'equipment-nocria-nominal-facts')).toHaveLength(1);expect(JSON.stringify(d)).toBe(before);
});
it('withholds Nocria reference on installed D401, legacy or custom shape and invalid wall-mode; no host/FL claim',()=>{
 for(const f of [{...nocria,depth:.401},{...nocria,shapeKey:'aircon-wall' as const},{...nocria,placementMode:'floor' as const},{...nocria,phase:'demolish' as const},{...nocria,supportFixtureId:'not-wall'},{...nocria,assetPresetId:undefined}]){
  const raw=doc();raw.fixtures=[f];const root=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(metadata(root).reference).toBeNull();expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(find(root,'equipment-registered-envelope')).toHaveLength(3);
 }
 const assigned=doc([{...nocria,fixtureTypeId:'assigned'}]);assigned.fixtureTypes=[{id:'assigned',name:'独自',width:.798,depth:.396,height:.293,assetModelId:'arbitrary',frontClearance:0,sideClearance:0,utilities:[]}];expect(metadata(parseSvg(buildEquipmentDrawingSvg(assigned,nocria.id))).reference).toBeNull();
 const floating=doc([nocria]);expect(metadata(parseSvg(buildEquipmentDrawingSvg(floating,nocria.id))).status).toBe('nominal-match');
});

const posLane:Fixture={...bs2,id:'checkout-lane',name:'WebSpeezaSL-S',kind:'register',manufacturer:'寺岡精工',model:'WebSpeezaSL-S',assetPresetId:'teraoka-webspeeza-sl-s',shapeKey:'pos-checkout-lane-tower' as Fixture['shapeKey'],width:1.7,depth:.45,height:1.38,placementMode:'floor',phase:'new'};
it('draws standalone checkout S at 1:20 and keeps counter, tower and optional adjacent equipment distinct',()=>{
 const d=doc([posLane]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,posLane.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1700,depth:450,height:1380});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
 expect(m.manufacturerNominalDetailsMm).toMatchObject({counterTopFromBaseMm:630,towerEnvelopeMm:{width:480,depth:170,height:750},includesAdjacentEquipment:false,includesExtension:false});
 expect(m.reference.nearSha256).toBe('67a6dadf195bccf4d913bd6c0902e3636201686e956d7bf446e216572db3bb77');
 const views=find(root,'equipment-view'),env=views.map(v=>find(v,'equipment-registered-envelope')[0]!),tower=find(views[0]!,'equipment-reference-checkout-tower')[0]!;
 expect(env.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[85,22.5],[85,69],[22.5,69]]);
 expect([val(tower,'width')*20,val(tower,'height')*20]).toEqual([480,170]);const c=find(views[1]!,'equipment-reference-checkout-counter-level')[0]!;
 expect((val(env[1]!,'y')+val(env[1]!,'height')-val(c,'y1'))*20).toBeCloseTo(630,8);
 expect(find(root,'equipment-reference-checkout-monitor-side')).toHaveLength(4);expect(find(root,'equipment-checkout-nominal-facts')).toHaveLength(1);expect(JSON.stringify(d)).toBe(before);
 for(const f of [{...posLane,assetPresetId:'teraoka-webspeeza-sl',shapeKey:'pos-self-checkout' as const},{...posLane,width:2},{...posLane,shapeKey:'pos-self-checkout' as const},{...posLane,placementMode:'surface' as const},{...posLane,phase:'demolish' as const}]){
  const raw=doc();raw.fixtures=[f];const r=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(metadata(r).reference).toBeNull();expect(find(r,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('QT300 15-inch fixed max height has local 1:5 views; range and independent model facts are separate',()=>{
 const f:Fixture={...bs2,id:'qt',name:'QT-300',kind:'register',manufacturer:'東芝テック',model:'QT-300',assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer',placementMode:'surface',width:.359,depth:.28,height:.419,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(5);expect(m.registeredDimensionsMm).toEqual({width:359,depth:280,height:419});
 expect(m.manufacturerNominalDetailsMm.nominalHeightRangeMm).toEqual([403,419]);
 expect(m.reference.nearSha256).toMatch(/^d3bf40dd/);expect(m.reference.modelReferenceMm.screenProjectionApproxMm).toEqual({width:359,depth:118});
 expect(find(root,'equipment-reference-lines')).toHaveLength(3);
 expect(find(root,'equipment-view').map(v=>{const a=find(v,'equipment-registered-envelope')[0]!;return [val(a,'width'),val(a,'height')]})).toEqual([[71.8,56],[71.8,83.8],[56,83.8]]);
 expect(find(root,'equipment-reference-qt-printer')).toHaveLength(1);expect(find(root,'equipment-reference-qt-screen-side')).toHaveLength(4);
 expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'toshibatec-qt300'},{...f,shapeKey:'pos-compact' as Fixture['shapeKey']},{...f,height:.403},{...f,placementMode:'floor' as const},{...f,manufacturer:'other'}]){
   const raw=doc();raw.fixtures=[control];const c=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(find(c,'equipment-registered-envelope')).toHaveLength(3);expect(metadata(c).reference).toBeNull();
 }
});

it('RFT static 1200×476×800 occupied / 1200×450×800 manufacturer body separated; old and resized have envelope only',()=>{
 const f:Fixture={...bs2,id:'rft',name:'RFT-120MTCJ',kind:'freezer',manufacturer:'ホシザキ',model:'RFT-120MTCJ',assetPresetId:'hoshizaki-rft120mtcj-handle476',shapeKey:'cold-freezer-worktable-closed' as Fixture['shapeKey'],placementMode:'floor',width:1.2,depth:.476,height:.8,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:1200,depth:476,height:800});
 expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDimensionsMm).toEqual({width:1200,depth:450,height:800});
 expect(m.manufacturerNominalDetailsMm.deckMm).toEqual({width:1200,depth:450,top:800,rearOffset:13});
 expect(m.reference.nearSha256).toMatch(/^9cd6fb6c/);expect(find(root,'equipment-rft-nominal-body')).toHaveLength(2);
 expect(find(root,'equipment-reference-rft-door')).toHaveLength(2);expect(find(root,'equipment-reference-rft-foot')).toHaveLength(4);
 expect(find(root,'equipment-view').map(v=>{const a=find(v,'equipment-registered-envelope')[0]!;return [val(a,'width'),val(a,'height')]})).toEqual([[120,47.6],[120,80],[47.6,80]]);
 expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'hoshizaki-rft120mncj'},{...f,shapeKey:'cold-worktable-closed' as Fixture['shapeKey']},{...f,depth:.45},{...f,placementMode:'surface' as const},{...f,fixtureTypeId:'override'}]){
  const raw=doc();raw.fixtures=[control];const c=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(find(c,'equipment-registered-envelope')).toHaveLength(3);expect(metadata(c).reference).toBeNull();
 }
});

it('SAR empty open 1170×870×830 has 1:20 static reference, manufacturer inner/load-line and old/current facts separated',()=>{
 const f:Fixture={...bs2,id:'sar',name:'SAR-ES120FU',kind:'fridge',manufacturer:'パナソニック',model:'SAR-ES120FU',assetPresetId:'panasonic-sar-es120fu-open-glass',shapeKey:'showcase-island-open-glass' as Fixture['shapeKey'],placementMode:'floor',width:1.17,depth:.87,height:.83,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1170,depth:870,height:830});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
 expect(m.manufacturerNominalDetailsMm.innerLoadSpaceMm).toEqual({width:1090,depth:697,heightToLoadLine:257});expect(m.manufacturerNominalDetailsMm.casterPitchMm).toEqual([892,506]);
 expect(m.manufacturerNominalDetailsMm.evaporatorPlateCounts).toEqual({currentProduct:2,earlierDocumentation:4});expect(m.manufacturerNominalDetailsMm.evaporatorSupportCounts).toEqual({currentProduct:1,earlierDocumentation:2});
 expect(m.reference.nearSha256).toMatch(/^f69eec63/);expect(m.reference.modelReferenceMm.trayFloorFromBaseMm).toBe(484);expect(m.reference.modelReferenceMm.topSupport).toBe(false);
 const views=find(root,'equipment-view');expect(views.map(v=>{const a=find(v,'equipment-registered-envelope')[0]!;return [val(a,'width'),val(a,'height')]})).toEqual([[58.5,43.5],[58.5,41.5],[43.5,41.5]]);
 expect(find(views[0]!,'equipment-reference-sar-glass')).toHaveLength(4);expect(find(views[0]!,'equipment-reference-sar-caster-center')).toHaveLength(8);expect(find(root,'equipment-reference-sar-tray')).toHaveLength(1);
 expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'panasonic-sar-es120fu'},{...f,shapeKey:'showcase-island' as Fixture['shapeKey']},{...f,depth:.9},{...f,placementMode:'surface' as const},{...f,fixtureTypeId:'unknown'}]){
  const raw=doc();raw.fixtures=[control];const c=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(find(c,'equipment-registered-envelope')).toHaveLength(3);expect(metadata(c).reference).toBeNull();
 }
});

it('MGTX nominal display H1000 vs bodyH800, front projection/actual occupancy unknown, only exact decorative reference',()=>{
 const f:Fixture={...bs2,id:'mgtx',name:'MGTX-126F',kind:'stove',manufacturer:'マルゼン',model:'MGTX-126F',assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal' as Fixture['shapeKey'],placementMode:'floor',width:1.2,depth:.6,height:1,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1200,depth:600,height:1000});expect(m.manufacturerNominalDimensionsMm).toEqual({width:1200,depth:600,height:800});
 expect(m.dimensionScope).toBe('nominal-body-with-fixed-backguard-front-projection-unverified');expect(m.actualFrontProjectionStatus).toBe('unverified');expect(m.fixedReferenceEnvelopeDimensionsMm).toBeUndefined();expect(m.reference.nearSha256).toMatch(/^c8457ad2/);
 expect(find(root,'equipment-reference-mgtx-visual-ring')).toHaveLength(64);expect(find(root,'equipment-reference-mgtx-leg')).toHaveLength(4);expect(find(root,'equipment-mgtx-nominal-facts')).toHaveLength(1);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'maruzen-mgtx126e',shapeKey:'stove-range' as Fixture['shapeKey']},{...f,depth:.65},{...f,placementMode:'surface' as const},{...f,fixtureTypeId:'unknown'}]){
  const raw=doc();raw.fixtures=[control];const c=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(metadata(c).reference).toBeNull();if(control.assetPresetId===f.assetPresetId)expect(metadata(c).actualFrontProjectionStatus).toBe('unverified');
 }
});

it('QT30H fixed 18° static nominal 295×265×142 with 1:5 independent aperture and no accessories',()=>{
 const f:Fixture={...bs2,id:'qt30h',name:'QT-30H',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-Touch QT-30H 12.1型',assetPresetId:'toshibatec-qt30h-12-black-18deg',shapeKey:'pos-flat-12-fixed18' as Fixture['shapeKey'],placementMode:'surface',width:.295,depth:.265,height:.142,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(5);expect(m.registeredDimensionsMm).toEqual({width:295,depth:265,height:142});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
 expect(m.manufacturerNominalDetailsMm.fixedPublishedTiltDeg).toBe(18);expect(m.manufacturerNominalDetailsMm.manufacturerTiltRangeDeg).toEqual([18,24]);expect(m.manufacturerNominalDetailsMm.magneticReaderExcluded).toBe(true);
 expect(m.reference.nearSha256).toMatch(/^08d90b02/);expect(m.reference.modelReferenceMm.activeAperturePlanDepthMm).toBeCloseTo(175.37862583,6);expect(m.reference.modelReferenceMm.topSupport).toBe(false);
 expect(find(root,'equipment-reference-qt30h-inactive-screen')).toHaveLength(2);expect(find(root,'equipment-reference-qt30h-sloped-display')).toHaveLength(2);expect(find(root,'equipment-qt30h-nominal-facts')).toHaveLength(1);
 expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'toshibatec-qt30h-12'},{...f,shapeKey:'pos-flat' as Fixture['shapeKey']},{...f,height:.15},{...f,placementMode:'floor' as const},{...f,fixtureTypeId:'unknown'}]){
  const raw=doc();raw.fixtures=[control];const c=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(metadata(c).reference).toBeNull();
 }
});

it('BILLY exact 800×280×2020 at 1:20 six bays, authored shelf position and compatible separate shelf facts; legacy warning only',()=>{
 const f:Fixture={...bs2,id:'billy',name:'BILLY',kind:'shelf',manufacturer:'IKEA',model:'BILLY 005.220.47 / white',assetPresetId:'ikea-billy-80-202',shapeKey:'bookcase-six-bay-anchoring-reference' as Fixture['shapeKey'],placementMode:'floor',width:.8,depth:.28,height:2.02,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:800,depth:280,height:2020});expect(m.wallAnchoringRequired).toBe(true);expect(m.actualAnchoringStatus).toBe('unverified');
 expect(m.manufacturerNominalDetailsMm.compatibleShelfReferenceMm).toEqual({width:760,depth:260,thickness:20});expect(m.manufacturerNominalDetailsMm.compatibleShelfIsNotIncludedPartMeasurement).toBe(true);
 expect(m.reference.nearSha256).toMatch(/^67f8b228/);expect(m.reference.modelReferenceMm.shelfTopReferenceMm).toEqual([420,740,1060,1380,1700]);expect(m.reference.modelReferenceMm.bayCount).toBe(6);
 expect(find(root,'equipment-reference-billy-fixed-shelf')).toHaveLength(1);expect(find(root,'equipment-reference-billy-adjustable-shelf')).toHaveLength(4);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,shapeKey:'shelf-open' as Fixture['shapeKey'],model:'BILLY 80×28×202'},{...f,width:.81},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const raw=doc();raw.fixtures=[control];const c=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(metadata(c).reference).toBeNull();expect(metadata(c).wallAnchoringRequired).toBe(true);expect(find(c,'equipment-billy-anchoring-warning')).toHaveLength(1);
 }
});

it('MEHX separate current nominal body D600 and derived closed D632; exact shape gated',()=>{
 const f:Fixture={...bs2,id:'mehx',name:'MEHX-T126',kind:'custom',manufacturer:'マルゼン',model:'MEHX-T126',assetPresetId:'maruzen-mehx-t126-closed632',shapeKey:'hot-storage-glass-double-closed',placementMode:'floor',width:1.2,depth:.632,height:.8,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1200,depth:632,height:800});expect(m.manufacturerNominalDimensionsMm).toEqual({width:1200,depth:600,height:800});expect(m.fixedReferenceEnvelopeDimensionsMm.depth).toBe(632);
 expect(m.manufacturerNominalDetailsMm.doorOpenProjectionReferencesMm).toEqual([411,392]);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^643e7916/);
 expect(find(root,'equipment-mehx-nominal-body')).toHaveLength(2);expect(find(root,'equipment-reference-mehx-glass')).toHaveLength(2);expect(find(root,'equipment-reference-mehx-shelf')).toHaveLength(6);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid' as const,depth:.6},{...f,depth:.6},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const raw=doc([control]);const c=parseSvg(buildEquipmentDrawingSvg(raw,f.id));expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(metadata(c).reference).toBeNull();
  if(control.assetPresetId===f.assetPresetId)expect(metadata(c).fixedReferenceEnvelopeDimensionsMm.depth).toBe(632);
 }
});

it('Daikin static closed body D233 distinct from installed D235 and opened D414 source facts',()=>{
 const f:Fixture={...bs2,id:'daikin',name:'F40ZTEP-W',kind:'aircon',manufacturer:'ダイキン工業',model:'F40ZTEP-W',assetPresetId:'daikin-f40ztep-w-indoor-closed',shapeKey:'aircon-wall-closed-rounded',placementMode:'wall',width:.77,depth:.233,height:.285,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(5);expect(m.registeredDimensionsMm).toEqual({width:770,depth:233,height:285});expect(m.manufacturerNominalDimensionsMm).toEqual({width:770,depth:233,height:285});expect(m.fixedReferenceEnvelopeDimensionsMm).toBeUndefined();
 expect(m.manufacturerNominalDetailsMm.mountPlateInclusiveDepthMm).toBe(235);expect(m.manufacturerNominalDetailsMm.frontPanelOpenIncludingMountPlateDepthMm).toBe(414);expect(m.manufacturerNominalDetailsMm.mountPlateModeled).toBe(false);expect(m.reference.nearSha256).toMatch(/^c3fcb86c/);
 expect(find(root,'equipment-reference-daikin-upper-grille')).toHaveLength(1);expect(find(root,'equipment-reference-daikin-static-profile')).toHaveLength(11);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall' as const},{...f,depth:.235},{...f,depth:.414},{...f,placementMode:'floor' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(metadata(c).reference).toBeNull();
 }
});

it('SS-U1 exact fractional H657.5 fixed20, not rounded legacy658',()=>{
 const f:Fixture={...bs2,id:'ssu1',name:'SS-U1',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ',assetPresetId:'toshibatec-ssu1-156-20deg',shapeKey:'pos-portrait-156-fixed20',placementMode:'surface',width:.237,depth:.2,height:.6575,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:237,depth:200,height:657.5});expect(m.manufacturerNominalDimensionsMm.height).toBe(657.5);expect(m.manufacturerNominalDetailsMm.baseFootprintMm).toEqual({width:150,depth:200});expect(m.reference.nearSha256).toMatch(/^8e89993c/);
 expect(find(root,'equipment-reference-ssu1-screen')).toHaveLength(2);expect(find(root,'equipment-reference-ssu1-fixed-screen-side')).toHaveLength(1);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'toshibatec-willpos-one-ssu1',model:'WILLPOS-One SS-U1',shapeKey:'pos-compact' as const,height:.658},{...f,height:.658},{...f,height:.6576},{...f,placementMode:'floor' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);expect(metadata(c).registeredDimensionsMm.height).toBeCloseTo(control.height!*1000,6);
 }
});

it('BSM1-126R full H950 distinct from worktop H800, bowl-left and board-right physical front; old R/RN remain generic',()=>{
 const f:Fixture={...bs2,id:'bsm',name:'BSM1-126R',kind:'sink',manufacturer:'マルゼン',model:'BSM1-126R',assetPresetId:'maruzen-bsm1-126r-bg950',shapeKey:'sink-drainboard-right-backguard',placementMode:'floor',width:1.2,depth:.6,height:.95,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1200,depth:600,height:950});expect(m.manufacturerNominalDimensionsMm.height).toBe(800);expect(m.fixedReferenceEnvelopeDimensionsMm.height).toBe(950);expect(m.manufacturerNominalDetailsMm.backguardDepthMm).toBe(60);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^09dca71c/);
 expect(find(root,'equipment-reference-bsm126r-bowl')).toHaveLength(1);expect(find(root,'equipment-reference-bsm126r-drainboard')).toHaveLength(1);expect(find(root,'equipment-bsm126r-nominal-body')).toHaveLength(2);expect(find(root,'equipment-reference-bsm126r-drain-center')).toHaveLength(2);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'maruzen-bsm1-126r',shapeKey:'sink-single' as const,height:.8},{...f,assetPresetId:'maruzen-bsm1-126rn',model:'BSM1-126RN',shapeKey:'sink-single' as const,height:.8},{...f,height:.8},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('FRBC121EB exact closed W840 D880 H1950, source12-stage not modeled; old E separate',()=>{
 const f:Fixture={...bs2,id:'frbc',name:'FRBC121EB',kind:'freezer',manufacturer:'フジマック',model:'FRBC121EB',assetPresetId:'fujimak-frbc121eb-closed',shapeKey:'blast-chiller-handleless-split-closed',placementMode:'floor',width:.84,depth:.88,height:1.95,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:840,depth:880,height:1950});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm.manufacturerStageCount).toBe(12);expect(m.manufacturerNominalDetailsMm.stageCountNotModeled).toBe(true);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^b7235305/);
 expect(find(root,'equipment-reference-frbc-maintenance-door')).toHaveLength(1);expect(find(root,'equipment-reference-frbc-loading-door')).toHaveLength(1);expect(find(root,'equipment-reference-frbc-decorative-grille')).toHaveLength(4);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'fujimak-frbc121e',model:'FRBC121E',shapeKey:'fridge-vertical' as const},{...f,height:1.96},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('FOS single-sided official outer and shelf sizes; adjustable levels illustrated, old generic unchanged',()=>{
 const f:Fixture={...bs2,id:'fos',name:'FOS',kind:'shelf',manufacturer:'楽棚',model:'FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成',assetPresetId:'rakudana-fos-900-470-1500-single-2shelf',shapeKey:'gondola-single-two-shelves',placementMode:'floor',width:.9,depth:.47,height:1.5,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:900,depth:470,height:1500});expect(m.manufacturerNominalDetailsMm.baseStageMm).toEqual({width:880,depth:410});expect(m.manufacturerNominalDetailsMm.upperShelfMm).toEqual({width:875,depth:360});expect(m.manufacturerNominalDetailsMm.upperShelfCount).toBe(2);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^4172d5fa/);expect(m.reference.modelReferenceMm.illustrativeStageTopMm).toEqual([100,650,1200]);
 expect(find(root,'equipment-reference-fos-upper-shelf')).toHaveLength(5);expect(find(root,'equipment-reference-fos-base')).toHaveLength(3);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'rakutana-fos-900-470-1500',manufacturer:'楽棚 / 店舗用什器',model:'FOS 片面H1500-W900',shapeKey:'shelf-gondola' as const},{...f,height:1.55},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('VEDBO white exact table only, rounded outline and splayed legs independently authored; old table generic',()=>{
 const f:Fixture={...bs2,id:'vedbo',name:'VEDBO',kind:'table4',manufacturer:'IKEA',model:'VEDBO 104.174.56 white',assetPresetId:'ikea-vedbo-10417456-white',shapeKey:'dining-table-rounded-splayed',placementMode:'floor',width:1.6,depth:.95,height:.75,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1600,depth:950,height:750});expect(m.manufacturerNominalDetailsMm.explicitSeats).toBe(0);expect(m.manufacturerNominalDetailsMm.chairsIncluded).toBe(false);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^6b92a0dd/);expect(m.reference.modelReferenceMm.roundedTopProjectionRadiusApproxMm).toBe(117);
 expect(find(root,'equipment-reference-vedbo-rounded-top')).toHaveLength(1);expect(find(root,'equipment-reference-vedbo-splayed-leg')).toHaveLength(16);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'ikea-vedbo-table',model:'VEDBO 160×95×75',shapeKey:'table-light' as const},{...f,height:.76},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('TRE-3S-120 full H1000 vs standard worktop850, 3 independent approximate open bowls and source depth280',()=>{
 const f:Fixture={...bs2,id:'tre',name:'TRE-3S-120',kind:'sink',manufacturer:'タニコー',model:'TRE-3S-120',assetPresetId:'tanico-tre3s120-bg1000',shapeKey:'sink-triple-backguard-open',placementMode:'floor',width:1.2,depth:.6,height:1,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1200,depth:600,height:1000});expect(m.manufacturerNominalDimensionsMm.height).toBe(850);expect(m.fixedReferenceEnvelopeDimensionsMm.height).toBe(1000);expect(m.manufacturerNominalDetailsMm.bowlDepthMm).toBe(280);expect(m.manufacturerNominalDetailsMm.exactBowlPlanDimensionsUnverified).toBe(true);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^993c71d8/);
 expect(find(root,'equipment-reference-tre3s-bowl')).toHaveLength(3);expect(find(root,'equipment-reference-tre3s-drain-center')).toHaveLength(6);expect(find(root,'equipment-tre3s-nominal-body')).toHaveLength(2);expect(find(root,'equipment-reference-tre3s-slat')).toHaveLength(3);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'tanico-tre-3s-120',shapeKey:'sink-multi' as const,height:.85},{...f,height:.85},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('BW-126 nominal deck and modeled flat plane explicit, no support certificate',()=>{
 const f:Fixture={...bs2,id:'bw',name:'BW-126',kind:'counter',manufacturer:'マルゼン',model:'BW-126',assetPresetId:'maruzen-bw126-bg950',shapeKey:'worktable-backguard-shelf-open',placementMode:'floor',width:1.2,depth:.6,height:.95,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1200,depth:600,height:950});expect(m.manufacturerNominalDimensionsMm.height).toBe(800);expect(m.fixedReferenceEnvelopeDimensionsMm.height).toBe(950);expect(m.manufacturerNominalDetailsMm.nominalDeckDepthMm).toBe(540);expect(m.reference.modelReferenceMm.flatDeckMm).toEqual({width:1200,depth:530});expect(m.manufacturerNominalDetailsMm.legPitchMm).toEqual([1134,495]);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^f53bbf15/);
 expect(find(root,'equipment-reference-bw126-flat-deck')).toHaveLength(1);expect(find(root,'equipment-reference-bw126-leg')).toHaveLength(4);expect(find(root,'equipment-bw126-nominal-body')).toHaveLength(2);expect(find(root,'equipment-reference-bw126-shelf')).toHaveLength(2);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'maruzen-bw126',shapeKey:'worktable-open' as const,height:.8},{...f,height:.8},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('FT-90SNJ closed static handle626 and open1143 source only, no support certificate',()=>{
 const f:Fixture={...bs2,id:'ft',name:'FT-90SNJ',kind:'freezer',manufacturer:'ホシザキ',model:'FT-90SNJ',assetPresetId:'hoshizaki-ft90snj-handle626',shapeKey:'coldtable-single-left-unit-closed',placementMode:'floor',width:.9,depth:.626,height:.8,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:900,depth:626,height:800});expect(m.manufacturerNominalDimensionsMm.depth).toBe(600);expect(m.fixedReferenceEnvelopeDimensionsMm.depth).toBe(626);expect(m.manufacturerNominalDetailsMm.openReferenceDepthMm).toBe(1143);expect(m.manufacturerNominalDetailsMm.footCount).toBe(5);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^107821b8/);
 expect(find(root,'equipment-reference-ft90-door')).toHaveLength(1);expect(find(root,'equipment-reference-ft90-left-machinery')).toHaveLength(1);expect(find(root,'equipment-ft90-nominal-body')).toHaveLength(2);expect(find(root,'equipment-reference-ft90-foot')).toHaveLength(7);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'hoshizaki-table-freezer-900',shapeKey:'fridge-counter' as const,model:'Jタイプ 900×600',depth:.6},{...f,depth:.6},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('METOD H80-5 exact BOM with rail omitted and mandatory wall fixing even edited, no old generic migration',()=>{
 const f:Fixture={...bs2,id:'h80',name:'METOD H80-5',kind:'shelf',manufacturer:'IKEA',model:'METOD H80-5 open storage combination',assetPresetId:'ikea-metod-h80-5-open-drawers',shapeKey:'cabinet-open-three-drawers',placementMode:'floor',width:.8,depth:.405,height:2.08,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:800,depth:405,height:2080});expect(m.manufacturerNominalDetailsMm.frameMm).toEqual({width:800,depth:405,height:2000,thickness:18});expect(m.manufacturerNominalDetailsMm.railInclusiveDepthReferenceMm).toBe(415);expect(m.manufacturerNominalDetailsMm.drawerMediumCount).toBe(2);expect(m.manufacturerNominalDetailsMm.drawerHighCount).toBe(1);expect(m.wallAnchoringRequired).toBe(true);expect(m.actualAnchoringStatus).toBe('unverified');expect(m.h80RailIncluded).toBe(false);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^8535ecbf/);
 expect(find(root,'equipment-reference-h80-shelf')).toHaveLength(3);expect(find(root,'equipment-reference-h80-drawer-front')).toHaveLength(3);expect(find(root,'equipment-reference-h80-foot')).toHaveLength(4);expect(JSON.stringify(d)).toBe(before);
 const legacy={...f,assetPresetId:'ikea-kitchen-cabinet-h80',shapeKey:'shelf-open' as const,model:'H80-5相当'};
 expect(metadata(parseSvg(buildEquipmentDrawingSvg(doc([legacy]),f.id))).wallAnchoringRequired).toBeUndefined();
 for(const control of [{...f,height:2},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(metadata(c).wallAnchoringRequired).toBe(true);expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('6H75LG standalone W1240 and catalogue/linked W1200 separate, no migrated generic or certified shelf placement',()=>{
 const f:Fixture={...bs2,id:'6h',name:'6H75LG ZA75',kind:'shelf',manufacturer:'オカムラ',model:'6H75LG ZA75',assetPresetId:'okamura-6h75lg-za75-single1240',shapeKey:'rack-five-level-open-medium',placementMode:'floor',width:1.24,depth:.45,height:2.1,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1240,depth:450,height:2100});expect(m.manufacturerNominalDimensionsMm.width).toBe(1240);expect(m.manufacturerNominalDetailsMm.catalogueNominalWidthMm).toBe(1200);expect(m.manufacturerNominalDetailsMm.linkedWidthMm).toBe(1200);expect(m.manufacturerNominalDetailsMm.shelfLevels).toBe(5);expect(m.manufacturerNominalDetailsMm.loadCertified).toBe(false);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^83fa38b5/);
 expect(find(root,'equipment-reference-6h-top-deck')).toHaveLength(1);expect(find(root,'equipment-reference-6h-post')).toHaveLength(8);expect(find(root,'equipment-reference-6h-shelf')).toHaveLength(10);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'okamura-6h-shelf',shapeKey:'shelf-open' as const,width:.94},{...f,width:1.2},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('EPD0945C-M source inner H272 only, independent pane/waist and static OFF bar',()=>{
 const f:Fixture={...bs2,id:'epd',name:'EPD0945C-M',kind:'shelf',manufacturer:'チヨダディステム',model:'EPD0945C-M',assetPresetId:'chiyoda-epd0945c-m-closed',shapeKey:'frameless-glass-counter-closed',placementMode:'floor',width:.9,depth:.45,height:.9,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:900,depth:450,height:900});expect(m.manufacturerNominalDetailsMm.displayInnerHeightMm).toBe(272);expect(m.manufacturerNominalDetailsMm.storageShelfCount).toBe(1);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^509d1e18/);expect(m.reference.modelReferenceMm.approximateRoofInnerFLMm-m.reference.modelReferenceMm.approximateDisplayPlatformFLMm).toBe(272);expect(m.reference.modelReferenceMm.lightState).toBe('off');
 expect(find(root,'equipment-reference-epd-stage')).toHaveLength(3);expect(find(root,'equipment-reference-epd-rear-pane')).toHaveLength(2);expect(find(root,'equipment-reference-epd-off-light-bar')).toHaveLength(3);expect(find(root,'equipment-reference-epd-caster')).toHaveLength(4);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'chiyoda-esplendor-900-450',shapeKey:'shelf-glass' as const,model:'エスプランドル W900 D450'},{...f,height:.85},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('BYFP56D true room-facing underside, visible-only eight-mm envelope, hidden source facts not geometry',()=>{
 const f:Fixture={...bs2,id:'byfp',name:'BYFP56D',kind:'aircon',manufacturer:'ダイキン工業',model:'BYFP56D フレッシュホワイト',assetPresetId:'daikin-byfp56d-visible8',shapeKey:'ceiling-cassette-compact-panel-visible',placementMode:'ceiling',width:.62,depth:.62,height:.008,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),svg=buildEquipmentDrawingSvg(d,f.id),root=parseSvg(svg),m=metadata(root);
 expect(m.scaleDenominator).toBe(5);expect(m.registeredDimensionsMm).toEqual({width:620,depth:620,height:8});expect(m.manufacturerNominalDetailsMm.visibleLipMm).toBe(8);expect(m.manufacturerNominalDetailsMm.wholeAssemblyReferenceMm).toBe(46);expect(m.manufacturerNominalDetailsMm.concealedBodyReferenceMm).toBe(575);expect(m.manufacturerNominalDetailsMm.ceilingOpeningReferenceMm).toEqual([585,595]);expect(m.manufacturerNominalDetailsMm.concealedAssemblyModeled).toBe(false);expect(m.topViewOrientation).toBe('room-facing-underside');expect(svg).toContain('下面（室内側）');expect(m.reference.nearSha256).toMatch(/^f49ff156/);
 expect(find(root,'equipment-reference-byfp-intake')).toHaveLength(1);expect(find(root,'equipment-reference-byfp-outlet')).toHaveLength(4);expect(find(root,'equipment-reference-byfp-grille')).toHaveLength(8);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'daikin-cassette-multiflow',shapeKey:'aircon-cassette' as const,manufacturer:'ダイキン',model:'大規模店舗用マルチフロー P40-P71相当',width:.71,depth:.78,height:.256},{...f,height:.046},{...f,placementMode:'floor' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('ZAP A25706 true standalone envelope and catalogue nominal distinct; base110 and independent 35x42 model not source',()=>{
 const f:Fixture={...bs2,id:'zap',name:'A25706',kind:'shelf',manufacturer:'ZAP',model:'A25706 片面メッシュ スタート',assetPresetId:'zap-a25706-single-mesh-925515',shapeKey:'gondola-single-mesh-base',placementMode:'floor',width:.925,depth:.515,height:1.2,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:925,depth:515,height:1200});expect(m.manufacturerNominalDetailsMm.catalogueNominalWidthMm).toBe(900);expect(m.manufacturerNominalDetailsMm.catalogueNominalDepthMm).toBe(450);expect(m.manufacturerNominalDetailsMm.baseStageHeightMm).toBe(110);expect(m.manufacturerNominalDetailsMm.upperShelvesExcluded).toBe(true);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^e23fa36f/);expect(m.reference.modelReferenceMm.independentOpenMeshBayCount).toEqual([35,42]);expect(m.reference.modelReferenceMm.schematicDrawingMeshCells).toEqual([7,7]);
 expect(find(root,'equipment-reference-zap-base')).toHaveLength(3);expect(find(root,'equipment-reference-zap-post')).toHaveLength(5);expect(find(root,'equipment-reference-zap-grid')).toHaveLength(12);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'zap-gondola-900-450-1200',shapeKey:'shelf-gondola' as const,manufacturer:'ZAP / 店舗什器カタログ',model:'W900 D450 H1200',width:.9,depth:.45},{...f,width:.9,depth:.45},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('AGV-G390X half-mm closed envelope D474.5, nominal body460, no old detail',()=>{
 const f:Fixture={...bs2,id:'agv',name:'AGV-G390X',kind:'fridge',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',assetPresetId:'sdrs-agvg390x-handle4745',shapeKey:'showcase-three-glass-mirror-closed',placementMode:'floor',width:.423,depth:.4745,height:1.378,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:423,depth:474.5,height:1378});expect(m.manufacturerNominalDimensionsMm.depth).toBe(460);expect(m.fixedReferenceEnvelopeDimensionsMm.depth).toBe(474.5);expect(m.manufacturerNominalDetailsMm.interiorMm).toEqual([380,418.5,825]);expect(m.manufacturerNominalDetailsMm.fourShelfEffectiveMm).toEqual([317,367]);expect(m.manufacturerNominalDetailsMm.frontOpeningMm).toEqual([349,785]);expect(m.manufacturerNominalDetailsMm.lowerUnitHeightMm).toBe(510);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^908dcfc0/);
 expect(find(root,'equipment-agv-nominal-body')).toHaveLength(2);expect(find(root,'equipment-reference-agv-shelf')).toHaveLength(8);expect(find(root,'equipment-reference-agv-opaque-rear')).toHaveLength(1);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,assetPresetId:'sanden-agv90x',shapeKey:'showcase-glass' as const,manufacturer:'サンデン',model:'AGV-90X-E',depth:.475},{...f,depth:.4746},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('SSC-05MSD fixed drawing envelope requires complete geometric support, unverified current extent',()=>{
 const f:Fixture={...bs2,id:'ssc',name:'SSC-05MSD',kind:'custom',manufacturer:'マルゼン',model:'SSC-05MSD',assetPresetId:'maruzen-ssc05msd-fixed740625715',shapeKey:'combi-oven-static-glass-closed',placementMode:'surface',supportFixtureId:'host',width:.74,depth:.625,height:.715,x:1,y:1,rotation:0,phase:'new'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=doc([h,f]),before=JSON.stringify(d),svg=buildEquipmentDrawingSvg(d,f.id),root=parseSvg(svg),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:740,depth:625,height:715});expect(m.manufacturerNominalDimensionsMm).toEqual({width:680,depth:560,height:685});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual({width:740,depth:625,height:715});expect(m.actualOccupiedEnvelopeStatus).toBe('unverified');expect(m.manufacturerNominalDetailsMm.interiorMm).toEqual([375,390,398]);expect(m.manufacturerNominalDetailsMm.rackPositions).toBe(5);expect(m.manufacturerNominalDetailsMm.suppliedGrids).toBe(3);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^1b531650/);
 expect(find(root,'equipment-ssc-nominal-body')).toHaveLength(3);expect(find(root,'equipment-reference-ssc-grid')).toHaveLength(2);expect(find(root,'equipment-reference-ssc-front-glass')).toHaveLength(1);expect(svg).toContain('現占有未確認');expect(JSON.stringify(d)).toBe(before);
 for(const g of [[f],[h,{...f,width:.739}],[{...h,x:1,width:.7},f],[h,{...f,fixtureTypeId:'unknown'}],[h,{...h},f]]){
  const c=parseSvg(buildEquipmentDrawingSvg({...doc([h,f]),fixtures:g},f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('M26-DT/2CPT(TS) fixed drawing envelope requires complete geometric support, unverified current extent',()=>{
 const f:Fixture={...bs2,id:'cimbali',name:'M26-DT/2CPT(TS)',kind:'custom',manufacturer:'ラ・チンバリ',model:'M26-DT/2CPT(TS)',assetPresetId:'cimbali-m26dt2cptts-handle600',shapeKey:'espresso-two-group-static',placementMode:'surface',supportFixtureId:'host',width:.604,depth:.6,height:.558,x:1,y:1,rotation:0,phase:'new'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=doc([h,f]),before=JSON.stringify(d),svg=buildEquipmentDrawingSvg(d,f.id),root=parseSvg(svg),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:604,depth:600,height:558});expect(m.manufacturerNominalDimensionsMm).toEqual({width:604,depth:547,height:558});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual({width:604,depth:600,height:558});expect(m.actualOccupiedEnvelopeStatus).toBe('unverified');expect(m.manufacturerNominalDetailsMm.feetPitchMm).toEqual([340,315]);expect(m.manufacturerNominalDetailsMm.cupClearanceMm).toBe(121);expect(m.manufacturerNominalDetailsMm.railTopFLMm).toBe(558);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^e3951d04/);
 expect(find(root,'equipment-cimbali-nominal-body')).toHaveLength(2);expect(find(root,'equipment-reference-cimbali-group')).toHaveLength(3);expect(find(root,'equipment-reference-cimbali-fascia')).toHaveLength(1);expect(svg).toContain('現占有未確認');expect(JSON.stringify(d)).toBe(before);
 for(const g of [[f],[h,{...f,width:.603}],[{...h,x:1,width:.58},f],[h,{...f,fixtureTypeId:'unknown'}],[h,{...h},f]]){
  const c=parseSvg(buildEquipmentDrawingSvg({...doc([h,f]),fixtures:g},f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('KALLAX 765×390×1465 upright eight through-open front approximations and persistent warning',()=>{
 const f:Fixture={...bs2,id:'kallax',name:'KALLAX',kind:'shelf',manufacturer:'IKEA',model:'KALLAX 203.518.84',assetPresetId:'ikea-kallax-20351884-white-upright',shapeKey:'shelf-cube-eight-open-upright',placementMode:'floor',width:.765,depth:.39,height:1.465,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:765,depth:390,height:1465});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.wallAnchoringRequired).toBe(true);expect(m.actualAnchoringStatus).toBe('unverified');expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^60439b0b/);expect(find(root,'equipment-reference-kallax-open-bay')).toHaveLength(8);expect(JSON.stringify(d)).toBe(before);
 const legacy={...f,assetPresetId:undefined,shapeKey:'shelf-open' as const,model:'generic'};
 expect(metadata(parseSvg(buildEquipmentDrawingSvg(doc([legacy]),f.id))).wallAnchoringRequired).toBeUndefined();
 for(const control of [{...f,height:1.46},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){
  const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(metadata(c).wallAnchoringRequired).toBe(true);expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('wire wagon manufacturer dimensions vs schematic and only one static shelf',()=>{
 const f:Fixture={...bs2,id:'wagon',name:'61-753-26-4',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-753-26-4',assetPresetId:'storeexpress-61-753-26-4-black-wire-maxdepth',shapeKey:'wire-wagon-single-lowest-reference',width:.6,depth:.45,height:.86,placementMode:'floor',phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:600,depth:450,height:860});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm.sourceBasketMaxDepthMm).toBe(710);expect(m.manufacturerNominalDetailsMm.sourceAdjustablePositions).toBe(5);expect(m.reference.modelReferenceMm.approximateLowestShelfTopFLMm).toBe(150);expect(m.reference.modelReferenceMm.staticShelfCount).toBe(1);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^6423cdea/);
 expect(find(root,'equipment-reference-wirewagon-shelf-projection')).toHaveLength(1);expect(find(root,'equipment-reference-wirewagon-single-shelf')).toHaveLength(2);expect(find(root,'equipment-reference-wirewagon-schematic-wire')).toHaveLength(20);expect(find(root,'equipment-reference-wirewagon-rail-cue')).toHaveLength(8);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,height:.859},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);}
});

it('JCMC true closed envelope and manufacturer lower body source separate, no interior or open motion',()=>{
 const f:Fixture={...bs2,id:'jcmc',name:'JCMC-310',kind:'fridge',manufacturer:'JCM',model:'JCMC-310',assetPresetId:'jcm-jcmc310-closed',shapeKey:'chest-freezer-lid-closed',width:1.104,depth:.743,height:.852,placementMode:'floor',phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:1104,depth:743,height:852});expect(m.manufacturerNominalDimensionsMm).toEqual({width:1100,depth:690,height:716});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm.bodyBottomFLMm).toBe(75);expect(m.manufacturerNominalDetailsMm.bodyTopFLMm).toBe(791);expect(m.manufacturerNominalDetailsMm.internalSourceMm).toEqual([960,550,616]);expect(m.manufacturerNominalDetailsMm.lidOpeningAngleSourceOnlyDeg).toBe(85);expect(m.manufacturerNominalDetailsMm.interiorModeled).toBe(false);expect(m.manufacturerNominalDetailsMm.openLidModeled).toBe(false);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^2cfcdfe8/);
 expect(find(root,'equipment-jcmc-nominal-body')).toHaveLength(3);expect(find(root,'equipment-reference-jcmc-grip')).toHaveLength(1);expect(find(root,'equipment-reference-jcmc-hinge')).toHaveLength(3);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,height:.851},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);}
});

it('three-tier stand true outer and individual basket source dimensions, distinct front and sloped side references',()=>{
 const f:Fixture={...bs2,id:'basketstand',name:'61-778-61-2',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-778-61-2',assetPresetId:'storeexpress-61-778-61-2-black-net-basket-three-tier',shapeKey:'basket-stand-three-tier-open',width:.32,depth:.345,height:.9,placementMode:'floor',phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:320,depth:345,height:900});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm.basketNominalMm).toEqual([290,330,200]);expect(m.manufacturerNominalDetailsMm.basketQuantity).toBe(3);expect(m.reference.modelReferenceMm.approximateBasketBottomFLMm).toEqual([90,350,610]);expect(m.reference.modelReferenceMm.wirePitchVerified).toBe(false);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^a0a66e89/);
 expect(find(root,'equipment-reference-basketstand-projection')).toHaveLength(1);expect(find(root,'equipment-reference-basketstand-basket-outline')).toHaveLength(3);expect(find(root,'equipment-reference-basketstand-side-basket')).toHaveLength(12);expect(find(root,'equipment-reference-basketstand-front-lip')).toHaveLength(3);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,height:.899},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);}
});

it('BK-W62K exact local open dimensions, manufacturer seat height source only and warning even edited',()=>{
 const f:Fixture={...bs2,id:'bkw',name:'BK-W62K',kind:'custom',manufacturer:'コンビウィズ',model:'BK-W62K',assetPresetId:'combiwith-bkw62k-open-reference',shapeKey:'baby-seat-wall-open-reference',width:.286,depth:.28,height:.676,placementMode:'wall',wallMountBaseElevation:.3005,phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:286,depth:280,height:676});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm.nominalClosedSourceMm).toEqual([286,98,676]);expect(m.manufacturerNominalDetailsMm.sourceInstalledSeatFLMm).toBe(450);expect(m.manufacturerNominalDetailsMm.actualSeatFLVerified).toBe(false);expect(m.reference.modelReferenceMm.approximateLocalSeatZMm).toEqual([144,171]);expect(m.manufacturerNominalDetailsMm.closedPoseModeled).toBe(false);expect(m.wallAnchoringRequired).toBe(true);expect(m.bkw62kReinforcementRequired).toBe(true);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^40c3da70/);
 expect(find(root,'equipment-reference-bkw62k-guard')).toHaveLength(12);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,depth:.279},{...f,placementMode:'floor' as const},{...f,fixtureTypeId:'unknown'}]){const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(metadata(c).wallAnchoringRequired).toBe(true);expect(metadata(c).bkw62kReinforcementRequired).toBe(true);expect(find(c,'equipment-reference-lines')).toHaveLength(0);}
});

it('MOD-2 nominal empty hopper and source receiver, full support required and no operation',()=>{
 const f:Fixture={...bs2,id:'mod2',name:'MOD-2',kind:'custom',manufacturer:'ラ・チンバリ',model:'MOD-2 (MAGNUM ON DEMAND)',assetPresetId:'cimbali-mod2-empty-hopper',shapeKey:'coffee-grinder-empty-hopper-static',width:.215,depth:.405,height:.625,placementMode:'surface',supportFixtureId:'host',x:1,y:1,rotation:0,phase:'new'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=doc([h,f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(10);expect(m.registeredDimensionsMm).toEqual({width:215,depth:405,height:625});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm.hopperDiameterMm).toBe(190);expect(m.manufacturerNominalDetailsMm.hopperHeightMm).toBe(200);expect(m.manufacturerNominalDetailsMm.receiverAboveTrayReferenceMm).toEqual([125,140]);expect(m.manufacturerNominalDetailsMm.selectedReceiverFLMm).toBe(175);expect(m.reference.modelReferenceMm.emptyHopper).toBe(true);expect(m.reference.modelReferenceMm.operationModeled).toBe(false);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^fbb424b1/);
 expect(find(root,'equipment-reference-mod2-hopper')).toHaveLength(9);expect(find(root,'equipment-reference-mod2-fork')).toHaveLength(3);expect(JSON.stringify(d)).toBe(before);
 for(const g of [[f],[h,{...f,height:.624}],[{...h,x:1,width:.2},f],[h,{...f,fixtureTypeId:'unknown'}],[h,{...h},f]]){
  const c=parseSvg(buildEquipmentDrawingSvg({...doc([h,f]),fixtures:g},f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);
 }
});

it('CL513 source nominal closed exterior and independent decorative louver/hinge cues only',()=>{
 const f:Fixture={...bs2,id:'cl513',name:'CL513-000X-MB',kind:'custom',manufacturer:'山崎産業',model:'CL513-000X-MB',assetPresetId:'yamazaki-cl513000xmb-closed',shapeKey:'cleaning-locker-single-door-closed',width:.455,depth:.4,height:1.79,placementMode:'floor',phase:'new'};
 const d=doc([f]),before=JSON.stringify(d),root=parseSvg(buildEquipmentDrawingSvg(d,f.id)),m=metadata(root);
 expect(m.scaleDenominator).toBe(20);expect(m.registeredDimensionsMm).toEqual({width:455,depth:400,height:1790});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm.jan).toBe('4903180604869');expect(m.manufacturerNominalDetailsMm.interiorModeled).toBe(false);expect(m.manufacturerNominalDetailsMm.openDoorModeled).toBe(false);expect(m.reference.modelReferenceMm.approximateStaticHingeCueCount).toBe(3);expect(m.reference.modelReferenceMm.approximateDecorativeLouverCueCount).toBe(12);expect(m.reference.modelReferenceMm.actualAirPassages).toBe(false);expect(m.topSupport).toBe(false);expect(m.reference.nearSha256).toMatch(/^ae9f095d/);
 expect(find(root,'equipment-reference-cl513-closed-door')).toHaveLength(1);expect(find(root,'equipment-reference-cl513-recessed-pull')).toHaveLength(1);expect(find(root,'equipment-reference-cl513-decorative-louver')).toHaveLength(12);expect(find(root,'equipment-reference-cl513-static-hinge')).toHaveLength(6);expect(JSON.stringify(d)).toBe(before);
 for(const control of [{...f,height:1.789},{...f,placementMode:'wall' as const},{...f,fixtureTypeId:'unknown'}]){const c=parseSvg(buildEquipmentDrawingSvg(doc([control]),f.id));expect(metadata(c).reference).toBeNull();expect(find(c,'equipment-reference-lines')).toHaveLength(0);}
});
