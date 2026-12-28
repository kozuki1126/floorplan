/** PRIVATE phase1B classifier, never imported by adopted runtime storage/App.
 * Structural representability is NOT native admission, source approval or installation.
 * Preserve raw string verbatim and classify extension-bearing envelopes fail-closed.
 */
import type { Ceiling, Fixture, Level } from '../types';
import {parseCeilingMountV1,resolveCeilingMountV1,type CeilingMountV1,type CeilingMountAuthorityV1} from './ceilingMountReferenceV1';
type Obj=Record<string,unknown>;
const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const object=(v:unknown):v is Obj=>typeof v==='object'&&v!==null&&!Array.isArray(v);
type Node={kind:'object';entries:readonly (readonly [string,Node])[]}|{kind:'array';items:Node[]}|{kind:'scalar';value:unknown};
const get=(n:Node,k:string):Node[]=>n.kind==='object'?n.entries.filter(e=>e[0]===k).map(e=>e[1]):[];
const scalar=(n:Node|undefined)=>n?.kind==='scalar'?n.value:undefined;
const array=(n:Node):Node[]=>n.kind==='array'?n.items:[];
const mounts=(n:Node)=>get(n,'fixtures').flatMap(array).flatMap((f,index)=>get(f,'ceilingMountV1').map(d=>({f,d,index})));
const candidates=(n:Node)=>[n,...get(n,'document')];
function duplicate(n:Node):boolean{
 if(n.kind==='array')return n.items.some(duplicate);
 if(n.kind!=='object')return false;
 return new Set(n.entries.map(e=>e[0])).size!==n.entries.length||n.entries.some(e=>duplicate(e[1]));
}
/** JSON.parse syntax witness plus independent decoded-key tree, retaining overwritten siblings.
 * Bounded pure diagnostic; malformed/overbudget not classified or accepted.
 */
function parseTree(raw:string):Node{
 if(raw.length>8*1024*1024)throw Error('budget');
 JSON.parse(raw);
 const tokens=raw.match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\]:,]|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g)??[];
 let i=0;
 const take=()=>{const t=tokens[i++];if(t===undefined)throw Error('token');return t;};
 const require=(t:string)=>{if(take()!==t)throw Error('token');};
 function read(depth:number):Node{
  if(depth>128)throw Error('depth');
  const t=take();
  if(t==='{'){
   const entries:[string,Node][]=[];
   if(tokens[i]!=='}')while(true){const k:unknown=JSON.parse(take());if(typeof k!=='string')throw Error('key');require(':');entries.push([k,read(depth+1)]);if(tokens[i]!==',')break;take();}
   require('}');return {kind:'object',entries};
  }
  if(t==='['){const items:Node[]=[];if(tokens[i]!==']')while(true){items.push(read(depth+1));if(tokens[i]!==',')break;take();}require(']');return {kind:'array',items};}
  return {kind:'scalar',value:JSON.parse(t)};
 }
 const tree=read(0);if(i!==tokens.length)throw Error('trailing');return tree;
}
function value(n:Node):unknown{
 if(n.kind==='scalar')return n.value;
 if(n.kind==='array')return n.items.map(value);
 return Object.fromEntries(n.entries.map(([k,v])=>[k,value(v)]));
}
function same(a:unknown,b:unknown):boolean{
 if(Object.is(a,b))return true;
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>same(v,b[i]));
 if(object(a)&&object(b)){const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(x=>own(b,x)&&same(a[x],b[x]));}
 return false;
}
export type PrivateDescriptorResult=
 |{status:'absent'}
 |{status:'protected';issue:'explicit-undefined'|'unknown-schema'|'malformed-descriptor'|'noncanonical-value'}
 |{status:'known-structural';reference:CeilingMountV1;canonical:string};
export function classifyPrivateDescriptor(f:unknown):PrivateDescriptorResult{
 if(!object(f)||!own(f,'ceilingMountV1'))return {status:'absent'};
 const raw=f.ceilingMountV1;
 if(raw===undefined)return {status:'protected',issue:'explicit-undefined'};
 if(object(raw)&&own(raw,'schemaVersion')&&raw.schemaVersion!==1)return {status:'protected',issue:'unknown-schema'};
 const p=parseCeilingMountV1(raw);
 if(p.status!=='parsed')return {status:'protected',issue:'malformed-descriptor'};
 const canonical=JSON.stringify(p.reference);
 const reread:unknown=JSON.parse(canonical);
 if(!same(raw,reread))return {status:'protected',issue:'noncanonical-value'};
 return {status:'known-structural',reference:p.reference,canonical};
}
export type PrivateRawResult=
 |{status:'legacy-declaration-absent';raw:string}
 |{status:'unclassified-protected';raw:string;issue:'malformed-or-budget'}
 |{status:'protected';raw:string;issue:string}
 |{status:'known-structural-protected';raw:string;references:readonly {fixtureId:string;canonical:string;reference:CeilingMountV1}[]};
export function classifyPrivateMountRaw(raw:string,kind:'autosave'|'snapshots'):PrivateRawResult{
 let tree:Node;try{tree=parseTree(raw);}catch{return {status:'unclassified-protected',raw,issue:'malformed-or-budget'};}
 const nonNull=(v:Node|undefined)=>v!==undefined&&(v.kind!=='scalar'||v.value!==null);
 const chosenDocument=(v:Node)=>{const doc=get(v,'document')[0];return doc&&(doc.kind!=='scalar'||Boolean(doc.value))?doc:v;};
 const groups=kind==='autosave'?[{all:candidates(tree),selected:chosenDocument(tree)}]:array(tree).map(item=>{
  const doc=get(item,'document')[0],data=get(item,'data')[0];
  const base=nonNull(doc)?doc!:nonNull(data)?data!:item;
  return {all:[item,...get(item,'document').flatMap(candidates),...get(item,'data').flatMap(candidates)],selected:chosenDocument(base)};
 });
 const declared=groups.flatMap(g=>g.all).some(n=>mounts(n).length>0);
 if(!declared)return {status:'legacy-declaration-absent',raw};
 const fail=(issue:string):PrivateRawResult=>({status:'protected',raw,issue});
 if(duplicate(tree))return fail('duplicate-key');
 const references:{fixtureId:string;canonical:string;reference:CeilingMountV1}[]=[];
 for(const {all:group,selected} of groups){
  const found=group.filter(n=>mounts(n).length>0);
  if(!found.length)continue;
  // Exactly one document candidate with an explicit mount. Any ignored-other document
  // envelope or direct fixture sibling is ambiguous; never normalize away raw.
  const sources=group.filter(n=>get(n,'fixtures').length>0||scalar(get(n,'version')[0])!==undefined);
  if(found.length!==1||sources.length!==1||found[0]!==selected)return fail('ambiguous-envelope');
  const source=found[0];
  if(scalar(get(source,'version')[0])!==4||scalar(get(source,'app')[0])!=='floorplan')return fail('non-native-v4');
  const ids=new Set<string>();
  for(const f of get(source,'fixtures').flatMap(array)){
   const id=scalar(get(f,'id')[0]);if(typeof id!=='string'||!id||ids.has(id))return fail('fixture-identity');ids.add(id);
  }
  for(const {f,d} of mounts(source)){
   const id=scalar(get(f,'id')[0]);
   const p=classifyPrivateDescriptor({ceilingMountV1:value(d)});
   if(p.status!=='known-structural')return fail(p.status==='protected'?p.issue:'missing-descriptor');
   if(typeof id!=='string')return fail('fixture-identity');
   references.push({fixtureId:id,reference:p.reference,canonical:p.canonical});
  }
 }
 return {status:'known-structural-protected',raw,references};
}
export type PrivateAuthority=CeilingMountAuthorityV1&{
 readonly method:'direct-contact'|'suspended';
 readonly sourceIdentity:string;readonly modelIdentity:string;
 readonly fixtureIdentity:{readonly kind:Fixture['kind'];readonly manufacturer:string;readonly model:string;readonly shapeKey:NonNullable<Fixture['shapeKey']>};
 readonly mountOccupancy:'unknown';
};
export type PrivateAuthorityResult=
 |{status:'protected';issue:string;fl:null}
 |{status:'private-geometric-reference';fl:{bottomDmm:number;topDmm:number;dropDmm:number};worldBottomDmm:number;sourceRangeStatus:'known-in-range'|'unknown';mountOccupancy:'unknown';installation:'unverified'};
/** Private authority table supplied by independent caller, no registry rows shipped.
 * identity witness is explicit; unknown mounting envelope is never zero.
 */
export function resolvePrivateMountAuthority(fixture:Fixture,rawDescriptor:unknown,levels:readonly Level[],ceilings:readonly Ceiling[],table:readonly PrivateAuthority[],identity:{sourceIdentity:string;modelIdentity:string}):PrivateAuthorityResult{
 const fail=(issue:string):PrivateAuthorityResult=>({status:'protected',issue,fl:null});
 const d=classifyPrivateDescriptor({ceilingMountV1:rawDescriptor});
 if(d.status!=='known-structural')return fail(d.status==='protected'?d.issue:'missing-descriptor');
 const rows=table.filter(a=>a.body.assetPresetId===d.reference.body.assetPresetId&&a.body.assetVersion===d.reference.body.assetVersion);
 if(rows.length!==1)return fail('asset-authority-missing');
 const a=rows[0];
 if(!/^[0-9a-f]{64}$/.test(a.sourceIdentity)||!/^[0-9a-f]{64}$/.test(a.modelIdentity)||a.sourceIdentity!==identity.sourceIdentity||a.modelIdentity!==identity.modelIdentity)return fail('source-model-identity');
 if(a.mountOccupancy!=='unknown'||(a.method!=='direct-contact'&&a.method!=='suspended'))return fail('unsupported-mount-occupancy');
 if(!a.fixtureIdentity||fixture.kind!==a.fixtureIdentity.kind||fixture.manufacturer!==a.fixtureIdentity.manufacturer||fixture.model!==a.fixtureIdentity.model||fixture.shapeKey!==a.fixtureIdentity.shapeKey)return fail('fixture-source-identity');
 if(fixture.adjustment!==undefined)return fail('adjusted-body');
 const r=resolveCeilingMountV1(d.reference,fixture,levels,ceilings,[a]);
 if(r.status!=='valid-geometric-reference')return fail(r.status==='needs-review'||r.status==='malformed'?r.issue:'missing-descriptor');
 if(a.method==='direct-contact'&&r.fl.topDmm!==d.reference.host.undersideDmm)return fail('direct-contact-required');
 return {status:'private-geometric-reference',fl:r.fl,worldBottomDmm:r.levelFloorDmm+r.fl.bottomDmm,sourceRangeStatus:r.sourceRangeStatus,mountOccupancy:'unknown',installation:'unverified'};
}
