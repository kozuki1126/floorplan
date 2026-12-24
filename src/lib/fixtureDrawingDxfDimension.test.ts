import {expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {Fixture} from '../types';
import {makeDocument} from './storage';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {convertEquipmentDxfToDimensionObjects,EQUIPMENT_DIMENSION_VARIANT,equipmentDrawingDimensionDxfBlob} from './fixtureDrawingDxfDimension';
const fixture:Fixture={id:'bs2',name:'BS2-126N',kind:'custom',levelId:'level_ground',x:1,y:2,width:1.2,depth:.6,height:.8,rotation:30,color:'#bbb',locked:false,placementMode:'floor',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard'};
type Tag=[string,string];
const tags=(s:string):Tag[]=>{const lines=s.slice(0,-2).split('\r\n');return lines.filter((_,i)=>i%2===0).map((x,i)=>[x,lines[i*2+1]!]);};
const val=(q:Tag[],k:string)=>q.find(t=>t[0]===k)?.[1];
const get=(q:Tag[],key:string)=>q.find(t=>t[0]==='1000'&&t[1].startsWith(key+'='))?.[1].slice(key.length+1);
function section(t:Tag[],name:string){const i=t.findIndex((v,j)=>v[0]==='0'&&v[1]==='SECTION'&&t[j+1]?.[1]===name);const j=t.findIndex((v,k)=>k>i&&v[0]==='0'&&v[1]==='ENDSEC');return i<0?[]:t.slice(i+2,j);}
function entities(t:Tag[]){const r:Tag[][]=[];for(const v of t){if(v[0]==='0')r.push([v]);else r.at(-1)!.push(v);}return r;}
it('moves exactly six editable primitives per W/D/H to three unique R12 dimension picture blocks and retains all original geometry and XDATA',()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[{...fixture}],[]),before=JSON.stringify(d),old=buildEquipmentDrawingDxf(d,fixture.id),v=convertEquipmentDxfToDimensionObjects(old);
 expect(v).toContain('0\r\nSECTION\r\n2\r\nBLOCKS');expect(v).toContain('PROFILE_VARIANT '+EQUIPMENT_DIMENSION_VARIANT);expect(v).not.toContain('$INSUNITS');
 const base=entities(section(tags(old),'ENTITIES')),candidate=entities(section(tags(v),'ENTITIES')),blocks=entities(section(tags(v),'BLOCKS'));
 const dims=candidate.filter(e=>val(e,'0')==='DIMENSION');expect(dims).toHaveLength(3);
 expect(candidate.filter(e=>val(e,'0')!=='DIMENSION')).toEqual(base.filter(e=>!get(e,'AXIS')));
 expect(dims.map(e=>val(e,'2'))).toEqual(['*D1','*D2','*D3']);expect(dims.map(e=>val(e,'1'))).toEqual(['W <>','D <>','H <>']);
 for(const [i,axis] of ['W','D','H'].entries()){
  const dim=dims[i]!,start=blocks.findIndex(q=>val(q,'0')==='BLOCK'&&val(q,'2')==='*D'+(i+1));
  const stop=blocks.findIndex((q,j)=>j>start&&val(q,'0')==='ENDBLK');expect(blocks.slice(start+1,stop)).toEqual(base.filter(e=>get(e,'AXIS')===axis));
  expect(get(dim,'MODEL_UNIT')).toBe('MM');expect(get(dim,'ROLE')).toBe('dimension-object');expect(get(dim,'ASSOCIATIVITY')).toBe('NON_ASSOCIATIVE');expect(get(dim,'PROFILE_VARIANT')).toBe(EQUIPMENT_DIMENSION_VARIANT);
  const p1=[Number(val(dim,'13')),Number(val(dim,'23'))],p2=[Number(val(dim,'14')),Number(val(dim,'24'))];
  expect(Math.hypot(p2[0]!-p1[0]!,p2[1]!-p1[1]!)).toBe(Number(get(dim,'VALUE_MM')));expect(val(dim,'50')).toBe(axis==='H'?'90':'0');
 }
 expect(JSON.stringify(d)).toBe(before);expect(buildEquipmentDrawingDxf(d,fixture.id)).toBe(old);
});
it('fails closed on altered axis, value, unit, unsupported profile or already-converted file',()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[{...fixture}],[]),s=buildEquipmentDrawingDxf(d,fixture.id);
 for(const bad of [s.replace('AC1009','AC1015'),s.replace('PROFILE equipment-orthographic-r12-mm;','PROFILE unknown;'),s.replace('AXIS=W','AXIS=X'),s.replace('VALUE_MM=1200','VALUE_MM=1201'),s.replace('ROLE=dimension-witness','ROLE=bad'),s.replace('REGISTERED_W_MM=1200','REGISTERED_W_MM=1201'),convertEquipmentDxfToDimensionObjects(s)])expect(()=>convertEquipmentDxfToDimensionObjects(bad)).toThrow();
});

it('returns a distinct opt-in R12 Blob while the default DXF is byte identical',async()=>{
 const d=makeDocument(createDefaultProject('retail'),[],[{...fixture}],[]),before=JSON.stringify(d),old=buildEquipmentDrawingDxf(d,fixture.id);
 const blob=equipmentDrawingDimensionDxfBlob(d,fixture.id);expect(blob.type).toBe('application/dxf');expect(await blob.text()).toBe(convertEquipmentDxfToDimensionObjects(old));expect(buildEquipmentDrawingDxf(d,fixture.id)).toBe(old);expect(JSON.stringify(d)).toBe(before);
});
