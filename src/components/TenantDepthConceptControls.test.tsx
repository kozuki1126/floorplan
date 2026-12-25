import {it,expect}from 'vitest';import {renderToStaticMarkup}from 'react-dom/server';import {createRef}from 'react';
import type {TenantFrontageGeometryMaster}from '../lib/tenantFrontageGeometry';
import type {TenantDepthConceptSource,TenantDepthConceptAdmission}from '../lib/tenantDepthConceptAdmission';
import type {Wall,Opening}from '../types';
import {TenantDepthConceptControls,TenantDepthConceptReadout,tenantDepthPassageChoices}from './TenantDepthConceptControls';
const wall:Wall={id:'w',name:'登録内壁',levelId:'l',start:{x:1,y:9},end:{x:7,y:9},thickness:.12,height:2.6,baseOffset:0,materialId:'mat',phase:'new',locked:false};
const passage:Opening={id:'o',name:'登録通路',hostWallId:'w',kind:'passage',offset:4.2,width:1.4,height:2.1,sillHeight:0,handing:'left',operation:'none',locked:false};
const source:TenantDepthConceptSource={project:{id:'synthetic'},levels:[],walls:[wall],openings:[passage],materials:[]};
it('closed disclosure, blank explicit fields, no auto submit; missing valid selected source remains HOLD',()=>{
 const master={edges:[]}as unknown as TenantFrontageGeometryMaster,before=JSON.stringify(source);
 const html=renderToStaticMarkup(<TenantDepthConceptControls source={source} master={master} disabled={false} startRef={createRef<HTMLButtonElement>()} onStart={()=>{throw Error('no auto start');}}/>);
 expect(html).toContain('内装奥行き参考3D（試験）');expect(html).not.toMatch(/<details[^>]*\sopen/);expect(html).toContain('HOLD');expect(html).toContain('内装参考 station mm');expect(html).toContain('内装参考 共用側距離 mm');expect(html).toContain('disabled=""');expect(JSON.stringify(source)).toBe(before);
});
it('pair requires one same-floor wall and one actual authored passage, no nearest or window fallback',()=>{
 expect(tenantDepthPassageChoices(source,'l')).toEqual([{wall,passage}]);
 expect(tenantDepthPassageChoices(source,'wrong')).toEqual([]);
 expect(tenantDepthPassageChoices({...source,walls:[wall,{...wall,id:'w2'}]},'l')).toEqual([]);
 expect(tenantDepthPassageChoices({...source,openings:[{...passage,kind:'door'}]},'l')).toEqual([]);
});

it('compact readout still exposes explicit station/offset/lens/FL, crop and full source warning disclosure',()=>{
 const depth={viewpoint:{camera:{stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60},framing:{stationCoverageRatio:.332,allKnownAuthoredReferencesFullyFramed:false}},interior:{wallId:'w',wallLengthMm:6000,wallThicknessMm:120,wallHeightMm:2600,passageId:'o',aperture:{widthMm:1400,heightMm:2100},materialSource:{name:'設計色参考'}},floor:{sourceGrossBoundaryAreaM2:96}}as unknown as TenantDepthConceptAdmission;
 const html=renderToStaticMarkup(<TenantDepthConceptReadout depth={depth}/>);expect(html).toContain('tenant-depth-mobile-lines');expect(html).toContain('station 2800');expect(html).toContain('距離 3900');expect(html).toContain('60');expect(html).toContain('33.2');expect(html).toContain('FL1600参考');expect(html).toContain('元寸法');expect(html).not.toMatch(/<details[^>]*\sopen/);expect(html).toContain('歩行は未確認');expect(html).toContain('有効・売場・賃貸面積ではない');
});
