import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {UtilityReferenceDisclosureV1,UtilityReferencePlanLayerV1} from './UtilityReferenceLayerV1';

import type {FloorplanDocument,Fixture,AssetModel,FixtureTypeDefinition,Level} from '../types';
import {deriveUtilityReferenceLayerV1,utilityReferenceVisibleV1,JWE_UTILITY_REFERENCE_V1 as S,type UtilityReferenceScopeV1} from '../lib/utilityReferencePointLayerV1';
const token=S.presetId+'-'+S.revision+'-near-'+S.nearSha.slice(0,12);
function utilityTestScope():UtilityReferenceScopeV1{
 const f:Fixture={id:'jwe',name:S.model,kind:'custom',levelId:'l',assetPresetId:S.presetId,fixtureTypeId:'t',manufacturer:S.manufacturer,model:S.model,sourceUrl:S.sourceUrl,shapeKey:'dishwasher-undercounter',placementMode:'floor',phase:'new',x:2.65,y:.25,width:.6,depth:.6,height:.8,rotation:0,color:'#999',locked:false};
 const t:FixtureTypeDefinition={id:'t',name:S.model,manufacturer:S.manufacturer,model:S.model,width:.6,depth:.6,height:.8,assetModelId:'builtin-'+token,frontClearance:.9,sideClearance:.1,utilities:[]};
 const a:AssetModel={id:'builtin-'+token,name:S.model,mimeType:'model/gltf-binary',storageKey:'builtin:'+token,byteLength:S.bytes,updatedAt:'2026-12-30T00:00:00Z'};
 const l:Level={id:'l',name:'1F',elevation:0,height:2.8,locked:false};
 const d={app:'floorplan',version:4,project:{id:'synthetic'},fixtures:[f],fixtureTypes:[t],assets:[a],levels:[l]} as unknown as FloorplanDocument;
 return {document:d,activeLevelId:'l',selection:{type:'fixture',id:'jwe'},selections:[{type:'fixture',id:'jwe'}],sceneEligible:true,replacementEpoch:0};
}
const xy=(s:UtilityReferenceScopeV1)=>{const r=deriveUtilityReferenceLayerV1(s);if(r.status!=='reference-only')throw Error(r.status);return r.points.map(p=>[Math.round(p.x*1e6)/1000,Math.round(p.y*1e6)/1000]);};
describe('JWE manufacturer utility plan point readout source-only',()=>{
 it('exact 0 and 180 source-reference transform, no data writes',()=>{
  const s=utilityTestScope(),before=JSON.stringify(s.document);expect(xy(s)).toEqual([[2785,381],[3107,381]]);expect(JSON.stringify(s.document)).toBe(before);
  s.document.fixtures[0]!.rotation=180;const b=JSON.stringify(s.document);expect(xy(s)).toEqual([[3115,719],[2793,719]]);expect(JSON.stringify(s.document)).toBe(b);
  const r=deriveUtilityReferenceLayerV1(s);if(r.status!=='reference-only')throw Error(r.status);expect(r.points.map(p=>[p.z,p.connectionId,p.connectionStatus,p.doNotAutoConnect])).toEqual([[null,null,'UNVERIFIED',true],[null,null,'UNVERIFIED',true]]);
 });
 it('rotation around center at 90, arbitrary 30 and translation',()=>{
  const s=utilityTestScope(),f=s.document.fixtures[0]!;f.rotation=90;expect(xy(s)).toEqual([[3119,385],[3119,707]]);
  f.rotation=30;const r=deriveUtilityReferenceLayerV1(s);if(r.status!=='reference-only')throw Error(r.status);const a=r.points[0]!;
  expect(Math.hypot(a.x-2.95,a.y-.55)).toBeCloseTo(Math.hypot(.165,.169),10);
  f.x+=.0001;f.y+=.1234;const rr=deriveUtilityReferenceLayerV1(s);if(rr.status!=='reference-only')throw Error(rr.status);expect(rr.points[0]!.x-a.x).toBeCloseTo(.0001,10);expect(rr.points[0]!.y-a.y).toBeCloseTo(.1234,10);
 });
 it('unknown SKU never classified as clear and known invalid fails closed',()=>{
  const s=utilityTestScope();s.document.fixtures[0]!.assetPresetId='unknown';expect(deriveUtilityReferenceLayerV1(s).status).toBe('not-applicable');
  for(const patch of [{width:.601},{height:.82},{rotation:360},{rotation:NaN},{x:NaN},{placementMode:'surface'},{manufacturer:'unknown'},{sourceUrl:'https://example.invalid'},{hostWallId:'w'},{phase:'demolish'},{adjustment:{kind:'custom-dimension',reason:'fixture'}}]){
   const q=utilityTestScope();Object.assign(q.document.fixtures[0]!,patch);expect(deriveUtilityReferenceLayerV1(q).status).toBe('not-assessed');
  }
 });
 it('asset/type claims missing, mismatched or duplicate cannot produce points',()=>{
  for(const mutate of [(s:UtilityReferenceScopeV1)=>s.document.assets.splice(0),(s:UtilityReferenceScopeV1)=>s.document.assets[0]!.byteLength++,(s:UtilityReferenceScopeV1)=>s.document.assets.push({...s.document.assets[0]!}),(s:UtilityReferenceScopeV1)=>s.document.fixtureTypes[0]!.width=.599,(s:UtilityReferenceScopeV1)=>s.document.fixtureTypes.push({...s.document.fixtureTypes[0]!}),(s:UtilityReferenceScopeV1)=>s.document.fixtures.push({...s.document.fixtures[0]!}),(s:UtilityReferenceScopeV1)=>s.document.fixtures.push({...s.document.fixtures[0]!,id:'child',supportFixtureId:'jwe'})]){
   const s=utilityTestScope();mutate(s);expect(deriveUtilityReferenceLayerV1(s).status).toBe('not-assessed');
  }
 });
 it('only current single selected eligible level/scene, replacement epoch guard',()=>{
  const s=utilityTestScope(),r=deriveUtilityReferenceLayerV1(s);if(r.status!=='reference-only')throw Error(r.status);
  expect(utilityReferenceVisibleV1(r,null)).toBe(false);expect(utilityReferenceVisibleV1(r,r.scopeKey)).toBe(true);
  expect(deriveUtilityReferenceLayerV1({...s,sceneEligible:false}).status).toBe('hidden');expect(deriveUtilityReferenceLayerV1({...s,selections:[]}).status).toBe('hidden');
  expect(deriveUtilityReferenceLayerV1({...s,activeLevelId:'wrong'}).status).toBe('not-assessed');
  const next=deriveUtilityReferenceLayerV1({...s,replacementEpoch:1});expect(utilityReferenceVisibleV1(next,r.scopeKey)).toBe(false);
 });
});
it('closed disclosure retains unconnected warning and no network action',()=>{
 const r=deriveUtilityReferenceLayerV1(utilityTestScope());const html=renderToStaticMarkup(<UtilityReferenceDisclosureV1 result={r} requestedScopeKey={null} onRequestScopeKey={()=>{throw Error('unexpected write')}}/>);
 expect(html).toContain('給湯・排水参考点 2');expect(html).toContain('未接続');expect(html).toContain('高さ不明');expect(html).not.toContain('<details open');expect(html).not.toContain('接続する');
});
it('explicit view toggle scope only, zoom gate, pointer transparent and no pipe lines',()=>{
 const r=deriveUtilityReferenceLayerV1(utilityTestScope());if(r.status!=='reference-only')throw Error(r.status);
 const svg=(key:string|null,scale:number)=>renderToStaticMarkup(<svg><UtilityReferencePlanLayerV1 result={r} requestedScopeKey={key} scale={scale}/></svg>);
 expect(svg(null,150)).not.toContain('utility-reference-marker');expect(svg('wrong',150)).not.toContain('utility-reference-marker');expect(svg(r.scopeKey,30)).not.toContain('utility-reference-marker');
 const shown=svg(r.scopeKey,150);expect(shown.match(/data-role="utility-reference-marker"/g)).toHaveLength(2);expect(shown).toContain('pointer-events="none"');expect(shown).not.toMatch(/<(line|path|polyline)/);
});
it('invalid known fixture does not draw points; unknown has no implied utility status',()=>{
 const s=utilityTestScope();s.document.fixtures[0]!.width=.61;const r=deriveUtilityReferenceLayerV1(s);
 const html=renderToStaticMarkup(<UtilityReferenceDisclosureV1 result={r} requestedScopeKey={null} onRequestScopeKey={()=>{}}/>);expect(html).toContain('未確認');expect(html).not.toContain('type="checkbox"');
});
