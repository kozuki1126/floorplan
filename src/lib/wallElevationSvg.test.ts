import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import type {Fixture,Wall,Opening} from '../types';
import {planWallFixturePlacement} from './fixturePlacement';
import {buildWallElevationSvg} from './wallElevationSvg';
import {wallElevationZipBlob} from './exporters';
import JSZip from 'jszip';

describe('authored wall elevation preview',()=>{
  it('keeps exact along-wall scale, FL offsets, valid opening and same-side HVAC reference; rejects clamped opening',async()=>{
    const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
    const level=doc.levels[0]!;level.height=3.2;
    const wall:Wall={id:'wall-elev',name:'北壁',levelId:level.id,start:{x:0,y:1},end:{x:4,y:1},thickness:.2,height:3.2,baseOffset:0,phase:'new',locked:false};
    const opening:Opening={id:'door-1',name:'入口',kind:'door',hostWallId:wall.id,offset:.8,width:.8,height:2.1,sillHeight:0,handing:'left',operation:'swing-in',locked:false};
    const invalid={...opening,id:'bad',offset:4,width:1};
    const ac:Fixture={id:'ac-elev',name:'空調',kind:'aircon',levelId:level.id,x:2.7,y:1.3,width:.8,depth:.24,height:.28,rotation:0,color:'#eeeeee',placementMode:'wall',locked:false};
    doc.walls=[wall]; doc.openings=[opening];
    const snapped=planWallFixturePlacement(ac,wall,level.height,[],doc.openings);expect(snapped).toBeDefined();doc.fixtures=[snapped!];
    const svg=buildWallElevationSvg(doc,wall.id,snapped!.hostWallSide!);
    expect(svg).toContain('width="420mm" height="297mm" viewBox="0 0 420 297"');
    expect(svg).toContain('data-scale-denominator="50"');
    expect(svg).toMatch(/data-role="wall-face"[^>]+width="80" height="64"/);
    expect(svg).toContain('data-offset-mm="800" data-width-mm="800" data-height-mm="2100" data-bottom-fl-mm="0"');
    expect(svg).toContain('data-role="wall-mounted-reference" data-fixture-id="ac-elev"');
    expect(svg).toContain('data-role="wall-height-dimension"');
    const opposite=buildWallElevationSvg(doc,wall.id,snapped!.hostWallSide===1?-1:1);
    expect(opposite).not.toContain('data-role="wall-mounted-reference"');
    doc.openings.push(invalid);
    const bad=buildWallElevationSvg(doc,wall.id,1);
    expect(bad).not.toContain('data-opening-id="bad"');expect(bad).toContain('開口 bad: 登録寸法要確認');
    const zip=await JSZip.loadAsync(await (await wallElevationZipBlob(doc,level.id)).arrayBuffer());
    expect(Object.keys(zip.files)).toEqual(['wall-01-positive.svg','wall-01-negative.svg']);
  });
});
