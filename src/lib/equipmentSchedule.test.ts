import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {Fixture} from '../types';
import {makeDocument} from './storage';
import {equipmentScheduleEntries,paginateEquipmentSchedule} from './equipmentSchedule';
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
});
