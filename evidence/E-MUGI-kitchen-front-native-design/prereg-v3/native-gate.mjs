// Exact adopted MUGI native source gate; do not run without parent grant.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const [root,A,B,out]=process.argv.slice(2).map(p=>path.resolve(p));assert(!fs.existsSync(out));
const H=b=>createHash('sha256').update(b).digest('hex');
const pins={'src/lib/zoneFrontWallAuthorityV1.ts':'a63f2a5a1e02ec3ef222d7c0b3ce5ee587c8097c88f7cb20e61f686edbad0c96','src/lib/exteriorShellOwnership.ts':'807ffd8f1b824920f8f8c41ad8a717b40549241e0de0dd933db1c3756b62261f','src/lib/storage.ts':'f1960f7407c04525124a8626b30f16f033d5aaaad0d8fc79e2fe63bf3affa05c','src/components/ThreePreview.tsx':'8471bf0705e501492234a8244ea4c13eac2632f87ef04c034dc2e98feed97491'};
for(const [f,h] of Object.entries(pins))assert.equal(H(fs.readFileSync(path.join(root,f))),h);
const sourceRoot=pathToFileURL(root+'/src/').href;
registerHooks({
 resolve(specifier,context,next){
  if(specifier.endsWith('.glb?inline')&&context.parentURL?.startsWith(sourceRoot))return {url:new URL(specifier,context.parentURL).href,shortCircuit:true};
  if(specifier.startsWith('.')&&context.parentURL?.startsWith(sourceRoot)&&!path.extname(specifier)){
   const u=new URL(specifier+'.ts',context.parentURL);if(fs.existsSync(u))return next(u.href,context);
  }
  return next(specifier,context);
 },
 load(url,context,next){
  const u=new URL(url);if(u.search==='?inline'&&u.pathname.endsWith('.glb')){u.search='';return {format:'module',source:'export default '+JSON.stringify('data:model/gltf-binary;base64,'+fs.readFileSync(u).toString('base64')),shortCircuit:true};}
  return next(url,context);
 }
});
const load=relative=>import(pathToFileURL(path.join(root,relative)).href);
const {parseDocument}=await load('src/lib/storage.ts');
const {zoneUsesExplicitFrontWallAuthorityV1:useAuthority}=await load('src/lib/zoneFrontWallAuthorityV1.ts');
const {deriveExteriorShellOwnership}=await load('src/lib/exteriorShellOwnership.ts');
const {buildOpeningPlanGeometry}=await load('src/lib/openingGeometry2D.ts');
const {fixtureBounds}=await load('src/lib/geometry.ts');
const {planningReferenceStatus}=await load('src/lib/planningReservationReference.ts');
const K='zone-fictional-cafe-morning-light-kitchen',W='wall-fictional-cafe-E-kitchen-front-authored',O='opening-fictional-cafe-E-kitchen-clear-passage';
const rawA=fs.readFileSync(A),rawB=fs.readFileSync(B);assert.equal(H(rawA),'56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7');assert.equal(H(rawB),'28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc');
// Public native JSON serialization omits only undefined object keys. Preserve
// the V2 internal-object HOLD; explicitly enumerate extra keys and fail if
// ANY added key has a non-undefined value, or arrays have missing/undefined
// entries. Then strict serialized equality excludes only updatedAt as before.
const norm=d=>{let q=structuredClone(d);delete q.updatedAt;return q};
const serializedNorm=d=>JSON.parse(JSON.stringify(norm(d)));
const exactSerialized=(actual,expected)=>{
 const undefinedPaths=[];
 function check(a,e,p='$'){
  if(Array.isArray(a)){assert(Array.isArray(e)&&a.length===e.length,p);for(let i=0;i<a.length;i++){assert(Object.hasOwn(a,i)&&a[i]!==undefined,p+'/'+i);check(a[i],e[i],p+'/'+i);}return;}
  if(a!==null&&typeof a==='object'){assert(e!==null&&typeof e==='object'&&!Array.isArray(e),p);for(const k of Object.keys(a)){if(!Object.hasOwn(e,k)){assert.equal(a[k],undefined,p+'/'+k+' unexpected non-undefined key');undefinedPaths.push(p+'/'+k);}else check(a[k],e[k],p+'/'+k);}return;}
  assert.equal(a,e,p);
 }
 check(norm(actual),norm(expected));
 assert.deepEqual(serializedNorm(actual),serializedNorm(expected));
 return undefinedPaths.sort();
};
const a=parseDocument(rawA.toString()),b=parseDocument(rawB.toString());assert(a&&b);
const undefinedA=exactSerialized(a,JSON.parse(rawA.toString())),undefinedB=exactSerialized(b,JSON.parse(rawB.toString()));
console.log('SERIALIZED_NATIVE_A_B_EXACT_UNDEFINED_OBJECT_KEYS_ONLY',undefinedA.length,undefinedB.length);

const c=structuredClone(b);assert.equal(c.walls.pop().id,W);assert.equal(c.openings.pop().id,O);const z=c.zones.find(z=>z.id===K);assert.equal(z.frontWallAuthorityV1.wallId,W);delete z.frontWallAuthorityV1;assert.deepEqual(norm(c),norm(a));
const zone=b.zones.find(z=>z.id===K),wall=b.walls.find(w=>w.id===W),opening=b.openings.find(o=>o.id===O);assert(zone&&wall&&opening);
const own=d=>deriveExteriorShellOwnership({project:d.project,levelId:'level_ground',zones:d.zones,walls:d.walls,openings:d.openings});
const oa=own(a),ob=own(b);
assert(!ob.invalidAuthoritativeFootprint&&!ob.exteriorAuthoredWallIds.has(W));assert.equal(ob.wallHeight,2.8);
assert.deepEqual([...ob.exteriorAuthoredWallIds],[...oa.exteriorAuthoredWallIds]);assert.deepEqual(ob.exteriorOpeningPlans3D,oa.exteriorOpeningPlans3D);assert.equal(ob.exteriorOpeningPlans3D.filter(o=>o.source==='authored').length,3);
const inter=b.walls.filter(w=>!ob.exteriorAuthoredWallIds.has(w.id));
assert(useAuthority(zone,inter,b.openings,ob.wallHeight));assert(!useAuthority(a.zones.find(z=>z.id===K),a.walls,a.openings,oa.wallHeight));
for(const z of [{...zone,frontWallAuthorityV1:undefined},{...zone,depth:3.3},{...zone,width:9.2},{...zone,levelId:'other'}])assert(!useAuthority(z,inter,b.openings,ob.wallHeight));
for(const walls of [[],[wall,wall],[{...wall,end:{x:8,y:3.25}}],[{...wall,baseOffset:.1}],[{...wall,phase:'demolish'}],[{...wall,start:{x:0,y:3.05},end:{x:9,y:3.05}}]])assert(!useAuthority(zone,walls,b.openings,ob.wallHeight));
assert(!useAuthority(zone,inter,b.openings.filter(o=>o.id!==O),ob.wallHeight));
const g=buildOpeningPlanGeometry(wall,opening);assert(g);assert.equal(g.semantics.variant,'passage');assert.equal(g.semantics.leafCount,0);assert.deepEqual([g.placement.startOffsetMm,g.placement.endOffsetMm,g.placement.placedWidthMm,g.tag.clearWidthMm,g.tag.heightMm,g.tag.sillHeightMm],[2935,6065,3130,3130,2065,0]);assert.equal(g.jambCenterlines.length,2);assert.equal(g.leafBodies.length,0);
const mm=p=>[Math.round(p.x*1000),Math.round(p.y*1000)];assert.deepEqual([mm(g.wallCut.start),mm(g.wallCut.end)],[[2935,3250],[6065,3250]]);
const band=[0,3.205,9,3.295];const distances=b.fixtures.map(f=>{const x=fixtureBounds(f), bb=[x.x,x.y,x.x+x.width,x.y+x.depth],distance=Math.hypot(Math.max(bb[0]-band[2],band[0]-bb[2],0),Math.max(bb[1]-band[3],band[1]-bb[3],0));assert(distance>0,f.id);return {id:f.id,mm:Math.round(distance*1000)};});
assert.equal(b.fixtures.length,40);assert.equal(b.assets.length,14);assert.equal(b.ceilings.length,1);assert.equal(b.project.planningReference.gaps.length,4);
const result={terminal:'KPA2_NATIVE_SOURCE_AUTHORITY_OPENING_GEOMETRY_PASS_ONLY',scope:'Native source guard and independent registered plan geometry, no renderer/operation/route certification',A:H(rawA),B:H(rawB),sourcePins:pins,serializedExact:{A:true,B:true,undefinedObjectKeysOnly:{A:undefinedA,B:undefinedB},unexpectedNonUndefinedKeysRejected:true},authority:true,negativeCases:11,exteriorWallIds:[...ob.exteriorAuthoredWallIds],openingGeometry:g,allFixturePlanBandDistances:distances,planningReferenceA:planningReferenceStatus(a),planningReferenceB:planningReferenceStatus(b),counts:{fixtures:40,assets:14,ceiling:1,gaps:4}};
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(result.terminal);
