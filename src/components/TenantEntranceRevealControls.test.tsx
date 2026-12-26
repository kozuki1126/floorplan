import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createRef} from 'react';
import {TenantEntranceRevealControls,tenantRevealPassageChoices} from './TenantEntranceRevealControls';
import {tenantDepthPassageChoices} from './TenantDepthConceptControls';
import type {TenantDepthConceptSource} from '../lib/tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from '../lib/tenantFrontageGeometry';
import type {Wall,Opening} from '../types';
const w:Wall={id:'w',name:'前壁',levelId:'l',start:{x:1,y:12},end:{x:3,y:12},thickness:.12,height:2.6,baseOffset:0,materialId:'mat',phase:'new',locked:false};
const o:Opening={id:'o',name:'前開口',hostWallId:'w',kind:'passage',offset:1,width:1.6,height:2.1,sillHeight:0,handing:'left',operation:'none',locked:false};
const source:TenantDepthConceptSource={project:{id:'test'},levels:[],walls:[w,{...w,id:'w2'}],openings:[o,{...o,id:'o2',hostWallId:'w2'}],materials:[]};
it('keeps one-wall M7 gate, separate two-wall source pairs only',()=>{
 expect(tenantDepthPassageChoices(source,'l')).toEqual([]);
 expect(tenantRevealPassageChoices(source,'l').map(p=>[p.wall.id,p.passage.id])).toEqual([['w','o'],['w2','o2']]);
 expect(tenantRevealPassageChoices({...source,walls:[w]},'l')).toEqual([]);
 expect(tenantRevealPassageChoices({...source,openings:[o,{...o,id:'o2',hostWallId:'w2',kind:'door'}]},'l')).toHaveLength(1);
 expect(tenantRevealPassageChoices(source,'wrong')).toEqual([]);
});
it('blank closed explicit control holds and never auto prepares or writes',()=>{
 const before=JSON.stringify(source),master={edges:[]} as unknown as TenantFrontageGeometryMaster;
 const html=renderToStaticMarkup(<TenantEntranceRevealControls source={source} master={master} disabled={false} status={{stage:'idle'}} restoreRef={createRef<HTMLButtonElement>()} onPrepare={()=>{throw Error('no auto');}} onStart={()=>{throw Error('no auto');}} onCancel={()=>{throw Error('no auto');}}/>);
 expect(html).toContain('登録入口壁の厚み参考3D');expect(html).toContain('HOLD');expect(html).not.toMatch(/<details[^>]*\sopen/);expect(html.match(/disabled=""/g)).toHaveLength(2);expect(html).toContain('通常出力未認証');expect(JSON.stringify(source)).toBe(before);
});

