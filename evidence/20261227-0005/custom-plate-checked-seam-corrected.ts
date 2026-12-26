/** Non-stock, read-only custom plate reference. No document or fixture mutation. */
import type {FloorplanDocument,SamplePlanningGap} from '../types';
import {checkoutLongRunComparison,type CheckoutLongRunReadout,type CheckoutLongArithmeticRow} from './checkoutLongRunComparison';
import {planningReferenceStatus} from './planningReservationReference';

type SourceReady=Extract<CheckoutLongRunReadout,{state:'source-arithmetic-only'}>;
type Triple=readonly [number,number,number];
type Rect=readonly [number,number,number,number];
const triple=(a:number,b:number,c:number):Triple=>Object.freeze([a,b,c] as const);
const rect=(a:number,b:number,c:number,d:number):Rect=>Object.freeze([a,b,c,d] as const);
const keys=['A','B','C'] as const;
type Key=typeof keys[number];
const sameKeys=(row:CheckoutLongArithmeticRow)=>row.sourceStockKeys.length===keys.length&&keys.every((k,i)=>row.sourceStockKeys[i]===k);
export interface CheckoutCustomPlateContext{
 readonly document:FloorplanDocument;
 readonly visible:boolean;
 readonly activeLevelId:string;
 readonly selectedGapKey:string|null;
 /** Ephemeral host epoch: increment when visibility, selection, source, level or document changes.
  * A return to a previous document/selection still uses a new epoch. */
 readonly scopeEpoch:number;
}
export const CHECKOUT_CUSTOM_PLATE_INTENTS=Object.freeze({'gap-fill':'残幅の参考比較','height-reference':'天板高さの参考比較','both':'残幅・天板高さの参考比較'} as const);
export type CheckoutCustomPlateIntent=keyof typeof CHECKOUT_CUSTOM_PLATE_INTENTS;
export interface CheckoutCustomPlateDraftV1{
 readonly schemaVersion:1;
 readonly seamScenario:''|'source-assumption'|'designer-explicit';
 readonly designIntent:''|CheckoutCustomPlateIntent;
 readonly alternateJointEach:string;
 readonly width:string; readonly depth:string; readonly topFl:string; readonly thickness:string;
 readonly leftMargin:string; readonly rightMargin:string;
 readonly end:''|'right'; readonly depthAlignment:''|'center';
}
export function emptyCheckoutCustomPlateDraft():CheckoutCustomPlateDraftV1{
 return {schemaVersion:1,seamScenario:'',designIntent:'',alternateJointEach:'',width:'',depth:'',topFl:'',thickness:'',leftMargin:'',rightMargin:'',end:'',depthAlignment:''};
}
/** Unsigned canonical decimal mm; multiplication is integer digit arithmetic, never rounding. */
export function checkoutCustomPlateTenths(raw:string):number|null{
 if(typeof raw!=='string'||!/^(?:0|[1-9][0-9]{0,5})(?:\.[0-9])?$/.test(raw))return null;
 const [a,b='0']=raw.split('.');
 const n=Number(a)*10+Number(b);
 return Number.isSafeInteger(n)?n:null;
}
const sourceTenths=(v:number|null|undefined)=>typeof v==='number'&&Number.isFinite(v)?checkoutCustomPlateTenths(String(v)):null;
const validEpoch=(x:number)=>Number.isSafeInteger(x)&&x>=0;
type Field=keyof CheckoutCustomPlateDraftV1;
export type CheckoutPlateFailure={
 readonly state:'not-applicable'|'incomplete'|'invalid'|'hold-stale';
 readonly issue:string;readonly field?:Field;
};
const fail=(state:CheckoutPlateFailure['state'],issue:string,field?:Field):CheckoutPlateFailure=>
 field?{state,issue,field}:{state,issue};
type Admission={
 readonly readout:SourceReady; readonly row:CheckoutLongArithmeticRow;
 readonly gap:SamplePlanningGap;readonly sourceFingerprint:string;
 readonly heightLimit10:number;readonly frame10:Rect;
};
function admit(c:CheckoutCustomPlateContext):Admission|CheckoutPlateFailure{
 if(!c.visible||c.selectedGapKey!=='counter'||!validEpoch(c.scopeEpoch))return fail('not-applicable','source-selection-required');
 const doc=c.document,project=doc.project,ref=project.planningReference;
 if(!ref)return fail('not-applicable','source-required');
 const gaps=ref.gaps.filter(g=>g.key===c.selectedGapKey);
 if(gaps.length===0)return fail('not-applicable','source-gap-missing');
 if(gaps.length!==1)return fail('hold-stale','source-gap-ambiguous');
 // Compute status from actual document geometry, not caller assertion.
 const status=planningReferenceStatus(doc);
 if(status!=='original-layout')return fail('hold-stale','source-layout-edited-or-missing');
 const readout=checkoutLongRunComparison(ref,gaps[0],project,status,c.activeLevelId);
 if(!readout)return fail('not-applicable','source-scope-excluded');
 if(readout.state!=='source-arithmetic-only')return fail('hold-stale','source-or-layout-unverified');
 if(readout.scope!=='bakery-3500')return fail('not-applicable','bakery-reference-v1-only');
 const rows=readout.rows.filter(sameKeys);
 if(rows.length!==1)return fail('hold-stale','source-recipe-ambiguous');
 const row=rows[0];
 const frame=readout.gapMm.map(sourceTenths),level=doc.levels.filter(x=>x.id===c.activeLevelId);
 const heightLimit10=sourceTenths(project.ceilingHeight*1000);
 if(frame.some(x=>x===null)||frame.length!==4||heightLimit10===null||heightLimit10<10||level.length!==1||!Number.isFinite(level[0].elevation))return fail('hold-stale','source-frame-or-datum');
 const [x,y,w,d]=frame as [number,number,number,number];
 if(w<10||d<10||row.hypotheticalJointCount!==keys.length-1||row.hypotheticalJointEachMm!==readout.source.fixedHypotheticalJointMm)return fail('hold-stale','source-recipe-inconsistent');
 const stock=keys.map(k=>readout.stocks[k]);
 const widths=stock.map(s=>sourceTenths(s.nominalMm[0])),depths=stock.map(s=>sourceTenths(s.nominalMm[1]));
 if(widths.some(n=>n===null||n<10)||depths.some(n=>n===null||n<10||n>d||(d-n)%2!==0)||sourceTenths(row.sumWidthMm)!==widths.reduce<number>((a,b)=>a+(b??0),0))return fail('hold-stale','source-stock-inconsistent');
 // Exact source facts only; no price/estimate copy or project mutation.
 const sourceFingerprint=JSON.stringify([project.id,ref.origin,c.activeLevelId,gaps[0],readout.scope,readout.gapMm,row.sourceStockKeys,row.sumWidthMm,row.hypotheticalJointCount,row.hypotheticalJointEachMm,stock.map(s=>[s.sku,s.nominalMm,s.sourceWorktopHeightMm,s.modelReferenceMm,s.modelState,s.visualState,s.productUrl]),heightLimit10,level[0].elevation]);
 return {readout,row,gap:gaps[0],sourceFingerprint,heightLimit10,frame10:rect(x,y,w,d)};
}
export interface CheckoutCustomPlateSession{
 readonly document:FloorplanDocument;readonly sourceFingerprint:string;
 readonly activeLevelId:string;readonly selectedGapKey:string;readonly scopeEpoch:number;
}
export function beginCheckoutCustomPlateSession(c:CheckoutCustomPlateContext):CheckoutPlateFailure|{readonly state:'ready-session';readonly session:CheckoutCustomPlateSession}{
 const a=admit(c);if('state'in a)return a;
 return {state:'ready-session',session:Object.freeze({document:c.document,sourceFingerprint:a.sourceFingerprint,activeLevelId:c.activeLevelId,selectedGapKey:a.gap.key,scopeEpoch:c.scopeEpoch})};
}
export interface CheckoutCustomPlateRecipeV1{
 readonly schemaVersion:1;readonly purpose:'non-stock-custom-plate-reference-only';readonly coordinateUnit:'0.1mm';
 readonly source:{readonly projectId:string;readonly sampleId:string;readonly sourceVersion:string;readonly levelId:string;readonly gapKey:string;
  readonly sourceDossierBlob:string;readonly sourceFrame10:Rect;readonly sourceJointEach10:number;readonly nominalRunWidth10:number;readonly sourceResidual10:number;
  readonly stock:readonly {readonly key:Key;readonly sku:string;readonly nominal10:Triple;readonly staffFl10:number|null;readonly modelEnvelopeTop10:number|null;readonly sourceUrl:string;readonly modelState:string;readonly visualState:string}[]};
 readonly designer:{readonly seamScenario:'source-assumption'|'designer-explicit';readonly designIntent:CheckoutCustomPlateIntent;readonly jointEach10:number;readonly width10:number;readonly depth10:number;readonly finishedTopFl10:number;readonly thickness10:number;readonly leftMargin10:number;readonly rightMargin10:number;readonly end:'right';readonly depthAlignment:'center'};
 readonly reference:{readonly runWidthWithJoints10:number;readonly maximumResidual10:number;readonly unusedResidual10:0;readonly depthResidual10:number;
  readonly nominalBodyOutlines:readonly {readonly key:Key;readonly rect10:Rect}[];
  readonly plateRect10:Rect;readonly localDimensions10:Triple;readonly localOrigin:'centerXY_bottomZ';
  readonly bottomFl10:number;readonly topFl10:number;readonly rotationDeg:0;readonly staffPlaneDifferences10:readonly {readonly key:Key;readonly difference10:number|null}[];readonly bEnvelopeTopDifference10:number|null;
  readonly levelDatumM:number;readonly notFixturePlacement:true};
 readonly restrictions:{readonly normalRegistration:false;readonly physicalCertification:false;readonly contributesToBudget:false;readonly fulfillsDemand:false;readonly admitsFixture:false;
  readonly support:null;readonly fixing:null;readonly attachment:null;readonly actualFit:null;readonly safeLoad:null;readonly customPriceExTaxYen:null;readonly materialSpecification:null;readonly installedEnvelope:null;readonly actualContinuousTop:null;readonly quantity:null;readonly glbGenerated:false};
}
export type CheckoutCustomPlateResult=CheckoutPlateFailure|{readonly state:'ready-reference-only';readonly recipe:CheckoutCustomPlateRecipeV1};
function currentAdmission(c:CheckoutCustomPlateContext,s:CheckoutCustomPlateSession):Admission|CheckoutPlateFailure{
 if(c.document!==s.document||c.scopeEpoch!==s.scopeEpoch||c.activeLevelId!==s.activeLevelId||c.selectedGapKey!==s.selectedGapKey||!c.visible)
  return fail('hold-stale','scope-changed');
 const a=admit(c);if('state'in a)return fail('hold-stale',a.issue);
 if(a.sourceFingerprint!==s.sourceFingerprint)return fail('hold-stale','source-facts-changed');
 return a;
}
function residualFor(a:Admission,d:CheckoutCustomPlateDraftV1){
 if(d.schemaVersion!==1)return fail('invalid','draft-schema');
 if(d.seamScenario==='')return fail('incomplete','select-seam-scenario','seamScenario');
 if(d.seamScenario!=='source-assumption'&&d.seamScenario!=='designer-explicit')return fail('invalid','seam-scenario','seamScenario');
 for(const f of ['leftMargin','rightMargin'] as const){if(d[f]==='')return fail('incomplete','explicit-mm-required',f);if(checkoutCustomPlateTenths(d[f])===null)return fail('invalid','invalid-decimal-mm',f);}
 if(d.seamScenario==='designer-explicit'&&d.alternateJointEach==='')return fail('incomplete','explicit-joint-required','alternateJointEach');
 const joint=d.seamScenario==='source-assumption'?sourceTenths(a.row.hypotheticalJointEachMm):checkoutCustomPlateTenths(d.alternateJointEach);
 if(joint===null)return fail('invalid','invalid-joint-mm','alternateJointEach');
 const L=checkoutCustomPlateTenths(d.leftMargin)!,R=checkoutCustomPlateTenths(d.rightMargin)!;
 const sum=sourceTenths(a.row.sumWidthMm),sourceJoint=sourceTenths(a.row.hypotheticalJointEachMm);
 if(sum===null||sourceJoint===null)return fail('hold-stale','source-arithmetic-inconsistent');
 const run=sum+a.row.hypotheticalJointCount*joint,residual=a.frame10[2]-run-L-R;
 return {seamScenario:d.seamScenario,joint,L,R,sum,sourceJoint,run,residual};
}
/** No geometry or auto-input: just signed width arithmetic after explicit seam and margins. */
export function quoteCheckoutCustomPlateResidual(c:CheckoutCustomPlateContext,s:CheckoutCustomPlateSession,d:CheckoutCustomPlateDraftV1):
 CheckoutPlateFailure|{readonly state:'quote-only';readonly maximumResidual10:number;readonly sourceResidual10:number;readonly jointEach10:number;readonly positive:boolean}{
 const a=currentAdmission(c,s);if('state'in a)return a;
 const q=residualFor(a,d);if('state'in q)return q;
 return {state:'quote-only',maximumResidual10:q.residual,sourceResidual10:a.frame10[2]-q.sum-a.row.hypotheticalJointCount*q.sourceJoint,jointEach10:q.joint,positive:q.residual>=10};
}
export function validateCheckoutCustomPlate(c:CheckoutCustomPlateContext,s:CheckoutCustomPlateSession,d:CheckoutCustomPlateDraftV1):CheckoutCustomPlateResult{
 const a=currentAdmission(c,s);if('state'in a)return a;
 const q=residualFor(a,d);if('state'in q)return q;
 const {joint,L,R,sum,sourceJoint,run,residual}=q;
 if(d.designIntent==='')return fail('incomplete','explicit-intent-required','designIntent');
 if(!Object.prototype.hasOwnProperty.call(CHECKOUT_CUSTOM_PLATE_INTENTS,d.designIntent))return fail('invalid','design-intent','designIntent');
 if(d.end===''||d.depthAlignment==='')return fail('incomplete','explicit-reference-convention',d.end===''?'end':'depthAlignment');
 if(d.end!=='right'||d.depthAlignment!=='center')return fail('invalid','reference-convention');
 const fields=['width','depth','topFl','thickness'] as const;
 for(const f of fields){if(d[f]==='')return fail('incomplete','explicit-mm-required',f);if(checkoutCustomPlateTenths(d[f])===null)return fail('invalid','invalid-decimal-mm',f);}
 const [W,D,H,T]=fields.map(f=>checkoutCustomPlateTenths(d[f])!) as [number,number,number,number];
 const [x,y,w,depth]=a.frame10;
 if(residual<10)return fail('invalid','no-positive-whole-end-residual','width');
 if(W<10||W!==residual)return fail('invalid','width-must-equal-explicit-whole-residual','width');
 if(D<10||D>depth||(depth-D)%2!==0)return fail('invalid','depth-or-center-grid','depth');
 if(T<10||H<T)return fail('invalid','positive-thickness-and-top','thickness');
 if(H>a.heightLimit10)return fail('invalid','top-above-source-design-height','topFl');
 const px=x+w-R-W,py=y+(depth-D)/2;
 if(px<x||px+W>x+w||py<y||py+D>y+depth)return fail('invalid','outside-source-frame');
 const body:{key:Key;rect10:Rect}[]=[];let cursor=x+L;
 const stock:CheckoutCustomPlateRecipeV1['source']['stock'][number][]=[];
 const diffs:CheckoutCustomPlateRecipeV1['reference']['staffPlaneDifferences10'][number][]=[];
 for(const key of keys){
  const st=a.readout.stocks[key],dims=st.nominalMm.map(sourceTenths);
  if(dims.some(n=>n===null))return fail('hold-stale','source-stock-dimensions');
  const [sw,sd,sh]=dims as [number,number,number];
  body.push(Object.freeze({key,rect10:rect(cursor,y+(depth-sd)/2,sw,sd)}));
  cursor+=sw;if(key!=='C')cursor+=joint;
  const staff=sourceTenths(st.sourceWorktopHeightMm),modelTop=sourceTenths(st.modelReferenceMm?.[2]);
  stock.push(Object.freeze({key,sku:st.sku,nominal10:triple(sw,sd,sh),staffFl10:staff,modelEnvelopeTop10:modelTop,sourceUrl:st.productUrl,modelState:st.modelState,visualState:st.visualState}));
  diffs.push(Object.freeze({key,difference10:staff===null?null:H-staff}));
 }
 if(cursor!==px)return fail('hold-stale','source-run-arithmetic-inconsistent');
 const bTop=stock.find(k=>k.key==='B')!.modelEnvelopeTop10;
 const ref=c.document.project.planningReference!;
 const recipe:CheckoutCustomPlateRecipeV1=Object.freeze({
  schemaVersion:1,purpose:'non-stock-custom-plate-reference-only',coordinateUnit:'0.1mm',
  source:Object.freeze({projectId:c.document.project.id,sampleId:ref.origin.sampleId,sourceVersion:ref.origin.sourceVersion,levelId:c.activeLevelId,gapKey:a.gap.key,sourceDossierBlob:a.readout.source.sourceDossierBlob,sourceFrame10:a.frame10,sourceJointEach10:sourceJoint,nominalRunWidth10:sum,sourceResidual10:w-sum-a.row.hypotheticalJointCount*sourceJoint,stock:Object.freeze(stock)}),
  designer:Object.freeze({seamScenario:q.seamScenario,designIntent:d.designIntent,jointEach10:joint,width10:W,depth10:D,finishedTopFl10:H,thickness10:T,leftMargin10:L,rightMargin10:R,end:'right',depthAlignment:'center'}),
  reference:Object.freeze({runWidthWithJoints10:run,maximumResidual10:residual,unusedResidual10:0,depthResidual10:depth-D,nominalBodyOutlines:Object.freeze(body),plateRect10:rect(px,py,W,D),localDimensions10:triple(W,D,T),localOrigin:'centerXY_bottomZ',bottomFl10:H-T,topFl10:H,rotationDeg:0,staffPlaneDifferences10:Object.freeze(diffs),bEnvelopeTopDifference10:bTop===null?null:H-bTop,levelDatumM:c.document.levels.find(l=>l.id===c.activeLevelId)!.elevation,notFixturePlacement:true}),
  restrictions:Object.freeze({normalRegistration:false,physicalCertification:false,contributesToBudget:false,fulfillsDemand:false,admitsFixture:false,support:null,fixing:null,attachment:null,actualFit:null,safeLoad:null,customPriceExTaxYen:null,materialSpecification:null,installedEnvelope:null,actualContinuousTop:null,quantity:null,glbGenerated:false}),
 });
 return {state:'ready-reference-only',recipe};
}
