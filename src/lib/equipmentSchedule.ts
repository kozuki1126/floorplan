import type { FloorplanDocument } from '../types';
import { fixtureKindLabel } from '../data/fixtures';
import { fixtureDrawingMount } from './fixtureDrawingMount';
export interface EquipmentEntry { fixtureId:string; lines:string[]; }
export interface EquipmentLine { fixtureId:string; text:string; bold:boolean; }
const mm=(value:number|undefined)=>value!==undefined&&Number.isFinite(value)?String(Math.round(value*1000)):'未設定';
const num=(value:number,precision=3)=>Number.isFinite(value)?String(Number(value.toFixed(precision))):'未設定';
export function equipmentScheduleEntries(doc:FloorplanDocument):EquipmentEntry[]{
  return doc.fixtures.map((f,index)=>{
    const level=doc.levels.find(l=>l.id===f.levelId);
    const mount=fixtureDrawingMount(f,doc.fixtures,doc.walls,doc.ceilings,level?.height??doc.project.ceilingHeight,doc.openings);
    const phase=f.phase==='demolish'?'撤去':f.phase==='existing'?'既存':'新設';
    const support=doc.fixtures.find(s=>s.id===f.supportFixtureId&&s.levelId===f.levelId);
    const placement=mount.mode==='wall'?mount.wallText:mount.mode==='surface'?`載置: ${support?.name||'要確認'} [${f.supportFixtureId??'未設定'}]`:mount.mode==='ceiling'?'天井設置':'床置き';
    return {fixtureId:f.id,lines:[
      `${index+1}. ${f.name} | ${fixtureKindLabel(f.kind)} | ${level?.name??f.levelId} | ${phase}`,
      `什器ID: ${f.id} / 階ID: ${f.levelId}`,
      `メーカー: ${f.manufacturer??'未設定'} / 型番: ${f.model??'未設定'}`,
      `登録寸法 W${mm(f.width)} × D${mm(f.depth)} × H${mm(f.height)} mm`,
      `座標 X${num(f.x)}m Y${num(f.y)}m / 回転 ${num(f.rotation,2)}°`,
      placement+(mount.mode==='wall'&&mount.hostSide!==null?` / 側 ${mount.hostSide===1?'+1':'-1'}`:''),
    ]};
  });
}
/** Width callback is Canvas measureText in production. No truncation of names/IDs. */
export function paginateEquipmentSchedule(entries:readonly EquipmentEntry[],measure:(s:string)=>number,maxWidth=1120,capacity=33):EquipmentLine[][]{
  if(!Number.isFinite(maxWidth)||maxWidth<=0||!Number.isInteger(capacity)||capacity<1)throw new Error('Invalid schedule page geometry');
  const pages:EquipmentLine[][]=[[]];
  const wrap=(raw:string)=>{
    const value=raw.replace(/\r\n|\r|\n/g,' / ');
    const out:string[]=[];let current='';
    for(const c of value){
      if(measure(c)>maxWidth)throw new Error('Schedule character exceeds column width');
      if(current&&measure(current+c)>maxWidth){out.push(current);current='';}
      current+=c;
    }
    if(current||!out.length)out.push(current);
    return out;
  };
  for(const entry of entries){
    const lines=entry.lines.flatMap((line,i)=>wrap(line).map(text=>({fixtureId:entry.fixtureId,text,bold:i===0})));
    let page=pages.at(-1)!;
    if(page.length&&lines.length<=capacity&&page.length+lines.length>capacity){page=[];pages.push(page);}
    for(const line of lines){if(page.length===capacity){page=[];pages.push(page);}page.push(line);}
  }
  return pages;
}
