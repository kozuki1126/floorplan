import {expect,it} from 'vitest';
import type {Fixture,FloorplanDocument} from '../types';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {buildEquipmentDrawingDxf,equipmentDrawingDxfBlob,EQUIPMENT_DXF_PROFILE} from './fixtureDrawingDxf';
import {dxfBlob} from './exporters';

const bs2:Fixture={id:'bs2-図<&>',name:'二槽シンク',kind:'custom',manufacturer:'マルゼン',model:'BS2-126N',color:'#aaa',levelId:'level_ground',x:3.12,y:1.32,width:1.2,depth:.6,height:.8,rotation:37.125,placementMode:'floor',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard',locked:false};
const make=(fixtures:Fixture[]):FloorplanDocument=>makeDocument(createDefaultProject('retail'),[],fixtures.map(f=>({...f})),[]);
type Tag=[number,string];
function entities(src:string){
 const lines=src.trimEnd().split('\r\n'),tags:Tag[]=[];
 for(let i=0;i<lines.length;i+=2){expect(lines[i+1]).not.toBeUndefined();tags.push([Number(lines[i]),lines[i+1]!]);}
 const start=tags.findIndex(t=>t[0]===2&&t[1]==='ENTITIES')+1,end=tags.findIndex((t,i)=>i>start&&t[0]===0&&t[1]==='ENDSEC');
 const result:Tag[][]=[];
 for(const tag of tags.slice(start,end)){if(tag[0]===0)result.push([tag]);else result.at(-1)!.push(tag);}
 return result;
}
const v=(tags:Tag[],code:number)=>tags.find(t=>t[0]===code)?.[1];
const xdata=(tags:Tag[])=>tags.filter(t=>t[0]===1000).map(t=>t[1]);
const layer=(e:Tag[],name:string)=>v(e,8)===name;
const extent=(e:Tag[][])=>{const xs=e.flatMap(t=>[Number(v(t,10)),Number(v(t,11))]),ys=e.flatMap(t=>[Number(v(t,20)),Number(v(t,21))]);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};};
const decodeField=(e:Tag[],key:string)=>{const records=xdata(e),direct=records.find(s=>s.startsWith(key+'='));if(direct)return direct.slice(key.length+1);const parts=records.filter(s=>s.startsWith(key+' UTF8HEX ')).map(s=>s.split(' '));const hex=parts.sort((a,b)=>parseInt(a[2]!,10)-parseInt(b[2]!,10)).map(s=>s[3]).join('');return new TextDecoder().decode(new Uint8Array(hex.match(/../g)?.map(s=>parseInt(s,16))??[]));};
const shapes=(all:Tag[][],role:string,view?:string)=>all.filter(e=>xdata(e).includes('ROLE='+role)&&(!view||xdata(e).includes('VIEW='+view)));

it('exports physical 1:1 local W/D/H, exact R12 native lines and rounded bowl arcs, with lossless ASCII/XDATA scope',async()=>{
 const d=make([bs2]),before=JSON.stringify(d);d.project.id='テスト project';d.levels[0]!.id='一階\nID';d.fixtures[0]!.levelId=d.levels[0]!.id;const beforeActual=JSON.stringify(d);
 const src=buildEquipmentDrawingDxf(d,bs2.id),all=entities(src);
 expect(src).toContain('9\r\n$ACADVER\r\n1\r\nAC1009');expect(src).not.toContain('$INSUNITS');expect(src).toContain('1 UNIT = 1 MM');expect(src).toContain('APPID\r\n2\r\nFLOORPLAN_EQ');expect([...src].every(c=>c.charCodeAt(0)<=127)).toBe(true);expect(src).not.toContain('二槽');
 for(const [view,expected]of [['FRONT',{x:0,y:0,w:1200,h:800}],['TOP',{x:0,y:1160,w:1200,h:600}],['RIGHT',{x:1560,y:0,w:600,h:800}]] as const){
  const e=all.filter(t=>layer(t,'EQ_ENV_'+view));expect(e).toHaveLength(4);expect(extent(e)).toEqual(expected);
  for(const t of e){expect(xdata(t)).toContain('MODEL_UNIT=MM');expect(xdata(t)).toContain('MM_PER_UNIT=1');expect(xdata(t)).toContain('PROFILE='+EQUIPMENT_DXF_PROFILE);expect(decodeField(t,'FIXTURE_ID')).toBe(bs2.id);expect(decodeField(t,'PROJECT_ID')).toBe(d.project.id);expect(decodeField(t,'LEVEL_ID')).toBe(d.levels[0]!.id);}
 }
 const arcs=shapes(all,'equipment-reference-bowl','top').filter(e=>v(e,0)==='ARC');
 expect(arcs).toHaveLength(8);expect(arcs.map(e=>Number(v(e,40)))).toEqual(Array(8).fill(5));expect(arcs.every(e=>layer(e,'EQ_REF_TOP'))).toBe(true);
 expect(shapes(all,'dimension-label').map(e=>v(e,1))).toEqual(['W 1200','D 600','H 800']);
 expect(shapes(all,'dimension-label').map(e=>Number(v(e,50)))).toEqual([0,0,90]);
 for(const e of shapes(all,'dimension'))expect(Math.hypot(Number(v(e,10))-Number(v(e,11)),Number(v(e,20))-Number(v(e,21)))).toBeCloseTo(Number(decodeField(e,'VALUE_MM')),6);
 expect(JSON.stringify(d)).toBe(beforeActual);expect(before).not.toBe(beforeActual);
 expect(await equipmentDrawingDxfBlob(d,bs2.id).text()).toBe(src);
 const arch=await dxfBlob(d,{levelId:d.levels[0]!.id}).text();expect(arch).toContain('1_UNIT=1_METRE');expect(arch).not.toContain('FLOORPLAN_EQ');expect(arch).not.toContain(EQUIPMENT_DXF_PROFILE);
 const moved={...d,fixtures:[{...d.fixtures[0]!,x:999,y:-99,rotation:123}]};expect(buildEquipmentDrawingDxf(moved,bs2.id)).toBe(src);
});

it('only emits registered envelope for unknown, legacy, dimension mismatch or externally assigned references',()=>{
 const generic:Fixture={...bs2,assetPresetId:undefined,shapeKey:undefined,width:.712345678,depth:.431234567,height:.653456789};
 const d=make([generic]),all=entities(buildEquipmentDrawingDxf(d,generic.id)),front=all.filter(e=>layer(e,'EQ_ENV_FRONT'));expect(extent(front)).toEqual({x:0,y:0,w:712.345678,h:653.456789});expect(all.filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);
 const mismatched=make([{...bs2,width:1.25}]);expect(entities(buildEquipmentDrawingDxf(mismatched,bs2.id)).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);
 const assigned=make([{...bs2,fixtureTypeId:'assigned'}]);assigned.fixtureTypes=[{id:'assigned',name:'custom',width:1.2,depth:.6,height:.8,assetModelId:'arbitrary',frontClearance:0,sideClearance:0,utilities:[]}];expect(entities(buildEquipmentDrawingDxf(assigned,bs2.id)).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);
 for(const f of [{...bs2,height:undefined},{...bs2,width:0},{...bs2,depth:-1},{...bs2,height:NaN}]){const raw=make([]);raw.fixtures=[f];expect(()=>buildEquipmentDrawingDxf(raw,bs2.id)).toThrow();}
});

it('distinguishes MEG fixed occupied protrusions from official body in real CAD model space',()=>{
 const f:Fixture={...bs2,id:'meg',name:'MEG',kind:'custom',assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',width:.6,depth:.63,height:.4,placementMode:'surface'};
 const all=entities(buildEquipmentDrawingDxf(make([f]),f.id));expect(extent(all.filter(t=>layer(t,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:600,h:400});
 expect(extent(all.filter(t=>layer(t,'EQ_NOM_FRONT')))).toEqual({x:0,y:0,w:600,h:300});
 expect(extent(all.filter(t=>layer(t,'EQ_NOM_RIGHT')))).toEqual({x:819,y:0,w:600,h:300});
 const e=all.find(t=>layer(t,'EQ_ENV_FRONT'))!;expect(decodeField(e,'NOMINAL_D_MM')).toBe('600');expect(decodeField(e,'FIXED_ENV_D_MM')).toBe('630');expect(decodeField(e,'REGISTERED_D_MM')).toBe('630');expect(JSON.parse(decodeField(e,'NOMINAL_DETAIL_JSON')).plateEffectiveMm).toEqual({width:540,depth:460});
 expect(shapes(all,'dimension-label').map(e=>v(e,1))).toEqual(['W 600','D 630','H 400']);
 const mismatch=entities(buildEquipmentDrawingDxf(make([{...f,depth:.6,height:.3}]),f.id));expect(mismatch.filter(e=>v(e,8)?.startsWith('EQ_NOM_')||v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);
});

it('preserves Nocria, lateral and checkout local reference coordinates without operating or optional component geometry',()=>{
 const n:Fixture={...bs2,id:'nocria',name:'AS-X404R2W',kind:'aircon',assetPresetId:'fujitsu-as-x404r2',shapeKey:'aircon-wall-dual-side-pods',width:.798,depth:.396,height:.293,placementMode:'wall'};
 const c:Fixture={...bs2,id:'pos',name:'WebSpeezaSL-S',kind:'register',assetPresetId:'teraoka-webspeeza-sl-s',shapeKey:'pos-checkout-lane-tower',width:1.7,depth:.45,height:1.38,placementMode:'floor'};
 const l:Fixture={...bs2,id:'showcase',name:'61-830-39-2',kind:'shelf',assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed',width:.954,depth:.419,height:1.8,placementMode:'floor'};
 const d=make([n,c,l]),a=entities(buildEquipmentDrawingDxf(d,n.id)),b=entities(buildEquipmentDrawingDxf(d,c.id)),z=entities(buildEquipmentDrawingDxf(d,l.id));
 expect(extent(shapes(a,'equipment-reference-nocria-upper-grille','top'))).toMatchObject({w:590,h:241});
 expect(extent(shapes(b,'equipment-reference-checkout-tower','top'))).toMatchObject({w:480,h:170});
 expect(shapes(z,'equipment-reference-lateral-shelf','front')).toHaveLength(4);
 expect(shapes(a,'dimension-label').map(e=>v(e,1))).toEqual(['W 798','D 396','H 293']);
 expect(shapes(b,'dimension-label').map(e=>v(e,1))).toEqual(['W 1700','D 450','H 1380']);
 expect(shapes(z,'dimension-label').map(e=>v(e,1))).toEqual(['W 954','D 419','H 1800']);
});

it('uses adaptive ACI 7 for reference/nominal layers and larger native labels without R2000 lineweights or topology changes',()=>{
 const f:Fixture={...bs2,id:'meg-style',name:'MEG-066',kind:'custom',assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',width:.6,depth:.63,height:.4,placementMode:'surface'};
 const src=buildEquipmentDrawingDxf(make([f]),f.id),all=entities(src);
 for(const view of ['FRONT','TOP','RIGHT'])for(const kind of ['ENV','REF','NOM']){
  const layerName=`EQ_${kind}_${view}`,linetype=kind==='ENV'?'CONTINUOUS':`EQ_${kind}`;
  expect(src).toContain(`0\r\nLAYER\r\n2\r\n${layerName}\r\n70\r\n0\r\n62\r\n7\r\n6\r\n${linetype}`);
 }
 // 370 is the modern lineweight code, not an R12 layer attribute.
 expect(src.split('\r\n').filter((_,i)=>i%2===0)).not.toContain('370');expect(src).not.toContain('$LWDISPLAY');
 const base=Number(Math.min(630*.025,(600+630+189)/95).toFixed(6));
 expect(shapes(all,'dimension-label').map(e=>Number(v(e,40)))).toEqual(Array(3).fill(Number((base*1.25).toFixed(6))));
 expect(shapes(all,'view-label').map(e=>Number(v(e,40)))).toEqual(Array(3).fill(Number((base*1.12).toFixed(6))));
 expect(extent(all.filter(t=>layer(t,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:600,h:400});
 expect(extent(all.filter(t=>layer(t,'EQ_NOM_FRONT')))).toEqual({x:0,y:0,w:600,h:300});
 expect(all.filter(t=>v(t,8)?.startsWith('EQ_REF_'))).toHaveLength(72);
});

it('QT300 static CAD uses 359×280×419 model millimeters, legacy no details and authenticated reference SHA',()=>{
 const q:Fixture={...bs2,id:'qt',name:'QT-300',kind:'register',manufacturer:'東芝テック',model:'QT-300',assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer',width:.359,depth:.28,height:.419,placementMode:'surface'};
 const d=make([q,{...q,id:'legacy',assetPresetId:'toshibatec-qt300',shapeKey:'pos-compact'}]),before=JSON.stringify(d),all=entities(buildEquipmentDrawingDxf(d,q.id));
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:359,h:419});
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBeCloseTo(280,5);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_RIGHT'))).w).toBeCloseTo(280,5);
 expect(shapes(all,'equipment-reference-qt-printer','front')).toHaveLength(4);
 expect(shapes(all,'equipment-reference-qt-screen-side','right')).toHaveLength(4);
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);
 expect(JSON.stringify(d)).toBe(before);
});

it('RFT raw CAD uses model-mm D476 but distinct nominal D450 layers, no legacy upgrade',()=>{
 const f:Fixture={...bs2,id:'rft',name:'RFT-120MTCJ',kind:'freezer',manufacturer:'ホシザキ',model:'RFT-120MTCJ',assetPresetId:'hoshizaki-rft120mtcj-handle476',shapeKey:'cold-freezer-worktable-closed' as Fixture['shapeKey'],width:1.2,depth:.476,height:.8,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'hoshizaki-rft120mncj',depth:.45}]),before=JSON.stringify(d),all=entities(buildEquipmentDrawingDxf(d,f.id));
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1200,h:800});
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(476);expect(extent(all.filter(e=>layer(e,'EQ_NOM_TOP'))).h).toBe(450);expect(extent(all.filter(e=>layer(e,'EQ_NOM_RIGHT'))).w).toBe(450);
 expect(all.filter(e=>layer(e,'EQ_NOM_FRONT'))).toHaveLength(0);expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_NOM_'))).toHaveLength(0);
 expect(JSON.stringify(d)).toBe(before);
});

it('SAR model-mm CAD exact overall, inner tray W1090 D697, four glass and eight schematic caster-center strokes; old not upgraded',()=>{
 const f:Fixture={...bs2,id:'sar',name:'SAR-ES120FU',kind:'fridge',manufacturer:'パナソニック',model:'SAR-ES120FU',assetPresetId:'panasonic-sar-es120fu-open-glass',shapeKey:'showcase-island-open-glass' as Fixture['shapeKey'],width:1.17,depth:.87,height:.83,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'panasonic-sar-es120fu',shapeKey:'showcase-island'}]),before=JSON.stringify(d),all=entities(buildEquipmentDrawingDxf(d,f.id));
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1170,h:830});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(870);
 const tray=extent(shapes(all,'equipment-reference-sar-tray','top'));expect(tray.w).toBe(1090);expect(tray.h).toBe(697);
 expect(shapes(all,'equipment-reference-sar-glass','top')).toHaveLength(4);expect(shapes(all,'equipment-reference-sar-caster-center','top')).toHaveLength(8);
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('MGTX model-mm DXF explicitly nominal display and unknown actual front/occupancy, no false fixed envelope',()=>{
 const f:Fixture={...bs2,id:'mgtx',name:'MGTX-126F',kind:'stove',manufacturer:'マルゼン',model:'MGTX-126F',assetPresetId:'maruzen-mgtx126f-backguard1000',shapeKey:'gas-table-four-ring-backguard-nominal' as Fixture['shapeKey'],width:1.2,depth:.6,height:1,placementMode:'floor'};
 const d=make([f]),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1200,h:1000});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(600);
 expect(raw).toContain('ACTUAL_FRONT_PROJECTION_STATUS=UNVERIFIED');expect(raw).toContain('ACTUAL_OCCUPIED_ENVELOPE_STATUS=UNVERIFIED');expect(raw).toContain('REGISTERED NOMINAL DISPLAY');expect(raw).not.toContain('FIXED_ENV_D_MM');
 expect(shapes(all,'equipment-reference-mgtx-visual-ring','top')).toHaveLength(64);
});

it('QT30H CAD native model-mm fixed18° exterior, legacy no reference, exact envelope dimensions',()=>{
 const f:Fixture={...bs2,id:'qt30h',name:'QT-30H',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-Touch QT-30H 12.1型',assetPresetId:'toshibatec-qt30h-12-black-18deg',shapeKey:'pos-flat-12-fixed18' as Fixture['shapeKey'],width:.295,depth:.265,height:.142,placementMode:'surface'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'toshibatec-qt30h-12',shapeKey:'pos-flat'}]),before=JSON.stringify(d),all=entities(buildEquipmentDrawingDxf(d,f.id));
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:295,h:142});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBeCloseTo(265,5);
 expect(shapes(all,'equipment-reference-qt30h-inactive-screen','top')).toHaveLength(4);expect(shapes(all,'equipment-reference-qt30h-sloped-display','right')).toHaveLength(2);
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('BILLY true model-mm 800×280×2020 and mandatory wall anchoring warning for same-ID legacy, no anchor hardware',()=>{
 const f:Fixture={...bs2,id:'billy',name:'BILLY',kind:'shelf',manufacturer:'IKEA',model:'BILLY 005.220.47 / white',assetPresetId:'ikea-billy-80-202',shapeKey:'bookcase-six-bay-anchoring-reference' as Fixture['shapeKey'],width:.8,depth:.28,height:2.02,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',shapeKey:'shelf-open',model:'BILLY 80×28×202'}]),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:800,h:2020});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(280);
 expect(shapes(all,'equipment-reference-billy-fixed-shelf','front')).toHaveLength(4);expect(shapes(all,'equipment-reference-billy-adjustable-shelf','front')).toHaveLength(16);
 for(const src of [raw,buildEquipmentDrawingDxf(d,'legacy')]){expect(src).toContain('BILLY_WALL_ANCHORING=REQUIRED');expect(src).toContain('BILLY_ANCHORING_STATUS=UNVERIFIED');expect(src).toContain('WALL ANCHORING REQUIRED BY MAKER');}
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);
});

it('MEHX true model-mm closed D632, EQ_NOM body600, no open clearance or upper support',()=>{
 const f:Fixture={...bs2,id:'mehx',name:'MEHX-T126',kind:'custom',manufacturer:'マルゼン',model:'MEHX-T126',assetPresetId:'maruzen-mehx-t126-closed632',shapeKey:'hot-storage-glass-double-closed',width:1.2,depth:.632,height:.8,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid',depth:.6}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1200,h:800});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(632);
 expect(extent(all.filter(e=>layer(e,'EQ_NOM_TOP'))).h).toBe(600);expect(extent(all.filter(e=>layer(e,'EQ_NOM_RIGHT'))).w).toBe(600);
 expect(shapes(all,'equipment-reference-mehx-glass','front')).toHaveLength(8);expect(shapes(all,'equipment-reference-mehx-shelf','front')).toHaveLength(6);expect(raw).toContain('MEHX_TOP_SUPPORT=NONE');expect(raw).toContain('MEHX_CLOSED_HANDLE_MM=32');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('Daikin true closed model-mm D233, nominal installed/open figures only metadata/notes',()=>{
 const f:Fixture={...bs2,id:'daikin',name:'F40ZTEP-W',kind:'aircon',manufacturer:'ダイキン工業',model:'F40ZTEP-W',assetPresetId:'daikin-f40ztep-w-indoor-closed',shapeKey:'aircon-wall-closed-rounded',width:.77,depth:.233,height:.285,placementMode:'wall'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:770,h:285});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(233);expect(shapes(all,'equipment-reference-daikin-static-profile','right')).toHaveLength(11);
 expect(raw).toContain('DAIKIN_INSTALLED_REFERENCE_D_MM=235');expect(raw).toContain('DAIKIN_OPEN_REFERENCE_D_MM=414');expect(raw).toContain('DAIKIN_ACTUAL_FIXING_STATUS=UNVERIFIED');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('SS-U1 static machine DXF true H657.5 not integer-rounded, references gated',()=>{
 const f:Fixture={...bs2,id:'ssu1',name:'SS-U1',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ',assetPresetId:'toshibatec-ssu1-156-20deg',shapeKey:'pos-portrait-156-fixed20',width:.237,depth:.2,height:.6575,placementMode:'surface'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'toshibatec-willpos-one-ssu1',model:'WILLPOS-One SS-U1',shapeKey:'pos-compact',height:.658}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:237,h:657.5});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(200);expect(shapes(all,'equipment-reference-ssu1-fixed-screen-side','right')).toHaveLength(1);expect(raw).toContain('REGISTERED_H_MM=657.5');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('BSM1-126R native mm full950 vs nominal800, actual left bowl/right board reference and old variants',()=>{
 const f:Fixture={...bs2,id:'bsm',name:'BSM1-126R',kind:'sink',manufacturer:'マルゼン',model:'BSM1-126R',assetPresetId:'maruzen-bsm1-126r-bg950',shapeKey:'sink-drainboard-right-backguard',width:1.2,depth:.6,height:.95,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'maruzen-bsm1-126r',shapeKey:'sink-single',height:.8},{...f,id:'rn',model:'BSM1-126RN',assetPresetId:'maruzen-bsm1-126rn',shapeKey:'sink-single',height:.8}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1200,h:950});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(600);expect(extent(all.filter(e=>layer(e,'EQ_NOM_FRONT'))).h).toBe(800);
 expect(extent(shapes(all,'equipment-reference-bsm126r-bowl','top')).x).toBe(40);expect(extent(shapes(all,'equipment-reference-bsm126r-drainboard','top')).x).toBe(600);expect(raw).toContain('BSM126R_WORKTOP_H_MM=800');expect(raw).toContain('BSM126R_TOP_SUPPORT=NONE');
 for(const id of ['legacy','rn'])expect(entities(buildEquipmentDrawingDxf(d,id)).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('FRBC121EB true model mm closed and source12 stage not actual tray geometry',()=>{
 const f:Fixture={...bs2,id:'frbc',name:'FRBC121EB',kind:'freezer',manufacturer:'フジマック',model:'FRBC121EB',assetPresetId:'fujimak-frbc121eb-closed',shapeKey:'blast-chiller-handleless-split-closed',width:.84,depth:.88,height:1.95,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'fujimak-frbc121e',model:'FRBC121E',shapeKey:'fridge-vertical'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:840,h:1950});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(880);
 expect(extent(shapes(all,'equipment-reference-frbc-maintenance-door','front')).x).toBe(15);expect(extent(shapes(all,'equipment-reference-frbc-loading-door','front')).x).toBe(288);expect(raw).toContain('FRBC_STAGE_COUNT_SOURCE=12');expect(raw).toContain('FRBC_INTERNAL_TRAYS_MODELED=NO');expect(raw).toContain('FRBC_OPENING_MODELED=NO');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('FOS native model mm dimensions, base D410 and upper D360 distinct, levels illustrative only',()=>{
 const f:Fixture={...bs2,id:'fos',name:'FOS',kind:'shelf',manufacturer:'楽棚',model:'FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成',assetPresetId:'rakudana-fos-900-470-1500-single-2shelf',shapeKey:'gondola-single-two-shelves',width:.9,depth:.47,height:1.5,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'rakutana-fos-900-470-1500',manufacturer:'楽棚 / 店舗用什器',model:'FOS 片面H1500-W900',shapeKey:'shelf-gondola'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:900,h:1500});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(470);
 expect(extent(shapes(all,'equipment-reference-fos-base','top')).h).toBe(410);expect(extent(shapes(all,'equipment-reference-fos-upper-shelf','top')).h).toBe(360);expect(raw).toContain('FOS_SHELF_HEIGHTS=ILLUSTRATIVE');expect(raw).toContain('FOS_TOP_SUPPORT=NONE');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('VEDBO native model mm nominal shape, approximate rounded contour arcs and no included chairs',()=>{
 const f:Fixture={...bs2,id:'vedbo',name:'VEDBO',kind:'table4',manufacturer:'IKEA',model:'VEDBO 104.174.56 white',assetPresetId:'ikea-vedbo-10417456-white',shapeKey:'dining-table-rounded-splayed',width:1.6,depth:.95,height:.75,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'ikea-vedbo-table',model:'VEDBO 160×95×75',shapeKey:'table-light'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1600,h:750});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(950);
 expect(shapes(all,'equipment-reference-vedbo-rounded-top','top')).toHaveLength(8);expect(shapes(all,'equipment-reference-vedbo-splayed-leg','front')).toHaveLength(8);expect(raw).toContain('VEDBO_EXPLICIT_SEATS=0');expect(raw).toContain('VEDBO_TOP_SUPPORT=NONE');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('TRE triple sink model mm H1000 vs nominal850, depth280 official only, W/D approximate',()=>{
 const f:Fixture={...bs2,id:'tre',name:'TRE-3S-120',kind:'sink',manufacturer:'タニコー',model:'TRE-3S-120',assetPresetId:'tanico-tre3s120-bg1000',shapeKey:'sink-triple-backguard-open',width:1.2,depth:.6,height:1,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'tanico-tre-3s-120',shapeKey:'sink-multi',height:.85}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1200,h:1000});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(600);expect(extent(all.filter(e=>layer(e,'EQ_NOM_FRONT'))).h).toBe(850);
 expect(shapes(all,'equipment-reference-tre3s-bowl','top')).toHaveLength(12);expect(shapes(all,'equipment-reference-tre3s-drain-center','top')).toHaveLength(6);expect(raw).toContain('TRE3S_BOWL_DEPTH_MM=280');expect(raw).toContain('TRE3S_BOWL_PLAN=APPROXIMATE');expect(raw).toContain('TRE3S_TOP_SUPPORT=NONE');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('BW-126 native CAD actual full dimensions and nominal worktop, independently measured deck',()=>{
 const f:Fixture={...bs2,id:'bw',name:'BW-126',kind:'counter',manufacturer:'マルゼン',model:'BW-126',assetPresetId:'maruzen-bw126-bg950',shapeKey:'worktable-backguard-shelf-open',width:1.2,depth:.6,height:.95,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'maruzen-bw126',shapeKey:'worktable-open',height:.8}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1200,h:950});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(600);expect(extent(all.filter(e=>layer(e,'EQ_NOM_FRONT'))).h).toBe(800);
 expect(shapes(all,'equipment-reference-bw126-flat-deck','top')).toHaveLength(4);expect(extent(shapes(all,'equipment-reference-bw126-flat-deck','top')).h).toBe(530);expect(raw).toContain('BW126_NOMINAL_DECK_D_MM=540');expect(raw).toContain('BW126_MODEL_FLAT_D_MM=530');expect(raw).toContain('BW126_TOP_SUPPORT=UNVERIFIED');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('FT-90SNJ native CAD full D626 and nominal D600, open1143 not drawn',()=>{
 const f:Fixture={...bs2,id:'ft',name:'FT-90SNJ',kind:'freezer',manufacturer:'ホシザキ',model:'FT-90SNJ',assetPresetId:'hoshizaki-ft90snj-handle626',shapeKey:'coldtable-single-left-unit-closed',width:.9,depth:.626,height:.8,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'hoshizaki-table-freezer-900',shapeKey:'fridge-counter',model:'Jタイプ 900×600',depth:.6}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:900,h:800});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(626);expect(extent(all.filter(e=>layer(e,'EQ_NOM_TOP'))).h).toBe(600);
 expect(shapes(all,'equipment-reference-ft90-door','front')).toHaveLength(4);expect(extent(shapes(all,'equipment-reference-ft90-door','front')).w).toBe(570);expect(raw).toContain('FT90_OPEN_D_REFERENCE_MM=1143');expect(raw).toContain('FT90_OPEN_CLEARANCE=UNVERIFIED');expect(raw).toContain('FT90_TOP_SUPPORT=UNVERIFIED');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('METOD H80-5 exact 405 native outline with mandatory wall fixing and no modeled rail',()=>{
 const f:Fixture={...bs2,id:'h80',name:'METOD H80-5',kind:'shelf',manufacturer:'IKEA',model:'METOD H80-5 open storage combination',assetPresetId:'ikea-metod-h80-5-open-drawers',shapeKey:'cabinet-open-three-drawers',width:.8,depth:.405,height:2.08,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'ikea-kitchen-cabinet-h80',shapeKey:'shelf-open',model:'H80-5相当'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:800,h:2080});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(405);
 expect(shapes(all,'equipment-reference-h80-drawer-front','front')).toHaveLength(12);expect(shapes(all,'equipment-reference-h80-shelf','front')).toHaveLength(12);expect(raw).toContain('H80_WALL_ANCHORING=REQUIRED');expect(raw).toContain('H80_ANCHORING_STATUS=UNVERIFIED');expect(raw).toContain('H80_RAIL_INCLUSIVE_D_REFERENCE_MM=415');expect(raw).not.toContain('BILLY_WALL_ANCHORING');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('6H75LG standalone CAD 1240 native width, 1200 linked info only',()=>{
 const f:Fixture={...bs2,id:'6h',name:'6H75LG ZA75',kind:'shelf',manufacturer:'オカムラ',model:'6H75LG ZA75',assetPresetId:'okamura-6h75lg-za75-single1240',shapeKey:'rack-five-level-open-medium',width:1.24,depth:.45,height:2.1,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'okamura-6h-shelf',shapeKey:'shelf-open',width:.94}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1240,h:2100});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(450);
 expect(shapes(all,'equipment-reference-6h-post','top')).toHaveLength(16);expect(shapes(all,'equipment-reference-6h-shelf','front')).toHaveLength(20);expect(raw).toContain('OKAMURA6H_STANDALONE_W_MM=1240');expect(raw).toContain('OKAMURA6H_CATALOGUE_NOMINAL_W_MM=1200');expect(raw).toContain('OKAMURA6H_TOP_SUPPORT=UNVERIFIED');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('EPD0945C-M closed DXF exact envelope and source interior H272, no certified W/D',()=>{
 const f:Fixture={...bs2,id:'epd',name:'EPD0945C-M',kind:'shelf',manufacturer:'チヨダディステム',model:'EPD0945C-M',assetPresetId:'chiyoda-epd0945c-m-closed',shapeKey:'frameless-glass-counter-closed',width:.9,depth:.45,height:.9,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'chiyoda-esplendor-900-450',shapeKey:'shelf-glass',model:'エスプランドル W900 D450'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:900,h:900});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(450);
 expect(shapes(all,'equipment-reference-epd-rear-pane','top')).toHaveLength(2);expect(shapes(all,'equipment-reference-epd-stage','top')).toHaveLength(4);expect(raw).toContain('EPD_DISPLAY_INNER_H_MM=272');expect(raw).toContain('EPD_DISPLAY_INNER_W_D=UNVERIFIED');expect(raw).toContain('EPD_LIGHT_STATE=OFF_REFERENCE');expect(raw).toContain('EPD_TOP_SUPPORT=UNVERIFIED');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('BYFP56D room-facing underside layer and visible envelope only, hidden dimensions source remarks',()=>{
 const f:Fixture={...bs2,id:'byfp',name:'BYFP56D',kind:'aircon',manufacturer:'ダイキン工業',model:'BYFP56D フレッシュホワイト',assetPresetId:'daikin-byfp56d-visible8',shapeKey:'ceiling-cassette-compact-panel-visible',width:.62,depth:.62,height:.008,placementMode:'ceiling'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'daikin-cassette-multiflow',shapeKey:'aircon-cassette',manufacturer:'ダイキン',model:'大規模店舗用マルチフロー P40-P71相当',width:.71,depth:.78,height:.256}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:620,h:8});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(620);
 expect(shapes(all,'equipment-reference-byfp-outlet','top')).toHaveLength(16);expect(shapes(all,'equipment-reference-byfp-grille','top')).toHaveLength(8);expect(raw).toContain('BYFP_VISIBLE_LIP_MM=8');expect(raw).toContain('BYFP_ASSEMBLY_REF_MM=46');expect(raw).toContain('BYFP_CONCEALED_MODELED=NO');expect(raw).toContain('BYFP_TOP_SLOT=ROOM_FACING_UNDERSIDE');expect(raw).toContain('UNDERSIDE / ROOM FACING');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('ZAP A25706 true standalone CAD 925x515, nominal 900x450 and base110 source only',()=>{
 const f:Fixture={...bs2,id:'zap',name:'A25706',kind:'shelf',manufacturer:'ZAP',model:'A25706 片面メッシュ スタート',assetPresetId:'zap-a25706-single-mesh-925515',shapeKey:'gondola-single-mesh-base',width:.925,depth:.515,height:1.2,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'zap-gondola-900-450-1200',shapeKey:'shelf-gondola',manufacturer:'ZAP / 店舗什器カタログ',model:'W900 D450 H1200',width:.9,depth:.45}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:925,h:1200});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(515);
 expect(shapes(all,'equipment-reference-zap-grid','front')).toHaveLength(12);expect(shapes(all,'equipment-reference-zap-base','front')).toHaveLength(4);expect(raw).toContain('ZAP_A25706_STANDALONE_W_MM=925');expect(raw).toContain('ZAP_A25706_CATALOGUE_D_MM=450');expect(raw).toContain('ZAP_A25706_BASE_FL_MM=110');expect(raw).toContain('ZAP_A25706_UPPER_SHELVES=EXCLUDED');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('AGV-G390X exact native CAD depth474.5 and D460 nominal layer',()=>{
 const f:Fixture={...bs2,id:'agv',name:'AGV-G390X',kind:'fridge',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',assetPresetId:'sdrs-agvg390x-handle4745',shapeKey:'showcase-three-glass-mirror-closed',width:.423,depth:.4745,height:1.378,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:'sanden-agv90x',shapeKey:'showcase-glass',manufacturer:'サンデン',model:'AGV-90X-E',depth:.475}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:423,h:1378});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBeCloseTo(474.5,7);expect(extent(all.filter(e=>layer(e,'EQ_NOM_TOP'))).h).toBeCloseTo(460,7);
 expect(shapes(all,'equipment-reference-agv-shelf','front')).toHaveLength(4);expect(raw).toContain('AGV_BODY_D_MM=460');expect(raw).toContain('AGV_CLOSED_D_MM=474.5');expect(raw).toContain('AGV_HANDLE_PROJECTION_MM=14.5');expect(raw).toContain('AGV_INTERIOR_D_MM=418.5');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('SSC-05MSD CAD fixed reference envelope and nominal body separate, ungrounded no detail',()=>{
 const f:Fixture={...bs2,id:'ssc',name:'SSC-05MSD',kind:'custom',manufacturer:'マルゼン',model:'SSC-05MSD',assetPresetId:'maruzen-ssc05msd-fixed740625715',shapeKey:'combi-oven-static-glass-closed',width:.74,depth:.625,height:.715,x:1,y:1,rotation:0,placementMode:'surface',supportFixtureId:'host'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=make([h,f,{...f,id:'missing',supportFixtureId:'absent'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:740,h:715});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(625);expect(extent(all.filter(e=>layer(e,'EQ_NOM_TOP'))).h).toBe(560);
 expect(shapes(all,'equipment-reference-ssc-grid','front')).toHaveLength(2);expect(raw).toContain('SSC_FIXED_W_MM=740');expect(raw).toContain('SSC_BODY_D_MM=560');expect(raw).toContain('SSC_CURRENT_OCCUPIED_EXTENT=UNVERIFIED');expect(raw).toContain('REGISTERED DRAWING FIXED REFERENCE');
 expect(entities(buildEquipmentDrawingDxf(d,'missing')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('M26-DT/2CPT(TS) CAD fixed reference envelope and nominal body separate, ungrounded no detail',()=>{
 const f:Fixture={...bs2,id:'cimbali',name:'M26-DT/2CPT(TS)',kind:'custom',manufacturer:'ラ・チンバリ',model:'M26-DT/2CPT(TS)',assetPresetId:'cimbali-m26dt2cptts-handle600',shapeKey:'espresso-two-group-static',width:.604,depth:.6,height:.558,x:1,y:1,rotation:0,placementMode:'surface',supportFixtureId:'host'};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=make([h,f,{...f,id:'missing',supportFixtureId:'absent'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:604,h:558});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(600);expect(extent(all.filter(e=>layer(e,'EQ_NOM_TOP'))).h).toBe(547);
 const groupLines=shapes(all,'equipment-reference-cimbali-group','front');expect(groupLines).toHaveLength(8);expect(groupLines.every(e=>v(e,0)==='LINE')).toBe(true);expect(raw).toContain('CIMBALI_FIXED_W_MM=604');expect(raw).toContain('CIMBALI_NOMINAL_D_MM=547');expect(raw).toContain('CIMBALI_CURRENT_OCCUPIED_EXTENT=UNVERIFIED');expect(raw).toContain('REGISTERED DRAWING FIXED REFERENCE');
 expect(entities(buildEquipmentDrawingDxf(d,'missing')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('KALLAX eight open-bay rectangles produce 32 front LINE entities and no hidden/backing features',()=>{
 const f:Fixture={...bs2,id:'kallax',name:'KALLAX',kind:'shelf',manufacturer:'IKEA',model:'KALLAX 203.518.84',assetPresetId:'ikea-kallax-20351884-white-upright',shapeKey:'shelf-cube-eight-open-upright',width:.765,depth:.39,height:1.465,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:765,h:1465});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(390);
 const bay=shapes(all,'equipment-reference-kallax-open-bay','front');expect(bay).toHaveLength(32);expect(bay.every(e=>v(e,0)==='LINE')).toBe(true);expect(all.filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(32);expect(raw).toContain('KALLAX_WALL_ANCHORING=REQUIRED');expect(raw).toContain('KALLAX_ANCHORING_STATUS=UNVERIFIED');expect(raw).not.toContain('BILLY_WALL_ANCHORING');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('wire wagon exact CAD W/D/H with one low shelf and schematic rail/wire cues',()=>{
 const f:Fixture={...bs2,id:'wagon',name:'61-753-26-4',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-753-26-4',assetPresetId:'storeexpress-61-753-26-4-black-wire-maxdepth',shapeKey:'wire-wagon-single-lowest-reference',width:.6,depth:.45,height:.86,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:600,h:860});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(450);
 expect(shapes(all,'equipment-reference-wirewagon-single-shelf','front')).toHaveLength(1);expect(shapes(all,'equipment-reference-wirewagon-single-shelf','right')).toHaveLength(1);expect(shapes(all,'equipment-reference-wirewagon-schematic-wire','top')).toHaveLength(10);expect(raw).toContain('WIRE_WAGON_MESH_DRAWING=SCHEMATIC');expect(raw).toContain('WIRE_WAGON_SHELF_FL_STATUS=APPROXIMATE');expect(raw).toContain('WIRE_WAGON_ADJUSTMENT_STATUS=UNVERIFIED');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('JCMC exact closed CAD W/D/H and lower body native reference, open source only',()=>{
 const f:Fixture={...bs2,id:'jcmc',name:'JCMC-310',kind:'fridge',manufacturer:'JCM',model:'JCMC-310',assetPresetId:'jcm-jcmc310-closed',shapeKey:'chest-freezer-lid-closed',width:1.104,depth:.743,height:.852,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:'fridge-vertical',model:'generic'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:1104,h:852});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(743);
 expect(extent(all.filter(e=>layer(e,'EQ_NOM_FRONT')))).toEqual({x:2,y:75,w:1100,h:716});expect(extent(all.filter(e=>layer(e,'EQ_NOM_TOP'))).h).toBe(690);
 expect(shapes(all,'equipment-reference-jcmc-grip','front')).toHaveLength(4);expect(shapes(all,'equipment-reference-jcmc-grip','top')).toHaveLength(0);expect(raw).toContain('JCMC_BODY_D_MM=690');expect(raw).toContain('JCMC_SOURCE_OPEN_ANGLE_DEG=85');expect(raw).toContain('JCMC_INTERIOR_MODELED=NO');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('three-tier stand exact CAD W/D/H and three separate schematic open basket ranges',()=>{
 const f:Fixture={...bs2,id:'basketstand',name:'61-778-61-2',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-778-61-2',assetPresetId:'storeexpress-61-778-61-2-black-net-basket-three-tier',shapeKey:'basket-stand-three-tier-open',width:.32,depth:.345,height:.9,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:'shelf-open',model:'generic'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:320,h:900});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(345);
 expect(shapes(all,'equipment-reference-basketstand-basket-outline','front')).toHaveLength(12);expect(shapes(all,'equipment-reference-basketstand-side-basket','right')).toHaveLength(12);expect(shapes(all,'equipment-reference-basketstand-schematic-wire','top')).toHaveLength(7);expect(raw).toContain('BASKET_STAND_QUANTITY=3');expect(raw).toContain('BASKET_STAND_ELEVATIONS=APPROXIMATE');expect(raw).toContain('BASKET_STAND_MESH_DRAWING=SCHEMATIC');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('BK-W62K open CAD dimensions with source-only closed D98, seat450 and mandatory wall reinforcement unverified',()=>{
 const f:Fixture={...bs2,id:'bkw',name:'BK-W62K',kind:'custom',manufacturer:'コンビウィズ',model:'BK-W62K',assetPresetId:'combiwith-bkw62k-open-reference',shapeKey:'baby-seat-wall-open-reference',width:.286,depth:.28,height:.676,placementMode:'wall',wallMountBaseElevation:.3005};
 const d=make([f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:undefined,model:'generic'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:286,h:676});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(280);
 expect(shapes(all,'equipment-reference-bkw62k-guard','top')).toHaveLength(10);expect(raw).toContain('BKW62K_CLOSED_D_SOURCE_MM=98');expect(raw).toContain('BKW62K_SEAT_FL_SOURCE_MM=450');expect(raw).toContain('BKW62K_REINFORCEMENT=REQUIRED');expect(raw).toContain('BKW62K_ACTUAL_SEAT_FL=UNVERIFIED');expect(raw).not.toContain('BILLY_WALL_ANCHORING');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('MOD-2 precise source outer CAD and inert fork reference; ungrounded no detail',()=>{
 const f:Fixture={...bs2,id:'mod2',name:'MOD-2',kind:'custom',manufacturer:'ラ・チンバリ',model:'MOD-2 (MAGNUM ON DEMAND)',assetPresetId:'cimbali-mod2-empty-hopper',shapeKey:'coffee-grinder-empty-hopper-static',width:.215,depth:.405,height:.625,placementMode:'surface',supportFixtureId:'host',x:1,y:1,rotation:0};
 const h:Fixture={...f,id:'host',name:'Host',kind:'counter',shapeKey:'worktable-open',assetPresetId:undefined,placementMode:'floor',supportFixtureId:undefined,width:1.4,depth:1.2,height:.8005,x:.7,y:.7};
 const d=make([h,f,{...f,id:'missing',supportFixtureId:'absent'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:215,h:625});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(405);
 expect(shapes(all,'equipment-reference-mod2-fork','front')).toHaveLength(8);expect(shapes(all,'equipment-reference-mod2-fork','top')).toHaveLength(0);expect(raw).toContain('MOD2_RECEIVER_FL_REFERENCE_MM=175');expect(raw).toContain('MOD2_HOPPER_DIA_MM=190');expect(raw).toContain('MOD2_OPERATION_STATUS=UNVERIFIED');
 expect(entities(buildEquipmentDrawingDxf(d,'missing')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});

it('CL513 exact closed CAD and decorative opaque louver lines only',()=>{
 const f:Fixture={...bs2,id:'cl513',name:'CL513-000X-MB',kind:'custom',manufacturer:'山崎産業',model:'CL513-000X-MB',assetPresetId:'yamazaki-cl513000xmb-closed',shapeKey:'cleaning-locker-single-door-closed',width:.455,depth:.4,height:1.79,placementMode:'floor'};
 const d=make([f,{...f,id:'legacy',assetPresetId:undefined,shapeKey:undefined,model:'generic'}]),before=JSON.stringify(d),raw=buildEquipmentDrawingDxf(d,f.id),all=entities(raw);
 expect(extent(all.filter(e=>layer(e,'EQ_ENV_FRONT')))).toEqual({x:0,y:0,w:455,h:1790});expect(extent(all.filter(e=>layer(e,'EQ_ENV_TOP'))).h).toBe(400);
 expect(shapes(all,'equipment-reference-cl513-decorative-louver','front')).toHaveLength(12);expect(shapes(all,'equipment-reference-cl513-static-hinge','front')).toHaveLength(12);expect(shapes(all,'equipment-reference-cl513-static-hinge','right')).toHaveLength(12);expect(all.filter(e=>v(e,8)==='EQ_REF_TOP')).toHaveLength(0);expect(raw).toContain('CL513_LOUVERS_DECORATIVE=YES');expect(raw).toContain('CL513_AIRFLOW_VERIFIED=NO');expect(raw).toContain('CL513_INTERIOR_MODELED=NO');
 expect(entities(buildEquipmentDrawingDxf(d,'legacy')).filter(e=>v(e,8)?.startsWith('EQ_REF_'))).toHaveLength(0);expect(JSON.stringify(d)).toBe(before);
});
