import type {FloorplanDocument} from '../types';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';

/** Pure converter for the internally generated R12 equipment DXF only.
 * The baseline exporter remains untouched; source wiring is a separate variant.
 * Physical W/D/H measurement is native non-associative DIMENSION geometry.
 * Exact existing rendered LINE/TEXT picture is moved into three anonymous
 * blocks; no duplicate dimensions or external font/plot assumptions.
 */
type Tag=[string,string];
type Axis='W'|'D'|'H';
type Point=[number,number,number];
const AXES:Axis[]=['W','D','H'];
export const EQUIPMENT_DIMENSION_VARIANT='R12_DIMENSION_OBJECT_PREVIEW';
const fail=():never=>{throw new Error('単体機器の寸法オブジェクト形式を確認してください');};
const value=(tags:Tag[],code:string)=>tags.find(t=>t[0]===code)?.[1];
const num=(tags:Tag[],code:string)=>{const v=value(tags,code);const n=Number(v);if(v===undefined||v.trim()===''||!Number.isFinite(n))return fail();return n;};
const coord=(t:Tag[],group:number):Point=>[num(t,String(group)),num(t,String(group+10)),num(t,String(group+20))];
const codepoint=(group:number,p:Point):Tag[]=>[[String(group),String(p[0])],[String(group+10),String(p[1])],[String(group+20),String(p[2])]];
const xvalue=(t:Tag[],key:string)=>t.find(i=>i[0]==='1000'&&i[1].startsWith(key+'='))?.[1].slice(key.length+1);
const roles=['dimension','dimension-witness','dimension-tick','dimension-witness','dimension-tick','dimension-label'];
const same=(a:number,b:number)=>Math.abs(a-b)<=.000002;
const samePoint=(p:Point,q:Point)=>p.every((n,i)=>same(n,q[i]!));
const section=(tags:Tag[],name:string)=>{
  const i=tags.findIndex((t,j)=>t[0]==='0'&&t[1]==='SECTION'&&tags[j+1]?.[0]==='2'&&tags[j+1]?.[1]===name);
  if(i<0)return fail();const end=tags.findIndex((t,j)=>j>i&&t[0]==='0'&&t[1]==='ENDSEC');if(end<0)return fail();return {i,end};
};
export function convertEquipmentDxfToDimensionObjects(raw:string):string{
  if(!raw.endsWith('\r\n')||/[^\x20-\x7e\r\n]/.test(raw))return fail();
  const lines=raw.slice(0,-2).split('\r\n');if(lines.length%2)return fail();
  const tags:Tag[]=[];
  for(let i=0;i<lines.length;i+=2){if(!/^\d+$/.test(lines[i]!))return fail();tags.push([lines[i]!,lines[i+1]!]);}
  if(!tags.some((t,i)=>t[0]==='9'&&t[1]==='$ACADVER'&&tags[i+1]?.[0]==='1'&&tags[i+1]?.[1]==='AC1009')||
     !tags.some(t=>t[0]==='999'&&t[1].includes('PROFILE equipment-orthographic-r12-mm;'))||
     tags.some(t=>t[0]==='0'&&['DIMENSION','BLOCK','DIMSTYLE'].includes(t[1]))||tags.some(t=>t[0]==='2'&&t[1]==='BLOCKS'))return fail();
  const table=section(tags,'TABLES'),entities=section(tags,'ENTITIES');
  if(table.end>=entities.i||tags.some(t=>t[0]==='9'&&t[1]==='$INSUNITS'))return fail();
  const e:Tag[][]=[];
  for(const t of tags.slice(entities.i+2,entities.end)){if(t[0]==='0')e.push([t]);else if(e.length)e.at(-1)!.push(t);else return fail();}
  const byAxis=new Map<Axis,Tag[][]>(AXES.map(a=>[a,[]]));
  const unchanged:Tag[][]=[];
  for(const en of e){
    const ax=xvalue(en,'AXIS'),role=xvalue(en,'ROLE');
    if(ax===undefined){if(role?.startsWith('dimension'))return fail();unchanged.push(en);continue;}
    if(!AXES.includes(ax as Axis)||!role||!roles.includes(role)||value(en,'1001')!=='FLOORPLAN_EQ'||xvalue(en,'MODEL_UNIT')!=='MM'||xvalue(en,'MM_PER_UNIT')!=='1'||xvalue(en,'PROFILE')!=='equipment-orthographic-r12-mm'||value(en,'8')!=='EQ_DIM')return fail();
    byAxis.get(ax as Axis)!.push(en);
  }
  const registered:Record<Axis,number>={W:0,D:0,H:0};
  for(const axis of AXES){
    const candidates=unchanged.filter(en=>xvalue(en,'ROLE')==='registered-envelope'&&xvalue(en,'VIEW')===(axis==='D'?'right':'front'));
    if(candidates.length!==4)return fail();
    const values=candidates.map(en=>Number(xvalue(en,'REGISTERED_'+axis+'_MM')));
    if(!values.every(n=>Number.isFinite(n)&&n>0&&n===values[0]))return fail();
    registered[axis]=values[0]!;
  }
  const blocks:Tag[]=[['0','SECTION'],['2','BLOCKS']],dimensions:Tag[][]=[];
  let textHeight=0,styleTick=0;
  for(const [i,axis]of AXES.entries()){
    const set=byAxis.get(axis)!;
    if(set.length!==6||set.some((s,j)=>xvalue(s,'ROLE')!==roles[j]||value(s,'0')!==(j===5?'TEXT':'LINE')))return fail();
    const [dim,w1,tick1,w2,tick2,label]=set as [Tag[],Tag[],Tag[],Tag[],Tag[],Tag[]];
    const mm=Number(xvalue(dim,'VALUE_MM'));if(!Number.isFinite(mm)||mm<=0||mm!==registered[axis]||set.some(s=>Number(xvalue(s,'VALUE_MM'))!==mm))return fail();
    const origin=coord(dim,10),end=coord(dim,11),p1=coord(w1,10),p2=coord(w2,10),labelPoint=coord(label,11);
    if(!samePoint(labelPoint,coord(label,10))||!same(p1[2],0)||!same(p2[2],0)||!same(origin[2],0)||!same(end[2],0)||!same(labelPoint[2],0))return fail();
    const angle=axis==='H'?90:0,j=axis==='H'?1:0,k=1-j,view=axis==='D'?'right':'front';
    if(set.some(s=>xvalue(s,'VIEW')!==view)||!same(p1[k]!,p2[k]!)||!same(p2[j]!-p1[j]!,mm)||!same(end[j]!-origin[j]!,mm)||!same(origin[k]!,end[k]!)||!same(origin[j]!,p1[j]!)||!same(end[j]!,p2[j]!)||num(label,'50')!==angle||value(label,'1')!==axis+' '+xvalue(dim,'VALUE_MM'))return fail();
    const th=num(label,'40');if(th<=0||textHeight&& !same(th,textHeight))return fail();textHeight=th;
    const ta=coord(tick1,10),tb=coord(tick1,11),size=Math.abs(tb[j]!-ta[j]!)/2;
    if(size<=0||(styleTick>0&&!same(styleTick,size))||!same(Math.abs(coord(tick2,11)[j]!-coord(tick2,10)[j]!)/2,size))return fail();styleTick=size;
    const block='*D'+String(i+1);
    blocks.push(['0','BLOCK'],['8','0'],['2',block],['70','1'],...codepoint(10,[0,0,0]),['3',block],['1',''],...set.flat(),['0','ENDBLK'],['8','0']);
    const xi=dim.findIndex(t=>t[0]==='1001'&&t[1]==='FLOORPLAN_EQ');if(xi<0)return fail();
    const ext=dim.slice(xi).filter(t=>!(t[0]==='1000'&&t[1]==='ROLE=dimension'));
    dimensions.push([['0','DIMENSION'],['8','EQ_DIM'],['2',block],['3','EQ_NATIVE'],...codepoint(10,origin),...codepoint(11,labelPoint),['70','32'],['1',axis+' <>'],...codepoint(13,p1),...codepoint(14,p2),...codepoint(15,[0,0,0]),...codepoint(16,[0,0,0]),['50',String(angle)],...ext,['1000','ROLE=dimension-object'],['1000','ASSOCIATIVITY=NON_ASSOCIATIVE'],['1000','PROFILE_VARIANT='+EQUIPMENT_DIMENSION_VARIANT]]);
  }
  blocks.push(['0','ENDSEC']);
  // Native R12 style only. The anonymous block remains authoritative for
  // initial display. Downstream regeneration/plot style is not certified.
  const dimstyle:Tag[]=[['0','TABLE'],['2','DIMSTYLE'],['70','1'],['0','DIMSTYLE'],['2','EQ_NATIVE'],['70','0'],['3',''],['4',''],['5',''],['6',''],['7',''],['40','1'],['41',String(styleTick)],['42','0'],['43','0'],['44',String(styleTick)],['45','0'],['46','0'],['47','0'],['48','0'],['140',String(textHeight)],['141',String(styleTick)],['142','0'],['143','0.03937007874'],['144','1'],['145','0'],['146','1'],['147',String(styleTick)],['71','0'],['72','0'],['73','0'],['74','0'],['75','0'],['76','0'],['77','1'],['78','8'],['170','0'],['171','3'],['172','1'],['173','0'],['174','0'],['175','0'],['176','0'],['177','0'],['178','0'],['0','ENDTAB']];
  const variant:Tag[]=[['999','PROFILE_VARIANT '+EQUIPMENT_DIMENSION_VARIANT+'; TRUE W/D/H OBJECTS; NON-ASSOCIATIVE; EDIT/REGENERATION/PLOT UNVERIFIED']];
  return [...tags.slice(0,table.i),...variant,...tags.slice(table.i,table.end),...dimstyle,...tags.slice(table.end,entities.i),...blocks,...tags.slice(entities.i,entities.i+2),...unchanged.flat(),...dimensions.flat(),...tags.slice(entities.end)].flat().join('\r\n')+'\r\n';
}

/** Separate opt-in preview; the canonical LINE/TEXT R12 remains unchanged. */
export function equipmentDrawingDimensionDxfBlob(doc:FloorplanDocument,fixtureId:string):Blob {
  return new Blob([convertEquipmentDxfToDimensionObjects(buildEquipmentDrawingDxf(doc,fixtureId))],{type:'application/dxf'});
}
