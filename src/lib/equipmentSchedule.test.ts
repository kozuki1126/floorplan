import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {Fixture} from '../types';
import {makeDocument} from './storage';
import {equipmentNativeCellText,equipmentScheduleEntries,paginateEquipmentSchedule,paginateEquipmentTable} from './equipmentSchedule';
import {pdfArtifactLineage} from './exporters';

describe('complete building equipment schedule',()=>{
  it('keeps every floor, generic and demolition fixture, mounting/support identities and unknown height',()=>{
    const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
    const level=doc.levels[0]!;
    doc.levels.push({...level,id:'second',name:'2階',elevation:3});
    const base:Fixture={id:'base',name:'支持台',kind:'counter',levelId:level.id,x:1.0499999999999998,y:1,width:1,depth:.6,height:.8,rotation:0,color:'#999999',locked:false};
    doc.fixtures=[base,{...base,id:'pos',name:'POS',kind:'register',width:.25,depth:.2,placementMode:'surface',supportFixtureId:'base'},
      {...base,id:'chair',name:'汎用椅子',kind:'chair',levelId:'second',width:.48,depth:.52,height:undefined,phase:'demolish'},
      {...base,id:'wall',name:'壁付空調',kind:'aircon',placementMode:'wall',hostWallId:'missing',hostWallSide:1}];
    const entries=equipmentScheduleEntries(doc);
    expect(entries.map(e=>e.fixtureId)).toEqual(['base','pos','chair','wall']);
    expect(entries[0]!.lines.join(' ')).toContain('X1.05m');
    expect(entries[0]!.lines.join(' ')).not.toContain('999999');
    expect(entries[1]!.lines.join(' ')).toContain('載置: 支持台 [base]');
    expect(entries[2]!.lines.join(' ')).toContain('2階 | 撤去');
    expect(entries[2]!.lines.join(' ')).toContain('H未設定');
    expect(entries[3]!.lines.join(' ')).toContain('壁付: 要確認 [missing]');
    expect(entries[3]!.lines.join(' ')).not.toContain('FL+');
    expect(entries.map(e=>e.mountNeedsReview)).toEqual([false,false,false,true]);
    const detached={...doc.fixtures[1]!,id:'detached',name:'要確認との文字を含む名称',supportFixtureId:undefined};
    doc.fixtures.push(detached,{...base,id:'floor-note',name:'要確認との文字を含む床置き名称'});
    const review=equipmentScheduleEntries(doc);
    expect(review.find(e=>e.fixtureId==='detached')?.mountNeedsReview).toBe(true);
    expect(review.find(e=>e.fixtureId==='floor-note')?.mountNeedsReview).toBe(false);
    const lineage=pdfArtifactLineage(doc,'a4-building-equipment-schedule');
    expect(lineage.levelId).toBe('building');
    expect(lineage.fileId).not.toBe(pdfArtifactLineage(doc,'a4-building-report').fileId);
  });
  it('paginates all lines, including one overlong imported identifier, without clipping or dropping rows',()=>{
    const entries=Array.from({length:40},(_,i)=>({fixtureId:`id${i}`,lines:[`fixture ${i}`,`quantity ${i}`,i===13?'長い名称'.repeat(100):`W100 D200 H300`]}));
    const measure=(s:string)=>Array.from(s).length;
    const pages=paginateEquipmentSchedule(entries,measure,20,7);
    expect(pages.length).toBeGreaterThan(5);
    expect(pages.every(p=>p.length<=7)).toBe(true);
    const lines=pages.flat();
    expect(lines.every(l=>measure(l.text)<=20)).toBe(true);
    expect([...new Set(lines.map(l=>l.fixtureId))]).toEqual(entries.map(e=>e.fixtureId));
    for(const entry of entries)expect(lines.filter(l=>l.fixtureId===entry.fixtureId).map(l=>l.text).join('')).toBe(entry.lines.join(''));
    expect(paginateEquipmentSchedule([],measure)).toEqual([[]]);
  });
  it('packs nineteen complete equipment cards in two column pages without losing long fields',()=>{
    const entries=Array.from({length:19},(_,i)=>({fixtureId:`qa-${i}`,lines:[`${i+1}. 機器`, `什器ID qa-${i}`,`メーカー M 型番 ${i}`,`W500 D400 H900 mm`,`X${i}m Y2m ／ 回転0°`,`壁付: 壁 ${i} / FL+2000mm（参考）`]}));
    const measure=(s:string)=>Array.from(s).length*12;
    const pages=paginateEquipmentTable(entries,measure,1120,40,32);
    expect(pages).toHaveLength(2);
    expect(pages.every(p=>p.length<=40)).toBe(true);
    const rows=pages.flat();
    expect([...new Set(rows.map(r=>r.fixtureId))]).toEqual(entries.map(e=>e.fixtureId));
    for(const entry of entries){
      const cells=rows.filter(r=>r.fixtureId===entry.fixtureId).flatMap(r=>r.cells);
      entry.lines.forEach((value,i)=>expect(cells.filter(c=>c.sourceIndex===i).map(c=>c.text).join('')).toBe(value));
      expect(cells.some(c=>c.column==='left')).toBe(true);
      expect(cells.some(c=>c.column==='right')).toBe(true);
    }
    const long=[{...entries[0]!,lines:entries[0]!.lines.map((v,i)=>i===5?'非常に長い壁ID'.repeat(300):v)}];
    const continued=paginateEquipmentTable(long,measure,1120,40,32);
    expect(continued.length).toBeGreaterThan(1);
    const cells=continued.flat().flatMap(row=>row.cells);
    expect(cells.filter(c=>c.sourceIndex===5).map(c=>c.text).join('')).toBe(long[0]!.lines[5]);
    expect(cells.every(c=>measure(c.text)<=(c.column==='full'?1120:544))).toBe(true);
    expect(paginateEquipmentTable([],measure)).toEqual([[]]);
    const t=paginateEquipmentTable([{fixtureId:'x',lines:['title','ID long-id','model','dims','pose','壁付: '+'壁'.repeat(32)+' FL+2485mm']}],measure,1120,40,32).flat().flatMap(r=>r.cells);
    expect(t.some(c=>c.text.includes('FL+2485mm'))).toBe(true);
  });
});


it('selects only whole registered dimension and authored pose cells, including unknown height and signed decimal coordinates',()=>{
  const entry={fixtureId:'qa',lines:['title','id','maker','登録寸法 W799 × D385 × H未設定 mm','座標 X-1.05m Y2.345m / 回転 90.25°','mount']};
  const page=paginateEquipmentTable([entry],s=>s.length,1120,42,32)[0]!;
  const cells=page.flatMap(r=>r.cells);
  expect(cells.map(c=>equipmentNativeCellText(entry,c)).filter(Boolean)).toEqual([entry.lines[3],entry.lines[4]]);
  const sizes=cells.find(c=>c.sourceIndex===3)!;
  expect(equipmentNativeCellText(entry,{...sizes,text:'登録寸法 W799'})).toBeNull();
  expect(equipmentNativeCellText(entry,{...sizes,column:'right'})).toBeNull();
  expect(equipmentNativeCellText(entry,{...sizes,bold:true})).toBeNull();
  const arbitrary='登録寸法 W799 × D385 × H測定外 mm';
  expect(equipmentNativeCellText({...entry,lines:[...entry.lines.slice(0,3),arbitrary,...entry.lines.slice(4)]},{...sizes,text:arbitrary})).toBeNull();
  expect(equipmentNativeCellText(undefined,sizes)).toBeNull();
});


it('allows whole bounded ASCII fixture and level identifiers as native text but never mismatched, Unicode or split IDs',()=>{
  const id='fix_Example-123.v2',line=`什器ID: ${id} / 階ID: level_ground`;
  const entry={fixtureId:id,lines:['title',line,'maker','dims','position','mount']};
  const cell=paginateEquipmentTable([entry],s=>s.length,1120,42,32)[0]!.flatMap(r=>r.cells).find(c=>c.sourceIndex===1)!;
  expect(equipmentNativeCellText(entry,cell)).toBe(line);
  expect(equipmentNativeCellText({...entry,fixtureId:'different'},cell)).toBeNull();
  expect(equipmentNativeCellText(entry,{...cell,column:'left'})).toBeNull();
  expect(equipmentNativeCellText(entry,{...cell,text:'什器ID: fix_Example'})).toBeNull();
  for(const invalid of ['什器ID: 日本語 / 階ID: level_ground',`什器ID: ${id} / 階ID: 2階`,`什器ID: ${id} / 階ID: ${'a'.repeat(129)}`]){
    expect(equipmentNativeCellText({...entry,lines:['title',invalid,...entry.lines.slice(2)]},{...cell,text:invalid})).toBeNull();
  }
});


it('selects complete exact catalog maker and ASCII model cells without claiming model verification or guessing Unicode names',()=>{
  const row='メーカー: ホシザキ / 型番: HR-75BT3';
  const entry={fixtureId:'qa',lines:['title','ID',row,'dims','pose','mount']};
  const cell=paginateEquipmentTable([entry],s=>s.length,1120,42,32)[0]!.flatMap(r=>r.cells).find(c=>c.sourceIndex===2)!;
  expect(equipmentNativeCellText(entry,cell)).toBe(row);
  const valid=['メーカー: IKEA / 型番: SANDSBERG 094.203.94','メーカー: タニコー / 型番: TRE-WT-180NB','メーカー: Panasonic / 型番: AB-12 (G3)'];
  for(const value of valid)expect(equipmentNativeCellText({...entry,lines:['title','ID',value,...entry.lines.slice(3)]},{...cell,text:value})).toBe(value);
  const invalid=['メーカー: 未知メーカー / 型番: A1','メーカー: 寺岡精工 / 型番: Web3800P (G3) 10.4型客表','メーカー: 未設定 / 型番: 未設定','メーカー: IKEA / 型番: '+ 'A'.repeat(81),'メーカー: Panasonic / テンポス比較掲載 / 型番: A1'];
  for(const value of invalid)expect(equipmentNativeCellText({...entry,lines:['title','ID',value,...entry.lines.slice(3)]},{...cell,text:value})).toBeNull();
  expect(equipmentNativeCellText(entry,{...cell,text:'メーカー: ホシザキ / 型'})).toBeNull();
  expect(equipmentNativeCellText(entry,{...cell,column:'left'})).toBeNull();
});


it('reviews only the exact Mitsubishi ceiling panel when full-cover host geometry fails and restores reference FL with the previous ceiling',()=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
  const level=doc.levels[0]!;
  const panel:Fixture={id:'panel',name:'PLP-P160EWF',kind:'aircon',levelId:level.id,x:1,y:1,width:.95,depth:.95,height:.04,rotation:30,color:'#fff',locked:false,placementMode:'ceiling',assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel'};
  const generic:Fixture={...panel,id:'generic',name:'一般天井機器',assetPresetId:undefined};
  const floor:Fixture={...generic,id:'floor',placementMode:'floor'};
  const ceiling={id:'qa-ceiling',name:'天井',levelId:level.id,x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false};
  doc.fixtures=[panel,generic,floor];doc.ceilings=[ceiling];
  const valid=equipmentScheduleEntries(doc);
  expect(valid.map(e=>e.mountNeedsReview)).toEqual([false,false,false]);
  expect(valid[0]!.lines[5]).toBe('天井設置 / FL+2360mm（参考下端）');
  expect(valid[1]!.lines[5]).toBe('天井設置');
  const before=JSON.stringify(doc);
  const invalid=equipmentScheduleEntries({...doc,ceilings:[{...ceiling,width:1.5}]});
  expect(invalid[0]!.mountNeedsReview).toBe(true);
  expect(invalid[0]!.lines[5]).toBe('天井設置: 要確認 / FL下端要確認');
  expect(invalid[0]!.lines[5]).not.toContain('FL+');
  expect(invalid[0]!.lines.slice(0,5)).toEqual(valid[0]!.lines.slice(0,5));
  expect(invalid.slice(1)).toEqual(valid.slice(1));
  for(const ceilings of [[],[{...ceiling,levelId:'other'}],[ceiling,{...ceiling,id:'conflict',elevation:2.5}]])expect(equipmentScheduleEntries({...doc,ceilings})[0]!.mountNeedsReview).toBe(true);
  expect(equipmentScheduleEntries(JSON.parse(before))).toEqual(valid);
  expect(JSON.stringify(doc)).toBe(before);
});

it('uses exact XFX ceiling lower face minus50mm, fails closed for duplicate/partial/identity/wrong-mode, old panel minus40mm unchanged',()=>{
 const doc=makeDocument(createDefaultProject('retail'),[],[],[]),level=doc.levels[0]!;
 const light:Fixture={id:'light',name:'XFX450DEN LE9',kind:'custom',manufacturer:'パナソニック エレクトリックワークス',model:'XFX450DEN LE9',levelId:level.id,x:1,y:1,width:1.25,depth:.23,height:.05,rotation:30,color:'#fff',locked:false,placementMode:'ceiling',assetPresetId:'panasonic-xfx450denle9',shapeKey:'linear-led-base-light-surface' as Fixture['shapeKey']};
 const panel:Fixture={...light,id:'panel',name:'PLP-P160EWF',kind:'aircon',x:4,width:.95,depth:.95,height:.04,assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel',shapeKey:'aircon-cassette-panel'};
 const host={id:'light-host',name:'天井',levelId:level.id,x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false},other={...host,id:'panel-host',x:3};
 doc.fixtures=[light,panel];doc.ceilings=[host,other];const before=JSON.stringify(doc),a=equipmentScheduleEntries(doc);
 expect(a[0]!.lines[5]).toBe('天井直付 / FL+2350mm（参考下端）');expect(a[0]!.mountNeedsReview).toBe(false);
 expect(a[1]!.lines[5]).toBe('天井設置 / FL+2360mm（参考下端）');
 for(const fixtures of [[{...light,placementMode:'floor' as const},panel],[{...light,assetPresetId:undefined},panel],[{...light,height:.06},panel],[{...light,manufacturer:'unknown'},panel]]){
  const b=equipmentScheduleEntries({...doc,fixtures});expect(b[0]!.mountNeedsReview).toBe(true);expect(b[0]!.lines[5]).toBe('天井直付: 要確認 / FL下端要確認');expect(b[1]).toEqual(a[1]);
 }
 for(const ceilings of [[other],[{...host,width:1.5},other],[host,other,{...host,id:'repeat'}],[host,other,{...host,id:'conflict',elevation:2.5}]]){
  const b=equipmentScheduleEntries({...doc,ceilings});expect(b[0]!.mountNeedsReview).toBe(true);expect(b[0]!.lines[5]).not.toContain('FL+');expect(b[1]).toEqual(a[1]);
 }
 expect(equipmentScheduleEntries(JSON.parse(before))).toEqual(a);expect(JSON.stringify(doc)).toBe(before);
});

it('SS-U1 exact H657.5 is eligible for native decimal schedule cell',()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'ssu1',name:'SS-U1',kind:'register',manufacturer:'東芝テック',model:'WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ',assetPresetId:'toshibatec-ssu1-156-20deg',shapeKey:'pos-portrait-156-fixed20',levelId:level.id,x:2,y:2,width:.237,depth:.2,height:.6575,rotation:0,color:'#888',locked:false,placementMode:'surface'};
 d.fixtures=[f];const entry=equipmentScheduleEntries(d)[0]!;const pages=paginateEquipmentTable([entry],s=>s.length,1120,42,32);
 expect(entry.lines[3]).toBe('登録寸法 W237 × D200 × H657.5 mm');
 const matches=pages.flat().flatMap(row=>row.cells).map(c=>equipmentNativeCellText(entry,c));expect(matches).toContain(entry.lines[3]);
});

it('AGV-G390X native selectable registered D474.5 includes decimal rather than rounded 475',()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
 const f:Fixture={id:'agv',name:'AGV-G390X',kind:'fridge',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',assetPresetId:'sdrs-agvg390x-handle4745',shapeKey:'showcase-three-glass-mirror-closed',levelId:level.id,x:1,y:1,width:.423,depth:.4745,height:1.378,rotation:0,color:'#888',locked:false,placementMode:'floor'};
 d.fixtures=[f];const entry=equipmentScheduleEntries(d)[0]!;expect(entry.lines[3]).toBe('登録寸法 W423 × D474.5 × H1378 mm');
 const cell=paginateEquipmentTable([entry],s=>Array.from(s).length,1120,40,32).flat().flatMap(r=>r.cells).find(c=>c.sourceIndex===3)!;
 expect(equipmentNativeCellText(entry,cell)).toBe(entry.lines[3]);
});
