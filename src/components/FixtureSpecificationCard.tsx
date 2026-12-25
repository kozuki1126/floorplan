import type {Fixture, FixtureTypeDefinition} from '../types';
import { fixtureSpecificationAudit } from '../lib/fixtureSpecificationAudit';
import {mpr3Identity,mpr3Nominal,vtb20Identity,vtb20Nominal} from '../lib/fixturePlacement';
import { MANUFACTURER_REFERENCE_SCOPE_NOTE, MANUFACTURER_REFERENCE_STATUS_LABEL } from '../lib/manufacturerReferenceBudget';
const axes={width:'幅',depth:'奥行',height:'高さ'};
const prices={individual:'個別入力・見積未確認','registered-type':'型の参考単価・見積未確認','category-estimate':'種別概算・見積未確認',unpriced:'未見積',invalid:'価格要確認','ambiguous-type':'型価格要確認'};
export function FixtureSpecificationCard({fixture,fixtureTypes,disabled,onUpdate}:{fixture:Fixture;fixtureTypes:readonly FixtureTypeDefinition[];disabled:boolean;onUpdate:(patch:Partial<Fixture>)=>void}){
 const a=fixtureSpecificationAudit(fixture,fixtureTypes);
 const manufacturerPrice=a.manufacturerReferencePrice,manufacturerReference=manufacturerPrice.reference;
 const vt=vtb20Identity(fixture)&&a.sourceDimensionReference?.scope==='estimated-front-rear-projection-reference'?a.sourceDimensionReference:null;
 const mpr3=mpr3Identity(fixture)&&a.sourceDimensionReference?.scope==='manufacturer-drawn-static-outer-reference'?a.sourceDimensionReference:null;
 const signed=(v:number|null)=>v===null?'—':v>0?'+'+v:String(v);
 const sourceDims=(v:readonly number[])=>v.join(' × ')+' mm';
 const status=a.dimensionStatus==='match'?'登録寸法一致（実機・施工未確認）':a.dimensionStatus==='changed'?'登録寸法との差あり・既製品原寸保証なし':a.dimensionStatus==='unknown'?'寸法資料要確認':'未登録・別設計参考';
 return <details className="business-specification-card model-reference-card" aria-label="製品寸法・調整・価格根拠">
  <summary>製品寸法・調整・価格根拠</summary>
  <strong>{status}</strong>
  <small>{a.referenceManufacturer&&a.referenceModel?`${a.referenceManufacturer} ${a.referenceModel}`:'比較元の登録資料なし'} / {a.referenceRole==='adjustment-reference'?'調整用比較資料':a.referenceRole==='registered-product'?'登録製品資料':'未登録'}</small>
  {a.dimensions.map(d=><div key={d.axis} className="business-spec-dimension"><span>{axes[d.axis]}：資料 {d.registeredMm??'—'} / 入力 {d.authoredMm??'—'} mm</span><small>差 {d.deltaMm===null?'—':d.deltaMm>0?'+'+d.deltaMm:d.deltaMm} mm</small></div>)}
  {vt&&<div data-role="fixture-vtb20-source-dimension-comparison" className="business-spec-dimension" aria-label="VT-B20 公称・前資料参考・推定登録外形の比較">
    <strong>公称と推定登録外形は別寸法</strong>
    <div>メーカー公称（突起除）：{sourceDims(vt.manufacturerBodyMm)}</div>
    <div>前(50)含む資料参考：{sourceDims(vt.frontOnlyReferenceEnvelopeMm)}</div>
    <div>後10推定込み／登録参考：{sourceDims(vt.modeledEnvelopeMm)}</div>
    <small>登録−公称：W 0 / D +60 / H 0 mm。メーカー最大外形未確認。</small>
    <small>入力−公称：W {signed(vt.editedVsManufacturerBodyMm[0]??null)} / D {signed(vt.editedVsManufacturerBodyMm[1]??null)} / H {signed(vt.editedVsManufacturerBodyMm[2]??null)} mm</small>
    <small>{vtb20Nominal(fixture)?'固定推定参考条件一致。':'固定推定参考条件外。'}開扉110°・前最大569／側最大250は資料のみ。扉開閉・決済・操作・電気・安定・支持・施工未認証。種別概算は型番価格でない。</small>
  </div>}
  {mpr3&&<div data-role="fixture-mpr3-source-dimension-comparison" className="business-spec-dimension" aria-label="MPR-3 呼称と公式図最外の比較">
    <strong>呼称・公式図最外は別寸法</strong>
    <div>メーカー呼称：{sourceDims(mpr3.manufacturerBodyMm)}</div>
    <div>公式図最外 / 登録参考：{sourceDims(mpr3.modeledEnvelopeMm)}</div>
    <small>登録−呼称：W {signed(mpr3.modeledEnvelopeMm[0]-mpr3.manufacturerBodyMm[0])} / D {signed(mpr3.modeledEnvelopeMm[1]-mpr3.manufacturerBodyMm[1])} / H {signed(mpr3.modeledEnvelopeMm[2]-mpr3.manufacturerBodyMm[2])} mm</small>
    <small>入力−呼称：W {signed(mpr3.editedVsManufacturerBodyMm[0]??null)} / D {signed(mpr3.editedVsManufacturerBodyMm[1]??null)} / H {signed(mpr3.editedVsManufacturerBodyMm[2]??null)} mm</small>
    <small>販売店別記 {sourceDims(mpr3.retailerAlternateMm)} は未確認・採用せず。{mpr3Nominal(fixture)?'固定参考条件一致。':'固定参考条件外。'}旋回占有・移動・荷重・支持・施工未認証。</small>
  </div>}
  <small>{prices[a.priceBasis]} {a.enteredUnitPriceYen!==null?`¥${a.enteredUnitPriceYen.toLocaleString()}`:a.estimateUnitPriceYen!==null?`参考 ¥${a.estimateUnitPriceYen.toLocaleString()}`:'—'}</small>
  <div data-role="manufacturer-reference-price" aria-label="メーカー公表参考単価（入力価格と別枠）">
    <strong>{MANUFACTURER_REFERENCE_STATUS_LABEL[manufacturerPrice.status]}{manufacturerReference?` ¥${manufacturerReference.unitPriceExTaxYen.toLocaleString('ja-JP')}`:''}</strong>
    {manufacturerReference&&<small><a href={manufacturerReference.sourceUrl} target="_blank" rel="noreferrer">公式価格資料</a> / {manufacturerReference.checkedDateJst} JST / {manufacturerReference.productScope} {manufacturerReference.sourceObservation}</small>}
    <small>{MANUFACTURER_REFERENCE_SCOPE_NOTE}</small>
  </div>
  <label className="field"><span>調整の由来</span><select aria-label="調整の由来" disabled={disabled} value={fixture.adjustment?.kind??''} onChange={e=>{const v=e.currentTarget.value as NonNullable<Fixture['adjustment']>['kind']|'';onUpdate({adjustment:v?{kind:v,reason:fixture.adjustment?.reason??'',referencePresetId:fixture.adjustment?.referencePresetId}:undefined});}}><option value="">調整記録なし</option><option value="countertop-height">天板高さ調整</option><option value="custom-dimension">別寸法・加工</option><option value="gap-filler" disabled={!!fixture.assetPresetId}>独立フィラー（別部材）</option></select></label>
  {fixture.adjustment&&<><label className="field"><span>比較元ID（任意）</span><input type="text" aria-label="調整比較元ID" key={fixture.id+'-ref-'+(fixture.adjustment.referencePresetId??'')} defaultValue={fixture.adjustment.referencePresetId??''} disabled={disabled} maxLength={160} onBlur={e=>{const next=e.currentTarget.value.trim()||undefined;if(next!==fixture.adjustment?.referencePresetId&&fixture.adjustment)onUpdate({adjustment:{...fixture.adjustment,referencePresetId:next}});}} /></label>
  <label className="field"><span>調整理由</span><input type="text" aria-label="調整理由" key={fixture.id+'-reason-'+fixture.adjustment.reason} defaultValue={fixture.adjustment.reason} disabled={disabled} maxLength={500} onBlur={e=>{if(fixture.adjustment&&e.currentTarget.value!==fixture.adjustment.reason)onUpdate({adjustment:{...fixture.adjustment,reason:e.currentTarget.value}});}} /></label><small>調整は原寸3D認証を付与しません。フィラーは既製品から独立した別部材です。</small></>}
  {a.adjustmentStatus==='invalid-filler-product-link'&&<strong className="model-reference-warning">フィラーと既製品の紐付けが競合。調整記録を確認。</strong>}
 </details>
}
