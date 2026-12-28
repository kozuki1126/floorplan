import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {DesignAuthorityDisclosure} from './DesignAuthorityDisclosure';
import {deriveDesignAuthorityStatus} from '../lib/designAuthorityStatus';
import {parseDocument} from '../lib/storage';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from '../lib/businessSampleDocument';
import type {FloorplanDocument} from '../types';
const A=new URL('../../evidence/fictional-store-audit-20261227/ramen.floorplan.json',import.meta.url);
const LEVEL='level_ground',Z='zone-fictional-ramen-yoru-kitchen',W='private-test-b1-wall',O='private-test-b1-passage';
function original(){const d=parseDocument(readFileSync(A,'utf8'));if(!d)throw Error('exact fixture import unavailable');return d;}
const zone=(d:FloorplanDocument)=>d.zones.find(z=>z.id===Z)!;
function b1(){const d=original();d.walls.push({id:W,name:'Private test wall',levelId:LEVEL,start:{x:0,y:3.8},end:{x:8,y:3.8},thickness:.09,height:2.8,baseOffset:0,phase:'new',locked:false});d.openings.push({id:O,name:'Private test passage',kind:'passage',hostWallId:W,offset:4,width:2.88,height:2.12,sillHeight:0,handing:'left',operation:'none',locked:false});zone(d).frontWallAuthorityV1={wallId:W,openingIds:[O]};return d;}
const render=(d:FloorplanDocument,pending=false,id=LEVEL)=>renderToStaticMarkup(<DesignAuthorityDisclosure document={d} activeLevelId={id} pending={pending}/>);
const summary=(s:string)=>s.slice(s.indexOf('<summary'),s.indexOf('</summary>')+10);
describe('native architecture authority and requirement reference, compact read only',()=>{
 it('raw YORU counts and native ledger, CG reference is source candidate not actual opening',()=>{
  const d=original(),before=JSON.stringify(d),r=deriveDesignAuthorityStatus(d,LEVEL);
  expect(r).toMatchObject({status:'source-reference',walls:1,openings:3,ceilings:0,referenceCandidates:1,unconfirmedBoundaries:0,needs:{state:'original-ledger',count:5,p0:3},boundaries:[{id:Z,state:'legacy-cg-reference-candidate',linkedOpeningIds:[]}]});
  const h=render(d),s=summary(h);expect(s).toContain('正本');expect(s).toContain('壁1');expect(s).toContain('開口3');expect(s).toContain('天井0');expect(s).toContain('CG参考候補 1区画');expect(s).toContain('元未配置 5');expect(s).toContain('描画・施工未確認');
  expect(h).not.toMatch(/<details[^>]*\sopen(?:=|\s|>)/);expect(s).not.toContain('麺ゆで機');
  expect(h).toContain('麺ゆで機');expect(h).toContain('提供カウンター');expect(h).toContain('BL-022');expect(h).toContain('正本天井なし');expect(JSON.stringify(d)).toBe(before);
 });
 it('explicit native front only; edited requirement source remains stale and other legacy edges not described as authored',()=>{
  const d=b1(),before=JSON.stringify(d);expect(deriveDesignAuthorityStatus(d,LEVEL)).toMatchObject({status:'source-reference',walls:2,openings:4,referenceCandidates:1,needs:{state:'edited-ledger',count:5},boundaries:[{id:Z,state:'explicit-front-only',remainingReference:true,linkedOpeningIds:[O]}]});
  const h=render(d);expect(summary(h)).toContain('元未配置 5・要照合');expect(h).toContain('正面・明示正本／他辺はCG参考候補');expect(h).toContain(O);expect(JSON.stringify(d)).toBe(before);
 });
 it('missing ledger is unknown rather than zero; current level only and stale host fail closed',()=>{
  const d=original();delete d.project.planningReference;const r=deriveDesignAuthorityStatus(d,LEVEL);expect(r).toMatchObject({needs:{state:'no-native-ledger'}});
  expect(summary(render(d))).toContain('要件台帳なし');expect(render(d)).toContain('未配置0件を意味しません');
  const broken=b1();broken.walls=broken.walls.filter(w=>w.id!==W);expect(deriveDesignAuthorityStatus(broken,LEVEL)).toMatchObject({unassignedOpenings:1,boundaries:[{state:'authority-unconfirmed',remainingReference:false}]});
  expect(summary(render(broken))).toContain('不明 1');expect(summary(render(broken))).toContain('開口不明1（全館）');expect(render(broken)).toContain('所属不明の開口 1件');
  const other=original();other.levels.push({...other.levels[0],id:'upper',name:'Upper',elevation:3});expect(deriveDesignAuthorityStatus(other,'upper')).toMatchObject({walls:0,openings:0,ceilings:0,needs:{state:'other-level'}});
 });
 it('generated-native path, polygons, duplicate source and pending never overclaim; exact 0.1mm readout',()=>{
  const d=original();zone(d).width=7.9999;expect(render(d)).toContain('W7999.9 × D3800 mm');
  const g=original();g.walls.push({...g.walls[0],id:'za-wall-test'});expect(deriveDesignAuthorityStatus(g,LEVEL)).toMatchObject({boundaries:[{state:'authority-unconfirmed'}]});
  const p=original();zone(p).polygon=[{x:0,y:0},{x:8,y:0},{x:8,y:3.8},{x:0,y:3.8}];expect(deriveDesignAuthorityStatus(p,LEVEL)).toMatchObject({boundaries:[{state:'authority-unconfirmed'}]});
  const dup=original();dup.walls.push(dup.walls[0]);expect(deriveDesignAuthorityStatus(dup,LEVEL)).toEqual({status:'unavailable'});expect(render(dup)).toContain('設計資料・要確認');
  const h=render(original(),true);expect(h).toContain('設計資料を照合中');expect(h).not.toContain('正本 壁');
 });
 it('real built-in shelf-end and service-counter gaps are shown only from native source metadata',()=>{
  for(const [file,label] of [['mini-super-sar-es90fu-island-trial.json','両面ゴンドラ・エンド部材'],['bakery-equipment-line.json','販売カウンター残余幅1000mm・隙間100mm']]){
   const raw=readFileSync(new URL('../../assets/samples/'+file,import.meta.url),'utf8'),d=buildBusinessSampleDocument(JSON.parse(raw) as BusinessSampleManifest).document;
   const before=JSON.stringify(d),h=render(d);expect(h).toContain(label);expect(summary(h)).not.toContain(label);expect(h).toContain('充足・機器動作は未判定');expect(JSON.stringify(d)).toBe(before);
  }
 });
 it('native summary only, existing editor key propagation control, no commands or hidden warning',()=>{
  const c=readFileSync(new URL('./DesignAuthorityDisclosure.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('./DesignAuthorityDisclosure.css',import.meta.url),'utf8');
  expect(c).toContain("event.key==='Enter'||event.key===' '||event.code==='Space'");expect(c).not.toContain('event.preventDefault');expect(c).not.toContain("event.key==='Escape'");
  expect(css).toContain('min-height:44px');expect(css).not.toContain('font-size:');expect(css).not.toContain('overflow:hidden');
  const h=render(original());expect(h).not.toContain('<button');expect(h).not.toContain('<input');expect(h).not.toContain('role="button"');expect(summary(h)).toContain('描画・施工未確認');
 });
});
