import {SAR_ES90_TRIAL} from './sarEs90TrialDescriptor';
import {sarEs90TrialPriceNominal} from './sarEs90TrialContract';
import type {Fixture,FixtureKind} from '../types';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {
 KZ1200_PRESET_ID,KZ1650_PRESET_ID,kzDoubleNominal,
 BW096_BG_PRESET_ID,BW156_BG_PRESET_ID,bwWidthVariantNominal,
 RT150_MNCJ_PRESET_ID,rt150MncjNominal,RTS90_PRESET_ID,rts90Nominal,
 HRF120_PRESET_ID,hrf120Nominal,MBKH4E_PRESET_ID,mbkh4eNominal,
 AS25C_PRESET_ID,as25cNominal,MGF18K_PRESET_ID,mgf18kNominal,
 CHECKOUT_SMALLTOP_PRESET_ID,checkoutSmalltopNominal,
 CHECKOUT_CUTAWAY_PRESET_ID,checkoutCutawayNominal,
 BS1096_BG_PRESET_ID,BS2096_BG_PRESET_ID,bs096BgNominal,
 SAR350TVC_PRESET_ID,sar350tvcNominal,
 KZ_BOARD_DOUBLE_PRESET_ID,KZ_BOARD_SINGLE_PRESET_ID,kzBoardNominal,
 TRE_WT90NB_PRESET_ID,TRE_WT150NB_PRESET_ID,treWtNbNominal,
 HR120BT_PRESET_ID,hr120btNominal,
 MRYCL06_PRESET_ID,mrycl06Nominal,
 MBK4_PRESET_ID,mbk4Nominal,
 MIHL10_PRESET_ID,mihl10Nominal,
 MRS060_PRESET_ID,mrs060Nominal
} from './fixturePlacement';

/** Source-backed comparison only. Never a purchase price, user-entered estimate,
 * unitCostYen default, or approval of geometry, actual installation or stacking.
 * Kept independent of GLB/asset loading so the analysis worker stays lightweight. */
export const MANUFACTURER_REFERENCE_SCOPE_NOTE='税抜の公表参考単価。税・送料・組立／施工・値引・在庫・見積未確認。現行価格保証なし。登録範囲概算との合算不可。';
export const MANUFACTURER_REFERENCE_DATE='2026-12-25';
type PriceSourceKind='official-sku-listing'|'official-product-standard'|'official-lineup-standard'|'official-catalog-standard';
export interface ManufacturerReferencePriceRecord {
 readonly presetId:string;
 readonly manufacturer:string;
 readonly model:string;
 readonly kind:FixtureKind;
 readonly registeredDimensionsMm:readonly [number,number,number];
 readonly unitPriceExTaxYen:number;
 readonly priceSourceKind:PriceSourceKind;
 readonly sourceUrl:string;
 readonly checkedDateJst:string;
 readonly sourceObservation:string;
 readonly taxScope:'ex-tax';
 readonly productScope:string;
}
function record(value:Omit<ManufacturerReferencePriceRecord,'checkedDateJst'|'taxScope'>,checkedDateJst=MANUFACTURER_REFERENCE_DATE):ManufacturerReferencePriceRecord{
 return Object.freeze({...value,registeredDimensionsMm:Object.freeze([...value.registeredDimensionsMm]) as readonly [number,number,number],checkedDateJst,taxScope:'ex-tax' as const});
}
const live='公式掲載価格確認';
const hoshiIndexed='公式掲載資料の検索索引を確認（当日サイトメンテナンス）。現行見積ではない。';
export const MANUFACTURER_REFERENCE_PRICES:readonly ManufacturerReferencePriceRecord[]=Object.freeze([
 record({presetId:KZ1200_PRESET_ID,manufacturer:'ストア・エキスプレス',model:'61-651-3-1',kind:'shelf',registeredDimensionsMm:[926,876,1200],unitPriceExTaxYen:25970,priceSourceKind:'official-sku-listing',sourceUrl:'https://www.store-express.com/shop/g/g61-651-3-1/',sourceObservation:live,productScope:'本体1台・標準ステージのみ。追加棚・連結部材・大型運賃は別。'}),
 record({presetId:KZ1650_PRESET_ID,manufacturer:'ストア・エキスプレス',model:'61-651-3-4',kind:'shelf',registeredDimensionsMm:[926,876,1650],unitPriceExTaxYen:27960,priceSourceKind:'official-sku-listing',sourceUrl:'https://www.store-express.com/shop/g/g61-651-3-4/',sourceObservation:live,productScope:'本体1台・標準ステージのみ。追加棚・連結部材・大型運賃は別。'}),
 record({presetId:BW096_BG_PRESET_ID,manufacturer:'マルゼン',model:'BW-096',kind:'counter',registeredDimensionsMm:[900,600,950],unitPriceExTaxYen:53000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/work-equipment/cooking-table/item-ct_030/',sourceObservation:live,productScope:'バックガード付標準SKU1台。公称H800、モデル登録外形H950。'}),
 record({presetId:BW156_BG_PRESET_ID,manufacturer:'マルゼン',model:'BW-156',kind:'counter',registeredDimensionsMm:[1500,600,950],unitPriceExTaxYen:75000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/work-equipment/cooking-table/item-ct_030/',sourceObservation:live,productScope:'バックガード付標準SKU1台。公称H800、モデル登録外形H950。'}),
 record({presetId:RT150_MNCJ_PRESET_ID,manufacturer:'ホシザキ',model:'RT-150MNCJ',kind:'fridge',registeredDimensionsMm:[1500,626,800],unitPriceExTaxYen:880000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.hoshizaki.co.jp/p/f-refrigerator/table/rt-150mnc/',sourceObservation:hoshiIndexed,productScope:'標準SKU単体。公称D600、閉時取手参考D626。別機種MLは含まない。'}),
 record({presetId:RTS90_PRESET_ID,manufacturer:'ホシザキ',model:'RTS-90STD',kind:'fridge',registeredDimensionsMm:[900,459,800],unitPriceExTaxYen:307000,priceSourceKind:'official-lineup-standard',sourceUrl:'https://www.hoshizaki.co.jp/p/ssb/lineup.html',sourceObservation:hoshiIndexed,productScope:'標準SKU単体。公称D450、閉時突出参考D459。'}),
 record({presetId:HRF120_PRESET_ID,manufacturer:'ホシザキ',model:'HRF-120BT3',kind:'freezer',registeredDimensionsMm:[1200,683,1910],unitPriceExTaxYen:1612000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.hoshizaki.co.jp/p/f-refrigerator/vertical/hrf-120t3/',sourceObservation:hoshiIndexed,productScope:'標準SKU単体（BT3）。公称D650、閉時突出参考D683。'}),
 record({presetId:MBKH4E_PRESET_ID,manufacturer:'マルゼン',model:'MBKH-4E',kind:'custom',registeredDimensionsMm:[770,680,1000],unitPriceExTaxYen:548000,priceSourceKind:'official-catalog-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=24',sourceObservation:'公式カタログ税抜標準価格資料を確認',productScope:'架台ホイロ標準SKU単体。公称D645、閉時把手参考D680。MBCO・組合せ・追加天板は別。'}),
 record({presetId:AS25C_PRESET_ID,manufacturer:'愛工舎',model:'AS25C',kind:'custom',registeredDimensionsMm:[566,847,1055],unitPriceExTaxYen:1020000,priceSourceKind:'official-catalog-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=35',sourceObservation:'マルゼン公式関連機器カタログ2026年7月版・印刷p34（PDF第35ページ）の税抜標準価格を確認。愛工舎の現行見積ではない。',productScope:'愛工舎製AS25C標準機単体。閉ガード参考W566 D847 H1055。追加付属品・組合せは別。'}),
 record({presetId:MGF18K_PRESET_ID,manufacturer:'マルゼン',model:'MGF-18K',kind:'custom',registeredDimensionsMm:[430,600,1015],unitPriceExTaxYen:219000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/warmer-all/flyer/item-fryer_230/',sourceObservation:'公式製品の税抜標準価格・付属油切板1枚を確認。現行見積ではない。',productScope:'標準製品単体（付属品込）。公称H800＋BG150＋固定煙突参考65＝登録H1015。右油切板は標準付属だがモデル未装着。装着時外形・施工別確認。'}),
 record({presetId:CHECKOUT_SMALLTOP_PRESET_ID,manufacturer:'ストア・エキスプレス',model:'61-830-18-1',kind:'counter',registeredDimensionsMm:[1200,600,1100],unitPriceExTaxYen:93000,priceSourceKind:'official-sku-listing',sourceUrl:'https://www.store-express.com/shop/g/g61-830-18-1/',sourceObservation:'公式SKU (1) オープンタイプの税抜掲載価格を確認。税込102,300円とは別。現行見積ではない。',productScope:'本体1台・ホワイト小天板オープン。作業面H900／全高H1100、可動棚0枚。追加棚・前面台・大型送料・組立は別。'}),
 record({presetId:BS1096_BG_PRESET_ID,manufacturer:'マルゼン',model:'BS1-096',kind:'sink',registeredDimensionsMm:[900,600,950],unitPriceExTaxYen:86000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/work-equipment/sink/item-snk_010/',sourceObservation:'公式製品の税抜標準価格を確認。バックガードなしNは同額でも別SKU。現行見積ではない。',productScope:'一槽・バックガード付標準SKU単体。公称天板H800＋BG150＝登録H950。給排水・固定・施工は別確認。'}),
 record({presetId:BS2096_BG_PRESET_ID,manufacturer:'マルゼン',model:'BS2-096',kind:'sink',registeredDimensionsMm:[900,600,950],unitPriceExTaxYen:106000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/work-equipment/sink/item-snk_090/',sourceObservation:'公式製品の税抜標準価格を確認。バックガードなしNは同額でも別SKU。現行見積ではない。',productScope:'二槽・バックガード付標準SKU単体。公称天板H800＋BG150＝登録H950。給排水・固定・施工は別確認。'}),
 record({presetId:SAR350TVC_PRESET_ID,manufacturer:'パナソニック',model:'SAR-350TVC',kind:'fridge',registeredDimensionsMm:[890,600,1500],unitPriceExTaxYen:1373000,priceSourceKind:'official-product-standard',sourceUrl:'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-350TVC',sourceObservation:'メーカー公式の税抜希望小売価格を確認。搬入据付費・その他工事費用等は含まない。現行見積ではない。',productScope:'標準機単体（左右側板・空棚3枚の独立参考形状）。公称W890 D600 H1500。付属品・追加部品・側板撤去・連結・施工は別確認。'}),
 record({presetId:KZ_BOARD_DOUBLE_PRESET_ID,manufacturer:'ストア・エキスプレス',model:'61-535-29-1',kind:'shelf',registeredDimensionsMm:[1226,876,1200],unitPriceExTaxYen:23880,priceSourceKind:'official-sku-listing',sourceUrl:'https://www.store-express.com/shop/g/g61-535-29-1/',sourceObservation:'公式本体SKU (1) 高さ120cmの税抜掲載価格を確認。税込26,268円とは別。現行見積ではない。',productScope:'本体1台・黒両面ボード、標準ステージD400×2面のみ。追加棚・連結部材・大型送料・組立／施工は別。'}),
 record({presetId:KZ_BOARD_SINGLE_PRESET_ID,manufacturer:'ストア・エキスプレス',model:'61-26-5-1',kind:'shelf',registeredDimensionsMm:[926,478,1200],unitPriceExTaxYen:16190,priceSourceKind:'official-sku-listing',sourceUrl:'https://www.store-express.com/shop/g/g61-26-5-1/',sourceObservation:'公式本体SKU (1) 高さ120cmの税抜掲載価格を確認。税込17,809円とは別。現行見積ではない。',productScope:'本体1台・白片面ボード、標準ステージD400×1面のみ。追加棚・連結部材・大型送料・組立／施工は別。'}),
 record({presetId:TRE_WT90NB_PRESET_ID,manufacturer:'タニコー',model:'TRE-WT-90NB',kind:'counter',registeredDimensionsMm:[900,600,850],unitPriceExTaxYen:54000,priceSourceKind:'official-catalog-standard',sourceUrl:'https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf?20251001=#page=1',sourceObservation:'公式作業機器カタログP88の税抜本体価格を確認。荷作り・運賃は別。現行見積ではない。',productScope:'標準SKU単体・バックガードなしH850。取外し式スノコW350×2枚。H800受注仕様・追加部品・施工は別確認。'}),
 record({presetId:TRE_WT150NB_PRESET_ID,manufacturer:'タニコー',model:'TRE-WT-150NB',kind:'counter',registeredDimensionsMm:[1500,600,850],unitPriceExTaxYen:76000,priceSourceKind:'official-catalog-standard',sourceUrl:'https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf?20251001=#page=1',sourceObservation:'公式作業機器カタログP88の税抜本体価格を確認。荷作り・運賃は別。現行見積ではない。',productScope:'標準SKU単体・バックガードなしH850。取外し式スノコW250×1枚＋W350×3枚。H800受注仕様・追加部品・施工は別確認。'}),
 record({presetId:HR120BT_PRESET_ID,manufacturer:'ホシザキ',model:'HR-120BT',kind:'fridge',registeredDimensionsMm:[1200,683,1910],unitPriceExTaxYen:1323000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.hoshizaki.co.jp/p/f-refrigerator/vertical/hr-120t/',sourceObservation:'公式製品詳細の当日取得本文で税抜標準価格を確認（以前はメンテナンスで検索索引のみ）。現行見積ではない。',productScope:'標準機単体・全冷蔵四扉。公称D650＋閉時取手参考33＝登録D683。開扉D1191・調節高さは資料値のみ。別機種HRF、ML・工事・追加付属品は別確認。'}),
 record({presetId:MRYCL06_PRESET_ID,manufacturer:'マルゼン',model:'MRY-CL06',kind:'custom',registeredDimensionsMm:[600,700,1190],unitPriceExTaxYen:1148000,priceSourceKind:'official-product-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_rmn_030/',sourceObservation:'公式製品の税抜標準価格と公式カタログ印刷p4（PDF第5ページ）を確認。現行見積・在庫保証ではない。',productScope:'涼厨自動ゆで麺機標準SKU単体（カゴ6・ゴミ受け・ドレンホース付属）。公称H800／BG参考H950／排気筒参考H1145／上昇リフト参考H1190（登録）。空の閉シャッター静止モデル、カゴ未装着。ガス種・追加部品・実稼働範囲・施工は別確認。'}),
 record({presetId:MBK4_PRESET_ID,manufacturer:'マルゼン',model:'MBK-4',kind:'custom',registeredDimensionsMm:[770,645,850],unitPriceExTaxYen:83000,priceSourceKind:'official-catalog-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=27',sourceObservation:'公式2026年7月版カタログ印刷p26（PDF第27ページ）の税抜標準価格を確認。現行見積・在庫保証ではない。',productScope:'ベーカーシェフ専用架台単体。公称・登録W770×D645×H850、空開口・上段機器なし。MBCO-4Eとの組合せ税抜957,000円は別資料の参考小計のみ（本件に合算しない）。支持・荷重・接合・固定・施工は未確認。'}),
 record({presetId:MIHL10_PRESET_ID,manufacturer:'マルゼン',model:'MIHL-10',kind:'custom',registeredDimensionsMm:[600,765,1325],unitPriceExTaxYen:929000,priceSourceKind:'official-lineup-standard',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/warmer-all/ih-stove/item-ih_rtcs_070/',sourceObservation:'2026-12-25 公式商品ページの標準プレート仕様・価格表、MIHL-10の税抜標準価格を確認。現行見積・在庫保証ではない。',productScope:'IHクリーンスープレンジMIHL-10標準プレート単体。公称本体600×750×450mm、総高H1325。前操作ノブ突出15mmは独立推定、登録参考D765（公称D750／設置寸法保証ではない）。標準プレート500角1口、水栓S・耐衝撃K別型、別売センサー・鍋・支持架台を含まない。加熱・電気・安全・支持・施工は未確認。'}),
 record({presetId:MRS060_PRESET_ID,manufacturer:'フクシマガリレイ株式会社',model:'MRS-060FWSR2-15',kind:'fridge',registeredDimensionsMm:[602,743.5,1500],unitPriceExTaxYen:992000,priceSourceKind:'official-lineup-standard',sourceUrl:'https://www.galilei.co.jp/products/search/?daibunrui_id=2&syobunrui_id=50&tyubunrui_id=5',sourceObservation:'2026-12-25 公式製品一覧の正確なR2-15型番・税抜標準価格を確認。個別製品ページに当該価格の掲載は確認できず。現行見積・在庫保証ではない。',productScope:'冷凍リーチインMRS-060FWSR2-15単体。公称600×650×1500mm（正面W602）、固定閉参考602×743.5×1500mm（胴D600＋後50＋前93.5）。開110°D1262・横227、調整H1510は資料値のみ。6棚・三重玻璃資料値、単一透過面参考。冷却・光学・開閉・電気・荷重・支持・施工未確認。'}),
 record({presetId:CHECKOUT_CUTAWAY_PRESET_ID,manufacturer:'ストア・エキスプレス',model:'61-830-2-1',kind:'counter',registeredDimensionsMm:[1200,600,900],unitPriceExTaxYen:92000,priceSourceKind:'official-sku-listing',sourceUrl:'https://www.store-express.com/shop/g/g61-830-2-1/',sourceObservation:'2026-12-25 公式SKUの検索取得本文に税抜92,000円（税込101,200円）を確認。価格保証・現行見積ではない。',productScope:'本体1台・白切欠き。公称・登録1200×600×900、スタッフ側左高天板H900／右低天板H750、段差150、可動棚3枚。閉引出・保管形状の静止参考のみ。POS、追加棚、前面台、送料、組立、支持、施工は別確認。'}),
 record({presetId:SAR_ES90_TRIAL.presetId,manufacturer:SAR_ES90_TRIAL.maker,model:SAR_ES90_TRIAL.model,kind:'fridge',registeredDimensionsMm:[870,870,830],unitPriceExTaxYen:917000,priceSourceKind:'official-product-standard',sourceUrl:SAR_ES90_TRIAL.sourceUrl,sourceObservation:'メーカー現行公式税抜希望小売価格。旧公式873000円とは別。搬入・据付・工事・見積未確認。',productScope:'標準SKU単体、四面透明ガード・上開放・空参考。実占有/冷却/施工未認証。'},SAR_ES90_TRIAL.priceObservedJst)
]);
const priceById=new Map(MANUFACTURER_REFERENCE_PRICES.map(r=>[r.presetId,r]));
const strictNominalById:Readonly<Record<string,(f:Fixture)=>boolean>>=Object.freeze({
 [SAR_ES90_TRIAL.presetId]:sarEs90TrialPriceNominal,
 [KZ1200_PRESET_ID]:kzDoubleNominal,[KZ1650_PRESET_ID]:kzDoubleNominal,
 [BW096_BG_PRESET_ID]:bwWidthVariantNominal,[BW156_BG_PRESET_ID]:bwWidthVariantNominal,
 [RT150_MNCJ_PRESET_ID]:rt150MncjNominal,[RTS90_PRESET_ID]:rts90Nominal,[HRF120_PRESET_ID]:hrf120Nominal,
 [MBKH4E_PRESET_ID]:mbkh4eNominal,[AS25C_PRESET_ID]:as25cNominal,[MGF18K_PRESET_ID]:mgf18kNominal,[CHECKOUT_SMALLTOP_PRESET_ID]:checkoutSmalltopNominal,[CHECKOUT_CUTAWAY_PRESET_ID]:checkoutCutawayNominal,
 [BS1096_BG_PRESET_ID]:bs096BgNominal,[BS2096_BG_PRESET_ID]:bs096BgNominal,[SAR350TVC_PRESET_ID]:sar350tvcNominal,
 [KZ_BOARD_DOUBLE_PRESET_ID]:kzBoardNominal,[KZ_BOARD_SINGLE_PRESET_ID]:kzBoardNominal,
 [TRE_WT90NB_PRESET_ID]:treWtNbNominal,[TRE_WT150NB_PRESET_ID]:treWtNbNominal,[HR120BT_PRESET_ID]:hr120btNominal,
 [MRYCL06_PRESET_ID]:mrycl06Nominal,
 [MBK4_PRESET_ID]:mbk4Nominal,
 [MIHL10_PRESET_ID]:mihl10Nominal,
 [MRS060_PRESET_ID]:mrs060Nominal,
});
export type ManufacturerReferencePriceStatus='reference-listed'|'price-unconfirmed'|'identity-dimensions-unconfirmed'|'unplaced-invalid'|'duplicate-instance-excluded'|'phase-excluded';
export const MANUFACTURER_REFERENCE_STATUS_LABEL:Readonly<Record<ManufacturerReferencePriceStatus,string>>={
 'reference-listed':'公表資料参考（税抜）',
 'price-unconfirmed':'メーカー価格未確認',
 'identity-dimensions-unconfirmed':'SKU・登録原寸・調整条件外',
 'unplaced-invalid':'配置識別要確認',
 'duplicate-instance-excluded':'重複ID除外',
 'phase-excluded':'既設・撤去除外',
};
export type ManufacturerReferencePriceAudit={status:'reference-listed';reference:ManufacturerReferencePriceRecord}|{status:Exclude<ManufacturerReferencePriceStatus,'reference-listed'>;reference:null};
export interface ManufacturerReferencePriceContext {
 readonly knownLevelIds?:ReadonlySet<string>;
 readonly duplicateFixtureIds?:ReadonlySet<string>;
}
/** Context for the actual fixture records, not requirements, catalog quantities,
 * support components or fixture-type definitions. All duplicate IDs fail closed. */
export function manufacturerReferencePriceContext(fixtures:readonly Fixture[],levelIds?:readonly string[]):ManufacturerReferencePriceContext{
 const seen=new Set<string>(),duplicates=new Set<string>();
 for(const f of fixtures){if(seen.has(f.id))duplicates.add(f.id);else seen.add(f.id);}
 return {knownLevelIds:levelIds===undefined?undefined:new Set(levelIds),duplicateFixtureIds:duplicates};
}
const excluded=(status:Exclude<ManufacturerReferencePriceStatus,'reference-listed'>):ManufacturerReferencePriceAudit=>({status,reference:null});
export function manufacturerReferencePriceAudit(f:Fixture,context:ManufacturerReferencePriceContext={}):ManufacturerReferencePriceAudit{
 if((f.phase??'new')!=='new')return excluded('phase-excluded');
 if(!f.id||!f.levelId||(context.knownLevelIds&&!context.knownLevelIds.has(f.levelId))
  ||![f.x,f.y,f.width,f.depth,f.height,f.rotation].every(Number.isFinite)||f.width<=0||f.depth<=0||(f.height??0)<=0)return excluded('unplaced-invalid');
 if(context.duplicateFixtureIds?.has(f.id))return excluded('duplicate-instance-excluded');
 const r=f.assetPresetId?priceById.get(f.assetPresetId):undefined;
 if(!r)return excluded('price-unconfirmed');
 const p=findAssetPreset(r.presetId),profile=resolveAssetRenderProfile(r.presetId);
 if(!p||p.manufacturer!==r.manufacturer||p.model!==r.model||p.kind!==r.kind
  ||p.widthMm!==r.registeredDimensionsMm[0]||p.depthMm!==r.registeredDimensionsMm[1]||p.heightMm!==r.registeredDimensionsMm[2]
  ||f.manufacturer!==r.manufacturer||f.model!==r.model||f.kind!==r.kind
  ||f.adjustment!==undefined||f.placementMode!=='floor'||f.supportFixtureId!==undefined||f.hostWallId!==undefined
  ||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined||f.shapeKey!==profile?.shapeKey
  ||![f.width,f.depth,f.height].every((m,i)=>Math.abs((m??0)-r.registeredDimensionsMm[i]/1000)<=1e-9)
  ||!strictNominalById[r.presetId]?.(f))return excluded('identity-dimensions-unconfirmed');
 return {status:'reference-listed',reference:r};
}
export interface ManufacturerReferenceBudgetLine {
 readonly reference:ManufacturerReferencePriceRecord;
 quantity:number;
 subtotalExTaxYen:number;
}
export interface ManufacturerReferenceBudget {
 lines:ManufacturerReferenceBudgetLine[];
 newFixtureRecordCount:number;
 pricedFixtureCount:number;
 unconfirmedPriceCount:number;
 conditionExcludedCount:number;
 duplicateExcludedCount:number;
 phaseExcludedCount:number;
 subtotalExTaxYen:number|null;
}
/** No price available is null, not ¥0. Distinct physical instances count once;
 * unrelated requirement rows or model/type/component records never enter here. */
export function summarizeManufacturerReferenceBudget(fixtures:readonly Fixture[],levelIds?:readonly string[]):ManufacturerReferenceBudget{
 const context=manufacturerReferencePriceContext(fixtures,levelIds),lines=new Map<string,ManufacturerReferenceBudgetLine>();
 let newFixtureRecordCount=0,pricedFixtureCount=0,unconfirmedPriceCount=0,conditionExcludedCount=0,duplicateExcludedCount=0,phaseExcludedCount=0;
 for(const f of fixtures){
  const r=manufacturerReferencePriceAudit(f,context);
  if(r.status==='phase-excluded'){phaseExcludedCount++;continue;}
  newFixtureRecordCount++;
  if(r.status==='price-unconfirmed'){unconfirmedPriceCount++;continue;}
  if(r.status==='duplicate-instance-excluded'){duplicateExcludedCount++;continue;}
  if(r.status!=='reference-listed'){conditionExcludedCount++;continue;}
  pricedFixtureCount++;
  const ref=r.reference,previous=lines.get(ref.presetId);
  if(previous){previous.quantity++;previous.subtotalExTaxYen+=ref.unitPriceExTaxYen;}
  else lines.set(ref.presetId,{reference:ref,quantity:1,subtotalExTaxYen:ref.unitPriceExTaxYen});
 }
 const ordered=[...lines.values()].sort((a,b)=>a.reference.presetId.localeCompare(b.reference.presetId,'en'));
 return {lines:ordered,newFixtureRecordCount,pricedFixtureCount,unconfirmedPriceCount,conditionExcludedCount,duplicateExcludedCount,phaseExcludedCount,subtotalExTaxYen:ordered.length?ordered.reduce((sum,r)=>sum+r.subtotalExTaxYen,0):null};
}
