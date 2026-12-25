import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createRef} from 'react';
import type {Ceiling,Fixture} from '../types';
import type {TenantDepthConceptSource,TenantDepthConceptAdmission} from '../lib/tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from '../lib/tenantFrontageGeometry';
import type {TenantDepthAuthoredCeilingAdmission} from '../lib/tenantDepthAuthoredCeilingAdmission';
import {tenantCeilingPrepKey} from '../lib/useTenantAuthoredCeilingPreparation';
import {TenantDepthConceptControls,TenantDepthConceptReadout} from './TenantDepthConceptControls';
const ceiling:Ceiling={id:'authored-ceiling',name:'登録天井',levelId:'l',x:3.8,y:9.15,width:2.9,depth:2.45,elevation:2.25,thickness:.12,materialId:'white',locked:false};
const fixture={id:'one',name:'登録レジ',levelId:'l',model:'61-830-2-1'}as Fixture,other={...fixture,id:'two',name:'登録ボード',model:'61-26-5-1'};
const source:TenantDepthConceptSource={project:{id:'synthetic'},levels:[],walls:[],openings:[],materials:[],ceilings:[ceiling],fixtures:[],obstacles:[]};
const master={edges:[{edgeId:'e',levelId:'l',components:[]}]}as unknown as TenantFrontageGeometryMaster;
const never=()=>{throw Error('no default preparing or mutation')};
const opts={status:{stage:'idle' as const},restoreRef:createRef<HTMLButtonElement>(),onPrepare:never,onStart:never,onCancel:never};
const render=(s:TenantDepthConceptSource,enabled=true)=>renderToStaticMarkup(<TenantDepthConceptControls source={s} master={master} disabled={false} startRef={createRef<HTMLButtonElement>()} onStart={never} ceilingControls={enabled?opts:undefined}/>);
it('one source ceiling is explicit blank, closed; no automatic acquisition or writes',()=>{
 const before=JSON.stringify(source),h=render(source);expect(h).toContain('登録天井参考（試験）');expect(h).toContain('登録天井参考 対象天井');expect(h).toContain('FL2250mm');expect(h).toMatch(/<button[^>]*disabled=""[^>]*>登録天井参考を準備/);expect(h).toMatch(/<button[^>]*disabled=""[^>]*>登録天井実WebGL検証を開始/);expect(h).not.toMatch(/<details[^>]*\sopen/);expect(JSON.stringify(source)).toBe(before);
});
it('pair requires two additional blank explicit IDs; old no-ceiling source remains same',()=>{
 const h=render({...source,fixtures:[fixture,other]});expect(h).toContain('登録天井参考 対象登録什器 1');expect(h).toContain('登録天井参考 対象登録什器 2');expect(render({...source,ceilings:[]})).not.toContain('登録天井参考を準備');expect(render(source,false)).not.toContain('登録天井参考を準備');
});
it('preparation key changes on source selection and explicit identifiers',()=>{
 const s={commonAreaId:'a',frontEntranceId:'e',wallId:'w',passageId:'p',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60 as const},q={ceilingId:'c',fixtureIds:['one','two']};expect(tenantCeilingPrepKey(s,q)).not.toBe(tenantCeilingPrepKey(s,{...q,ceilingId:'d'}));expect(tenantCeilingPrepKey(s,q)).not.toBe(tenantCeilingPrepKey(s,{...q,fixtureIds:['two','one']}));expect(tenantCeilingPrepKey(s,q)).not.toBe(tenantCeilingPrepKey({...s,stationMm:2801},q));
});
it('readout names true authored dimensions, material and unverified scope—not physical PBR',()=>{
 const d={viewpoint:{camera:{stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60},framing:{stationCoverageRatio:.332,allKnownAuthoredReferencesFullyFramed:false}},interior:{wallId:'w',wallLengthMm:6000,wallThicknessMm:120,wallHeightMm:2600,passageId:'p',aperture:{widthMm:1400,heightMm:2100},materialSource:{name:'設計色'}},floor:{sourceGrossBoundaryAreaM2:96}}as unknown as TenantDepthConceptAdmission;
 const c={ceilingId:ceiling.id,name:ceiling.name,source:{widthMm:2900,depthMm:2450,undersideFlMm:2250,topFlMm:2370,thicknessMm:120},footprintAreaM2:7.105,material:{name:'登録天井色',baseColor:'#f5f3ed'},roster:null}as unknown as TenantDepthAuthoredCeilingAdmission['manifest'];
 expect(renderToStaticMarkup(<TenantDepthConceptReadout depth={d}/>)).not.toContain('登録天井：');const h=renderToStaticMarkup(<TenantDepthConceptReadout depth={d} ceiling={c}/>);expect(h).toContain('登録天井：');expect(h).toContain('FL2250');expect(h).toContain('2370');expect(h).toContain('120mm');expect(h).toContain('#f5f3ed');expect(h).toContain('実材・施工・測光未認証');
});
