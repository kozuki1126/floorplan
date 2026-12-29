import {describe,it,expect,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {Inspector as NormalInspector} from '../components/Inspector';
import {Inspector as PilotInspector} from '../components/InspectorFloorPointPilot';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {Wall} from '../types';
import {transformFloorPointExtendedInspectorV2} from './floorPointExtendedPrivateBuildV2';
import {transformInspectorCompactWallGapV1} from './inspectorCompactWallGapBuildV1';
const H=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
const load=()=>readFileSync(new URL('../components/InspectorFloorPointPilot.tsx',import.meta.url),'utf8');
const block=(s:string)=>s.slice(s.indexOf("{commitFloorFixtureWallGap&&fixturePlacementMode(fixture)==='floor'&&floorGapWalls.length>0&&("),s.indexOf("{commitFloorFixtureReferenceAlign&&"));
describe('existing compact flag exact one Inspector operation',()=>{
 it('two exact composition profiles, old normal and other operation scopes unchanged',()=>{
  const s=load(),extended=transformFloorPointExtendedInspectorV2(s,H(s));
  for(const [original,isExtended]of [[s,false],[extended,true]] as const){
   const t=transformInspectorCompactWallGapV1(original,H(original),isExtended);
   for(const marker of ['setFloorGapWallId(event.target.value)','setFloorWallGapMm(Number(event.target.value));setExactWallGapDraft(null);','setExactWallGapDraft({id:fixture.id,text:event.target.value})','onFloorFixtureWallGap(fixture.id,chosenFloorGapWall.id,wallGapTarget)','disabled={!chosenFloorGapWall||wallGapTarget===null}','floorGapWalls.map(wall=>','回転・寸法は維持し']){
    expect(block(original).split(marker)).toHaveLength(2);expect(block(t).split(marker)).toHaveLength(2);
   }
   expect(block(t)).toContain('targetMm={wallGapTarget} preview={wallGapPreview} nominalReference={isMgtxNominalReference(fixture)}');
   expect(block(t).match(/minHeight:44/g)).toHaveLength(4);
   expect(block(t)).not.toContain('role="status" aria-label="壁面離れ配置確認"'); // moved to same always-visible wrapper
   expect(t.slice(t.indexOf("{commitFloorFixtureReferenceAlign&&"))).toBe(original.slice(original.indexOf("{commitFloorFixtureReferenceAlign&&")));
   expect(()=>transformInspectorCompactWallGapV1(original+' ',H(original+' '),isExtended)).toThrow();
   expect(()=>transformInspectorCompactWallGapV1(original,H(original),!isExtended)).toThrow();
  }
 });
 it('ordinary source and existing exact wall-gap semantics unchanged, active marker restricted to compact Inspector SSR',()=>{
  const base=createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,3,4);
  const wall:Wall={id:'wall-gap-reference',name:'基準壁A',levelId:base.levelId,start:{x:0,y:0},end:{x:6,y:0},thickness:.16,height:3,baseOffset:0,phase:'new',locked:false};
  const onMove=vi.fn(),onCheck=vi.fn(()=>({ok:false as const,reason:'obstacle' as const})),noop=()=>{};
  const common={readOnly:false,zones:[],fixtures:[base],obstacles:[],walls:[wall],openings:[],ceilings:[],materials:[],
   selection:{type:'fixture' as const,id:base.id},onUpdateZone:noop,onUpdateFixture:noop,onUpdateObstacle:noop,onUpdateWall:noop,onUpdateOpening:noop,onUpdateCeiling:noop,
   onAddFixture:noop,onAddAssetPreset:noop,onAddObstacle:noop,onAddWall:noop,onAddOpening:noop,onAddCeiling:noop,onDuplicate:noop,onDelete:noop,onFloorFixtureWallGap:onMove,onCheckFloorFixtureWallGap:onCheck};
  const before=JSON.stringify([base,wall]);const normal=renderToStaticMarkup(<NormalInspector {...common}/>);const pilot=renderToStaticMarkup(<PilotInspector {...common}/>),readOnly=renderToStaticMarkup(<PilotInspector {...common} readOnly/>);
  const active=process.env.VITE_FLOOR_POINT_COMPACT_TOUCH_V1==='1';
  expect(normal).not.toContain('data-role="inspector-compact-wall-gap-disclosure"');expect(pilot.includes('data-role="inspector-compact-wall-gap-disclosure"')).toBe(active);
  for(const h of [normal,pilot,readOnly])for(const name of ['床置き什器の基準壁','壁面離れ','任意壁面離れ','壁面離れ配置確認'])expect(h.match(new RegExp('aria-label="'+name+'"','g'))).toHaveLength(1);
  if(active){const group=pilot.slice(pilot.indexOf('data-role="inspector-compact-wall-gap-disclosure"'),pilot.indexOf('</details>',pilot.indexOf('data-role="inspector-compact-wall-gap-disclosure"')));
   expect(group).toContain('指定 50 mm');expect(group).toContain('min-height:48px');expect(group).toContain('図面外形のみ・開口操作／通路幅／施工離隔未確認');expect(group).not.toContain('測定対象壁');expect(group).toContain('壁面離れを合わせる');expect(readOnly).toContain('編集不可');
  }
  expect(onMove).not.toHaveBeenCalled();expect(onCheck).not.toHaveBeenCalled();expect(JSON.stringify([base,wall])).toBe(before);
 });
});
