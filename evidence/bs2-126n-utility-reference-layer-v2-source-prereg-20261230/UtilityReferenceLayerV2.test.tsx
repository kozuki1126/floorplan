import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument} from '../types';
import {deriveUtilityReferenceLayerV1,type UtilityReferenceScopeV1} from '../lib/utilityReferencePointLayerV1';
import {deriveUtilityReferenceLayerV2,sinkReferenceVisibleV2} from '../lib/utilityReferencePointLayerV2';
import {UtilityReferenceDisclosureV1,UtilityReferencePlanLayerV1} from './UtilityReferenceLayerV1';
import {UtilityReferenceDisclosureV2,UtilityReferencePlanLayerV2} from './UtilityReferenceLayerV2';

const samples=[
 ['East34','/tmp/jwe400-east34-b1-native-worker-actual-v1/output/east34-B-native.json','ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d','fixture-fictional-cafe-morning-light-sink',[[1610,605],[2190,605]],[[1610,575],[2190,575]]],
 ['YORU','/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1','fixture-fictional-ramen-yoru-sink',[[4910,605],[5490,605]],[[4910,575],[5490,575]]],
 ['MUGI','/tmp/hr120bt-mugi-native-worker-actual-v1/output/mugi-B-native.json','5505e1c16bf0edde73fce80f63c37664fa033d644b1f292ca3a15c2d44d60846','fixture-fictional-bakery-mugi-20261227-sink',[[6760,705],[7340,705]],[[6760,675],[7340,675]]],
 ['HIBIKI','/tmp/hr120bt-hibiki-b1-native-worker-actual-v1/output/hibiki-B-native.json','f5274f5a457b04b7b70ccdb167a4721e80625dc292ddc6198e426c721e756be7','fixture-fictional-mini-super-hibiki-20261227-sink',[[10360,705],[10940,705]],[[10360,675],[10940,675]]]
] as const;
const h=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
function fixtureScope(d:FloorplanDocument,id:string):UtilityReferenceScopeV1{return {document:d,activeLevelId:'level_ground',selection:{type:'fixture',id},selections:[{type:'fixture',id}],sceneEligible:true,replacementEpoch:0}}
function readSample(k=0){const s=samples[k]!,raw=readFileSync(s[1]);expect(h(raw)).toBe(s[2]);return {s,raw,scope:fixtureScope(JSON.parse(raw.toString()) as FloorplanDocument,s[3])}};
const mm=(v:number)=>Math.round(v*1e6)/1000;
for(let i=0;i<samples.length;i++)it(samples[i]![0]+' exact existing native source and separate official/CG centers',()=>{
 const {s,raw,scope}=readSample(i),before=JSON.stringify(scope.document),r=deriveUtilityReferenceLayerV2(scope);
 expect(r.status).toBe('sink-reference-only');if(r.status!=='sink-reference-only')throw Error(r.status);
 expect(r.points.map(p=>[mm(p.officialX),mm(p.officialY)])).toEqual(s[4]);expect(r.points.map(p=>[mm(p.cgProxyX),mm(p.cgProxyY)])).toEqual(s[5]);
 expect(r.waterInlet).toBeNull();expect(r.points.map(p=>[p.sourceZ,p.connectionId,p.connectionStatus,p.doNotAutoConnect,p.proxyMinusOfficialLocalYmm])).toEqual([[null,null,'UNVERIFIED',true,-30],[null,null,'UNVERIFIED',true,-30]]);
 expect(JSON.stringify(scope.document)).toBe(before);expect(readFileSync(s[1])).toEqual(raw);
});
it('same-center transform 180 and arbitrary angle; CG/source delta stays 30mm',()=>{
 const {scope}=readSample(),f=scope.document.fixtures.find(q=>q.id===scope.selection?.id)!;
 f.rotation=180;let r=deriveUtilityReferenceLayerV2(scope);if(r.status!=='sink-reference-only')throw Error(r.status);
 expect(r.points.map(p=>[mm(p.officialX),mm(p.officialY),mm(p.cgProxyX),mm(p.cgProxyY)])).toEqual([[2190,495,2190,525],[1610,495,1610,525]]);
 f.rotation=37;r=deriveUtilityReferenceLayerV2(scope);if(r.status!=='sink-reference-only')throw Error(r.status);
 r.points.forEach(p=>expect(Math.hypot(p.officialX-p.cgProxyX,p.officialY-p.cgProxyY)).toBeCloseTo(.03,10));
 expect(sinkReferenceVisibleV2(r,null)).toBe(false);expect(sinkReferenceVisibleV2(r,r.scopeKey)).toBe(true);
 expect(sinkReferenceVisibleV2(deriveUtilityReferenceLayerV2({...scope,replacementEpoch:1}),r.scopeKey)).toBe(false);
});
it('known invalid sinks fail closed: wrong SKU identity, envelope, host/adjustment, duplicate or wrong asset',()=>{
 const patches=[{width:1.201},{manufacturer:'unknown'},{sourceUrl:'https://example.invalid'},{placementMode:'surface'},{rotation:360},{rotation:NaN},{supportFixtureId:'other'},{adjustment:{kind:'custom-dimension',reason:'test'}}];
 for(const patch of patches){const {scope}=readSample();Object.assign(scope.document.fixtures.find(f=>f.id===scope.selection?.id)!,patch);expect(deriveUtilityReferenceLayerV2(scope).status).toBe('sink-not-assessed');}
 for(const change of [(s:UtilityReferenceScopeV1)=>s.document.assets.splice(s.document.assets.findIndex(a=>a.storageKey.startsWith('builtin:maruzen-bs2-126n')),1),
 (s:UtilityReferenceScopeV1)=>s.document.assets.find(a=>a.storageKey.startsWith('builtin:maruzen-bs2-126n'))!.byteLength++,
 (s:UtilityReferenceScopeV1)=>s.document.fixtures.push({...s.document.fixtures.find(f=>f.id===s.selection?.id)!})]){
 const {scope}=readSample();change(scope);expect(deriveUtilityReferenceLayerV2(scope).status).toBe('sink-not-assessed');}
 const {scope}=readSample();expect(deriveUtilityReferenceLayerV2({...scope,sceneEligible:false}).status).toBe('hidden');
});
it('V1 exact delegation: actual JWE source and all existing non-sink returns/SSR byte parity',()=>{
 const {scope}=readSample(),j=fixtureScope(scope.document,'fixture-fictional-cafe-morning-light-dish');
 const r1=deriveUtilityReferenceLayerV1(j),r2=deriveUtilityReferenceLayerV2(j);expect(r2).toEqual(r1);if(r1.status!=='reference-only')throw Error(r1.status);
 const noOp=()=>{throw Error('unexpected write')};
 for(const key of [null,r1.scopeKey]){
 expect(renderToStaticMarkup(<UtilityReferenceDisclosureV2 result={r2} requestedScopeKey={key} onRequestScopeKey={noOp}/>)).toBe(renderToStaticMarkup(<UtilityReferenceDisclosureV1 result={r1} requestedScopeKey={key} onRequestScopeKey={noOp}/>));
 expect(renderToStaticMarkup(<svg><UtilityReferencePlanLayerV2 result={r2} requestedScopeKey={key} scale={150}/></svg>)).toBe(renderToStaticMarkup(<svg><UtilityReferencePlanLayerV1 result={r1} requestedScopeKey={key} scale={150}/></svg>));
 }
 const jf=j.document.fixtures.find(q=>q.id===j.selection?.id)!;jf.width=.61;expect(deriveUtilityReferenceLayerV2(j)).toEqual(deriveUtilityReferenceLayerV1(j));
 expect(deriveUtilityReferenceLayerV2({...j,sceneEligible:false})).toEqual(deriveUtilityReferenceLayerV1({...j,sceneEligible:false}));
});
it('compact closed warning with no connection action; official markers and distinct CG rings only high magnification',()=>{
 const {scope}=readSample(),r=deriveUtilityReferenceLayerV2(scope);if(r.status!=='sink-reference-only')throw Error(r.status);
 const html=renderToStaticMarkup(<UtilityReferenceDisclosureV2 result={r} requestedScopeKey={null} onRequestScopeKey={()=>{throw Error('unexpected write')}}/>);
 expect(html).toContain('給水口／高さ不明');expect(html).toContain('30 mm差');expect(html).toContain('未接続');expect(html).not.toContain('<details open');expect(html).not.toContain('接続する');
 const svg=(key:string|null,scale:number)=>renderToStaticMarkup(<svg><UtilityReferencePlanLayerV2 result={r} requestedScopeKey={key} scale={scale}/></svg>);
 expect(svg(null,500)).not.toContain('sink-utility-official-point');expect(svg('stale',500)).not.toContain('sink-utility-official-point');expect(svg(r.scopeKey,30)).not.toContain('sink-utility-official-point');
 const middle=svg(r.scopeKey,150),high=svg(r.scopeKey,500);
 expect(middle.match(/data-role="sink-utility-official-point"/g)).toHaveLength(2);expect(middle).not.toContain('sink-utility-cg-proxy-point');
 expect(high.match(/data-role="sink-utility-official-point"/g)).toHaveLength(2);expect(high.match(/data-role="sink-utility-cg-proxy-point"/g)).toHaveLength(2);expect(high).toContain('pointer-events="none"');expect(high).not.toMatch(/<(line|path|polyline)/);
});
