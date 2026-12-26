import type {FloorplanDocument} from '../types';
export const A3_RECOVERY_CAPTURE_MAX=2*1024*1024;
/** Optional same-traversal raw shape recorder. Never replaces ordinary canonical values. */
export class RawShapeRecorder {
 private entries:string[]=[];private bytesUpper=0;private valid=true;private seen=new WeakMap<object,number>();private next=0;
 observe(value:unknown):void {
  if(!this.valid)return;
  try{
   let entry:unknown;
   if(value===null)entry=['null'];
   else if(typeof value!=='object')entry=[typeof value,typeof value==='number'&&Object.is(value,-0)?'-0':''];
   else{
    const array=Array.isArray(value),proto=Object.getPrototypeOf(value),keys=Reflect.ownKeys(value);
    if((array&&proto!==Array.prototype)||(!array&&proto!==Object.prototype&&proto!==null)||keys.some(k=>typeof k!=='string'||k==='__proto__'))throw Error('non-plain');
    if(array&&(keys.length!==value.length+1||keys.some((k,i)=>i<value.length?k!==String(i):k!=='length')))throw Error('array shape');
    for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);if(!d||!Object.prototype.hasOwnProperty.call(d,'value')||(!d.enumerable&&!(array&&key==='length')))throw Error('non-data');}
    let ref=this.seen.get(value);if(ref===undefined){ref=this.next++;this.seen.set(value,ref);}
    entry=[array?'array':proto===null?'null-proto':'object',ref,keys];
   }
   const text=JSON.stringify(entry);this.bytesUpper+=text.length*3+1;if(this.bytesUpper>A3_RECOVERY_CAPTURE_MAX)throw Error('shape cap');
   this.entries.push(text);
  }catch{this.valid=false;this.entries=[];}
 }
 finish():string|null{if(!this.valid)return null;const result='['+this.entries.join(',')+']';this.entries=[];return result;}
}

function canonicalJsonValue(value: unknown, path: string, ancestors: Set<object>, shape?: RawShapeRecorder): unknown {
  shape?.observe(value);
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`JSON出力できない非有限数です: ${path}`);
    return Object.is(value, -0) ? 0 : value;
  }
  if (value === undefined) return undefined;
  if (typeof value !== 'object') throw new Error(`JSON出力できない値です: ${path}`);
  if (ancestors.has(value)) throw new Error(`JSON出力に循環参照があります: ${path}`);
  ancestors.add(value);
  try {
    if (Array.isArray(value)) {
      return value.map((item, index) => {
        const canonical = canonicalJsonValue(item, `${path}[${index}]`, ancestors, shape);
        if (canonical === undefined) throw new Error(`JSON配列に未定義値があります: ${path}[${index}]`);
        return canonical;
      });
    }
    const record = value as Record<string, unknown>;
    return Object.keys(record).sort().reduce<Record<string, unknown>>((result, key) => {
      const canonical = canonicalJsonValue(record[key], `${path}.${key}`, ancestors, shape);
      if (canonical !== undefined) result[key] = canonical;
      return result;
    }, {});
  } finally {
    ancestors.delete(value);
  }
}

export function canonicalDocumentJson(document: FloorplanDocument, shape?: RawShapeRecorder): string {
  return JSON.stringify(canonicalJsonValue(document, '$', new Set(), shape), null, 2);
}

export type CapturedCanonical={canonicalText:string;ownShapeText:string};
export function captureCanonicalDocument(document:FloorplanDocument):CapturedCanonical|null{
 try{const shape=new RawShapeRecorder(),canonicalText=canonicalDocumentJson(document,shape),ownShapeText=shape.finish();
  if(!ownShapeText||new TextEncoder().encode(canonicalText).byteLength>A3_RECOVERY_CAPTURE_MAX)return null;
  return {canonicalText,ownShapeText};
 }catch{return null;}
}
export async function recoverySha(text:string):Promise<string>{
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
}
