import type {AssetModel,Fixture,FixtureTypeDefinition,Point} from '../types';
import {CHECKOUT_CUTAWAY_PRESET_ID,checkoutCutawayNominal,KZ_BOARD_SINGLE_PRESET_ID,kzBoardNominal} from './fixturePlacement';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {deriveTenantDepthConceptAdmission,type TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import {tenantFixturePolygonRelation,type TenantDepthFixtureSource,TENANT_FIXTURE_PILOT} from './tenantDepthFixtureAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
const makeLink=(id:string,sha:string,bytes:number)=>Object.freeze({id:'builtin-'+id+'-0.1.0-near-'+sha.slice(0,12),storageKey:'builtin:'+id+'-0.1.0-near-'+sha.slice(0,12),sha256:sha,byteLength:bytes,mimeType:'model/gltf-binary' as const});
const boardFar=Object.freeze({presetId:KZ_BOARD_SINGLE_PRESET_ID,revision:'0.1.0',lod:'far' as const,sha256:'f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba',byteLength:22296,draws:4,triangles:340});
export const TENANT_ROSTER_PROFILES=Object.freeze([
 Object.freeze({key:'checkout' as const,presetId:CHECKOUT_CUTAWAY_PRESET_ID,model:'61-830-2-1',kind:'counter',sourceUrl:'https://www.store-express.com/shop/g/g61-830-2-1/',dimensionsMm:Object.freeze([1200,600,900] as const),near:makeLink(CHECKOUT_CUTAWAY_PRESET_ID,'5b91d0c30f763b310abb7e4ac5f8f79f28bf9b40ee2dd98e62f7c26e2e6eb15a',184804),far:TENANT_FIXTURE_PILOT}),
 Object.freeze({key:'board' as const,presetId:KZ_BOARD_SINGLE_PRESET_ID,model:'61-26-5-1',kind:'shelf',sourceUrl:'https://www.store-express.com/shop/g/g61-26-5-1/',dimensionsMm:Object.freeze([926,478,1200] as const),near:makeLink(KZ_BOARD_SINGLE_PRESET_ID,'02516fa40faa511c3b7a34c4f07821cfdd8d693f40fd35afd1d846b10ea8019b',42424),far:boardFar})
] as const);
type Profile=typeof TENANT_ROSTER_PROFILES[number];
export type TenantDepthRosterSource=TenantDepthFixtureSource&{fixtureTypes:readonly FixtureTypeDefinition[];assets:readonly AssetModel[]};
type PointBox={minX:number;maxX:number;minY:number;maxY:number};
const GRID=10000;
const metric=(n:number)=>Number.isFinite(n)&&Math.abs(n)<=1000&&Math.abs(n*GRID-Math.round(n*GRID))<1e-6;
const grid=(n:number)=>Math.round(n*GRID)/GRID;
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
function profileFor(f:Fixture):Profile|null{
 const p=TENANT_ROSTER_PROFILES.find(x=>x.presetId===f.assetPresetId);
 if(!p||f.sourceUrl!==p.sourceUrl||f.model!==p.model||f.kind!==p.kind||(f.phase!=='new'&&f.phase!=='existing'))return null;
 if(p.key==='checkout'?!checkoutCutawayNominal(f):!kzBoardNominal(f))return null;
 return p;
}
function linked(source:TenantDepthRosterSource,f:Fixture,p:Profile){
 const types=source.fixtureTypes.filter(t=>t.id===f.fixtureTypeId),assets=source.assets.filter(a=>a.id===p.near.id);
 if(!f.fixtureTypeId||types.length!==1||assets.length!==1)return false;
 const t=types[0]!,a=assets[0]!,[w,d,h]=p.dimensionsMm;
 if(t.assetModelId!==p.near.id||t.manufacturer!==f.manufacturer||t.model!==p.model||Math.abs(t.width-w/1000)>1e-9||Math.abs(t.depth-d/1000)>1e-9||Math.abs(t.height-h/1000)>1e-9||![t.width,t.depth,t.height].every(Number.isFinite))return false;
 if(a.storageKey!==p.near.storageKey||a.byteLength!==p.near.byteLength||a.mimeType!==p.near.mimeType)return false;
 for(const [lod,want] of [['near',p.near],['far',p.far]] as const){
  const m=verifiedNativeManifestForPreset(p.presetId,lod,'0.1.0');
  if(!m||m.presetId!==p.presetId||m.revision!=='0.1.0'||m.lod!==lod||m.placementMode!=='floor'||m.sha256!==want.sha256||m.byteLength!==want.byteLength||m.dimensionsMm.width!==w||m.dimensionsMm.depth!==d||m.dimensionsMm.height!==h)return false;
 }
 return true;
}
/** Only exact quarter-turn authored orientation; no auto transform, snapping
 * or nominal-size substitution. Existing M8 polygon helper invariant. */
export function tenantRosterFixtureFootprint(f:Fixture):Point[]|null{
 if(!profileFor(f)||!metric(f.x)||!metric(f.y)||!([0,90,180,270]as number[]).includes(f.rotation))return null;
 const cx=f.x+f.width/2,cy=f.y+f.depth/2,[c,s]=([[1,0],[0,1],[-1,0],[0,-1]]as const)[f.rotation/90]!;
 const local=[[-f.width/2,-f.depth/2],[f.width/2,-f.depth/2],[f.width/2,f.depth/2],[-f.width/2,f.depth/2]]as const;
 const points=local.map(([x,y])=>({x:cx+x*c-y*s,y:cy+x*s+y*c}));
 return points.every(v=>metric(v.x)&&metric(v.y))?points.map(v=>({x:grid(v.x),y:grid(v.y)})):null;
}
function bbox(p:readonly Point[]):PointBox{return {minX:Math.min(...p.map(v=>v.x)),maxX:Math.max(...p.map(v=>v.x)),minY:Math.min(...p.map(v=>v.y)),maxY:Math.max(...p.map(v=>v.y))};}
/** These distances are source floor-envelope separation, not usable width,
 * mechanical clearance, installation approval or a route calculation. */
function gap(a:PointBox,b:PointBox){
 const x=Math.max(0,b.minX-a.maxX,a.minX-b.maxX),y=Math.max(0,b.minY-a.maxY,a.minY-b.maxY);
 return Object.freeze({scope:'source-footprint-separation-not-route-clearance' as const,xMm:Math.round(x*GRID)/10,yMm:Math.round(y*GRID)/10,closestMm:Math.round(Math.hypot(x,y)*10000)/10});
}
/** New independent bounded M9 pair, never substitutes for M8 single admission. */
export function deriveTenantDepthRosterAdmission(source:TenantDepthRosterSource,master:TenantFrontageGeometryMaster,selection:TenantDepthConceptSelection,aspect:number,fixtureIds:readonly string[]){
 const hold=(reason:string)=>({ok:false as const,reason});
 if(fixtureIds.length!==2||new Set(fixtureIds).size!==2||fixtureIds.some(x=>!x)||[source.fixtures.length,source.obstacles.length,source.fixtureTypes.length,source.assets.length].some(n=>n>4096))return hold('roster-explicit-two-source-hold');
 const depth=deriveTenantDepthConceptAdmission(source,master,selection,aspect);if(!depth.ok)return hold('roster-depth-'+depth.reason);
 const ctx=sanitizeTenantContextV1(source.project.tenantContext);if(!ctx)return hold('roster-context-hold');
 const sameLevel=source.fixtures.filter(f=>f.levelId===ctx.levelId);
 if(sameLevel.length!==2||sameLevel.some(f=>!fixtureIds.includes(f.id))||fixtureIds.some(id=>source.fixtures.filter(f=>f.id===id).length!==1))return hold('roster-current-level-complete-pair-hold');
 const levels=source.levels.filter(l=>l.id===ctx.levelId);if(levels.length!==1||!metric(levels[0]!.height)||levels[0]!.elevation!==depth.floor.floorHeightM)return hold('roster-level-hold');
 const rows=[];
 for(const profile of TENANT_ROSTER_PROFILES){
  const matches=sameLevel.filter(f=>f.assetPresetId===profile.presetId);if(matches.length!==1)return hold('roster-exact-distinct-sku-pair-hold');
  const f=matches[0]!,p=tenantRosterFixtureFootprint(f);if(!p||profileFor(f)!==profile)return hold('roster-exact-floor-identity-hold');
  if(!linked(source,f,profile))return hold('roster-canonical-native-link-hold');
  if(!tenantFixturePolygonRelation(p,depth.floor.sourcePolygonM,'strict-inside'))return hold('roster-tenant-boundary-hold');
  if(!tenantFixturePolygonRelation(p,depth.floor.sourceCommonPolygonM,'strict-disjoint')||!tenantFixturePolygonRelation(p,depth.interior.wallFootprintM,'strict-disjoint'))return hold('roster-common-or-wall-hold');
  if(ctx.fixedReferences.some(r=>!tenantFixturePolygonRelation(p,r.polygon,'strict-disjoint')))return hold('roster-landlord-reference-hold');
  // Context sanitizer validates canonical polygons. Unconfirmed applicable
  // heights are never treated as unlimited; malformed geometry is rejected.
  if(ctx.heightLimits.some(h=>h.polygon.some(q=>!metric(q.x)||!metric(q.y))||!tenantFixturePolygonRelation(p,h.polygon,'strict-disjoint')&&(h.evidence.state!=='reference'||h.maxFlM===null||h.maxFlM<(f.height??Infinity))))return hold('roster-height-reference-hold');
  for(const o of source.obstacles.filter(o=>o.levelId===ctx.levelId)){if(!metric(o.x)||!metric(o.y)||!metric(o.width)||!metric(o.depth)||o.width<=0||o.depth<=0||!tenantFixturePolygonRelation(p,rect(o.x,o.y,o.width,o.depth),'strict-disjoint'))return hold('roster-obstacle-hold');}
  if(levels[0]!.height<(f.height??Infinity))return hold('roster-level-height-hold');
  const center=[f.x+f.width/2,depth.floor.floorHeightM,f.y+f.depth/2]as const;if(!center.every(metric))return hold('roster-transform-hold');
  rows.push(Object.freeze({fixtureId:f.id,fixtureTypeId:f.fixtureTypeId!,levelId:f.levelId,model:profile.model,presetId:profile.presetId,dimensionsMm:profile.dimensionsMm,sourceUrl:profile.sourceUrl,rotationDeg:f.rotation,rotationY:-f.rotation*Math.PI/180,centerM:Object.freeze(center),footprintM:Object.freeze(p.map(v=>Object.freeze(v))),boundsM:Object.freeze(bbox(p)),scale:1 as const,flMm:0 as const,nearLink:profile.near,far:profile.far}));
 }
 const [checkout,board]=rows;if(!checkout||!board||!tenantFixturePolygonRelation(checkout.footprintM,board.footprintM,'strict-disjoint'))return hold('roster-fixture-overlap-or-contact-hold');
 return{ok:true as const,depth,manifest:Object.freeze({scope:'two-authored-exact-fixture-floor-reference-only' as const,roster:Object.freeze(rows),pairGap:gap(checkout.boundsM,board.boundsM),expectedNativeDraws:8,expectedNativeTriangles:836,expectedNativeBytes:52860,expectedNativeTextures:0,unverified:['actualFloor','physicalSupport','installation','operation','routeClearance','opticalMaterial','otherUnknownLandlordAndFrontage']as const})};
}
export type TenantDepthRosterAdmission=Extract<ReturnType<typeof deriveTenantDepthRosterAdmission>,{ok:true}>;
