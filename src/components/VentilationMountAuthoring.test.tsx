import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Level,Wall} from '../types';
import type {GvfrMountReferenceScene} from '../lib/gvfrMountReferenceV1';
import {VentilationMountAuthoring,VentilationAuthoringFields} from './VentilationMountAuthoring';
const level:Level={id:'level_ground',name:'1F',height:3.2,elevation:0,locked:false};
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:4,y:0},height:3.2,baseOffset:0,thickness:.1,phase:'new',locked:false};
const scene:GvfrMountReferenceScene={projectId:'p',activeLevelId:level.id,readOnly:false,levels:[level],walls:[wall],ceilings:[],openings:[]};
const noop=async()=>({ok:true as const});
describe('GVFR reference authoring UI pure markup',()=>{
 it('standalone absent-field entry offers only an explicit reference modal trigger; never auto creates a fixture or host',()=>{
  const before=JSON.stringify(scene),html=renderToStaticMarkup(<VentilationMountAuthoring scene={scene} references={undefined} planViewActive onSave={noop}/>);
  expect(html).toContain('吸込口の取付予定を作成・編集（参考）');expect(html).not.toContain('disabled');expect(html).not.toContain('<dialog');
  expect(html).not.toContain('取付予定の参考を保存');expect(JSON.stringify(scene)).toBe(before);
 });
 it('view/read-only/locked/invalid collection disables trigger without hidden mutation',()=>{
  for(const p of [{scene:{...scene,readOnly:true},planViewActive:true,references:undefined},{scene:{...scene,levels:[{...level,locked:true}]},planViewActive:true,references:[]},{scene,planViewActive:false,references:[]},{scene,planViewActive:true,references:null}]){
   const html=renderToStaticMarkup(<VentilationMountAuthoring {...p} onSave={noop}/>);expect(html).toContain('disabled=""');expect(html).not.toContain('<dialog');
  }
 });
 it('new raw wall inputs no default side nor zero; raw ceiling headings explicit and mm text rather than coercive number fields',()=>{
  const wallHtml=renderToStaticMarkup(<VentilationAuthoringFields draft={{mode:'wall-reference',side:'',station:'',bottomFl:''}} onChange={()=>{}}/>);
  expect(wallHtml).toContain('側を選択（自動選択なし）');expect(wallHtml).toContain('value="" selected=""');expect(wallHtml).toContain('始点からの位置 station（mm）');expect(wallHtml).toContain('FL下端（mm）');
  expect(wallHtml).not.toContain('type="number"');
  const ceilingHtml=renderToStaticMarkup(<VentilationAuthoringFields draft={{mode:'ceiling-reference',centerX:'-300.5',centerY:'',heading:''}} onChange={()=>{}}/>);
  expect(ceilingHtml).toContain('面中心 X（mm）');expect(ceilingHtml).toContain('value="-300.5"');expect(ceilingHtml).toContain('回転（度）');expect(ceilingHtml).not.toContain('value="0"');expect(ceilingHtml).not.toContain('type="number"');
 });
});
