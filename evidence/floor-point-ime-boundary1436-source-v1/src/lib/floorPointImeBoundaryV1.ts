/** Native IME owns its key while composing; never preventDefault its Enter,
 * Escape, Tab, or undo. Legacy keyCode 229 is a browser fallback, not a timer. */
export function floorPointImeOwnsKeyV1(event:Readonly<{isComposing?:boolean;keyCode?:number}>,activeComposition=false):boolean{
 return activeComposition||event.isComposing===true||event.keyCode===229;
}
/** Window capture precedes React's local key handler; the local composition
 * lifecycle places this marker only on the actual active coordinate input. */
export function floorPointImeTargetActiveV1(target:EventTarget|null):boolean{
 return typeof Element!=='undefined'&&target instanceof Element&&target.getAttribute('data-floor-point-ime-active')==='true';
}
/** Only fullwidth ASCII coordinate characters. No NFKC, grouping, exponent,
 * compatibility digits or rounding; the existing 0.1 mm parser still decides. */
export function normalizeFloorPointImeNumericV1(text:string):string{
 return text.replace(/[０-９．－]/g,char=>String.fromCharCode(char.charCodeAt(0)-0xfee0));
}
