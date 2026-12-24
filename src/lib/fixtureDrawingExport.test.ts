import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import type {Fixture} from '../types';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {equipmentDrawingFileLineage,equipmentDrawingSvgBlob,splitEquipmentDrawingForPdf,equipmentDrawingPdfBlob} from './fixtureDrawingExport';
import type {SvgNode} from './svgCanvasRenderer';
const fixture:Fixture={id:'sink-1',name:'BS2-126N',kind:'custom',levelId:'level_ground',x:1,y:1,width:1.2,depth:.6,height:.8,rotation:30,color:'#ddd',locked:false,manufacturer:'マルゼン',model:'BS2-126N',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard',placementMode:'floor'};
const doc=()=>makeDocument(createDefaultProject('retail'),[],[fixture,{...fixture,id:'sink-2'}],[]);
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];
describe('separate equipment export contract',()=>{
 it('extracts the exact SVG envelope and dimensional labels once, leaves Japanese text raster, retains rounded bowl reference',()=>{
  const d=doc(),svg=buildEquipmentDrawingSvg(d,fixture.id);const split=splitEquipmentDrawingForPdf(svg);
  expect(split.labels.map(v=>v.text)).toEqual(['W 1200','H 800','D 600']);expect(split.labels.filter(v=>v.vertical)).toHaveLength(1);
  expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[120,60],[120,80],[60,80]]);
  const bowls=split.shapes.filter(v=>v.rx>0);expect(bowls).toHaveLength(2);expect(bowls.every(v=>v.w===54.5&&v.h===46&&v.dash.join(' ')==='1.5 1')).toBe(true);
  expect(find(split.rasterRoot,'equipment-dimension-label')).toHaveLength(0);expect(find(split.rasterRoot,'equipment-registered-envelope')).toHaveLength(0);expect(find(split.rasterRoot,'equipment-view-title')).toHaveLength(3);
  expect(()=>splitEquipmentDrawingForPdf(svg.replace('data-role="equipment-registered-envelope"','transform="scale(2)" data-role="equipment-registered-envelope"'))).toThrow();
 });
 it('uses an independent deterministic fixture-scoped file ID and does not mutate the document',async()=>{
  const d=doc(),before=JSON.stringify(d);const a=await equipmentDrawingSvgBlob(d,'sink-1').text(),b=await equipmentDrawingSvgBlob(d,'sink-2').text();
  const ma=equipmentDrawingFileLineage(a),mb=equipmentDrawingFileLineage(b);expect(ma.drawingProfile).toBe('a3-equipment-orthographic-preview');expect(ma.fixtureId).toBe('sink-1');expect(ma.levelId).toBe('level_ground');expect(ma.fileId).toMatch(/^[A-F0-9]{32}$/);expect(ma.fileId).not.toEqual(mb.fileId);expect(ma.stableIdentity).not.toEqual(mb.stableIdentity);expect(equipmentDrawingFileLineage(a)).toEqual(ma);expect(JSON.stringify(d)).toBe(before);
  expect(()=>equipmentDrawingSvgBlob(d,'missing')).toThrow();await expect(equipmentDrawingPdfBlob({...d,fixtures:[{...fixture,height:undefined}]},fixture.id)).rejects.toThrow('登録W/D/H');
 });
});

it('keeps lateral reference line order and physical geometry native without touching the old BS2 contract',()=>{
 const lateral:Fixture={...fixture,id:'lateral',name:'61-830-39-2',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-830-39-2',assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed',width:.954,depth:.419,height:1.8};
 const d=makeDocument(createDefaultProject('retail'),[],[lateral,{...lateral,id:'old',shapeKey:'shelf-glass'},fixture],[]);
 const comparison=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,lateral.id));expect(comparison.labels.map(x=>x.text)).toEqual(['W 954','H 1800','D 419']);
 expect(comparison.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[47.7,20.95],[47.7,90],[20.95,90]]);
 expect(comparison.shapes.filter(x=>x.kind==='rect'&&x.w===23.1&&x.h===70.9)).toHaveLength(2);
 const old=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'old'));expect(old.shapes.filter(x=>x.dash.length&&x.strokeWidth===.25)).toHaveLength(1); // legend only
 expect(comparison.shapes.length-old.shapes.length).toBe(28); // all validated lateral paths
 expect(find(comparison.rasterRoot,'equipment-lateral-nominal-facts')).toHaveLength(1);
 const firstEnvelope=comparison.shapes.findIndex(x=>x.kind==='rect'&&x.strokeWidth===.45);expect(comparison.shapes.slice(3,firstEnvelope).every(x=>x.dash.length>0)).toBe(true);
 const bs2=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,fixture.id));expect(bs2.labels.map(x=>x.text)).toEqual(['W 1200','H 800','D 600']);expect(bs2.shapes.filter(x=>x.rx>0)).toHaveLength(2);
});

it('extracts the three distinct MEG nominal body extent paths and model references in source order, with fixed W/D/H native labels',()=>{
 const meg:Fixture={...fixture,id:'meg',name:'MEG-066',kind:'custom',manufacturer:'マルゼン',model:'MEG-066',assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',width:.6,depth:.63,height:.4,placementMode:'surface'};const d=makeDocument(createDefaultProject('retail'),[],[meg,{...meg,id:'body-only',depth:.6,height:.3},fixture],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,meg.id));expect(split.labels.map(v=>v.text)).toEqual(['W 600','H 400','D 630']);expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[60,63],[60,40],[63,40]]);
 const nominal=split.shapes.filter(s=>s.dash.join(' ')==='0.5 1');expect(nominal.map(v=>[v.w,v.h])).toEqual([[60,60],[60,30],[60,30]]);
 const outlines=split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45);for(const [i,b] of nominal.entries())expect(split.shapes.indexOf(b)).toBeLessThan(split.shapes.indexOf(outlines[i]!));
 const old=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'body-only'));expect(old.labels.map(v=>v.text)).toEqual(['W 600','H 300','D 600']);expect(old.shapes.some(s=>s.dash.join(' ')==='0.5 1')).toBe(false);expect(old.shapes.length).toBe(24);
 expect(find(split.rasterRoot,'equipment-meg-nominal-facts')).toHaveLength(1);
 const bs2=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,fixture.id));expect(bs2.shapes.length).toBe(34);expect(bs2.labels.map(v=>v.text)).toEqual(['W 1200','H 800','D 600']);
});

it('keeps exact Nocria static native paths and 798/293/396 dimension text distinct from installed depth',()=>{
 const unit:Fixture={...fixture,id:'nocria',name:'AS-X404R2W',kind:'aircon',manufacturer:'富士通ゼネラル',model:'AS-X404R2W',assetPresetId:'fujitsu-as-x404r2',shapeKey:'aircon-wall-dual-side-pods',width:.798,depth:.396,height:.293,placementMode:'wall'};
 const d=makeDocument(createDefaultProject('retail'),[],[unit,{...unit,id:'installed',depth:.401},{...unit,id:'old',shapeKey:'aircon-wall'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,unit.id));
 expect(split.labels.map(v=>v.text)).toEqual(['W 798','H 293','D 396']);expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[159.6,79.2],[159.6,58.6],[79.2,58.6]]);
 expect(split.shapes.length).toBe(65);expect(find(split.rasterRoot,'equipment-nocria-nominal-facts')).toHaveLength(1);
 for(const id of ['installed','old'])expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,id)).shapes).toHaveLength(24);
});

it('exports checkout static stand native W/D/H and no optional equipment lines',()=>{
 const f:Fixture={...fixture,id:'checkout',name:'WebSpeezaSL-S',kind:'register',manufacturer:'寺岡精工',model:'WebSpeezaSL-S',assetPresetId:'teraoka-webspeeza-sl-s',shapeKey:'pos-checkout-lane-tower' as Fixture['shapeKey'],width:1.7,depth:.45,height:1.38,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'teraoka-webspeeza-sl',shapeKey:'pos-self-checkout'}],[]);const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));
 expect(split.labels.map(v=>v.text)).toEqual(['W 1700','H 1380','D 450']);expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[85,22.5],[85,69],[22.5,69]]);
 expect(split.shapes.length).toBe(47);expect(find(split.rasterRoot,'equipment-checkout-nominal-facts')).toHaveLength(1);
 expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('QT300 native PDF paths preserve exact W/D/H and legacy envelope-only control',()=>{
 const f:Fixture={...fixture,id:'qt',name:'QT-300',kind:'register',manufacturer:'東芝テック',model:'QT-300',assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer',width:.359,depth:.28,height:.419,placementMode:'surface'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'toshibatec-qt300',shapeKey:'pos-compact'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));
 expect(split.labels.map(v=>v.text)).toEqual(['W 359','H 419','D 280']);expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[71.8,56],[71.8,83.8],[56,83.8]]);
 expect(split.shapes.length).toBe(52);expect(find(split.rasterRoot,'equipment-qt-nominal-facts')).toHaveLength(1);
 expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('RFT native PDF uses occupied D476 and separately dotted D450 body in top/right, not duplicate front outline',()=>{
 const f:Fixture={...fixture,id:'rft',name:'RFT-120MTCJ',kind:'freezer',manufacturer:'ホシザキ',model:'RFT-120MTCJ',assetPresetId:'hoshizaki-rft120mtcj-handle476',shapeKey:'cold-freezer-worktable-closed' as Fixture['shapeKey'],width:1.2,depth:.476,height:.8,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'hoshizaki-rft120mncj',depth:.45}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));
 expect(split.labels.map(v=>v.text)).toEqual(['W 1200','H 800','D 476']);expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[120,47.6],[120,80],[47.6,80]]);
 expect(split.shapes.filter(v=>v.dash.join(' ')==='0.5 1').map(v=>[v.w,v.h])).toEqual([[120,45],[45,80]]);
 expect(find(split.rasterRoot,'equipment-rft-nominal-facts')).toHaveLength(1);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('SAR native PDF keeps W1170 H830 D870 plus open-top glass/inner/caster references, old only envelope',()=>{
 const f:Fixture={...fixture,id:'sar',name:'SAR-ES120FU',kind:'fridge',manufacturer:'パナソニック',model:'SAR-ES120FU',assetPresetId:'panasonic-sar-es120fu-open-glass',shapeKey:'showcase-island-open-glass' as Fixture['shapeKey'],width:1.17,depth:.87,height:.83,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'panasonic-sar-es120fu',shapeKey:'showcase-island'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));
 expect(split.labels.map(v=>v.text)).toEqual(['W 1170','H 830','D 870']);expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[58.5,43.5],[58.5,41.5],[43.5,41.5]]);
 expect(split.shapes.length).toBe(49);expect(find(split.rasterRoot,'equipment-sar-nominal-facts')).toHaveLength(1);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('increases only authenticated reference stroke contrast while preserving nominal dotted lines, path geometry and generic legend',()=>{
 const meg:Fixture={...fixture,id:'contrast-meg',name:'MEG-066',kind:'custom',manufacturer:'マルゼン',model:'MEG-066',assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',width:.6,depth:.63,height:.4,placementMode:'surface'};
 const generic:Fixture={...fixture,id:'contrast-generic',assetPresetId:undefined,shapeKey:undefined};
 const d=makeDocument(createDefaultProject('retail'),[],[fixture,meg,generic],[]);
 const before=JSON.stringify(d);
 for(const f of [fixture,meg]){
  const svg=buildEquipmentDrawingSvg(d,f.id),split=splitEquipmentDrawingForPdf(svg);
  const old=splitEquipmentDrawingForPdf(svg.replaceAll('stroke="#36434e"','stroke="#64727b"'));
  expect(split.shapes.filter(s=>s.stroke?.join(',')==='54,67,78').length).toBeGreaterThan(1);
  expect(split.shapes.filter(s=>s.stroke?.join(',')==='54,67,78').every(s=>s.strokeWidth===.25&&s.dash.join(' ')==='1.5 1')).toBe(true);
  expect(split.shapes.map(s=>s.stroke?.join(',')==='54,67,78'?{...s,stroke:[100,114,123]}:s)).toEqual(old.shapes);
  expect(split.labels).toEqual(old.labels);
  expect(JSON.stringify(split.rasterRoot).replaceAll('#36434e','#64727b')).toBe(JSON.stringify(old.rasterRoot));
 }
 const nominal=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,meg.id)).shapes.filter(s=>s.dash.join(' ')==='0.5 1');
 expect(nominal).toHaveLength(3);expect(nominal.every(s=>s.stroke?.join(',')==='138,90,32'&&s.strokeWidth===.25)).toBe(true);
 const oldGeneric=buildEquipmentDrawingSvg(d,generic.id);expect(oldGeneric).not.toContain('#36434e');expect(oldGeneric).toContain('stroke="#64727b"');
 expect(JSON.stringify(d)).toBe(before);
});

it('MGTX A3 native dimensions are nominal display, decorative paths only and accepted reference color',()=>{
 const f:Fixture={...fixture,id:'mgtx',name:'MGTX-126F',kind:'stove',manufacturer:'マルゼン',model:'MGTX-126F',assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal' as Fixture['shapeKey'],width:1.2,depth:.6,height:1,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f],[]),split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));
 expect(split.labels.map(v=>v.text)).toEqual(['W 1200','H 1000','D 600']);expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[60,30],[60,50],[30,50]]);
 expect(split.shapes.length).toBe(99);expect(split.shapes.filter(s=>s.stroke?.join(',')==='54,67,78').length).toBe(76);
});

it('MGTX decorative ring chords carry cumulative dash phase with exact old geometry; phase rejected elsewhere',()=>{
 const f:Fixture={...fixture,id:'mgtx-phase',name:'MGTX-126F',kind:'stove',manufacturer:'マルゼン',model:'MGTX-126F',assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal' as Fixture['shapeKey'],width:1.2,depth:.6,height:1,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,fixture],[]),before=JSON.stringify(d),svg=buildEquipmentDrawingSvg(d,f.id),oldSvg=svg.replace(/ stroke-dashoffset="[^"]+"/g,'');
 const split=splitEquipmentDrawingForPdf(svg),old=splitEquipmentDrawingForPdf(oldSvg);
 const rings=split.shapes.filter(s=>s.dashPhase!==undefined);expect(rings).toHaveLength(64);expect(split.shapes.length).toBe(99);
 for(let i=0;i<64;i+=16){
  const group=rings.slice(i,i+16);let phase=0;
  for(const s of group){expect(s.dashPhase).toBeCloseTo(phase%2.5,5);expect(s.strokeWidth).toBe(.25);expect(s.dash).toEqual([1.5,1]);phase+=Math.hypot(s.w-s.x,s.h-s.y);}
 }
 expect(split.shapes.map(({dashPhase,...s})=>s)).toEqual(old.shapes);expect(split.labels).toEqual(old.labels);expect(JSON.stringify(d)).toBe(before);
 expect(()=>splitEquipmentDrawingForPdf(svg.replace('stroke-dashoffset="0"','stroke-dashoffset="2.5"'))).toThrow();
 expect(()=>splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,fixture.id).replace('data-role="equipment-reference-bowl"','data-role="equipment-reference-bowl" stroke-dashoffset="1"'))).toThrow();
 expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,fixture.id)).shapes.every(s=>s.dashPhase===undefined)).toBe(true);
});

it('QT30H native PDF uses 295/265/142 local 1:5 and independent screen/wedge reference only',()=>{
 const f:Fixture={...fixture,id:'qt30h',name:'QT-30H',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-Touch QT-30H 12.1型',assetPresetId:'toshibatec-qt30h-12-black-18deg',shapeKey:'pos-flat-12-fixed18' as Fixture['shapeKey'],width:.295,depth:.265,height:.142,placementMode:'surface'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'toshibatec-qt30h-12',shapeKey:'pos-flat'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 295','H 142','D 265']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[59,53],[59,28.4],[53,28.4]]);
 expect(split.shapes.length).toBe(38);expect(split.shapes.filter(x=>x.stroke?.join(',')==='54,67,78')).toHaveLength(15);expect(split.shapes.every(x=>x.dashPhase===undefined)).toBe(true);
 expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('BILLY native front shelves and exact dimensions, warning raster even old generic envelope only',()=>{
 const f:Fixture={...fixture,id:'billy',name:'BILLY',kind:'shelf',manufacturer:'IKEA',model:'BILLY 005.220.47 / white',assetPresetId:'ikea-billy-80-202',shapeKey:'bookcase-six-bay-anchoring-reference' as Fixture['shapeKey'],width:.8,depth:.28,height:2.02,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',shapeKey:'shelf-open',model:'BILLY 80×28×202'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 800','H 2020','D 280']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[40,14],[40,101],[14,101]]);
 expect(split.shapes.length).toBe(36);expect(find(split.rasterRoot,'equipment-billy-nominal-facts')).toHaveLength(1);
 const old=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy'));expect(old.shapes).toHaveLength(24);expect(find(old.rasterRoot,'equipment-billy-anchoring-warning')).toHaveLength(1);
});

it('MEHX native closed D632 and nominal D600 short dash; visible window/shelf references only',()=>{
 const f:Fixture={...fixture,id:'mehx',name:'MEHX-T126',kind:'custom',manufacturer:'マルゼン',model:'MEHX-T126',assetPresetId:'maruzen-mehx-t126-closed632',shapeKey:'hot-storage-glass-double-closed',width:1.2,depth:.632,height:.8,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid',depth:.6}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 1200','H 800','D 632']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[60,31.6],[60,40],[31.6,40]]);
 expect(split.shapes).toHaveLength(48);expect(split.shapes.filter(x=>x.dash.join(',')==='0.5,1')).toHaveLength(2);
 expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('Daikin native closed D233 dimensions, no opened or mounting plate geometry',()=>{
 const f:Fixture={...fixture,id:'daikin',name:'F40ZTEP-W',kind:'aircon',manufacturer:'ダイキン工業',model:'F40ZTEP-W',assetPresetId:'daikin-f40ztep-w-indoor-closed',shapeKey:'aircon-wall-closed-rounded',width:.77,depth:.233,height:.285,placementMode:'wall'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 770','H 285','D 233']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[154,46.6],[154,57],[46.6,57]]);
 expect(split.shapes).toHaveLength(39);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('SS-U1 sub-mm H657.5 kept as physical paper height65.75 and native label',()=>{
 const f:Fixture={...fixture,id:'ssu1',name:'SS-U1',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ',assetPresetId:'toshibatec-ssu1-156-20deg',shapeKey:'pos-portrait-156-fixed20',width:.237,depth:.2,height:.6575,placementMode:'surface'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'toshibatec-willpos-one-ssu1',model:'WILLPOS-One SS-U1',shapeKey:'pos-compact',height:.658}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 237','H 657.5','D 200']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[23.7,20],[23.7,65.75],[20,65.75]]);
 expect(split.shapes).toHaveLength(32);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('BSM1-126R physical full H950 vs worktop800, 43 native reference/envelope paths; old variants unchanged',()=>{
 const f:Fixture={...fixture,id:'bsm',name:'BSM1-126R',kind:'sink',manufacturer:'マルゼン',model:'BSM1-126R',assetPresetId:'maruzen-bsm1-126r-bg950',shapeKey:'sink-drainboard-right-backguard',width:1.2,depth:.6,height:.95,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'maruzen-bsm1-126r',shapeKey:'sink-single',height:.8},{...f,id:'rn',model:'BSM1-126RN',assetPresetId:'maruzen-bsm1-126rn',shapeKey:'sink-single',height:.8}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 1200','H 950','D 600']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[60,30],[60,47.5],[30,47.5]]);
 expect(split.shapes).toHaveLength(43);expect(split.shapes.filter(x=>x.dash.join(',')==='0.5,1')).toHaveLength(2);
 for(const id of ['legacy','rn'])expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,id)).shapes).toHaveLength(24);
});

it('FRBC121EB closed public dimensions and 37 native path exterior only, no hidden trays or opening',()=>{
 const f:Fixture={...fixture,id:'frbc',name:'FRBC121EB',kind:'freezer',manufacturer:'フジマック',model:'FRBC121EB',assetPresetId:'fujimak-frbc121eb-closed',shapeKey:'blast-chiller-handleless-split-closed',width:.84,depth:.88,height:1.95,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'fujimak-frbc121e',model:'FRBC121E',shapeKey:'fridge-vertical'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 840','H 1950','D 880']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[42,44],[42,97.5],[44,97.5]]);
 expect(split.shapes).toHaveLength(37);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('FOS native outer dimensions plus single-sided shelf projections, 42 paths; no old migration',()=>{
 const f:Fixture={...fixture,id:'fos',name:'FOS',kind:'shelf',manufacturer:'楽棚',model:'FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成',assetPresetId:'rakudana-fos-900-470-1500-single-2shelf',shapeKey:'gondola-single-two-shelves',width:.9,depth:.47,height:1.5,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'rakutana-fos-900-470-1500',manufacturer:'楽棚 / 店舗用什器',model:'FOS 片面H1500-W900',shapeKey:'shelf-gondola'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 900','H 1500','D 470']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[45,23.5],[45,75],[23.5,75]]);
 expect(split.shapes).toHaveLength(42);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('VEDBO native closed table-only outline, approximate radius as reference, true dimensions',()=>{
 const f:Fixture={...fixture,id:'vedbo',name:'VEDBO',kind:'table4',manufacturer:'IKEA',model:'VEDBO 104.174.56 white',assetPresetId:'ikea-vedbo-10417456-white',shapeKey:'dining-table-rounded-splayed',width:1.6,depth:.95,height:.75,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'ikea-vedbo-table',model:'VEDBO 160×95×75',shapeKey:'table-light'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 1600','H 750','D 950']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[80,47.5],[80,37.5],[47.5,37.5]]);
 expect(split.shapes).toHaveLength(45);expect(split.shapes.filter(x=>x.kind==='rect'&&x.rx===5.85)).toHaveLength(1);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('TRE-3S-120 full H1000 native 47 paths, nominal850 and reference bowls, old generic unchanged',()=>{
 const f:Fixture={...fixture,id:'tre',name:'TRE-3S-120',kind:'sink',manufacturer:'タニコー',model:'TRE-3S-120',assetPresetId:'tanico-tre3s120-bg1000',shapeKey:'sink-triple-backguard-open',width:1.2,depth:.6,height:1,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'tanico-tre-3s-120',shapeKey:'sink-multi',height:.85}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 1200','H 1000','D 600']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[60,30],[60,50],[30,50]]);
 expect(split.shapes).toHaveLength(47);expect(split.shapes.filter(x=>x.dash.join(',')==='0.5,1')).toHaveLength(2);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('BW-126 full H950 native 42 paths, H800 body and D530 modeled deck',()=>{
 const f:Fixture={...fixture,id:'bw',name:'BW-126',kind:'counter',manufacturer:'マルゼン',model:'BW-126',assetPresetId:'maruzen-bw126-bg950',shapeKey:'worktable-backguard-shelf-open',width:1.2,depth:.6,height:.95,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'maruzen-bw126',shapeKey:'worktable-open',height:.8}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 1200','H 950','D 600']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[60,30],[60,47.5],[30,47.5]]);
 expect(split.shapes).toHaveLength(42);expect(split.shapes.filter(x=>x.dash.join(',')==='0.5,1')).toHaveLength(2);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('FT-90SNJ full D626 native 42 paths, D600 body and right closed door',()=>{
 const f:Fixture={...fixture,id:'ft',name:'FT-90SNJ',kind:'freezer',manufacturer:'ホシザキ',model:'FT-90SNJ',assetPresetId:'hoshizaki-ft90snj-handle626',shapeKey:'coldtable-single-left-unit-closed',width:.9,depth:.626,height:.8,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'hoshizaki-table-freezer-900',shapeKey:'fridge-counter',model:'Jタイプ 900×600',depth:.6}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 900','H 800','D 626']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[45,31.3],[45,40],[31.3,40]]);
 expect(split.shapes).toHaveLength(42);expect(split.shapes.filter(x=>x.dash.join(',')==='0.5,1')).toHaveLength(2);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('METOD H80-5 39 native paths and exact 405 uninstalled depth, legacy no reference',()=>{
 const f:Fixture={...fixture,id:'h80',name:'METOD H80-5',kind:'shelf',manufacturer:'IKEA',model:'METOD H80-5 open storage combination',assetPresetId:'ikea-metod-h80-5-open-drawers',shapeKey:'cabinet-open-three-drawers',width:.8,depth:.405,height:2.08,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'ikea-kitchen-cabinet-h80',shapeKey:'shelf-open',model:'H80-5相当'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 800','H 2080','D 405']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[40,20.25],[40,104],[20.25,104]]);
 expect(split.shapes).toHaveLength(39);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('6H75LG standalone 1240 native 43 paths, old 940 envelope unchanged',()=>{
 const f:Fixture={...fixture,id:'6h',name:'6H75LG ZA75',kind:'shelf',manufacturer:'オカムラ',model:'6H75LG ZA75',assetPresetId:'okamura-6h75lg-za75-single1240',shapeKey:'rack-five-level-open-medium',width:1.24,depth:.45,height:2.1,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'okamura-6h-shelf',shapeKey:'shelf-open',width:.94}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 1240','H 2100','D 450']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[62,22.5],[62,105],[22.5,105]]);
 expect(split.shapes).toHaveLength(43);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('EPD0945C-M 48 native paths including closed pane reference, legacy no detailed mark',()=>{
 const f:Fixture={...fixture,id:'epd',name:'EPD0945C-M',kind:'shelf',manufacturer:'チヨダディステム',model:'EPD0945C-M',assetPresetId:'chiyoda-epd0945c-m-closed',shapeKey:'frameless-glass-counter-closed',width:.9,depth:.45,height:.9,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'chiyoda-esplendor-900-450',shapeKey:'shelf-glass',model:'エスプランドル W900 D450'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 900','H 900','D 450']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[90,45],[90,90],[45,90]]);
 expect(split.shapes).toHaveLength(48);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('BYFP56D visible-only 1:5 native37 paths and 8mm physical side thickness',()=>{
 const f:Fixture={...fixture,id:'byfp',name:'BYFP56D',kind:'aircon',manufacturer:'ダイキン工業',model:'BYFP56D フレッシュホワイト',assetPresetId:'daikin-byfp56d-visible8',shapeKey:'ceiling-cassette-compact-panel-visible',width:.62,depth:.62,height:.008,placementMode:'ceiling'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'daikin-cassette-multiflow',shapeKey:'aircon-cassette',manufacturer:'ダイキン',model:'大規模店舗用マルチフロー P40-P71相当',width:.71,depth:.78,height:.256}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 620','H 8','D 620']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[124,124],[124,1.6],[124,1.6]]);
 expect(split.shapes).toHaveLength(37);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('ZAP A25706 52 native paths with base and schematic grid, legacy envelope only',()=>{
 const f:Fixture={...fixture,id:'zap',name:'A25706',kind:'shelf',manufacturer:'ZAP',model:'A25706 片面メッシュ スタート',assetPresetId:'zap-a25706-single-mesh-925515',shapeKey:'gondola-single-mesh-base',width:.925,depth:.515,height:1.2,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'zap-gondola-900-450-1200',shapeKey:'shelf-gondola',manufacturer:'ZAP / 店舗什器カタログ',model:'W900 D450 H1200',width:.9,depth:.45}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 925','H 1200','D 515']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[46.25,25.75],[46.25,60],[25.75,60]]);
 expect(split.shapes).toHaveLength(52);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('AGV-G390X 48 native paths and decimal D474.5 in selectable dimensions',()=>{
 const f:Fixture={...fixture,id:'agv',name:'AGV-G390X',kind:'fridge',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',assetPresetId:'sdrs-agvg390x-handle4745',shapeKey:'showcase-three-glass-mirror-closed',width:.423,depth:.4745,height:1.378,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'sanden-agv90x',shapeKey:'showcase-glass',manufacturer:'サンデン',model:'AGV-90X-E',depth:.475}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 423','H 1378','D 474.5']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[21.15,23.725],[21.15,68.9],[23.725,68.9]]);
 expect(split.shapes).toHaveLength(48);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('SSC-05MSD grounded fixed-component reference A3 native48, no support means24',()=>{
 const f:Fixture={...fixture,id:'ssc',name:'SSC-05MSD',kind:'custom',manufacturer:'マルゼン',model:'SSC-05MSD',assetPresetId:'maruzen-ssc05msd-fixed740625715',shapeKey:'combi-oven-static-glass-closed',width:.74,depth:.625,height:.715,x:1,y:1,rotation:0,placementMode:'surface',supportFixtureId:'host'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=makeDocument(createDefaultProject('retail'),[],[h,f,{...f,id:'missing',supportFixtureId:'absent'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 740','H 715','D 625']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[74,62.5],[74,71.5],[62.5,71.5]]);
 expect(split.shapes).toHaveLength(48);expect(split.shapes.filter(x=>x.dash.join(',')==='0.5,1')).toHaveLength(3);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'missing')).shapes).toHaveLength(24);
});

it('M26-DT/2CPT(TS) grounded fixed-component reference A3 native51, no support means24',()=>{
 const f:Fixture={...fixture,id:'cimbali',name:'M26-DT/2CPT(TS)',kind:'custom',manufacturer:'ラ・チンバリ',model:'M26-DT/2CPT(TS)',assetPresetId:'cimbali-m26dt2cptts-handle600',shapeKey:'espresso-two-group-static',width:.604,depth:.6,height:.558,x:1,y:1,rotation:0,placementMode:'surface',supportFixtureId:'host'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=makeDocument(createDefaultProject('retail'),[],[h,f,{...f,id:'missing',supportFixtureId:'absent'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 604','H 558','D 600']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[60.4,60],[60.4,55.8],[60,55.8]]);
 expect(split.shapes).toHaveLength(51);expect(split.shapes.filter(x=>x.dash.join(',')==='0.5,1')).toHaveLength(2);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'missing')).shapes).toHaveLength(24);
});

it('KALLAX 32 native paths with true 765/390/1465 registered dimensions, generic no detail',()=>{
 const f:Fixture={...fixture,id:'kallax',name:'KALLAX',kind:'shelf',manufacturer:'IKEA',model:'KALLAX 203.518.84',assetPresetId:'ikea-kallax-20351884-white-upright',shapeKey:'shelf-cube-eight-open-upright',width:.765,depth:.39,height:1.465,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 765','H 1465','D 390']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[38.25,19.5],[38.25,73.25],[19.5,73.25]]);
 expect(split.shapes).toHaveLength(32);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('wire wagon 59 native schematic paths and physical outline, generic no details',()=>{
 const f:Fixture={...fixture,id:'wagon',name:'61-753-26-4',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-753-26-4',assetPresetId:'storeexpress-61-753-26-4-black-wire-maxdepth',shapeKey:'wire-wagon-single-lowest-reference',width:.6,depth:.45,height:.86,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 600','H 860','D 450']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[60,45],[60,86],[45,86]]);expect(split.shapes).toHaveLength(59);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('JCMC closed exterior 45 native paths plus exact registered outline, generic no detail',()=>{
 const f:Fixture={...fixture,id:'jcmc',name:'JCMC-310',kind:'fridge',manufacturer:'JCM',model:'JCMC-310',assetPresetId:'jcm-jcmc310-closed',shapeKey:'chest-freezer-lid-closed',width:1.104,depth:.743,height:.852,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:'fridge-vertical',model:'generic'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 1104','H 852','D 743']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[55.2,37.15],[55.2,42.6],[37.15,42.6]]);expect(split.shapes).toHaveLength(45);expect(split.shapes.filter(x=>x.dash.join(',')==='0.5,1')).toHaveLength(3);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('three-tier stand 83 native schematic paths and exact outer dimensions, generic only outline',()=>{
 const f:Fixture={...fixture,id:'basketstand',name:'61-778-61-2',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-778-61-2',assetPresetId:'storeexpress-61-778-61-2-black-net-basket-three-tier',shapeKey:'basket-stand-three-tier-open',width:.32,depth:.345,height:.9,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 320','H 900','D 345']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[32,34.5],[32,90],[34.5,90]]);expect(split.shapes).toHaveLength(83);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('BK-W62K 50 native open local reference paths, no closed geometry',()=>{
 const f:Fixture={...fixture,id:'bkw',name:'BK-W62K',kind:'custom',manufacturer:'コンビウィズ',model:'BK-W62K',assetPresetId:'combiwith-bkw62k-open-reference',shapeKey:'baby-seat-wall-open-reference',width:.286,depth:.28,height:.676,placementMode:'wall',wallMountBaseElevation:.3005};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:undefined,model:'generic'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 286','H 676','D 280']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[28.6,28],[28.6,67.6],[28,67.6]]);expect(split.shapes).toHaveLength(50);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});

it('MOD-2 51 native static reference paths and true W/D/H, no support means24',()=>{
 const f:Fixture={...fixture,id:'mod2',name:'MOD-2',kind:'custom',manufacturer:'ラ・チンバリ',model:'MOD-2 (MAGNUM ON DEMAND)',assetPresetId:'cimbali-mod2-empty-hopper',shapeKey:'coffee-grinder-empty-hopper-static',width:.215,depth:.405,height:.625,placementMode:'surface',supportFixtureId:'host',x:1,y:1,rotation:0};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=makeDocument(createDefaultProject('retail'),[],[h,f,{...f,id:'missing',supportFixtureId:'absent'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 215','H 625','D 405']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[21.5,40.5],[21.5,62.5],[40.5,62.5]]);expect(split.shapes).toHaveLength(51);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'missing')).shapes).toHaveLength(24);
});

it('CL513 45 native static exterior reference paths and true W/D/H; generic only outline',()=>{
 const f:Fixture={...fixture,id:'cl513',name:'CL513-000X-MB',kind:'custom',manufacturer:'山崎産業',model:'CL513-000X-MB',assetPresetId:'yamazaki-cl513000xmb-closed',shapeKey:'cleaning-locker-single-door-closed',width:.455,depth:.4,height:1.79,placementMode:'floor'};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:undefined,model:'generic'}],[]);
 const split=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,f.id));expect(split.labels.map(v=>v.text)).toEqual(['W 455','H 1790','D 400']);expect(split.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[22.75,20],[22.75,89.5],[20,89.5]]);expect(split.shapes).toHaveLength(45);expect(splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'legacy')).shapes).toHaveLength(24);
});
