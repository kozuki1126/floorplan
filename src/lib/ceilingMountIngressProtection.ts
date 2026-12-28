/** Unsupported ceilingMountV1 ingress barrier. No descriptor is accepted or registered.
 * Inspect only actual document/fixture and snapshot envelopes; preserve exact raw storage.
 */
export const CEILING_MOUNT_UNSUPPORTED_MESSAGE='このバージョンは吊下げ配置情報（ceilingMountV1）に対応していません。元のデータを保持しています。';
export type ProtectedCeilingMountRecord={readonly kind:'autosave'|'snapshots';readonly key:string;readonly raw:string};
type RawObject=Record<string,unknown>;
function record(v:unknown):v is RawObject{return typeof v==='object'&&v!==null&&!Array.isArray(v);}
function owns(o:RawObject,k:string):boolean{return Object.prototype.hasOwnProperty.call(o,k);}
export function hasUnsupportedCeilingMountFixtures(v:unknown):boolean{
 return Array.isArray(v)&&v.some(f=>record(f)&&owns(f,'ceilingMountV1'));
}
/** Supports raw native and the actual document wrapper. Protect both when ambiguity exists. */
export function hasUnsupportedCeilingMountDocument(v:unknown):boolean {
 if(!record(v))return false;
 return hasUnsupportedCeilingMountFixtures(v.fixtures)||(record(v.document)&&hasUnsupportedCeilingMountFixtures(v.document.fixtures));
}
/** Actual snapshot parser accepts document ?? data ?? record. Protect every declared envelope:
 * an otherwise ignored protected sibling must not be silently lost on re-save.
 */
export function hasUnsupportedCeilingMountSnapshots(v:unknown):boolean {
 return Array.isArray(v)&&v.some(item=>record(item)&&(hasUnsupportedCeilingMountDocument(item)||hasUnsupportedCeilingMountDocument(item.document)||hasUnsupportedCeilingMountDocument(item.data)));
}
export function rawContainsUnsupportedCeilingMount(raw:string,kind:'autosave'|'snapshots'):boolean{
 try {const v:unknown=JSON.parse(raw);return kind==='autosave'?hasUnsupportedCeilingMountDocument(v):hasUnsupportedCeilingMountSnapshots(v);}
 catch{return false;} // ordinary malformed JSON remains existing recovery behavior; no text heuristic.
}
