/** Independent source-evidence classifier; NOT a change to validate(), scoring, geometry,
 * fixture kind, quantity/estimate, actual capacity or installation. */
import type {Fixture,Zone} from '../types';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {fixturePolygon,polygonInsidePolygon,zonePolygon} from './geometry';
import {fixturePlacementMode} from './fixturePlacement';
import {FIXTURE_KINDS} from '../data/fixtures';
const RECORDS=Object.freeze({
 "maruzen-bs2-126n": {
  "manufacturer": "マルゼン",
  "model": "BS2-126N",
  "kind": "custom",
  "dimensionsMm": [
   1200,
   600,
   800
  ],
  "sourceUrl": "https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf",
  "sourceNote": "メーカー公称1200×600×800mm、各槽545×460×250mm、脚φ38、PP排水金具φ186/50A×2。バックガード・水栓・配管なし。独自近似。支持先対象外。排水機能・耐荷重・衛生・施工未認証。",
  "shapeKey": "sink-double-no-backguard",
  "role": "sink-body",
  "limit": "static-two-bowls-no-plumbing"
 },
 "storeexpress-61-830-18-1-white-smalltop-open-h1100": {
  "manufacturer": "ストア・エキスプレス",
  "model": "61-830-18-1",
  "kind": "counter",
  "dimensionsMm": [
   1200,
   600,
   1100
  ],
  "sourceUrl": "https://www.store-express.com/shop/g/g61-830-18-1/",
  "sourceNote": "公式SKU寸法・写真・組立説明書参照。外形1200×600×1100mm、スタッフ主天板FL900、小天板FL1100・D200・T30、下空間H170、収納開口1156×579×648。2閉引出し・右鍵、追加棚/仕切なし、部品形状は独自静止近似。主天板/小天板とも載置支持対象外。荷重・鍵・配線・組立・施工未認証。",
  "shapeKey": "checkout-smalltop-open-reference",
  "role": "checkout-counter-body",
  "limit": "counter-not-pos-terminal"
 },
 "storeexpress-61-838-6-1-black-flat-open-h910-reference": {
  "manufacturer": "ストア・エキスプレス",
  "model": "61-838-6-1",
  "kind": "counter",
  "dimensionsMm": [
   1200,
   600,
   910
  ],
  "sourceUrl": "https://www.store-express.com/shop/g/g61-838-6-1/",
  "sourceNote": "店研創意（ストア・エキスプレス）公式SKU W1200×D600×H900mm、公称H900に対しメーカー正側面参考図H910（差10mmの原因・調整範囲未確認）。閉引出し・空の収納W1155×D577×H647・天板30mm、オプション棚なし。脚10mm突出は外観推定。支持・耐荷重・施錠・開閉・配線・組立・施工未認証。",
  "shapeKey": "checkout-flat-open-storage-reference",
  "role": "checkout-counter-body",
  "limit": "counter-not-pos-terminal"
 },
 "aichi-display-nkb120-back-open-box-shelf-reference": {
  "manufacturer": "愛知ディスプレイ製作所",
  "model": "NKB-120",
  "kind": "shelf",
  "dimensionsMm": [
   1200,
   600,
   1500
  ],
  "sourceUrl": "https://www.aichi-display.co.jp/item/nkb-mokuseiboxhitosyunou",
  "sourceNote": "公式NKB-120 W1200×D600×H1500、カウンターFL600、2箱棚D320/深30、25mm間隔調節・引違扉2・キャスター。棚FL1000/1400、下収納構造・車輪個数/寸法と赤褐色は推定固定参考。現行アイアンレッド塗装、正確色未確認。メーカー棚1段30kg資料のみ、支持許可・動作・荷重・安定・衛生・施工未認証、価格見積必要。NKB-90/150・BAK-125K別。",
  "shapeKey": "shelf-back-open-two-box-sliding-storage-reference",
  "role": "display-shelf",
  "limit": "static-box-shelves-food-load-unknown"
 },
 "storeexpress-61-535-29-1-black-board-double": {
  "manufacturer": "ストア・エキスプレス",
  "model": "61-535-29-1",
  "kind": "shelf",
  "dimensionsMm": [
   1226,
   876,
   1200
  ],
  "sourceUrl": "https://www.store-express.com/shop/g/g61-535-29-1/",
  "sourceNote": "公称呼称W1200、単体外形1226×876×1200mm、内幅1174・内奥行423×2、スリット芯1188・縦16/間9/ピッチ25、柱26×80mm。黒粉体塗装鋼フレーム・無孔樹脂ボード、標準両面床板D400×2。床板FL110mmは同シリーズ片面の資料値からの独自参考姿勢、当該個別H未確認。写真は2連結例、モデル単体のみ。メーカー250kg資料値のみ。追加棚・連結・キャスター・載置支持対象外。板厚・固定・棚適合・耐荷重・転倒防止・施工未認証。",
  "shapeKey": "gondola-double-board-empty-static",
  "role": "display-body",
  "limit": "standard-floorboard-only-no-upper-shelves"
 },
 "storeexpress-61-651-3-4-black-net-double": {
  "manufacturer": "ストア・エキスプレス",
  "model": "61-651-3-4",
  "kind": "shelf",
  "dimensionsMm": [
   926,
   876,
   1650
  ],
  "sourceUrl": "https://www.store-express.com/shop/g/g61-651-3-4/",
  "sourceNote": "公式SKU公称W926 D876 H1650。ネット50mm・標準床板D400、追加棚・連結・荷重・固定・施工未検証。柱26×80、床板幅/ベース高さ・端部は独自近似。上面支持対象外。",
  "shapeKey": "gondola-double-net-empty-static",
  "role": "display-body",
  "limit": "standard-floorboard-only-no-upper-shelves"
 },
 "tanico-tre-pr-150": {
  "manufacturer": "タニコー",
  "model": "TRE-PR-150",
  "kind": "shelf",
  "dimensionsMm": [
   1500,
   600,
   1850
  ],
  "sourceUrl": "https://tanico.co.jp/product/category/detail/33",
  "sourceNote": "外形寸法 間口1500×奥行600×高さ1850mm",
  "shapeKey": "shelf-open",
  "role": "storage-rack",
  "limit": "stock-rack-capacity-unknown"
 },
 "panasonic-sar350tvc-open-three-shelf-glass-sides": {
  "manufacturer": "パナソニック",
  "model": "SAR-350TVC",
  "kind": "fridge",
  "dimensionsMm": [
   890,
   600,
   1500
  ],
  "sourceUrl": "https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-350TVC",
  "sourceNote": "メーカー公称890×600×1500mm、原図SAR-350TVC-00(2019.03.06、販売店掲載) 内寸845×300×898mm・棚3段（棚位置FL710/920/1130の固定図面参考、可動15mm刻みは資料値のみ）、底棚FL485、4キャスター・2アジャスター。空・前開放・両側ガラス付き単体・遮光幕収納・停止。棚幅840mm・ガラス厚/縁・部品形状は独立近似。側板脱着・連結・可動棚・上面支持未認証/対象外。冷却・温度・容量・荷重・電気・衛生・据付占有・施工未認証。",
  "shapeKey": "refrigerated-open-three-shelf-glass-sides-reference",
  "role": "refrigerated-display",
  "limit": "static-open-case-temperature-unknown"
 },
 "panasonic-sar-es120fu-open-glass": {
  "manufacturer": "パナソニック",
  "model": "SAR-ES120FU",
  "kind": "fridge",
  "dimensionsMm": [
   1170,
   870,
   830
  ],
  "sourceUrl": "https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-ES120FU",
  "sourceNote": "メーカー公称1170×870×830mm。メーカー原図SAR-ES120FU-00（販売店掲載）内寸1090×697mm、ロードラインから内板H257mm。空槽底FL484mmは独自推定。上部開放四面ガラス、4キャスター・2アジャスター。上面支持対象外。透明部・枠・キャスター形状は独自近似、冷却・電気・ガラス強度・耐荷重・衛生・施工未認証。",
  "shapeKey": "showcase-island-open-glass",
  "role": "refrigerated-display",
  "limit": "static-open-island-temperature-unknown"
 },
 "galilei-mrs060fwsr2-15-closed-rear7435-reference": {
  "manufacturer": "フクシマガリレイ株式会社",
  "model": "MRS-060FWSR2-15",
  "kind": "fridge",
  "dimensionsMm": [
   602,
   743.5,
   1500
  ],
  "sourceUrl": "https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf",
  "sourceNote": "公式2025.03.28 公称600(正面602)×650×1500mm、閉参考602×743.5×1500（胴D600・後2タブ50・前取手93.5）。開110°D1262・横227、調整H1510は別資料値のみ。庫内500×525×1029、6棚490×400・ピッチ155/155/130/130/130、棚高FL450/605/760/890/1020/1150は推定固定参考。三重玻璃は資料値、実モデル単一透過面。光学・冷却・照明・扉/調整動作・電気・排水・荷重・支持・固定・施工未認証。コード/ホースなし。旧family写真は参考のみ。",
  "shapeKey": "freezer-single-glass-door-six-shelf-closed-reference",
  "role": "frozen-storage",
  "limit": "freezer-not-refrigerated-display"
 },
 "jcm-jcmc310-closed": {
  "manufacturer": "JCM",
  "model": "JCMC-310",
  "kind": "fridge",
  "dimensionsMm": [
   1104,
   743,
   852
  ],
  "sourceUrl": "https://www.jcm3.co.jp/products/detail/96",
  "sourceNote": "2018/4承認図・公式閉蓋外形1104×743×852mm、本体1100×690×716mm、下FL75/上FL791、後ヒンジ40mm、前余り13mm。庫内960×550×616mmと開蓋85°は資料値のみ未モデル。静止閉蓋、柔軟配線・排水・現設置占有・部品寸法・冷却・電気・開閉・車輪・載置支持・荷重・施工未認証。",
  "shapeKey": "chest-freezer-lid-closed",
  "role": "frozen-storage",
  "limit": "freezer-not-refrigerated-display"
 }
} as const);
type RecordKey=keyof typeof RECORDS;
type SourceRecord=typeof RECORDS[RecordKey];
export type ReferenceRequirement='sink'|'checkout'|'display'|'sales'|'storage'|'dairy'|'frozen'|'service'|'stove';
type Signal='direct-source-body'|'partial-source-body'|'different-source-role'|'identity-hold'|'unknown-source'|'outside-zone';
const exact=(a:number|undefined,b:number)=>typeof a==='number'&&Number.isFinite(a)&&Math.abs(a-b)<=1e-9;
const sourceRecord=(id:string|undefined):SourceRecord|undefined=>id&&Object.prototype.hasOwnProperty.call(RECORDS,id)?RECORDS[id as RecordKey]:undefined;
export function classifyFunctionalSourceReference(f:Fixture){
 const s=sourceRecord(f.assetPresetId);
 if(!s)return {state:'unknown-source' as const};
 const preset=findAssetPreset(f.assetPresetId),profile=resolveAssetRenderProfile(f.assetPresetId!);
 if(!preset||preset.manufacturer!==s.manufacturer||preset.model!==s.model||preset.kind!==s.kind||preset.sourceUrl!==s.sourceUrl||preset.sourceNote!==s.sourceNote||profile.shapeKey!==s.shapeKey||profile.placementMode!=='floor'||
 ![preset.widthMm,preset.depthMm,preset.heightMm].every((n,i)=>n===s.dimensionsMm[i])||
 f.manufacturer!==s.manufacturer||f.model!==s.model||f.kind!==s.kind||f.sourceUrl!==s.sourceUrl||f.shapeKey!==s.shapeKey||
 f.placementMode!=='floor'||(f.phase!=='new'&&f.phase!=='existing')||f.adjustment!==undefined||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined||
 !f.id||!f.levelId||![f.x,f.y,f.rotation].every(Number.isFinite)||![f.width,f.depth,f.height].every((n,i)=>exact(n,s.dimensionsMm[i]/1000)))return {state:'identity-hold' as const,presetId:f.assetPresetId};
 return {state:'source-reference-only' as const,presetId:f.assetPresetId!,role:s.role,limit:s.limit,sourceUrl:s.sourceUrl,registeredEnvelopeMm:s.dimensionsMm,capacity:null,installationVerified:false as const,fulfillsDemand:false as const};
}
function relevance(requirement:ReferenceRequirement,s:SourceRecord):Signal{
 switch(requirement){
 case 'sink':return s.role==='sink-body'?'direct-source-body':'different-source-role';
 case 'checkout':return s.role==='checkout-counter-body'?'partial-source-body':'different-source-role';
 case 'display':case 'sales':return s.role==='display-shelf'?'direct-source-body':s.role==='display-body'?'partial-source-body':'different-source-role';
 case 'storage':return s.role==='storage-rack'?'direct-source-body':'different-source-role';
 case 'dairy':return s.role==='refrigerated-display'?'direct-source-body':'different-source-role';
 case 'frozen':return s.role==='frozen-storage'?'direct-source-body':'different-source-role';
 case 'service':case 'stove':return 'different-source-role';
 }
}
function legacyDimensionRecognition(f:Fixture,requirement:ReferenceRequirement){
 const legacyKinds:Readonly<Record<ReferenceRequirement,readonly Fixture['kind'][]>>={sink:['sink'],checkout:['register'],display:['rack','shelf'],sales:['shelf','rack'],storage:['shelf'],dairy:['fridge'],frozen:['freezer'],service:['counter'],stove:['stove']};
 const meta=FIXTURE_KINDS[f.kind],h=f.height??meta.height;
 return legacyKinds[requirement].includes(f.kind)&&fixturePlacementMode(f)==='floor'&&[f.width,f.depth,h].every(Number.isFinite)&&f.width>=meta.width*.75&&f.depth>=meta.depth*.75&&h>=meta.height*.6;
}
/** Separate presence evidence; the legacy validator stays as-is. Neither source body nor legacy heuristic is capacity approval. */
export function assessFunctionalRequirementReference(zone:Zone,requirement:ReferenceRequirement,fixtures:readonly Fixture[]){
 const allIds=fixtures.map(f=>f.id);
 if(allIds.some(id=>!id)||new Set(allIds).size!==allIds.length)return {state:'identity-hold' as const,signals:[] as const,capacity:null,fulfillsDemand:false as const,installationVerified:false as const};
 type ZoneEvidenceSignal={fixtureId:string;signal:Signal;insideZone:boolean|null;reference:ReturnType<typeof classifyFunctionalSourceReference>;legacyWouldRecognize:boolean|null};
 const signals=fixtures.filter(f=>f.levelId===zone.levelId&&f.phase!=='demolish').flatMap<ZoneEvidenceSignal>(f=>{
  const ref=classifyFunctionalSourceReference(f),registered=sourceRecord(f.assetPresetId);
  if(!registered)return [];
  if(ref.state!=='source-reference-only')return [{fixtureId:f.id,signal:'identity-hold' as Signal,insideZone:null,reference:ref,legacyWouldRecognize:null}];
  const inside=polygonInsidePolygon(fixturePolygon(f),zonePolygon(zone),.015);
  const signal:Signal=!inside?'outside-zone':relevance(requirement,registered);
  return [{fixtureId:f.id,signal,insideZone:inside,reference:ref,legacyWouldRecognize:inside&&legacyDimensionRecognition(f,requirement)}];
 });
 return {state:'source-evidence-only' as const,zoneId:zone.id,requirement,signals,capacity:null,fulfillsDemand:false as const,installationVerified:false as const};
}

const RULE_REQUIREMENT:Readonly<Record<string,ReferenceRequirement>>=Object.freeze({
 'equipment.fixture.required-kitchen-sink':'sink',
 'equipment.fixture.required-checkout':'checkout',
 'equipment.fixture.required-display':'display',
 'equipment.fixture.required-sales':'sales',
 'equipment.fixture.required-storage':'storage',
 'equipment.fixture.required-dairy':'dairy',
 'equipment.fixture.required-frozen':'frozen',
});
/** Only the text on an ALREADY emitted legacy error changes. Do not touch its
 * severity, rule ID, target, score, requirement, source data, occupancy or totals. */
export function describeFunctionalRequirementSource(zone:Zone,ruleId:string,fixtures:readonly Fixture[]):string|null{
 const requirement=Object.prototype.hasOwnProperty.call(RULE_REQUIREMENT,ruleId)?RULE_REQUIREMENT[ruleId]:undefined;
 if(!requirement)return null;
 const r=assessFunctionalRequirementReference(zone,requirement,fixtures);
 if(r.state!=='source-evidence-only')return null;
 const direct=r.signals.some(s=>s.signal==='direct-source-body'),partial=r.signals.some(s=>s.signal==='partial-source-body');
 if(!direct&&!partial)return null;
 const prefix='「'+zone.name+'」：';
 const suffix='（充足未判定）';
 switch(requirement){
 case 'sink':return prefix+'資料一致のシンク本体あり・給排水／必要能力未確認'+suffix;
 case 'checkout':return prefix+'資料一致のレジ台あり・POS／必要能力未確認'+suffix;
 case 'display':case 'sales':return prefix+(direct&&partial?'資料一致の陳列什器・本体あり・追加棚／必要陳列量未確認':direct?'資料一致の陳列什器あり・荷重／必要陳列量未確認':'資料一致の陳列本体あり・追加棚／必要陳列量未確認')+suffix;
 case 'storage':return prefix+'資料一致の保管棚あり・荷重／必要容量未確認'+suffix;
 case 'dairy':return prefix+'資料一致の冷蔵ケースあり・冷凍は別／温度帯・必要容量未確認'+suffix;
 case 'frozen':return prefix+'資料一致の冷凍ケースあり・温度帯／必要容量未確認'+suffix;
 default:return null;
 }
}
