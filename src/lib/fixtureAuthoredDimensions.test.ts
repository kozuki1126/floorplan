import {describe,expect,it} from 'vitest';
import type {Fixture} from '../types';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {fixtureAuthoredMm,hasFractionalAuthoredMm} from './fixtureAuthoredDimensions';
import {equipmentNativeCellText,equipmentScheduleEntries} from './equipmentSchedule';
import {fixturesCsvBlob,dxfBlob,summaryMarkdown} from './exporters';
import {buildPlanSvg} from './planSvg';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {fixturePolygon} from './geometry';

const find=(n:SvgNode,p:(node:SvgNode)=>boolean):SvgNode[]=>[...(p(n)?[n]:[]),...n.children.flatMap(k=>find(k,p))];
function scene(){
 const doc=makeDocument(createDefaultProject('retail'),[],[],[]);const level=doc.levels[0]!;
 const f:Fixture={id:'fractional-generic',name:'QA',kind:'counter',manufacturer:'QA',model:'QA-1',levelId:level.id,x:1,y:1,width:1.2001,depth:.6002,height:.8003,rotation:37.125,color:'#999999',locked:false,phase:'new',placementMode:'floor'};
 const integer={...f,id:'integer-control',x:3,width:1.2,depth:.6,height:.8};
 const noH={...f,id:'unknown-height',x:5,height:undefined};
 const gk:Fixture={...f,id:'gk-edited',name:'GK-2509S3',kind:'aircon',manufacturer:'三菱電機',model:'GK-2509S3',assetPresetId:'mitsubishi-gk2509s3-wall-reference',shapeKey:'air-curtain-wall-horizontal-static',width:.9001,depth:.2145,height:.1531,placementMode:'wall',x:6,y:3.05,hostWallId:'wall-gk',hostWallSide:1,rotation:180,wallMountBaseElevation:1.9005};
 doc.walls=[{id:'wall-gk',name:'wall',levelId:level.id,start:{x:0,y:3},end:{x:10,y:3},thickness:.1,height:2.7,baseOffset:0,phase:'existing',locked:false}];
 doc.fixtures=[f,integer,noH,gk];return doc;
}
const csv=(text:string)=>text.replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));
const lineRecords=(raw:string)=>{
 const rows=raw.split(/\r?\n/);const records:Map<string,string>[]=[];let r:Map<string,string>|undefined;
 for(let i=0;i+1<rows.length;i+=2){const k=rows[i]!.trim(),v=rows[i+1]!.trim();if(k==='0'){if(r)records.push(r);r=v==='LINE'?new Map():undefined;}else if(r&&!r.has(k))r.set(k,v);}
 if(r)records.push(r);return records;
};
describe('authored fixture registered dimension precision only',()=>{
 it('converts decimal metre dimensions, not binary noise, preserving integers and guarding invalid optional heights',()=>{
  expect([1.2001,.6002,.8003,.9001,.2145,.1531,1.2,.000000123456].map(fixtureAuthoredMm)).toEqual([1200.1,600.2,800.3,900.1,214.5,153.1,1200,.000123]);
  expect([1.2001,.6002,.8003,1.2,.8,undefined,NaN,Infinity].map(hasFractionalAuthoredMm)).toEqual([true,true,true,false,false,false,false,false]);
 });
 it('keeps exact registered dimensions and unknown-height fallback across CSV, A4, plan, and ZIP summary',async()=>{
  const doc=scene(),before=JSON.stringify(doc);
  const entries=equipmentScheduleEntries(doc),entry=entries[0]!;
  expect(entry.lines[3]).toBe('登録寸法 W1200.1 × D600.2 × H800.3 mm');
  expect(entries[1]!.lines[3]).toBe('登録寸法 W1200 × D600 × H800 mm');
  expect(entries[2]!.lines[3]).toBe('登録寸法 W1200.1 × D600.2 × H未設定 mm');
  expect(entries[3]!.lines[3]).toBe('登録寸法 W900.1 × D214.5 × H153.1 mm');
  const cell={sourceIndex:3,text:entry.lines[3]!,column:'left' as const,bold:false};
  expect(equipmentNativeCellText(entry,cell)).toBe(cell.text);expect(equipmentNativeCellText(entry,{...cell,text:'登録寸法 W1200.1'})).toBeNull();
  expect(equipmentNativeCellText(entry,{...cell,column:'right'})).toBeNull();
  const rows=csv(await fixturesCsvBlob(doc).text()),cols=['幅(mm)','奥行(mm)','高さ(mm)'].map(c=>rows[0]!.indexOf(c));
  expect(rows.slice(1).map(r=>cols.map(i=>r[i]))).toEqual([['1200.1','600.2','800.3'],['1200','600','800'],['1200.1','600.2','0'],['900.1','214.5','153.1']]);
  const svg=buildPlanSvg(doc,{drawingScaleMode:'jis'}),root=parseSvg(svg);
  const fixture=(id:string)=>find(root,n=>n.name==='polygon'&&n.attributes['data-fixture-id']===id)[0]!.attributes;
  expect(fixture('fractional-generic')).toMatchObject({'data-registered-width-mm':'1200.1','data-registered-depth-mm':'600.2','data-registered-height-mm':'800.3'});
  expect(fixture('integer-control')).toMatchObject({'data-registered-width-mm':'1200','data-registered-depth-mm':'600'});
  expect(fixture('integer-control')['data-registered-height-mm']).toBeUndefined();expect(fixture('unknown-height')['data-registered-height-mm']).toBeUndefined();
  expect(fixture('gk-edited')).toMatchObject({'data-registered-width-mm':'900.1','data-registered-depth-mm':'214.5','data-registered-height-mm':'153.1','data-gk2509s3-reference-status':'needs-review','data-reference-fl-base-mm':'1900.5'});
  const summary=summaryMarkdown(doc,{issues:[],score:100});expect(summary).toContain('1200.1×600.2×800.3mm');expect(summary).toContain('900.1×214.5×153.1mm');expect(summary).toContain('1200×600×800mm');
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('uses 6dp metre endpoints only on fractional W/D and preserves projection rounding and existing 3dp integer controls',async()=>{
  const doc=scene();doc.fixtures=doc.fixtures.slice(0,2);const raw=await dxfBlob(doc).text();
  expect(raw).toContain('REG_W_MM=1200.1');expect(raw).toContain('REG_D_MM=600.2');expect(raw).toContain('REG_H_MM=800.3');expect(raw).toContain('REG_W_MM=1200');expect(raw).toContain('REG_D_MM=600');expect(raw).not.toContain('REG_H_MM=800\n');
  const lines=lineRecords(raw).filter(r=>r.get('8')==='FIXTURE');expect(lines).toHaveLength(8);
  for(let fi=0;fi<2;fi++){
   const points=fixturePolygon(doc.fixtures[fi]!);const precision=fi===0?6:3;
   for(let j=0;j<4;j++){
    const r=lines[fi*4+j]!,start=points[j]!,end=points[(j+1)%4]!;
    expect(r.get('10')).toBe(start.x.toFixed(precision));expect(r.get('11')).toBe(end.x.toFixed(precision));
    // DXF Y uses the existing model-space axis inversion; compare edge delta.
    expect(Math.abs(Math.abs(Number(r.get('21'))-Number(r.get('20')))-Math.abs(end.y-start.y))).toBeLessThanOrEqual(10**(-precision)+1e-10);
   }
  }
  const edited={...doc,fixtures:[{...doc.fixtures[0]!,width:1.2,depth:.6,height:.8003}]};
  expect(lineRecords(await dxfBlob(edited).text()).filter(r=>r.get('8')==='FIXTURE').every(r=>/^[-\d]+\.\d{3}$/.test(r.get('10')!))).toBe(true);
 });
 it('retains AGV/SS-U1 special missing/invalid fallback and exact fractional values',async()=>{
  const doc=scene(),f=doc.fixtures[0]!;
  const a:Fixture={...f,id:'agv',kind:'fridge',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',assetPresetId:'sdrs-agvg390x-handle4745',shapeKey:'showcase-three-glass-mirror-closed',width:.423,depth:.4745,height:1.378};
  const s:Fixture={...f,id:'ssu',kind:'register',manufacturer:'東芝テック',model:'SS-U1',assetPresetId:'toshibatec-ssu1-156-20deg',shapeKey:'pos-portrait-156-fixed20',width:.237,depth:.2,height:.6575};
  // Identify existing role by actual exact preset or shape, with malformed dimensions kept fail-closed.
  doc.fixtures=[a,{...a,id:'agv-invalid',depth:0},s,{...s,id:'ssu-missing',height:undefined}];
  const entries=equipmentScheduleEntries(doc);
  expect(entries[0]!.lines[3]).toContain('D474.5');expect(entries[1]!.lines[3]).toContain('D未設定');
  expect(entries[2]!.lines[3]).toContain('H657.5');expect(entries[3]!.lines[3]).toContain('H未設定');
  const rows=csv(await fixturesCsvBlob(doc).text());expect(rows[2]![rows[0]!.indexOf('奥行(mm)')]).toBe('0');expect(rows[4]![rows[0]!.indexOf('高さ(mm)')]).toBe('0');
 });
});
