import type { Fixture, FixtureTypeDefinition, FloorplanDocument } from '../types';
import { findAssetPreset } from '../data/fixtureAssets';
import { FIXTURE_KINDS } from '../data/fixtures';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';
import { fixtureAuthoredMm } from './fixtureAuthoredDimensions';
import { manufacturerReferencePriceAudit,manufacturerReferencePriceContext,MANUFACTURER_REFERENCE_SCOPE_NOTE,type ManufacturerReferencePriceContext } from './manufacturerReferenceBudget';

export type PriceBasis = 'individual'|'registered-type'|'category-estimate'|'unpriced'|'invalid'|'ambiguous-type';
const validMm=(n:number|undefined):number|null=>{
  if(typeof n!=='number'||!Number.isFinite(n)||n<=0)return null;
  const v=fixtureAuthoredMm(n);return Number.isFinite(v)&&v>0?v:null;
};
const validPrice=(n:number|undefined):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1_000_000_000;
const normalizedDelta=(a:number|null,b:number|null)=>a===null||b===null?null:Number((a-b).toFixed(6));

/** Registered catalog dimensions are a comparison baseline, not permission to
 * scale or admit a verified native asset. A filler is a separate custom component. */
export function fixtureSpecificationAudit(f:Fixture, fixtureTypes:readonly FixtureTypeDefinition[]=[],manufacturerContext:ManufacturerReferencePriceContext={}){
  const raw=f.adjustment;
  const adjustment=raw&&['countertop-height','gap-filler','custom-dimension'].includes(raw.kind)&&typeof raw.reason==='string'?{...raw,reason:raw.reason.trim()}:null;
  const basisId=f.assetPresetId??(adjustment?.kind!=='gap-filler'?adjustment?.referencePresetId:undefined);
  const basis=findAssetPreset(basisId), product=findAssetPreset(f.assetPresetId);
  const referenceRole=basisId?(f.assetPresetId?'registered-product':'adjustment-reference'):'none';
  const modelRecordStatus=product?(verifiedNativeManifestForPreset(product.id)?'registry-record-only':'registry-not-listed'):'not-applicable';
  const identityStatus=product?(f.manufacturer===product.manufacturer&&f.model===product.model&&f.kind===product.kind?'match':'unconfirmed'):(f.assetPresetId?'unknown-preset':'not-applicable');
  const adjustmentStatus=raw?(adjustment?(adjustment.kind==='gap-filler'&&f.assetPresetId?'invalid-filler-product-link':adjustment.referencePresetId&&!findAssetPreset(adjustment.referencePresetId)?'unknown-adjustment-reference':!adjustment.reason?'reason-required':'authored-adjustment'):'invalid-adjustment'):(f.assetPresetId?'no-adjustment-record':'unregistered-custom');
  const dimensions=(['width','depth','height'] as const).map(axis=>{
    const authoredMm=validMm(f[axis]);
    const registeredMm=basis?(axis==='width'?basis.widthMm:axis==='depth'?basis.depthMm:basis.heightMm):null;
    return {axis,authoredMm,registeredMm,deltaMm:normalizedDelta(authoredMm,registeredMm)};
  });
  const dimensionStatus=!basis?basisId?'unknown':'unregistered':dimensions.some(x=>x.authoredMm===null)?'unknown':dimensions.every(x=>Math.abs(x.deltaMm??Infinity)<=1e-6)?'match':'changed';
  // Catalog body comparisons are distinct from the registered modeled envelope.
  const sourceDimensionReference=basis?.dimensionReference?{
    ...basis.dimensionReference,
    editedVsManufacturerBodyMm:dimensions.map((row,i)=>normalizedDelta(row.authoredMm,basis.dimensionReference!.manufacturerBodyMm[i])),
    editedVsManufacturerTotalHeightMm:normalizedDelta(dimensions[2].authoredMm,basis.dimensionReference.manufacturerTotalHeightMm)
  }:null;
  const types=f.fixtureTypeId?fixtureTypes.filter(t=>t.id===f.fixtureTypeId):[];
  const categoryEstimate=FIXTURE_KINDS[f.kind]?.unitPriceYen;
  let priceBasis:PriceBasis='unpriced',enteredUnitPriceYen:number|null=null,estimateUnitPriceYen:number|null=null;
  if(f.unitCostYen!==undefined){if(validPrice(f.unitCostYen)){priceBasis='individual';enteredUnitPriceYen=f.unitCostYen;}else priceBasis='invalid';}
  else if(types.length>1)priceBasis='ambiguous-type';
  else if(types.length===1&&types[0].unitCostYen!==undefined){const v=types[0].unitCostYen;if(validPrice(v)){priceBasis='registered-type';enteredUnitPriceYen=v;}else priceBasis='invalid';}
  else if(validPrice(categoryEstimate)){priceBasis='category-estimate';estimateUnitPriceYen=categoryEstimate;}
  return {fixtureId:f.id,levelId:f.levelId,name:f.name,phase:f.phase??'new',claimedPresetId:f.assetPresetId??null,referenceRole,referencePresetId:basisId??null,referenceManufacturer:basis?.manufacturer??null,referenceModel:basis?.model??null,referenceSourceUrl:basis?.sourceUrl??null,referenceSourceNote:basis?.sourceNote??null,identityStatus,dimensions,dimensionStatus,...(sourceDimensionReference?{sourceDimensionReference}:{}),modelRecordStatus,adjustment,adjustmentStatus,priceBasis,enteredUnitPriceYen,estimateUnitPriceYen,quoteStatus:'unverified' as const,manufacturerReferencePrice:manufacturerReferencePriceAudit(f,manufacturerContext)};
}
export type FixtureSpecificationAudit=ReturnType<typeof fixtureSpecificationAudit>;
export function summarizeFixtureSpecificationBudget(rows:readonly FixtureSpecificationAudit[]){
 const active=rows.filter(r=>r.phase==='new');return {newFixtureCount:active.length,enteredSubtotalYen:active.reduce((s,r)=>s+(r.enteredUnitPriceYen??0),0),estimatedSubtotalYen:active.reduce((s,r)=>s+(r.estimateUnitPriceYen??0),0),unpricedCount:active.filter(r=>r.enteredUnitPriceYen===null&&r.estimateUnitPriceYen===null).length,categoryEstimateCount:active.filter(r=>r.priceBasis==='category-estimate').length,quoteUnverifiedCount:active.length};
}
export function fixtureSpecificationAuditCsvBlob(document:FloorplanDocument,options:{levelId?:string}={}):Blob{
 type Cell=string|number|null;
 const manufacturerContext=manufacturerReferencePriceContext(document.fixtures,document.levels.map(level=>level.id));
 const rows:Cell[][]=[['什器ID','階ID','名称','工事区分','登録製品ID','比較資料の役割','比較資料ID','資料メーカー','資料型番','寸法資料URL','資料注記','登録幅(mm)','編集幅(mm)','幅差(mm)','登録奥行(mm)','編集奥行(mm)','奥行差(mm)','登録高さ(mm)','編集高さ(mm)','高さ差(mm)','寸法比較','製品名照合','モデル台帳参照のみ','調整区分','調整参照ID','調整理由','調整状態','単価根拠','入力・登録単価(円)','種別概算参考(円)','見積確認','メーカー公表参考価格状態','メーカー公表参考単価(税抜円)','参考価格出典URL','価格資料確認日(JST)','価格資料種別','価格資料確認状況','参考対象・条件']];
 document.fixtures.filter(f=>!options.levelId||f.levelId===options.levelId).forEach(f=>{const r=fixtureSpecificationAudit(f,document.fixtureTypes,manufacturerContext);const price=r.manufacturerReferencePrice,ref=price.reference;rows.push([r.fixtureId,r.levelId,r.name,r.phase,r.claimedPresetId,r.referenceRole,r.referencePresetId,r.referenceManufacturer,r.referenceModel,r.referenceSourceUrl,r.referenceSourceNote,...r.dimensions.flatMap(v=>[v.registeredMm,v.authoredMm,v.deltaMm]),r.dimensionStatus,r.identityStatus,r.modelRecordStatus,r.adjustment?.kind??null,r.adjustment?.referencePresetId??null,r.adjustment?.reason??null,r.adjustmentStatus,r.priceBasis,r.enteredUnitPriceYen,r.estimateUnitPriceYen,r.quoteStatus,price.status,ref?.unitPriceExTaxYen??null,ref?.sourceUrl??null,ref?.checkedDateJst??null,ref?.priceSourceKind??null,ref?.sourceObservation??null,ref?ref.productScope+' '+MANUFACTURER_REFERENCE_SCOPE_NOTE:null]);});
 const csv=rows.map(row=>row.map(cell=>{if(cell===null)return '';if(typeof cell==='number')return String(cell);const safe=/^\s*[=+\-@]/.test(cell)?`'${cell}`:cell;return /[",\r\n]/.test(safe)?`"${safe.replace(/"/g,'""')}"`:safe;}).join(',')).join('\r\n');return new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'});
}
