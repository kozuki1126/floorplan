import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Ceiling,Level,Wall} from '../types';
import {GVFR200_REFERENCE,captureGvfrMountReference,type GvfrMountReferenceScene,type GvfrMountReferenceV1,type GvfrMountTarget} from '../lib/gvfrMountReferenceV1';
import {VentilationMountReferenceView,VentilationMountReferencePanel} from './VentilationMountReferencePanel';
const level:Level={id:'level_ground',name:'1F',height:3.2,elevation:.5,locked:false};
const wall:Wall={id:'wall-a',name:'明示壁A',levelId:level.id,start:{x:0,y:0},end:{x:4,y:0},thickness:.1,height:3.2,baseOffset:0,phase:'new',locked:false};
const ceiling:Ceiling={id:'ceiling-a',name:'明示天井A',levelId:level.id,x:0,y:0,width:6,depth:6,elevation:2.65,thickness:.02,locked:false};
const scene:GvfrMountReferenceScene={projectId:'project-a',activeLevelId:level.id,readOnly:true,levels:[level],walls:[wall],ceilings:[ceiling],openings:[]};
const targetW:GvfrMountTarget={mode:'wall-reference',hostId:wall.id,side:1,stationMm:2000,bottomFlMm:2100};
const targetC:GvfrMountTarget={mode:'ceiling-reference',hostId:ceiling.id,centerXMm:3000,centerYMm:4000,headingDeg:37.125};
const draft=(target:GvfrMountTarget,id:string):GvfrMountReferenceV1=>({schemaVersion:1,coordinateUnit:'mm',id,projectId:scene.projectId,levelId:level.id,product:{...GVFR200_REFERENCE},target,
 hostFingerprint:null,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'unknown'}});
function make(target:GvfrMountTarget,id:string){const r=captureGvfrMountReference(draft(target,id),{...scene,readOnly:false});if(!r.ok)throw Error(r.issue);return r.reference;}
const key=(t:GvfrMountTarget)=>JSON.stringify([t.mode,t.hostId]);
const render=(references:unknown,selectedHostKey:string|null=null,s=scene)=>renderToStaticMarkup(<VentilationMountReferenceView references={references} scene={s} selectedHostKey={selectedHostKey} onHostSelect={()=>{}}/>);
const count=(s:string,needle:string)=>s.split(needle).length-1;
describe('GVFR read-only mount reference View panel',()=>{
 it('absent legacy project hides panel, explicit empty shows zero without any source/selection default',()=>{
  expect(render(undefined)).toBe('');
  const empty=render([]);
  expect(empty).toContain('取付予定 0 件');expect(empty).toContain('施工HOLD');expect(empty).toContain('通常図面/BOMの対象外');
  expect(empty).not.toContain('取付参考のホストを明示選択');expect(empty).not.toContain('data-role="ventilation-reference-pose"');
 });
 it('actual wrapper initial null never displays pose, both saved original rows and scope present',()=>{
  const refs=[make(targetW,'vent-wall'),make(targetC,'vent-ceiling')],before=JSON.stringify([refs,scene]);
  const html=renderToStaticMarkup(<VentilationMountReferencePanel references={refs} scene={scene}/>);
  expect(count(html,'data-role="ventilation-reference-row"')).toBe(2);
  expect(html).toContain('選択してください（自動選択なし）');
  expect(html).toContain('ホスト明示選択待ち');
  expect(html).not.toContain('data-role="ventilation-reference-pose"');
  expect(html).toContain('厨房油煙排気');expect(html).toContain('什器数量・予算・通常図面/BOMの対象外');
  expect(html).toContain('205×205（実開口未確認）');expect(html).toContain('室側5 ／ 隠れ69 ／ 全74');
  expect(html).toContain(GVFR200_REFERENCE.drawing);expect(html).toContain('メーカー価格');expect(html).toContain('未確認（小売資料・見積とは別）');
  expect(JSON.stringify([refs,scene])).toBe(before);
 });
 it('chosen exact wall host only displays one room5/hidden69 source-only section and FL; no editing or other pose',()=>{
  const refs=[make(targetW,'vent-wall'),make(targetC,'vent-ceiling')],html=render(refs,key(targetW));
  expect(count(html,'data-role="ventilation-reference-pose"')).toBe(1);
  expect(html).toContain('data-host-id="wall-a"');
  expect(html).not.toContain('data-host-id="ceiling-a"');
  expect(html).toContain('室側5mm、隠れ69mm、全74mm、実開口未確認');
  expect(html).toContain('2100–2316 mm（参考）');expect(html).toContain('X 2000 / Y 50 / Z 2708');
  expect(html).toContain('施工HOLD');
  expect(html).not.toContain('参考案を保存');expect(html).not.toContain('配置する');
 });
 it('chosen explicit ceiling host has only one reference pose and 2645..2719 FL, no auto wall fallback',()=>{
  const refs=[make(targetW,'vent-wall'),make(targetC,'vent-ceiling')],html=render(refs,key(targetC));
  expect(count(html,'data-role="ventilation-reference-pose"')).toBe(1);
  expect(html).toContain('data-host-id="ceiling-a"');expect(html).not.toContain('data-host-id="wall-a"');
  expect(html).toContain('2645–2719 mm（参考）');
  expect(html).toContain('回転 37.125°');
  expect(render(refs,key({...targetC,hostId:'missing'}as GvfrMountTarget))).not.toContain('data-role="ventilation-reference-pose"');
 });
 it('stale or unknown host retains original stored source and HOLD even when explicitly selected; missing host no fallback',()=>{
  const a=make(targetW,'vent-wall'),unknown=draft(targetC,'uncaptured');
  const moved={...scene,walls:[{...wall,start:{x:0,y:.1},end:{x:4,y:.1}}]};
  const html=render([a,unknown],key(targetW),moved);
  expect(html).toContain('保存時のホスト条件と不一致');expect(html).toContain('ホスト未捕捉');
  expect(html).toContain('保存先：壁 [wall-a]');expect(html).toContain('保存先：天井 [ceiling-a]');
  expect(html).not.toContain('data-role="ventilation-reference-pose"');
  const missing=render([a],key(targetW),{...scene,walls:[]});
  expect(missing).toContain('保存ホスト未発見');expect(missing).not.toContain('data-role="ventilation-reference-pose"');
 });
 it('invalid collection and active foreign floor never create geometry or price',()=>{
  const a=make(targetW,'vent-wall');
  const malformed=render([a,a],key(targetW));expect(malformed).toContain('保存原案の形式に問題');expect(malformed).not.toContain('data-role="ventilation-reference-pose"');
  const foreign=render([a],key(targetW),{...scene,activeLevelId:'other'});
  expect(foreign).toContain('別階／階未確認');expect(foreign).not.toContain('data-role="ventilation-reference-pose"');
 });
});
