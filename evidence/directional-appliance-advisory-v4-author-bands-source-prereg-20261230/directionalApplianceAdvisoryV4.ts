import type {Fixture,FixtureTypeDefinition,Point} from '../types';
import {fixturePlacementMode} from './fixturePlacement';
import {fixturePolygon,orientedFixtureFront,orientedSegmentRect,polygonArea,polygonBounds,polygonIntersectionArea,resolveProjectFootprintRegions2D} from './geometry';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {directionalApplianceAdvisoryV3,type DirectionalApplianceAdvisoryV3,type DirectionalApplianceAdvisoryContext,type ReferenceHit} from './directionalApplianceAdvisoryV3';

const SAR_ID='panasonic-sar350tvc-open-three-shelf-glass-sides',BS2_ID='maruzen-bs2-126n',BSHD_ID='maruzen-bshd064h';
type ProductId=typeof SAR_ID|typeof BS2_ID|typeof BSHD_ID;
type Spec=Readonly<{id:ProductId;model:string;maker:string;kind:Fixture['kind'];shapeKey:Fixture['shapeKey'];sourceUrl:string;sourceLabel:string;revision:string;sha:string;bytes:number;widthMm:number;depthMm:number;heightMm:number;frontKind:'open-display'|'double-sink'|'dedicated-handwash';note:string}>;
const SPECS:Readonly<Record<ProductId,Spec>>=Object.freeze({
 [SAR_ID]:Object.freeze({id:SAR_ID,model:'SAR-350TVC',maker:'パナソニック',kind:'fridge',shapeKey:'refrigerated-open-three-shelf-glass-sides-reference',sourceUrl:'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-350TVC',sourceLabel:'メーカー製品資料 SAR-350TVC',revision:'0.1.0',sha:'69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f',bytes:66852,widthMm:890,depthMm:600,heightMm:1500,frontKind:'open-display',note:'前面開放・側面ガラスの陳列機。ヒンジ扉範囲ではありません。商品補充・給排気・冷却・施工条件とメーカー前方最小値は未確認。'}),
 [BS2_ID]:Object.freeze({id:BS2_ID,model:'BS2-126N',maker:'マルゼン',kind:'custom',shapeKey:'sink-double-no-backguard',sourceUrl:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf',sourceLabel:'メーカー図面07276 / 2018.8',revision:'0.1.1',sha:'53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a',bytes:173480,widthMm:1200,depthMm:600,heightMm:800,frontKind:'double-sink',note:'二槽シンク・バックガードなし。ヒンジ扉範囲ではありません。作業・給排水・衛生・施工とメーカー前方最小値は未確認。'}),
 [BSHD_ID]:Object.freeze({id:BSHD_ID,model:'BSHD-064H',maker:'マルゼン',kind:'custom',shapeKey:'handwash-dispenser-stand',sourceUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/44516.pdf#page=2',sourceLabel:'メーカー製品カタログp2 BSHD-064H',revision:'0.1.2',sha:'f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06',bytes:69696,widthMm:600,depthMm:450,heightMm:1250,frontKind:'dedicated-handwash',note:'専用手洗い器（天板850／背400）。ヒンジ扉範囲ではありません。給排水・衛生・手洗い性能・施工及びメーカー前方最小値は未確認。'})
});
type RegionId='closed'|'authored-front'|'authored-side-left'|'authored-side-right';
type AuthoredHit=Readonly<Omit<ReferenceHit,'region'>&{region:RegionId}>;
export type AuthoredDirectionalReferenceV4=
 |Readonly<{status:'authored-not-assessed';summary:string;reason:string;scope:string}>
 |Readonly<{status:'authored-review'|'authored-no-positive-overlap';summary:string;scope:string;fixtureId:string;product:Spec;frontDirection:'-Y'|'+X'|'+Y'|'-X';
  manufacturerFrontMinimumMm:null;manufacturerOpeningEnvelopeMm:null;manufacturerAirflowFrontMm:null;
  authoredReference:Readonly<{frontMm:number;sideMm:number}>;hits:readonly AuthoredHit[];
  flags:Readonly<{closed:boolean;authoredFront:boolean;authoredSide:boolean;boundary:boolean;wall:boolean}>;
  physicalApproved:false;routeApproved:false;airflowApproved:false;automaticRotation:false}>;
export type DirectionalApplianceAdvisoryV4=DirectionalApplianceAdvisoryV3|AuthoredDirectionalReferenceV4;
const SCOPE='設計入力の参考帯と本体のみ2D比較。メーカー・法令・安全離隔ではありません。上下・開口・壁継手・実動線・作業・給排気・衛生・施工未確認。設計変更なし。';
const POS_AREA=1e-8,MAX_BLOCKERS=256;
const finite=(...v:number[])=>v.every(Number.isFinite);
const exact=(v:number|undefined,mm:number)=>typeof v==='number'&&Number.isFinite(v)&&v===mm/1000;
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const valid=(p:Point[])=>p.length>=3&&p.every(q=>finite(q.x,q.y))&&polygonArea(p)>1e-10;
const known=(f:Fixture):Spec|undefined=>f.assetPresetId===SAR_ID?SPECS[SAR_ID]:f.assetPresetId===BS2_ID?SPECS[BS2_ID]:f.assetPresetId===BSHD_ID?SPECS[BSHD_ID]:undefined;
const unqualified=(f:Fixture)=>Object.values(SPECS).some(s=>f.model===s.model||f.shapeKey===s.shapeKey);
function eligible(f:Fixture,s:Spec,c:DirectionalApplianceAdvisoryContext):FixtureTypeDefinition|null{
 const dims=(q:{width:number;depth:number;height?:number})=>exact(q.width,s.widthMm)&&exact(q.depth,s.depthMm)&&exact(q.height,s.heightMm);
 if(f.levelId!==c.levelId||c.levels.filter(l=>l.id===f.levelId).length!==1||f.kind!==s.kind||f.shapeKey!==s.shapeKey||f.model!==s.model||f.manufacturer!==s.maker||f.sourceUrl!==s.sourceUrl
 ||f.placementMode!=='floor'||f.phase!=='new'||f.adjustment!==undefined||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined||!finite(f.x,f.y,f.rotation)||![0,90,180,270].includes(f.rotation)||!dims(f)||c.fixtures.some(q=>q.supportFixtureId===f.id)||!f.fixtureTypeId)return null;
 const level=c.levels.find(l=>l.id===f.levelId)!;if(!finite(level.elevation,level.height)||level.height<=0)return null;
 const tt=c.fixtureTypes.filter(t=>t.id===f.fixtureTypeId);if(tt.length!==1)return null;const t=tt[0]!;
 if(t.model!==s.model||t.manufacturer!==s.maker||!dims(t))return null;
 const m=verifiedNativeManifestForPreset(s.id,'near',s.revision);
 if(!m||m.sha256!==s.sha||m.byteLength!==s.bytes||m.placementMode!=='floor'||m.lod!=='near'||m.presetId!==s.id||m.dimensionsMm.width!==s.widthMm||m.dimensionsMm.depth!==s.depthMm||m.dimensionsMm.height!==s.heightMm)return null;
 const token=s.id+'-'+s.revision+'-near-'+s.sha.slice(0,12),key='builtin:'+token,aa=c.assets.filter(a=>a.id===t.assetModelId);
 if(aa.length!==1||aa[0]!.id!=='builtin-'+token||aa[0]!.storageKey!==key||aa[0]!.byteLength!==s.bytes||aa[0]!.mimeType!=='model/gltf-binary'||c.assets.filter(a=>a.storageKey===key).length!==1)return null;
 return t;
}
function localRect(f:Fixture,x:number,y:number,w:number,d:number):Point[]{
 const [cs,sn]=f.rotation===0?[1,0]:f.rotation===90?[0,1]:f.rotation===180?[-1,0]:[0,-1],cx=f.x+f.width/2,cy=f.y+f.depth/2;
 return rect(x,y,w,d).map(p=>({x:cx+p.x*cs-p.y*sn,y:cy+p.x*sn+p.y*cs}));
}
type Blocker={kind:Exclude<AuthoredHit['kind'],'floor-boundary'>;id:string;label:string;polygon:Point[]};
/** New exact three product IDs only. V1–V3 old results returned directly, no changed geometry or proposals. */
export function directionalApplianceAdvisoryV4(c:DirectionalApplianceAdvisoryContext,id:string):DirectionalApplianceAdvisoryV4{
 const base=directionalApplianceAdvisoryV3(c,id);if(base.status!=='not-applicable')return base;
 const fs=c.fixtures.filter(f=>f.id===id);
 const hold=(reason:string):AuthoredDirectionalReferenceV4=>({status:'authored-not-assessed',summary:'設計余裕の参考比較は保留',reason,scope:SCOPE});
 if(!fs.some(f=>known(f)))return fs.some(unqualified)?hold('専用型番・原寸・登録Nearの確認が必要です'):base;
 if(!id||fs.length!==1)return hold('対象IDが重複・欠損しています');
 const f=fs[0]!,s=known(f)!,t=eligible(f,s,c);if(!t)return hold('専用型番・原寸・階・回転・登録Near割当を確認できません');
 const authored=(a:number)=>Number.isFinite(a)&&a>=0&&a<=10?a*1000:null;
 const af=authored(t.frontClearance),as=authored(t.sideClearance);if(af===null||as===null)return hold('設計入力の前面・側面余裕が未確認です');
 const res=resolveProjectFootprintRegions2D(c.project,c.levelId);
 if(!res.ok||res.source!=='v4'||res.regions.length!==1||res.regions[0]!.holes.length!==0)return hold('単一のv4矩形外形のみ対応します');
 const floor=res.regions[0]!.outer,b=polygonBounds(floor);
 if(!valid(floor)||floor.length!==4||b.width<=0||b.depth<=0||new Set(floor.map(p=>JSON.stringify([p.x,p.y]))).size!==4||floor.some(p=>!([b.x,b.x+b.width].some(x=>Math.abs(p.x-x)<1e-8)&&[b.y,b.y+b.depth].some(y=>Math.abs(p.y-y)<1e-8)))||Math.abs(polygonArea(floor)-b.width*b.depth)>1e-8)return hold('複雑な床輪郭は未評価です');
 if(c.verticalConnections.length!==0||c.project.tenantContext!==undefined)return hold('階段・昇降機／テナント共有部を含む条件は未評価です');
 if(c.fixtures.length+c.walls.length+c.obstacles.length>MAX_BLOCKERS+1)return hold('対象数上限を超えています');
 const blockers:Blocker[]=[],seen=new Set<string>();
 const add=(k:Blocker['kind'],id:string,label:string,p:Point[])=>{const key=k+':'+id;if(!id||seen.has(key)||!valid(p))return false;seen.add(key);blockers.push({kind:k,id,label,polygon:p});return true};
 for(const q of c.fixtures){if(q.id===f.id||q.levelId!==c.levelId||q.phase==='demolish'||fixturePlacementMode(q)!=='floor')continue;if(!finite(q.x,q.y,q.width,q.depth,q.rotation)||q.width<=0||q.depth<=0||!add('other-floor-fixture',q.id,q.name,fixturePolygon(q)))return hold('他床什器の配置条件を確認できません')}
 for(const w of c.walls){if(w.levelId!==c.levelId||w.phase==='demolish')continue;if(!finite(w.start.x,w.start.y,w.end.x,w.end.y,w.thickness)||w.thickness<=0||Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)<=1e-9||!add('wall-projection',w.id,w.name,orientedSegmentRect(w.start,w.end,w.thickness)))return hold('壁の図面外形を確認できません')}
 for(const o of c.obstacles){if(o.levelId!==c.levelId)continue;if(!finite(o.x,o.y,o.width,o.depth)||o.width<=0||o.depth<=0||!add('obstacle',o.id,o.name,rect(o.x,o.y,o.width,o.depth)))return hold('障害物の図面外形を確認できません')}
 const regions:{id:RegionId;polygon:Point[]}[]=[{id:'closed',polygon:fixturePolygon(f)}],w=f.width,d=f.depth;
 if(af>0)regions.push({id:'authored-front',polygon:orientedFixtureFront(f,af/1000)});
 if(as>0)regions.push({id:'authored-side-left',polygon:localRect(f,-w/2-as/1000,-d/2,as/1000,d)},{id:'authored-side-right',polygon:localRect(f,w/2,-d/2,as/1000,d)});
 if(regions.some(r=>!valid(r.polygon)))return hold('設計参考帯が無効です');
 const hits:AuthoredHit[]=[];
 const record=(region:RegionId,kind:AuthoredHit['kind'],id:string,label:string,a:number)=>{if(!Number.isFinite(a))return false;if(a>POS_AREA)hits.push({region,kind,id,label,overlapAreaMm2:Math.round(a*1e8)/100});return true};
 for(const r of regions){const a=polygonArea(r.polygon),inside=polygonIntersectionArea(r.polygon,floor);
  if(!record(r.id,'floor-boundary',res.regions[0]!.id,'床輪郭',Math.max(0,a-inside)))return hold('床輪郭の比較結果が無効です');
  for(const q of blockers)if(!record(r.id,q.kind,q.id,q.label,polygonIntersectionArea(r.polygon,q.polygon)))return hold('什器または壁との比較結果が無効です');
 }
 const has=(...ids:RegionId[])=>hits.some(h=>ids.includes(h.region));
 const flags={closed:has('closed'),authoredFront:has('authored-front'),authoredSide:has('authored-side-left','authored-side-right'),boundary:hits.some(h=>h.kind==='floor-boundary'),wall:hits.some(h=>h.kind==='wall-projection')};
 return {status:hits.length?'authored-review':'authored-no-positive-overlap',summary:flags.closed?'本体参考範囲に重なり（要確認）':hits.length?'設計入力の前面・側面余裕に重なり（要確認）':'設計入力の参考帯に正面積の重なりなし（施工未確認）',scope:SCOPE,fixtureId:f.id,product:s,frontDirection:({0:'-Y',90:'+X',180:'+Y',270:'-X'} as const)[f.rotation as 0|90|180|270],manufacturerFrontMinimumMm:null,manufacturerOpeningEnvelopeMm:null,manufacturerAirflowFrontMm:null,authoredReference:{frontMm:af,sideMm:as},hits,flags,physicalApproved:false,routeApproved:false,airflowApproved:false,automaticRotation:false};
}
