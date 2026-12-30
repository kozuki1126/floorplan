import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument} from '../types';
import type {UtilityReferenceScopeV1} from '../lib/utilityReferencePointLayerV1';
import {deriveUtilityReferenceLayerV2} from '../lib/utilityReferencePointLayerV2';
import {deriveUtilityReferenceLayerV3,handwashReferenceVisibleV3} from '../lib/utilityReferencePointLayerV3';
import {UtilityReferenceDisclosureV2,UtilityReferencePlanLayerV2} from './UtilityReferenceLayerV2';
import {UtilityReferenceDisclosureV3,UtilityReferencePlanLayerV3} from './UtilityReferenceLayerV3';
const samples=[
 ['East34','/tmp/jwe400-east34-b1-native-worker-actual-v1/output/east34-B-native.json','ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d','fixture-fictional-cafe-morning-light-wash',[3700,495],[3700,465]],
 ['YORU','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1','fixture-fictional-ramen-yoru-wash',[6300,495],[6300,465]]
] as const;
const h=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
function scope(d:FloorplanDocument,id:string):UtilityReferenceScopeV1{return {document:d,activeLevelId:'level_ground',selection:{type:'fixture',id},selections:[{type:'fixture',id}],sceneEligible:true,replacementEpoch:0}}
function sample(i=0){const s=samples[i]!,raw=readFileSync(s[1]);expect(h(raw)).toBe(s[2]);return {s,raw,scope:scope(JSON.parse(raw.toString()) as FloorplanDocument,s[3])}}
const mm=(v:number)=>Math.round(v*1e6)/1000;
for(let i=0;i<samples.length;i++)it(samples[i]![0]+' exact native source reference only, supply plan point unknown',()=>{
 const a=sample(i),before=JSON.stringify(a.scope.document),r=deriveUtilityReferenceLayerV3(a.scope);if(r.status!=='handwash-reference-only')throw Error(r.status);
 const p=r.point;expect([mm(p.officialX),mm(p.officialY)]).toEqual(a.s[4]);expect([mm(p.cgProxyX),mm(p.cgProxyY)]).toEqual(a.s[5]);
 expect([p.sourceZ,p.connectionId,p.connectionStatus,p.doNotAutoConnect,p.proxyMinusOfficialLocalYmm]).toEqual([null,null,'UNVERIFIED',true,-30]);
 expect(r.supplyDatum).toEqual({localLateralXmm:300,planYmm:null,sourceFLmm:970,actualSupplyKind:null,connectionId:null,drawnPlanPoint:false,sourceNominalSiteCatalog:'15A',sourceDrawingThread:'G1/2'});
 expect(r.drainNominal).toEqual({officialSiteTable:'25A',catalogAndDrawing:'50A',actualSelected:null,status:'CONFLICT_UNCONFIRMED'});
 expect(JSON.stringify(a.scope.document)).toBe(before);expect(readFileSync(a.s[1])).toEqual(a.raw);
});
it('drain rotates around fixture centre; partial supply datum never transformed into a point',()=>{
 const {scope:s}=sample(),f=s.document.fixtures.find(q=>q.id===s.selection?.id)!;f.rotation=180;
 let r=deriveUtilityReferenceLayerV3(s);if(r.status!=='handwash-reference-only')throw Error(r.status);
 expect([mm(r.point.officialX),mm(r.point.officialY),mm(r.point.cgProxyX),mm(r.point.cgProxyY)]).toEqual([3700,455,3700,485]);
 f.rotation=90;r=deriveUtilityReferenceLayerV3(s);if(r.status!=='handwash-reference-only')throw Error(r.status);
 expect([mm(r.point.officialX),mm(r.point.officialY),mm(r.point.cgProxyX),mm(r.point.cgProxyY)]).toEqual([3680,475,3710,475]);
 f.rotation=37;r=deriveUtilityReferenceLayerV3(s);if(r.status!=='handwash-reference-only')throw Error(r.status);
 expect(Math.hypot(r.point.officialX-r.point.cgProxyX,r.point.officialY-r.point.cgProxyY)).toBeCloseTo(.03,10);
 expect(r.supplyDatum.planYmm).toBeNull();expect(r.supplyDatum.drawnPlanPoint).toBe(false);
 expect(handwashReferenceVisibleV3(r,r.scopeKey)).toBe(true);expect(handwashReferenceVisibleV3(deriveUtilityReferenceLayerV3({...s,replacementEpoch:1}),r.scopeKey)).toBe(false);
});
it('strict known SKU fail closed: dimensions/identity/asset/host and stale/unknown context',()=>{
 for(const patch of [{height:.85},{depth:.451},{manufacturer:'unknown'},{sourceUrl:'https://example.invalid'},{placementMode:'surface'},{shapeKey:'sink-double-no-backguard'},{rotation:360},{rotation:NaN},{hostWallId:'wall'},{adjustment:{kind:'custom-dimension',reason:'test'}}]){
  const {scope:s}=sample();Object.assign(s.document.fixtures.find(q=>q.id===s.selection?.id)!,patch);expect(deriveUtilityReferenceLayerV3(s).status).toBe('handwash-not-assessed');
 }
 const {scope:s}=sample();s.document.assets.find(q=>q.storageKey.startsWith('builtin:maruzen-bshd064h'))!.byteLength++;expect(deriveUtilityReferenceLayerV3(s).status).toBe('handwash-not-assessed');
 const {scope:d}=sample();d.document.fixtures.push({...d.document.fixtures.find(q=>q.id===d.selection?.id)!});expect(deriveUtilityReferenceLayerV3(d).status).toBe('handwash-not-assessed');
 const {scope:e}=sample();expect(deriveUtilityReferenceLayerV3({...e,sceneEligible:false}).status).toBe('hidden');expect(deriveUtilityReferenceLayerV3({...e,activeLevelId:'wrong'}).status).toBe('handwash-not-assessed');
});
it('V2 JWE/BS2 exact delegation, SSR byte parity and old scope key unchanged',()=>{
 const {scope:s}=sample(),noOp=()=>{throw Error('unexpected write')};
 for(const id of ['fixture-fictional-cafe-morning-light-dish','fixture-fictional-cafe-morning-light-sink']){
  const q=scope(s.document,id),v2=deriveUtilityReferenceLayerV2(q),v3=deriveUtilityReferenceLayerV3(q);expect(v3).toEqual(v2);
  if(v2.status!=='reference-only'&&v2.status!=='sink-reference-only')throw Error(v2.status);
  for(const key of [null,v2.scopeKey]){
   expect(renderToStaticMarkup(<UtilityReferenceDisclosureV3 result={v3} requestedScopeKey={key} onRequestScopeKey={noOp}/>)).toBe(renderToStaticMarkup(<UtilityReferenceDisclosureV2 result={v2} requestedScopeKey={key} onRequestScopeKey={noOp}/>));
   expect(renderToStaticMarkup(<svg><UtilityReferencePlanLayerV3 result={v3} requestedScopeKey={key} scale={500}/></svg>)).toBe(renderToStaticMarkup(<svg><UtilityReferencePlanLayerV2 result={v2} requestedScopeKey={key} scale={500}/></svg>));
  }
 }
});
it('compact summary conflict; no generated supply marker, source drain and distinct high-zoom CG ring only',()=>{
 const {scope:s}=sample(),r=deriveUtilityReferenceLayerV3(s);if(r.status!=='handwash-reference-only')throw Error(r.status);
 const html=renderToStaticMarkup(<UtilityReferenceDisclosureV3 result={r} requestedScopeKey={null} onRequestScopeKey={()=>{throw Error('unexpected write')}}/>);
 expect(html).toContain('25A／50A資料不一致');expect(html).toContain('口径未確定');expect(html).toContain('未接続');expect(html).toContain('平面Y不明');expect(html).toContain('FL970');expect(html).not.toContain('<details open');
 const svg=(key:string|null,scale:number)=>renderToStaticMarkup(<svg><UtilityReferencePlanLayerV3 result={r} requestedScopeKey={key} scale={scale}/></svg>);
 expect(svg(null,500)).not.toContain('handwash-utility-official-point');expect(svg('stale',500)).not.toContain('handwash-utility-official-point');expect(svg(r.scopeKey,30)).not.toContain('handwash-utility-official-point');
 const med=svg(r.scopeKey,150),high=svg(r.scopeKey,500);
 expect(med.match(/data-role="handwash-utility-official-point"/g)).toHaveLength(1);expect(med).not.toContain('handwash-utility-cg-proxy-point');expect(high.match(/data-role="handwash-utility-cg-proxy-point"/g)).toHaveLength(1);expect(high.match(/data-role="handwash-utility-official-point"/g)).toHaveLength(1);
 expect(high).toContain('pointer-events="none"');expect(high).not.toMatch(/<(line|path|polyline)/);expect(high).not.toContain('supply');
});
