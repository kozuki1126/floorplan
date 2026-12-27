import {describe,expect,it} from 'vitest';
import type {Point,ProjectFootprintV4,TenantContextV1} from '../types';
import {deriveTenantExteriorScopeV1} from './tenantExteriorScopeV1';

const ring=(x=0,y=0,w=8.4,h=10.8):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const evidence={state:'unknown'} as const;
const context=(points=ring(),levelId='l2'):TenantContextV1=>{
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId,facilityName:'架空駅ビル',unitName:'A-08',evidence,vertices,
  edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===2?'mall-front':'unknown',owner:'unknown',evidence})),
  primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const set=(points:Point[],suffix='base')=>({id:'set-'+suffix,regions:[{id:'region-'+suffix,outer:{id:'outer-'+suffix,points},holes:[]}]});
const footprint=(points=ring()):ProjectFootprintV4=>({schemaVersion:4,coordinateUnit:'m',base:set(points),levelOverrides:[]});
const levels=[{id:'l1'},{id:'l2'}];
const derive=(tenantContext:TenantContextV1|undefined,shape:ProjectFootprintV4|undefined=footprint(),id='l2')=>deriveTenantExteriorScopeV1({tenantContext,footprint:shape},levels,id);
describe('tenant ordinary-envelope scope readout',()=>{
 it('standalone and a valid different level do not relabel ordinary facade',()=>{
  expect(derive(undefined)).toEqual({kind:'standalone'});
  expect(derive(context(),footprint(),'l1')).toEqual({kind:'foreign-level'});
 });
 it('coincident fictional 8.4×10.8m at l2 is only coordinate identity; no owner or approval inference',()=>{
  const ctx=context(),shape=footprint(),snapshot=JSON.stringify([ctx,shape]);
  expect(derive(ctx,shape)).toEqual({kind:'coincident',scope:'ordinary-envelope-reference-only',ownership:'not-assessed',approval:'not-assessed'});
  expect(JSON.stringify([ctx,shape])).toBe(snapshot);
 });
 it('ignores starting vertex and winding but never changes authored IDs',()=>{
  const p=ring();const rotated=[...p.slice(2),...p.slice(0,2)].reverse();
  expect(derive(context(rotated),footprint()).kind).toBe('coincident');
 });
 it('offset or different width, even one tenth-mm, does not assert identical',()=>{
  expect(derive(context(ring(0,0,8.4001,10.8))).kind).toBe('not-identical');
  expect(derive(context(),footprint(ring(.001,0))).kind).toBe('not-identical');
 });
 it('raw v4 submillimetre normalization cannot silently prove coincidence',()=>{
  expect(derive(context(),footprint(ring(0,0,8.4001,10.8))).kind).toBe('unconfirmed');
 });
 it('complex footprint or collinear differing segmentation never claims equality',()=>{
  const shape=footprint();shape.base.regions[0].holes.push({id:'hole',points:ring(1,1,2,2).reverse()});
  expect(derive(context(),shape).kind).toBe('not-identical');
  const p=ring();p.splice(1,0,{x:4.2,y:0});
  expect(derive(context(p),footprint()).kind).toBe('not-identical');
 });
 it('uses current exact explicit level override rather than unrelated base',()=>{
  const shape=footprint(ring(0,0,20,20));shape.levelOverrides=[{id:'override-l2',levelId:'l2',footprint:set(ring(),'l2')}];
  expect(derive(context(),shape).kind).toBe('coincident');
  expect(derive(context(),{...shape,levelOverrides:[]}).kind).toBe('not-identical');
 });
 it('invalid context, active level or absent explicit v4 fail closed',()=>{
  const ctx=context();ctx.primaryFrontEdgeId='missing';
  expect(derive(ctx).kind).toBe('unconfirmed');
  expect(derive(context(),footprint(),'missing').kind).toBe('unconfirmed');
  expect(deriveTenantExteriorScopeV1({tenantContext:context()},levels,'l2').kind).toBe('unconfirmed');
  expect(deriveTenantExteriorScopeV1({tenantContext:context(),footprint:footprint()},[{id:'l2'},{id:'l2'}],'l2').kind).toBe('unconfirmed');
  const bad=footprint();bad.base.regions[0].outer.points[1]={x:0,y:0};expect(derive(context(),bad).kind).toBe('unconfirmed');
 });
 it('explicit fictional shared role and known evidence still do not imply rights',()=>{
  const ctx=context();ctx.edges[2].owner='shared';ctx.evidence={state:'reference',label:'架空資料',documentRef:'FIC-A-05'};
  expect(derive(ctx)).toEqual({kind:'coincident',scope:'ordinary-envelope-reference-only',ownership:'not-assessed',approval:'not-assessed'});
 });
});
