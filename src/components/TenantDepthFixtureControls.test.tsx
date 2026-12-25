import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createRef} from 'react';
import type {Fixture} from '../types';
import type {TenantFrontageGeometryMaster} from '../lib/tenantFrontageGeometry';
import type {TenantDepthConceptSource,TenantDepthConceptAdmission} from '../lib/tenantDepthConceptAdmission';
import type {TenantDepthFixtureAdmission} from '../lib/tenantDepthFixtureAdmission';
import {TenantDepthConceptControls,TenantDepthConceptReadout} from './TenantDepthConceptControls';
const fixture:Fixture={id:'authored-bl007',name:'切欠きレジ',kind:'counter',levelId:'l',assetPresetId:'storeexpress-61-830-2-1-white-cutaway-h900-reference',shapeKey:'checkout-cutaway-open-reference',manufacturer:'ストア・エキスプレス',model:'61-830-2-1',sourceUrl:'https://www.store-express.com/shop/g/g61-830-2-1/',placementMode:'floor',x:4.2,y:10,width:1.2,depth:.6,height:.9,rotation:0,color:'#fff',phase:'new',locked:false};
const source:TenantDepthConceptSource={project:{id:'synthetic'},levels:[],walls:[],openings:[],materials:[],fixtures:[fixture],obstacles:[]};
const master={edges:[{edgeId:'e',levelId:'l',components:[]}]} as unknown as TenantFrontageGeometryMaster;
const never=()=>{throw Error('server render must not prepare or start')};
const controls={status:{stage:'idle' as const},restoreRef:createRef<HTMLButtonElement>(),onPrepare:never,onStart:never,onCancel:never};
it('single authored reference is opt-in blank, initially closed, explicit two-phase and no mutation',()=>{
 const before=JSON.stringify(source),html=renderToStaticMarkup(<TenantDepthConceptControls source={source} master={master} disabled={false} startRef={createRef<HTMLButtonElement>()} onStart={never} fixtureControls={controls}/>);
 expect(html).toContain('1点実什器参考（Far・試験）');expect(html).toContain('表示なし（既定）');expect(html).toContain('authored-bl007');expect(html).toMatch(/<button[^>]*disabled=""[^>]*>単体実什器参考を準備/);expect(html).toMatch(/<button[^>]*disabled=""[^>]*>単体実什器実WebGL検証を開始/);expect(html).not.toMatch(/<details[^>]*\sopen/);expect(JSON.stringify(source)).toBe(before);
});
it('zero authored fixtures preserves original M7-only control',()=>{
 const html=renderToStaticMarkup(<TenantDepthConceptControls source={{...source,fixtures:[]}} master={master} disabled={false} startRef={createRef<HTMLButtonElement>()} onStart={never} fixtureControls={controls}/>);
 expect(html).toContain('内装奥行き実WebGL検証を開始');expect(html).not.toContain('単体実什器参考を準備');
});
it('fixture readout explicitly names original Far scope and limitations without altering default',()=>{
 const depth={viewpoint:{camera:{stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60},framing:{stationCoverageRatio:.332,allKnownAuthoredReferencesFullyFramed:false}},interior:{wallId:'w',wallLengthMm:6000,wallThicknessMm:120,wallHeightMm:2600,passageId:'o',aperture:{widthMm:1400,heightMm:2100},materialSource:{name:'設計色参考'}},floor:{sourceGrossBoundaryAreaM2:96}}as unknown as TenantDepthConceptAdmission;
 const m={model:fixture.model,fixtureId:fixture.id,widthMm:1200,depthMm:600,heightMm:900}as TenantDepthFixtureAdmission['manifest'];
 expect(renderToStaticMarkup(<TenantDepthConceptReadout depth={depth}/>)).not.toContain('登録什器1点：');
 const html=renderToStaticMarkup(<TenantDepthConceptReadout depth={depth} fixture={m}/>);expect(html).toContain('登録什器1点：');expect(html).toContain('Far原本・参考PBR照明');expect(html).toContain('実材・支持・施工・操作未認証');
});
