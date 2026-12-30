/**
 * Dormant reference candidate; design-only directional envelope advisory.
 * Intentionally no write, no rotation proposal/application, no render/GLB import.
 * Product source envelope is a conservative plan bounding reference, NOT a
 * door swing, installation/ventilation/route/safety clearance verification.
 */
import type { AssetModel, Fixture, FixtureTypeDefinition, Level, Obstacle, Point, StoreProject, VerticalConnection, Wall } from '../types';
import { fixturePlacementMode, mrs060Nominal, rts90Nominal, hr120btNominal } from './fixturePlacement';
import { fixturePolygon, orientedFixtureFront, orientedSegmentRect, polygonArea, polygonBounds, polygonIntersectionArea, resolveProjectFootprintRegions2D } from './geometry';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';

const MRS_ID='galilei-mrs060fwsr2-15-closed-rear7435-reference';
const RT_ID='hoshizaki-rt120mncgml';
const RTS_ID='hoshizaki-rts90std-front459';
const JWE_ID='hoshizaki-jwe400tuc';
const HR_ID='hoshizaki-hr120bt-handle683';
type ProductId=typeof MRS_ID|typeof RT_ID|typeof RTS_ID|typeof JWE_ID|typeof HR_ID;
type RegionId='closed'|'open-front'|'open-side-left'|'open-side-right'|'source-airflow-front'|'authored-front'|'authored-side-left'|'authored-side-right';
type HitKind='floor-boundary'|'wall-projection'|'other-floor-fixture'|'obstacle';
interface SourceSpec {
  id:ProductId; model:string; kind:Fixture['kind']; shapeKey:Fixture['shapeKey']; maker:string; fixtureSourceUrl:string;
  sourceUrl:string; drawing:string; revision:string; nearSha256:string; nearBytes:number;
  widthMm:number; nominalDepthMm:number; closedDepthMm:number; heightMm:number;
  openDepthMm:number|null; documentedSideProjectionMm:number|null; manufacturerAirflowFrontMm:number|null;
  referenceNote:string;
}
// Exact known source shapes only. Do not infer direction from kind or name,
// do not apply a sibling SKU's source dimensions, do not treat 50mm or 10mm
// drawing notes as an airflow minimum.
const SPECS:Readonly<Record<ProductId,Readonly<SourceSpec>>>=Object.freeze({
 [MRS_ID]:Object.freeze({id:MRS_ID,model:'MRS-060FWSR2-15',kind:'fridge',shapeKey:'freezer-single-glass-door-six-shelf-closed-reference',maker:'フクシマガリレイ株式会社',
  fixtureSourceUrl:'https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf',sourceUrl:'https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf',drawing:'2025-03-28',
  revision:'0.1.0',nearSha256:'c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff',nearBytes:41032,widthMm:602,nominalDepthMm:650,closedDepthMm:743.5,heightMm:1500,openDepthMm:1262,documentedSideProjectionMm:227,manufacturerAirflowFrontMm:null,
  referenceNote:'資料は前面下部吸込・背面下部吹出。背面図示50mmは放熱の最小据付距離ではありません。'}),
 [RT_ID]:Object.freeze({id:RT_ID,model:'RT-120MNCG-ML',kind:'custom',shapeKey:'cold-worktable-closed',maker:'ホシザキ',
  fixtureSourceUrl:'https://www.hoshizaki.co.jp/dimensions/RT-120MNCG-ML_D22287.PDF#page=1',sourceUrl:'https://www.hoshizaki.co.jp/dimensions/RT-120MNCG-ML_D22287.PDF#page=1',drawing:'D22287 / 2023-05-21改訂',
  revision:'0.1.2',nearSha256:'807cd04e8f52a852620196042e3b391fbf087951faaf7ab3d270c92e98778921',nearBytes:104100,widthMm:1200,nominalDepthMm:600,closedDepthMm:626,heightMm:800,openDepthMm:1007,documentedSideProjectionMm:146,manufacturerAirflowFrontMm:null,
  referenceNote:'資料の背面・側面排気、機械部吸排気、配管参照。図示本体余裕と吸排気・配管は別。'}),
 [RTS_ID]:Object.freeze({id:RTS_ID,model:'RTS-90STD',kind:'fridge',shapeKey:'showcase-sliding-glass-left-unit-closed',maker:'ホシザキ',
  fixtureSourceUrl:'https://www.hoshizaki.co.jp/dimensions/RTS-90STD_D27314.PDF',sourceUrl:'https://pro-chubo.com/cps/manual/m/55201.pdf#page=33',drawing:'取扱・据付工事説明書 L1S105-03 / 2212 p27,32,33',
  revision:'0.1.2',nearSha256:'e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb',nearBytes:108428,widthMm:900,nominalDepthMm:450,closedDepthMm:459,heightMm:800,openDepthMm:null,documentedSideProjectionMm:null,manufacturerAirflowFrontMm:500,
  referenceNote:'メーカー説明書p33：正面吸込・吹出に500mm以上（閉時登録外形前面から全幅で保守的に比較）。p32の本体余裕約10mm、高湿時等の約50mm結露対策とは別。引戸軌跡・機械室実開口・換気性能は未確認。'}),
 [JWE_ID]:Object.freeze({id:JWE_ID,model:'JWE-400TUC',kind:'custom',shapeKey:'dishwasher-undercounter',maker:'ホシザキ',
  fixtureSourceUrl:'https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF',sourceUrl:'https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF#page=1',drawing:'D33654 / 2025-03-10改訂',
  revision:'0.1.2',nearSha256:'0a858b39a2e29f69df2eb4868697a1fd8f1f13d2fd0075dcf180779221399cb6',nearBytes:106360,widthMm:600,nominalDepthMm:600,closedDepthMm:600,heightMm:800,openDepthMm:991,documentedSideProjectionMm:null,manufacturerAirflowFrontMm:null,
  referenceNote:'資料の開時前方391mmは全幅の保守帯で比較。側方操作域・給排気必要寸法は未評価。高さ800〜820mmの脚調整に対し登録Nearは閉扉H800mm固定。資料の開口高さ370mm、本体余裕約10mmは別条件であり、給排気・配管空間は別途必要。洗浄・給排水・電源・放熱・衛生・開閉軌跡・設置は未確認。'}),
 [HR_ID]:Object.freeze({id:HR_ID,model:'HR-120BT',kind:'fridge',shapeKey:'fridge-four-door-single-refrigerator-closed',maker:'ホシザキ',
  fixtureSourceUrl:'https://www.epoch88.com/wp-content/item_spec/HR-120BT.pdf',sourceUrl:'https://www.epoch88.com/wp-content/item_spec/HR-120BT.pdf#page=1',drawing:'メーカー原図 D39032 / 2024-09-30（販売店保存）',
  revision:'0.1.0',nearSha256:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',nearBytes:118700,widthMm:1200,nominalDepthMm:650,closedDepthMm:683,heightMm:1910,openDepthMm:1191,documentedSideProjectionMm:58,manufacturerAirflowFrontMm:null,
  referenceNote:'取手突出33mm込み閉時D683、開時D1191・側方各58mmの図示値から全幅保守比較。正面上部吸込・上方／背面吹出、放熱・配管・上部余裕は別途未評価。本体余裕約10mmは放熱の最小据付距離ではありません。脚調整H1910〜1940mmに対し登録NearはH1910mm固定。メーカー原図の販売店保存版を寸法参考に使用。扉軌跡・冷却・実動線・衛生・施工未確認。'})
});
export interface DirectionalApplianceAdvisoryContext {
 project:StoreProject; levelId:string; levels:readonly Level[]; fixtures:readonly Fixture[];
 fixtureTypes:readonly FixtureTypeDefinition[];assets:readonly AssetModel[];
 walls:readonly Wall[];obstacles:readonly Obstacle[];verticalConnections:readonly VerticalConnection[];
}
export type ReferenceHit=Readonly<{region:RegionId;kind:HitKind;id:string;label:string;overlapAreaMm2:number}>;
export type DirectionalApplianceAdvisoryV3 =
 |Readonly<{status:'not-applicable'}>
 |Readonly<{status:'not-assessed';summary:string;reason:string;scope:string}>
 |Readonly<{
  status:'review'|'no-positive-overlap-in-scoped-reference';summary:string;scope:string;
  fixtureId:string;product:Readonly<SourceSpec>;frontDirection:'-Y'|'+X'|'+Y'|'-X';
  manufacturerFrontExtraMm:number|null;manufacturerAirflowFrontMm:number|null;authoredReference:{frontMm:number|null;sideMm:number|null};
  hits:readonly ReferenceHit[];
  flags:Readonly<{closed:boolean;openingFront:boolean;openingSide:boolean;sourceAirflowFront:boolean;authoredFront:boolean;authoredSide:boolean;boundary:boolean;wall:boolean}>;
  physicalApproved:false;routeApproved:false;airflowApproved:false;automaticRotation:false;
 }>;
const SCOPE='設計上の2D参考。開閉軌跡・開口/壁継手・上下干渉・実動線・放熱・施工・安全未確認。設計変更なし。';
const POS_AREA=1e-8; // m² = 0.01mm², no edge/contact collision; not a safe clearance.
const MAX_BLOCKERS=256;
const finite=(...v:number[])=>v.every(Number.isFinite);
const exact=(a:number|undefined,b:number)=>typeof a==='number'&&Number.isFinite(a)&&Math.abs(a-b)<=1e-9;
const rectangle=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
type Region={id:RegionId;polygon:Point[]};
type Blocker={kind:Exclude<HitKind,'floor-boundary'>;id:string;label:string;polygon:Point[]};
const valid=(p:Point[])=>p.length>=3&&p.every(q=>finite(q.x,q.y))&&polygonArea(p)>1e-10;
function known(f:Fixture):SourceSpec|undefined {
 return f.assetPresetId===MRS_ID?SPECS[MRS_ID]:f.assetPresetId===RT_ID?SPECS[RT_ID]:f.assetPresetId===RTS_ID?SPECS[RTS_ID]:f.assetPresetId===JWE_ID?SPECS[JWE_ID]:f.assetPresetId===HR_ID?SPECS[HR_ID]:undefined;
}
// For a dishwasher-looking asset with an absent/unknown preset, report HOLD
// without transferring any JWE dimensions or front direction to it.
function isUnqualifiedDishwasher(f:Fixture){return f.model==='JWE-400TUC'||f.shapeKey==='dishwasher-undercounter';}
// New source-only family guard: exact HR-120BT only. Do not borrow its dimensions
// for a similarly named four-door refrigerator/freezer or unknown preset.
function isUnqualifiedHr120bt(f:Fixture){return f.model==='HR-120BT'||f.model==='HR-120BT-ML'||f.model==='HRF-120BT3'||f.shapeKey==='fridge-four-door-single-refrigerator-closed'||f.assetPresetId?.startsWith('hoshizaki-hr120bt')===true||f.assetPresetId?.startsWith('hoshizaki-hrf120bt3')===true;}
function eligible(f:Fixture,s:SourceSpec,c:DirectionalApplianceAdvisoryContext):FixtureTypeDefinition|null {
 if(f.levelId!==c.levelId||c.levels.filter(l=>l.id===f.levelId).length!==1
  ||f.kind!==s.kind||f.shapeKey!==s.shapeKey||f.model!==s.model||f.manufacturer!==s.maker||f.sourceUrl!==s.fixtureSourceUrl
  ||f.placementMode!=='floor'||f.phase==='demolish'||f.adjustment!==undefined
  ||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined
  ||!finite(f.x,f.y,f.rotation)||![0,90,180,270].includes(f.rotation)
  ||!exact(f.width,s.widthMm/1000)||!exact(f.depth,s.closedDepthMm/1000)||!exact(f.height,s.heightMm/1000)
  ||(s.id===MRS_ID&&!mrs060Nominal(f))||(s.id===RTS_ID&&!rts90Nominal(f))||(s.id===HR_ID&&!hr120btNominal(f))
  ||c.fixtures.some(other=>other.supportFixtureId===f.id))return null;
 const level=c.levels.find(l=>l.id===f.levelId)!;
 if(!finite(level.elevation,level.height)||level.height<=0)return null;
 const types=c.fixtureTypes.filter(t=>t.id===f.fixtureTypeId);if(!f.fixtureTypeId||types.length!==1)return null;
 const t=types[0];
 if(t.model!==s.model||t.manufacturer!==s.maker||!exact(t.width,s.widthMm/1000)||!exact(t.depth,s.closedDepthMm/1000)||!exact(t.height,s.heightMm/1000))return null;
 const m=verifiedNativeManifestForPreset(s.id,'near',s.revision);
 if(!m||m.sha256!==s.nearSha256||m.byteLength!==s.nearBytes||m.placementMode!=='floor'||m.lod!=='near'
   ||m.presetId!==s.id||m.dimensionsMm.width!==s.widthMm||m.dimensionsMm.depth!==s.closedDepthMm||m.dimensionsMm.height!==s.heightMm)return null;
 const token=s.id+'-'+s.revision+'-near-'+s.nearSha256.slice(0,12),key='builtin:'+token;
 const matches=c.assets.filter(a=>a.id===t.assetModelId);
 if(matches.length!==1||matches[0].id!=='builtin-'+token||matches[0].storageKey!==key
   ||matches[0].byteLength!==s.nearBytes||matches[0].mimeType!=='model/gltf-binary'||c.assets.filter(a=>a.storageKey===key).length!==1)return null;
 // This compares exact registered identity, not bytes from the live viewer.
 return t;
}
function localRect(f:Fixture,x:number,y:number,w:number,d:number):Point[] {
 // FixtureGeometry's authored front=-localY. Cardinal table avoids trig noise.
 const [cos,sin]=f.rotation===0?[1,0]:f.rotation===90?[0,1]:f.rotation===180?[-1,0]:[0,-1];
 const cx=f.x+f.width/2,cy=f.y+f.depth/2;
 return rectangle(x,y,w,d).map(q=>({x:cx+q.x*cos-q.y*sin,y:cy+q.x*sin+q.y*cos}));
}
function sourceRegions(f:Fixture,s:SourceSpec,t:FixtureTypeDefinition):{regions:Region[];authoredReference:{frontMm:number|null;sideMm:number|null}} {
 const w=f.width,d=f.depth;
 const regions:Region[]=[{id:'closed',polygon:fixturePolygon(f)}];
 if(s.openDepthMm!==null){
  const front=(s.openDepthMm-s.closedDepthMm)/1000,opened=s.openDepthMm/1000;
  // An explicitly documented forward reference exists independently of any
  // documented side dimension (JWE). Never convert unknown side extent to zero.
  regions.push({id:'open-front',polygon:orientedFixtureFront(f,front)});
  if(s.documentedSideProjectionMm!==null){
   const side=s.documentedSideProjectionMm/1000;
   // Legacy MRS/RT: both sides conservatively bounded; not a swept path,
   // verified handing, or required working space.
   regions.push({id:'open-side-left',polygon:localRect(f,-w/2-side,-d/2-front,side,opened)},
    {id:'open-side-right',polygon:localRect(f,w/2,-d/2-front,side,opened)});
  }
 }
 // RTS is a slider, but unknown operation envelope is NOT inferred zero.
 // Exact manual-front band kept separate from manufacturer opening envelopes
 // and from authored design clearance (both may overlap; don't total them).
 if(s.manufacturerAirflowFrontMm!==null)regions.push({id:'source-airflow-front',polygon:orientedFixtureFront(f,s.manufacturerAirflowFrontMm/1000)});
 const authored=(a:number):number|null=>Number.isFinite(a)&&a>=0&&a<=10?a*1000:null;
 const af=authored(t.frontClearance),as=authored(t.sideClearance);
 if(af!==null&&af>0)regions.push({id:'authored-front',polygon:orientedFixtureFront(f,af/1000)});
 if(as!==null&&as>0)regions.push(
  {id:'authored-side-left',polygon:localRect(f,-w/2-as/1000,-d/2,as/1000,d)},
  {id:'authored-side-right',polygon:localRect(f,w/2,-d/2,as/1000,d)}
 );
 return {regions,authoredReference:{frontMm:af,sideMm:as}};
}
/** Selected fixture only, informational. No callback or mutable state. */
export function directionalApplianceAdvisoryV3(c:DirectionalApplianceAdvisoryContext,selectedFixtureId:string):DirectionalApplianceAdvisoryV3 {
 const fs=c.fixtures.filter(f=>f.id===selectedFixtureId);
 const unknown=(reason:string):DirectionalApplianceAdvisoryV3=>({status:'not-assessed',summary:'開扉参考寸法の確認保留',reason,scope:SCOPE});
 if(!fs.some(f=>known(f)))return fs.some(isUnqualifiedDishwasher)?unknown('食器洗浄機の専用型番・原寸・登録を確認できません'):fs.some(isUnqualifiedHr120bt)?unknown('縦型冷蔵庫の専用型番・原寸・登録を確認できません'):{status:'not-applicable'};
 if(!selectedFixtureId||fs.length!==1)return unknown('対象IDが重複・欠損しています');
 const f=fs[0],s=known(f)!;
 const t=eligible(f,s,c);if(!t)return unknown('専用型番・原寸・階・回転・登録Near割当を確認できません');
 const resolved=resolveProjectFootprintRegions2D(c.project,c.levelId);
 // Initial pure candidate: v4 single axis-aligned rectangular region, no holes.
 // Do not quietly use a guessed legacy box or collapse complex footprints.
 if(!resolved.ok||resolved.source!=='v4'||resolved.regions.length!==1||resolved.regions[0].holes.length!==0)return unknown('単一のv4矩形外形のみ対応します');
 const floor=resolved.regions[0].outer,b=polygonBounds(floor);
 if(!valid(floor)||floor.length!==4||b.width<=0||b.depth<=0
  ||new Set(floor.map(p=>JSON.stringify([p.x,p.y]))).size!==4
  ||floor.some(p=>!([b.x,b.x+b.width].some(x=>Math.abs(p.x-x)<1e-8)&&[b.y,b.y+b.depth].some(y=>Math.abs(p.y-y)<1e-8)))
  ||Math.abs(polygonArea(floor)-b.width*b.depth)>1e-8)return unknown('複雑な床輪郭は未評価です');
 // Vertical circulation cores/tenant/shared areas need a separate admission;
 // never silently drop them and show a clean result.
 if(c.verticalConnections.length!==0||c.project.tenantContext!==undefined)return unknown('階段・昇降機／テナント共有部を含む条件は未評価です');
 const count=c.fixtures.length+c.walls.length+c.obstacles.length;
 if(count>MAX_BLOCKERS+1)return unknown('対象数上限を超えています');
 const blockers:Blocker[]=[],seen=new Set<string>();
 const add=(k:Blocker['kind'],id:string,label:string,p:Point[])=>{
  const identity=k+':'+id;if(!id||seen.has(identity)||!valid(p))return false;
  seen.add(identity);blockers.push({kind:k,id,label,polygon:p});return true;
 };
 for(const g of c.fixtures){
  if(g.id===f.id||g.levelId!==c.levelId||g.phase==='demolish'||fixturePlacementMode(g)!=='floor')continue;
  if(!finite(g.x,g.y,g.width,g.depth,g.rotation)||g.width<=0||g.depth<=0||!add('other-floor-fixture',g.id,g.name,fixturePolygon(g)))return unknown('他床什器の配置条件を確認できません');
 }
 for(const w of c.walls){
  if(w.levelId!==c.levelId||w.phase==='demolish')continue;
  if(!finite(w.start.x,w.start.y,w.end.x,w.end.y,w.thickness)||w.thickness<=0||Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)<=1e-9
   ||!add('wall-projection',w.id,w.name,orientedSegmentRect(w.start,w.end,w.thickness)))return unknown('壁の図面外形を確認できません');
 }
 for(const o of c.obstacles){
  if(o.levelId!==c.levelId)continue;
  if(!finite(o.x,o.y,o.width,o.depth)||o.width<=0||o.depth<=0||!add('obstacle',o.id,o.name,rectangle(o.x,o.y,o.width,o.depth)))return unknown('障害物の図面外形を確認できません');
 }
 const {regions,authoredReference}=sourceRegions(f,s,t);if(regions.some(r=>!valid(r.polygon)))return unknown('開扉参考矩形が無効です');
 const hits:ReferenceHit[]=[];
 const record=(region:RegionId,kind:HitKind,id:string,label:string,area:number)=>{
  if(!Number.isFinite(area))return false;
  if(area>POS_AREA)hits.push({region,kind,id,label,overlapAreaMm2:Math.round(area*1e8)/100});
  return true;
 };
 for(const r of regions){
  const area=polygonArea(r.polygon),inside=polygonIntersectionArea(r.polygon,floor);
  if(!record(r.id,'floor-boundary',resolved.regions[0].id,'床輪郭',Math.max(0,area-inside)))return unknown('床輪郭の比較結果が無効です');
  for(const b of blockers)if(!record(r.id,b.kind,b.id,b.label,polygonIntersectionArea(r.polygon,b.polygon)))return unknown('什器または壁との比較結果が無効です');
 }
 const has=(...ids:RegionId[])=>hits.some(h=>ids.includes(h.region));
 const flags={closed:has('closed'),openingFront:has('open-front'),openingSide:has('open-side-left','open-side-right'),sourceAirflowFront:has('source-airflow-front'),authoredFront:has('authored-front'),authoredSide:has('authored-side-left','authored-side-right'),boundary:hits.some(h=>h.kind==='floor-boundary'),wall:hits.some(h=>h.kind==='wall-projection')};
 const sourceHit=flags.closed||flags.openingFront||flags.openingSide;
 const summary=flags.sourceAirflowFront?'メーカー正面給排気参考帯に重なり（要確認）':sourceHit?'本体・開扉参考範囲に重なり（要確認）':hits.length?'前面・側面の設計余裕に重なり（要確認）':'参考範囲に正面積の重なりなし（施工未確認）';
 const direction=({0:'-Y',90:'+X',180:'+Y',270:'-X'} as const)[f.rotation as 0|90|180|270];
 return {status:hits.length?'review':'no-positive-overlap-in-scoped-reference',summary,scope:SCOPE,
  fixtureId:f.id,product:s,frontDirection:direction,manufacturerFrontExtraMm:s.openDepthMm===null?null:s.openDepthMm-s.closedDepthMm,manufacturerAirflowFrontMm:s.manufacturerAirflowFrontMm,
  authoredReference,hits,flags,physicalApproved:false,routeApproved:false,airflowApproved:false,automaticRotation:false};
}
