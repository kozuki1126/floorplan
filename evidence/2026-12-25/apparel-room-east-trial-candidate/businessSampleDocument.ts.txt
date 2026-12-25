import type { FloorplanDocument, Fixture, FixtureTypeDefinition, StoreType, Zone, ZoneKind } from '../types';
import { createDefaultProject, ZONE_KINDS } from '../data/templates';
import { createFixtureFromPreset, findAssetPreset } from '../data/fixtureAssets';
import { fixtureTypeFromFixture } from '../data/architecture';
import { builtinAssetForPreset } from './builtinAssets';
import { fixturePlacementMode, hasValidCimbaliM26Support, hasValidMod2Support } from './fixturePlacement';
import { fixtureBounds, fixturePolygon, polygonIntersectionArea } from './geometry';
import { makeDocument, parseDocument } from './storage';
import { createSamplePlanningReference } from './planningReservationReference';
import { buildSampleRoomAccessTrial, type SampleRoomAccessTrial } from './apparelRoomAccessTrial';

export type SampleRectMm=readonly [number,number,number,number];
export interface BusinessSampleManifest {
 id:string; title:string;storeType:StoreType;footprintMm:readonly [number,number];ceilingHeightMm:number;
 notes?:string|readonly string[];
 roomAccessTrial?:SampleRoomAccessTrial;
 fixtures:readonly {key:string;presetId:string;nominalMm:readonly [number,number,number];xMm:number;yMm:number;rotationDeg:number;rectMm:SampleRectMm;placement:'floor'|'surface';supportKey?:string;modelState?:string}[];
 gaps:readonly {key:string;label:string;priority:string;reason:string;requiredRectMm?:SampleRectMm;sizeBasis?:string;placementState:string;backlogIds?:readonly string[];candidateReference?:{label:string;state:'unregistered-reference'}}[];
 planningMemos?:readonly {key:string;label:string;detail:string;backlogIds?:readonly string[];state:'layout-trial-not-fulfillment'}[];
 routes:readonly {key:string;label:string;rectMm:SampleRectMm;designMinMm:number;source?:string}[];
 zones:readonly {key:string;kind:ZoneKind;rectMm:SampleRectMm}[];
}
const rectPolygon=(r:SampleRectMm)=>[{x:r[0]/1000,y:r[1]/1000},{x:(r[0]+r[2])/1000,y:r[1]/1000},{x:(r[0]+r[2])/1000,y:(r[1]+r[3])/1000},{x:r[0]/1000,y:(r[1]+r[3])/1000}];
const fits=(r:SampleRectMm,W:number,D:number)=>r.every(Number.isFinite)&&r[0]>=0&&r[1]>=0&&r[2]>0&&r[3]>0&&r[0]+r[2]<=W&&r[1]+r[3]<=D;

// Restrict the exception to the exact existing espresso/grinder references.
const exactGroundedSampleSurface=(f:Fixture,all:Fixture[])=>hasValidCimbaliM26Support(f,all)||hasValidMod2Support(f,all);
const isExplicitDirectSupportPair=(a:Fixture,b:Fixture,all:Fixture[])=>
 (a.supportFixtureId===b.id&&fixturePlacementMode(b)==='floor'&&exactGroundedSampleSurface(a,all))||
 (b.supportFixtureId===a.id&&fixturePlacementMode(a)==='floor'&&exactGroundedSampleSurface(b,all));

export function buildBusinessSampleDocument(sample:BusinessSampleManifest):{document:FloorplanDocument;diagnostics:{placed:number;registeredAssets:number;unplaced:typeof sample.gaps;issues:string[];routes:readonly {key:string;plannedWidthMm:number;designMinMm:number;occupiedBy:string[]}[]}} {
 const [W,D]=sample.footprintMm, issues:string[]=[];
 if(![W,D,sample.ceilingHeightMm].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid sample envelope');
 const project={...createDefaultProject(sample.storeType),id:'business-sample-'+sample.id,name:sample.title,frontage:W/1000,depth:D/1000,ceilingHeight:sample.ceilingHeightMm/1000,notes:['設計仮定のサンプル。法令・施工・実測・機能・荷重は未確認。',...(Array.isArray(sample.notes)?sample.notes:[sample.notes??'']), '未生成要件: '+sample.gaps.map(g=>g.label).join(' / ')].join('\n')};
 const zones:Zone[]=sample.zones.map(z=>{const r=z.rectMm;if(!fits(r,W,D))issues.push('zone outside:'+z.key);return {id:'zone-'+sample.id+'-'+z.key,name:ZONE_KINDS[z.kind].label+' '+z.key,kind:z.kind,levelId:'level_ground',x:r[0]/1000,y:r[1]/1000,width:r[2]/1000,depth:r[3]/1000,color:ZONE_KINDS[z.kind].color,locked:false,required:false,notes:'業態別設計仮定'}});
 const fs:Fixture[]=[],types:FixtureTypeDefinition[]=[],assets=new Map<string,NonNullable<ReturnType<typeof builtinAssetForPreset>>>();
 const keys=new Set<string>();
 for(const row of sample.fixtures){
  if(keys.has(row.key)){issues.push('duplicate fixture:'+row.key);continue;}keys.add(row.key);
  const p=findAssetPreset(row.presetId);
  if(!p){issues.push('unregistered preset:'+row.presetId);continue;}
  if(!row.nominalMm.every((v,i)=>v===[p.widthMm,p.depthMm,p.heightMm][i])){issues.push('nominal mismatch:'+row.key);continue;}
  if(![row.xMm,row.yMm,row.rotationDeg].every(Number.isFinite)||!fits(row.rectMm,W,D)){issues.push('fixture bounds:'+row.key);continue;}
  const created=createFixtureFromPreset(p,(row.xMm+p.widthMm/2)/1000,(row.yMm+p.depthMm/2)/1000);
  const mode=fixturePlacementMode(created);
  if(mode!==row.placement||(mode!=='floor'&&mode!=='surface')||(mode==='floor'&&row.supportKey!==undefined)){issues.push('placement mismatch:'+row.key);continue;}
  const f:Fixture={...created,id:'fixture-'+sample.id+'-'+row.key,name:p.label,x:row.xMm/1000,y:row.yMm/1000,rotation:row.rotationDeg,phase:'new'};
  if(mode==='surface'){
   const parent=row.supportKey?fs.find(p=>p.id==='fixture-'+sample.id+'-'+row.supportKey):undefined;
   if(!parent||fixturePlacementMode(parent)!=='floor'){issues.push('unresolved non-floor support:'+row.key);continue;}
   f.supportFixtureId=parent.id;
   if(!exactGroundedSampleSurface(f,[...fs,f])){issues.push('invalid grounded support:'+row.key);continue;}
  }
  const b=fixtureBounds(f),reconstructed=[b.x*1000,b.y*1000,b.width*1000,b.depth*1000];if(reconstructed.some((v,i)=>Math.abs(v-row.rectMm[i])>0.01)){issues.push('rotation/rect mismatch:'+row.key);continue;}
  const bt=builtinAssetForPreset(p.id);const t={...fixtureTypeFromFixture(f),id:'type-'+f.id,...(bt?{assetModelId:bt.id}:{})};f.fixtureTypeId=t.id;if(bt)assets.set(bt.id,bt);fs.push(f);types.push(t);
 }
 // AABB and polygon tests are design checks. Do not interpret as accessibility,
 // workflow, fire-code, door-opening or real-world commissioning acceptance.
 for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++)if(!isExplicitDirectSupportPair(fs[i],fs[j],fs)&&polygonIntersectionArea(fixturePolygon(fs[i]),fixturePolygon(fs[j]))>1e-7)issues.push('fixture overlap:'+fs[i].id+' / '+fs[j].id);
 for(const gap of sample.gaps)if(gap.requiredRectMm){if(!fits(gap.requiredRectMm,W,D))issues.push('reserved gap outside:'+gap.key);for(const f of fs)if(polygonIntersectionArea(rectPolygon(gap.requiredRectMm),fixturePolygon(f))>1e-7)issues.push('gap reservation occupied:'+gap.key+' / '+f.id);}
 const routes=sample.routes.map(route=>{const occupiedBy=fs.filter(f=>polygonIntersectionArea(rectPolygon(route.rectMm),fixturePolygon(f))>1e-7).map(f=>f.id);const plannedWidthMm=Math.min(route.rectMm[2],route.rectMm[3]);if(!fits(route.rectMm,W,D)||plannedWidthMm<route.designMinMm||occupiedBy.length)issues.push('design-route check:'+route.key);return {key:route.key,plannedWidthMm,designMinMm:route.designMinMm,occupiedBy};});
 const architecture=buildSampleRoomAccessTrial(sample,fs);
 const document=makeDocument(project,zones,fs,[],{fixtureTypes:types,assets:[...assets.values()],...architecture});
 for(const f of fs)if(f.supportFixtureId){
  const normalized=document.fixtures.find(n=>n.id===f.id);
  if(!normalized||normalized.supportFixtureId!==f.supportFixtureId||!exactGroundedSampleSurface(normalized,document.fixtures))issues.push('normalized support mismatch:'+f.id);
 }
 // Derive the baseline from the same native v4 normalization as actual import.
 const normalizedImport=parseDocument(JSON.stringify(document));
 const planningReference=normalizedImport?createSamplePlanningReference(sample,normalizedImport):undefined;
 if(planningReference)document.project={...document.project,planningReference};
 return {document,diagnostics:{placed:fs.length,registeredAssets:assets.size,unplaced:sample.gaps,issues,routes}};
}

