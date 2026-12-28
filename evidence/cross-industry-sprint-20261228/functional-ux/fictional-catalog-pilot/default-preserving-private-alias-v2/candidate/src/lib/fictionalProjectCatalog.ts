import s0 from '../../assets/samples/fictional-projects/cafe-original.floorplan.json?raw';
import s1 from '../../assets/samples/fictional-projects/yoru-original.floorplan.json?raw';
import s2 from '../../assets/samples/fictional-projects/mugi-original.floorplan.json?raw';
import s3 from '../../assets/samples/fictional-projects/localmart-original.floorplan.json?raw';
import s4 from '../../assets/samples/fictional-projects/atelier-original.floorplan.json?raw';
import s5 from '../../assets/samples/fictional-projects/hibiki-original.floorplan.json?raw';
import s6 from '../../assets/samples/fictional-projects/east-court.floorplan.json?raw';
import s7 from '../../assets/samples/fictional-projects/yoru-b1.floorplan.json?raw';
import s8 from '../../assets/samples/fictional-projects/mugi-ceil1.floorplan.json?raw';
import s9 from '../../assets/samples/fictional-projects/mugi-xfx-off.floorplan.json?raw';
import s10 from '../../assets/samples/fictional-projects/localmart-ceil1.floorplan.json?raw';
import s11 from '../../assets/samples/fictional-projects/atelier-facility.floorplan.json?raw';
import type {FloorplanDocument} from '../types';
import {parseDocument} from './storage';
import {canonicalDocumentJson,recoverySha} from './a3RecoveryCanonicalSource';
/** Author-owned fictional examples only. Not catalog SKU additions or physical compliance. */
export type NativeFictionalProjectChoice=Readonly<{
 kind:'native';id:string;group:'base'|'variant';title:string;industry:string;purpose:string;verification:string;proofScope:string;proofSha?:string;parentId?:string;
 projectId:string;projectName:string;storeType:string;footprintMm:readonly [number,number];fixtureCount:number;assetCount:number;wallCount:number;openingCount:number;ceilingCount:number;tenant:boolean;nativeLedgerCount:number|null;
 bytes:number;rawSHA:string;gitSHA:string;
}>;
export type CgFictionalProjectChoice=Readonly<{
 kind:'cg-reference-only';id:string;group:'cg';title:string;industry:string;purpose:string;verification:string;proofScope:string;proofSha:string;parentId:string;baseNativeSHA:string;
}>;
export type FictionalProjectChoice=NativeFictionalProjectChoice|CgFictionalProjectChoice;
const NATIVE=[
 {
  "kind": "native",
  "id": "cafe-original",
  "bytes": 44379,
  "rawSHA": "e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7",
  "gitSHA": "08720fcc24e9f986c2f97dfe085a07c21daee7e1",
  "projectId": "business-sample-fictional-cafe-morning-light",
  "projectName": "架空店舗｜朝灯珈琲 Morning Light",
  "storeType": "cafe",
  "footprintMm": [
   9000,
   11500
  ],
  "fixtureCount": 30,
  "assetCount": 12,
  "wallCount": 1,
  "openingCount": 3,
  "ceilingCount": 0,
  "tenant": false,
  "nativeLedgerCount": 4,
  "title": "朝灯珈琲 · カフェ",
  "group": "base",
  "industry": "カフェ",
  "purpose": "注文・提供・客席を分けた路面店。",
  "verification": "過去2D・CG原本照合（限定）",
  "proofScope": "1264 歴史対照 CG GLB・receipt 同一。現行実画面未確認。",
  "proofSha": "258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037"
 },
 {
  "kind": "native",
  "id": "yoru-original",
  "bytes": 38226,
  "rawSHA": "c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8",
  "gitSHA": "304435bc1926646317f9b20b6770f8506897cd1d",
  "projectId": "business-sample-fictional-ramen-yoru",
  "projectName": "架空店舗｜夜凪麺房 YORU",
  "storeType": "restaurant",
  "footprintMm": [
   8000,
   11500
  ],
  "fixtureCount": 24,
  "assetCount": 12,
  "wallCount": 1,
  "openingCount": 3,
  "ceilingCount": 0,
  "tenant": false,
  "nativeLedgerCount": 5,
  "title": "夜凪麺房 · ラーメン",
  "group": "base",
  "industry": "飲食店",
  "purpose": "厨房、提供、客席の動線検討。",
  "verification": "CAD・CG原本照合（限定）",
  "proofScope": "1255 B1対照A0/A1原本完全一致。厨房正面の明示開口は原案なし。",
  "proofSha": "56d7e48de2d56553f91e46334a90ecaf749b74a0ea713717a2da914124b2c383"
 },
 {
  "kind": "native",
  "id": "mugi-original",
  "bytes": 38314,
  "rawSHA": "4817aac8ebdeb3add9cfdbe627c9c5989e481426449cdad2589774adf5c223b6",
  "gitSHA": "7c6fdc731664a0bf766531d49285487512473183",
  "projectId": "fictional-bakery-mugi-20261227",
  "projectName": "麦ノ庭 BAKERY｜製造併設・テイクアウト",
  "storeType": "restaurant",
  "footprintMm": [
   9600,
   12800
  ],
  "fixtureCount": 17,
  "assetCount": 14,
  "wallCount": 5,
  "openingCount": 6,
  "ceilingCount": 0,
  "tenant": false,
  "nativeLedgerCount": null,
  "title": "麦ノ庭 · ベーカリー",
  "group": "base",
  "industry": "製造併設ベーカリー",
  "purpose": "販売・製造・冷蔵設備を分ける。",
  "verification": "過去2D確認・CG品質保留",
  "proofScope": "過去独立2D・業務監査。全体CG品質保留。未配置・製造動作・施工未確認。",
  "proofSha": "2e1896fccfd5db207dc4730f2601f18a267f6126d0fb3fb343fa7461dac9f300"
 },
 {
  "kind": "native",
  "id": "localmart-original",
  "bytes": 40326,
  "rawSHA": "c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0",
  "gitSHA": "7b1c8d3293eaeb7df165bfa02e536e48fd083772",
  "projectId": "fiction-localmart",
  "projectName": "LOCAL MART 10.8 ／ 架空路面コンビニ",
  "storeType": "convenience",
  "footprintMm": [
   10800,
   9600
  ],
  "fixtureCount": 21,
  "assetCount": 10,
  "wallCount": 6,
  "openingCount": 5,
  "ceilingCount": 0,
  "tenant": false,
  "nativeLedgerCount": null,
  "title": "LOCAL MART 10.8 · コンビニ",
  "group": "base",
  "industry": "コンビニ",
  "purpose": "冷蔵・棚・レジと搬入動線を分ける。",
  "verification": "1255 CG原本照合（限定）",
  "proofScope": "閉状態の源泉形状のみ。搬入・開扉・冷却・実稼働は未確認。",
  "proofSha": "086380531731fd3e8ce073c792ee508f91722f044764b2588e693e6fd199ae58"
 },
 {
  "kind": "native",
  "id": "atelier-original",
  "bytes": 34530,
  "rawSHA": "c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17",
  "gitSHA": "f1fc6a8950142d2610d3a70b67ead901777a2b1a",
  "projectId": "fiction-atelier",
  "projectName": "ATELIER 8.4 ／ 駅ビル2F・架空アパレル",
  "storeType": "apparel",
  "footprintMm": [
   8400,
   10800
  ],
  "fixtureCount": 13,
  "assetCount": 8,
  "wallCount": 3,
  "openingCount": 4,
  "ceilingCount": 0,
  "tenant": true,
  "nativeLedgerCount": null,
  "title": "ATELIER 8.4 · 商業テナント",
  "group": "base",
  "industry": "アパレル",
  "purpose": "駅ビルの架空区画。共用部と売場・試着を分ける。",
  "verification": "過去2D確認・施設条件保留",
  "proofScope": "過去1440実画面2D15/15。元の3DはHOLD、共用部・貸主条件未確認。",
  "proofSha": "1d9ce02ad7c039501cedf9ec2dee8b90c036aa601255067b73877148945f6968"
 },
 {
  "kind": "native",
  "id": "hibiki-original",
  "bytes": 55795,
  "rawSHA": "1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd",
  "gitSHA": "17b61029a56ad74f28dd3b4ba02adfa8dd1997da",
  "projectId": "fictional-mini-super-hibiki-20261227",
  "projectName": "ひびき市場｜近隣食品小売・日配と冷凍食品",
  "storeType": "supermarket",
  "footprintMm": [
   12800,
   16400
  ],
  "fixtureCount": 28,
  "assetCount": 14,
  "wallCount": 5,
  "openingCount": 7,
  "ceilingCount": 0,
  "tenant": false,
  "nativeLedgerCount": null,
  "title": "ひびき市場 · 食品小売",
  "group": "base",
  "industry": "食品小売",
  "purpose": "常温・日配・冷凍、補充と会計を分ける。",
  "verification": "過去2D確認・CG品質保留",
  "proofScope": "過去独立2D・業務監査。全体CG品質保留。商品容量・棚連結・冷却・搬入条件未確認。",
  "proofSha": "2e1896fccfd5db207dc4730f2601f18a267f6126d0fb3fb343fa7461dac9f300"
 },
 {
  "kind": "native",
  "id": "east-court",
  "bytes": 66223,
  "rawSHA": "a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c",
  "gitSHA": "3f96da480f7845b4ccd401604dddbf480bbf7ee2",
  "projectId": "fictional-cafe-morning-light-east-court-v1",
  "projectName": "架空店舗｜朝灯珈琲 東面固定窓・外庭 V1",
  "storeType": "cafe",
  "footprintMm": [
   9000,
   11500
  ],
  "fixtureCount": 34,
  "assetCount": 14,
  "wallCount": 3,
  "openingCount": 10,
  "ceilingCount": 1,
  "tenant": false,
  "nativeLedgerCount": 4,
  "title": "朝灯珈琲 · 東面固定窓・外庭",
  "group": "base",
  "industry": "カフェ・別設計",
  "purpose": "東面固定窓6枚と外庭を明示した別設計。",
  "verification": "CAD・源泉形状確認（限定）",
  "proofScope": "実CAD・壁開口差分のみ。景観・設置・現行実画面は未確認。",
  "proofSha": "059be80f6eb339a18da1247f2237d70b145371bc338d4d04b36b6c1ab9273460",
  "parentId": "cafe-original"
 },
 {
  "kind": "native",
  "id": "yoru-b1",
  "bytes": 38949,
  "rawSHA": "c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7",
  "gitSHA": "311e9557544acbb8a3d4a173b89bbc5abd245544",
  "projectId": "business-sample-fictional-ramen-yoru",
  "projectName": "架空店舗｜夜凪麺房 YORU",
  "storeType": "restaurant",
  "footprintMm": [
   8000,
   11500
  ],
  "fixtureCount": 24,
  "assetCount": 12,
  "wallCount": 2,
  "openingCount": 4,
  "ceilingCount": 0,
  "tenant": false,
  "nativeLedgerCount": 5,
  "title": "夜凪麺房 · B1 厨房開口",
  "group": "variant",
  "industry": "飲食店",
  "purpose": "厨房正面壁とW2880通路開口を明示。",
  "verification": "1255 CAD/CG差分照合（限定）",
  "proofScope": "959非対象ノード一致。上部壁追加は別設計、通路幅・消防・実施工未確認。",
  "proofSha": "56d7e48de2d56553f91e46334a90ecaf749b74a0ea713717a2da914124b2c383",
  "parentId": "yoru-original"
 },
 {
  "kind": "native",
  "id": "mugi-ceil1",
  "bytes": 38932,
  "rawSHA": "d0ab4139c1405b169b755c4457bf2d7c17ce1be62725198e59efc61f34a0ede9",
  "gitSHA": "2cd1205750eb140f8b4c3dffa4144ac4d54a0e03",
  "projectId": "fictional-bakery-mugi-20261227",
  "projectName": "麦ノ庭 BAKERY｜製造併設・テイクアウト",
  "storeType": "restaurant",
  "footprintMm": [
   9600,
   12800
  ],
  "fixtureCount": 17,
  "assetCount": 14,
  "wallCount": 5,
  "openingCount": 6,
  "ceilingCount": 1,
  "tenant": false,
  "nativeLedgerCount": null,
  "title": "麦ノ庭 · CEIL1 登録天井",
  "group": "variant",
  "industry": "製造併設ベーカリー",
  "purpose": "正本に天井一枚を追加、旧什器を保持。",
  "verification": "過去CAD/CG原本照合（限定）",
  "proofScope": "旧17配置参照と天井差分のCG原本SHA。現行実画面・取付条件未確認。",
  "parentId": "mugi-original",
  "proofSha": "57e779314c32c96092f4d9c6bbac839a24fc2c55ce5c1177d2205ab2d24a456a"
 },
 {
  "kind": "native",
  "id": "mugi-xfx-off",
  "bytes": 39314,
  "rawSHA": "1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858",
  "gitSHA": "8794e4bfd7d1e49bae83b127488f37985ea8b5d7",
  "projectId": "fictional-bakery-mugi-20261227",
  "projectName": "麦ノ庭 BAKERY｜製造併設・テイクアウト",
  "storeType": "restaurant",
  "footprintMm": [
   9600,
   12800
  ],
  "fixtureCount": 29,
  "assetCount": 15,
  "wallCount": 5,
  "openingCount": 6,
  "ceilingCount": 1,
  "tenant": false,
  "nativeLedgerCount": null,
  "title": "麦ノ庭 · D 登録天井・OFF照明",
  "group": "variant",
  "industry": "製造併設ベーカリー",
  "purpose": "登録天井とOFF照明の配置参照。",
  "verification": "1255 CAD原本照合（限定）",
  "proofScope": "29配置/15資産、CAD反復一致。吊り・取付・照度・電気は未確認。",
  "proofSha": "958c1d12e280e57dff78a02d0e47ba76fca69997655a6981e96d94c872a0752e",
  "parentId": "mugi-original"
 },
 {
  "kind": "native",
  "id": "localmart-ceil1",
  "bytes": 40674,
  "rawSHA": "65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a",
  "gitSHA": "7f140b31aad89bd1974b0f441d58d496f62258e9",
  "projectId": "fiction-localmart",
  "projectName": "LOCAL MART 10.8 ／ 架空路面コンビニ",
  "storeType": "convenience",
  "footprintMm": [
   10800,
   9600
  ],
  "fixtureCount": 21,
  "assetCount": 10,
  "wallCount": 6,
  "openingCount": 5,
  "ceilingCount": 1,
  "tenant": false,
  "nativeLedgerCount": null,
  "title": "LOCAL MART · CEIL1 登録天井",
  "group": "variant",
  "industry": "コンビニ",
  "purpose": "一枚の登録天井。既存21配置を保持。",
  "verification": "1255 CG原本照合（限定）",
  "proofScope": "天井12三角面の差分。照明、開扉、商品・運用は別の未確認課題。",
  "proofSha": "5692e7e8cd5bdd57ab72a0139795b7f6b1082af4fb65599550ec460b8971d700",
  "parentId": "localmart-original"
 },
 {
  "kind": "native",
  "id": "atelier-facility",
  "bytes": 36720,
  "rawSHA": "464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0",
  "gitSHA": "7bb3719140880fe0f99b0ddc0133794e8e639757",
  "projectId": "fiction-atelier-facility-reference-v1",
  "projectName": "ATELIER 8.4 ／ 架空施設・内装参照案",
  "storeType": "apparel",
  "footprintMm": [
   8400,
   10800
  ],
  "fixtureCount": 13,
  "assetCount": 8,
  "wallCount": 6,
  "openingCount": 4,
  "ceilingCount": 1,
  "tenant": true,
  "nativeLedgerCount": null,
  "title": "ATELIER · 架空施設内装参照",
  "group": "variant",
  "industry": "商業テナント",
  "purpose": "明示6壁・登録1天井の架空施設内装。",
  "verification": "1226 CG原本照合（限定）",
  "proofScope": "13配置・8資産、明示壁と天井。共用部・貸主・電力・施工未確認。",
  "proofSha": "35b9c8a3fade50a4f1ed2cd49fb47d7ff0c4b1be82c54f65cfb640d38308cb89",
  "parentId": "atelier-original"
 }
] satisfies NativeFictionalProjectChoice[];
const SOURCES:Readonly<Record<string,string>>=Object.freeze({"cafe-original":s0,"yoru-original":s1,"mugi-original":s2,"localmart-original":s3,"atelier-original":s4,"hibiki-original":s5,"east-court":s6,"yoru-b1":s7,"mugi-ceil1":s8,"mugi-xfx-off":s9,"localmart-ceil1":s10,"atelier-facility":s11});
const CG:readonly CgFictionalProjectChoice[]=[{
 kind:'cg-reference-only',group:'cg',id:'atelier-l2-lighting-cg',title:'ATELIER · CG資料（照明）',industry:'商業テナント',
 purpose:'5つの仮想照明による表示用検討。正本には追加しない。',
 verification:'CG局所照明確認・全体品質保留',
 proofScope:'実画像の照明比較のみ。器具登録、物理照度、設置、普通出力・動画は未認定。',
 proofSha:'102f2e68b1e9f64406bbeeab7462ea4f5daaf28902ac8ff37a2b1767eadff25d',
 parentId:'atelier-facility',baseNativeSHA:'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'
}];
export const FICTIONAL_PROJECT_CHOICES:readonly FictionalProjectChoice[]=Object.freeze([...NATIVE,...CG].map(x=>{if(x.kind==='native')Object.freeze(x.footprintMm);return Object.freeze(x);}));
export const FICTIONAL_PROJECT_BASE_COUNT=7;
export const FICTIONAL_PROJECT_VARIANT_COUNT=5;
export const FICTIONAL_PROJECT_CG_COUNT=1;
export const resolveFictionalProjectChoice=(id:string):FictionalProjectChoice|null=>FICTIONAL_PROJECT_CHOICES.find(x=>x.id===id)??null;
const own=(x:object,k:PropertyKey)=>Object.prototype.hasOwnProperty.call(x,k);
const obj=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
function sameExplicit(a:unknown,b:unknown):boolean{
 if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>sameExplicit(x,b[i]));
 if(obj(a))return obj(b)&&Object.keys(a).every(k=>own(b,k)&&sameExplicit(a[k],b[k]));
 return Object.is(a,b);
}
function authored(d:FloorplanDocument):string{
 // View defaults may be added by a newer parser. Explicit prior view values must match separately.
 // All authored project/geometry/fixture/asset/price/metadata and unknown top-level keys are strict.
 const {updatedAt,viewSettings,...rest}=d;return canonicalDocumentJson(rest as FloorplanDocument);
}
export type FictionalProjectAdmission={ok:true;raw:string;document:FloorplanDocument}|{ok:false;reason:'identity'|'raw-sha'|'native-parse'|'author-normalization'|'catalog-shape'};
/** The catalog passes the immutable raw v4 string through the existing public import confirmation.
 * No direct storage/history mutation, generated placement, asset registry write or project repair. */
export async function inspectFictionalProjectNative(choice:NativeFictionalProjectChoice,raw:string):Promise<FictionalProjectAdmission>{
 try{
  if(!choice||choice.kind!=='native'||typeof raw!=='string'||new TextEncoder().encode(raw).byteLength!==choice.bytes)return {ok:false,reason:'raw-sha'};
  if(await recoverySha(raw)!==choice.rawSHA)return {ok:false,reason:'raw-sha'};
  const n:unknown=JSON.parse(raw);if(!obj(n)||n.app!=='floorplan'||n.version!==4||!obj(n.project)||n.project.id!==choice.projectId||n.project.name!==choice.projectName||n.project.storeType!==choice.storeType)return {ok:false,reason:'identity'};
  for(const [field,count]of [['fixtures',choice.fixtureCount],['assets',choice.assetCount],['walls',choice.wallCount],['openings',choice.openingCount],['ceilings',choice.ceilingCount]] as const)if(!Array.isArray(n[field])||n[field].length!==count)return {ok:false,reason:'catalog-shape'};
  const p=n.project;
  if(p.frontage!==choice.footprintMm[0]/1000||p.depth!==choice.footprintMm[1]/1000||(p.tenantContext!==undefined)!==choice.tenant)return {ok:false,reason:'catalog-shape'};
  const ledger=p.planningReference;
  if(choice.nativeLedgerCount===null?ledger!==undefined:!obj(ledger)||!Array.isArray(ledger.gaps)||ledger.gaps.length!==choice.nativeLedgerCount)return {ok:false,reason:'catalog-shape'};
  const parsed=parseDocument(raw);if(!parsed)return {ok:false,reason:'native-parse'};
  if(authored(n as unknown as FloorplanDocument)!==authored(parsed)||!sameExplicit(n.viewSettings,parsed.viewSettings)||parsed.updatedAt!==n.updatedAt)return {ok:false,reason:'author-normalization'};
  return {ok:true,raw,document:parsed};
 }catch{return {ok:false,reason:'native-parse'};}
}
export async function loadFictionalProject(id:string,readOnly:boolean,onImport:(raw:string)=>boolean|Promise<boolean>):Promise<boolean>{
 const choice=resolveFictionalProjectChoice(id);
 if(readOnly||!choice||choice.kind!=='native')return false;
 const admission=await inspectFictionalProjectNative(choice,SOURCES[id]??'');
 if(!admission.ok)throw Error('架空店舗原本を再照合してください（'+admission.reason+'）');
 return await onImport(admission.raw);
}
