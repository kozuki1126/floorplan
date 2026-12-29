import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import atelierRaw from '../../assets/samples/fictional-projects/atelier-facility.floorplan.json?raw';
import {parseDocument} from './storage';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildGenericOpeningDetailReferenceV1} from './genericOpeningDetailReferenceV1';
import {genericOpeningPrivateScope,prepareGenericOpeningPrivateSvg,splitGenericOpeningReferenceMetadata,GENERIC_OPENING_QUALIFIED_PROJECTIONS,type GenericOpeningProjectionPin} from './genericOpeningDetailPrivateActionV1';
import {GenericOpeningDetailPrivateDownload} from '../components/GenericOpeningDetailPrivateDownload';
const level='level_ground';
// Explicit synthetic lease and revision for unit semantics only; not a real App projection receipt.
async function synthetic(){
 const native=parseDocument(atelierRaw)!;const nativeCap=captureCanonicalDocument(native)!;
 const now={...native,updatedAt:'2030-01-01T00:00:00.000Z'},cap=captureCanonicalDocument(now)!;
 const old=await buildGenericOpeningDetailReferenceV1(native,level);if(!old.ok)throw Error(old.issue);
 const s=splitGenericOpeningReferenceMetadata(old.svg)!;
 const pin:GenericOpeningProjectionPin={projectId:native.project.id,levelId:level,rowCount:native.openings.length,nativeRevision:native.updatedAt,nativeCanonicalSHA:await recoverySha(nativeCap.canonicalText),projectionShapeSHA:await recoverySha(cap.ownShapeText),outsideMetadataSHA:await recoverySha(s.outside),nativeMetadataSHA:await recoverySha(s.metadata),svgBytes:old.manifest.bytes};
 return{native,now,cap,pin};
}
describe('private standalone reference action, synthetic lease only',()=>{
 it('returns one source-bound SVG with current full SHA and actual input revision, no native mutation',async()=>{
  const {now,cap,pin}=await synthetic();const r=await prepareGenericOpeningPrivateSvg(now,level,()=>true,[pin]);if(!r.ok)throw Error(r.issue);
  const s=await r.blob.text();expect(r.blob.type).toBe('image/svg+xml');expect(r.manifest.source.revision).toBe(now.updatedAt);expect(r.manifest.source.documentSHA256).toBe(await recoverySha(cap.canonicalText));
  expect(r.manifest.source.documentSHA256).not.toBe(pin.nativeCanonicalSHA);expect(await recoverySha(s)).toBe(r.manifest.svgSHA256);expect(captureCanonicalDocument(now)).toEqual(cap);
  const r2=await prepareGenericOpeningPrivateSvg(now,level,()=>true,[pin]);if(!r2.ok)throw Error(r2.issue);expect(await r2.blob.text()).toBe(s);
 });
 it('rejects unsupported source, edited host, wrong shape and metadata, stale, duplicate admission, old timestamp, no blob',async()=>{
  const {native,now,pin}=await synthetic();
  const bad=[await prepareGenericOpeningPrivateSvg(now,level,()=>true,[]),await prepareGenericOpeningPrivateSvg({...now,walls:now.walls.map((w,i)=>i===0?{...w,name:w.name+' edited'}:w)},level,()=>true,[pin]),await prepareGenericOpeningPrivateSvg(now,level,()=>true,[{...pin,projectionShapeSHA:'0'.repeat(64)}]),await prepareGenericOpeningPrivateSvg(now,level,()=>true,[{...pin,nativeMetadataSHA:'0'.repeat(64)}]),await prepareGenericOpeningPrivateSvg(now,level,()=>false,[pin]),await prepareGenericOpeningPrivateSvg(now,level,()=>true,[pin,pin]),await prepareGenericOpeningPrivateSvg(native,level,()=>true,[pin]),await prepareGenericOpeningPrivateSvg(now,'other',()=>true,[pin])];
  for(const r of bad){expect(r.ok).toBe(false);expect(Object.hasOwn(r,'blob')).toBe(false);}
  let live=true;const pending=prepareGenericOpeningPrivateSvg(now,level,()=>live,[pin]);live=false;expect((await pending).ok).toBe(false);
 });
 it('compact native control only appears in admitted project scope; unsupported no control',()=>{
  const d=parseDocument(atelierRaw)!;
  const markup=(doc:typeof d,levelId:string)=>renderToStaticMarkup(<GenericOpeningDetailPrivateDownload document={doc} activeLevelId={levelId} filenameStem="reference" busy={null} scopeAllowed launchAllowed run={()=>async()=>{}} canStart={()=>true} captureOwner={()=>()=>true} requestConsent={async()=>false}/>);
  expect(markup(d,'other')).toBe('');
  const admitted=GENERIC_OPENING_QUALIFIED_PROJECTIONS.some(p=>p.projectId===d.project.id);
  expect(genericOpeningPrivateScope(d,level)).toBe(admitted);
  const html=markup(d,level);if(!admitted)expect(html).toBe('');else{expect(html.match(/data-role="generic-opening-detail-private-download"/g)).toHaveLength(1);expect(html).toContain('建具位置参照図（SVG）');expect(html).toContain('単独参考・施工・申請不可');expect(html).toContain('min-height:44px');expect(html).toContain('aria-haspopup="dialog"');}
 });
});
