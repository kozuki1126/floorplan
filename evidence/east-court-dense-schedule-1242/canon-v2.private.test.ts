import {it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {parseDocument} from './storage';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
const O='/tmp/cafe-east-court-dense-schedule-canon-v2';
const sha=(s:Buffer|string)=>createHash('sha256').update(s).digest('hex');
const stable=(v:unknown):unknown=>Array.isArray(v)?v.map(stable):v!==null&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,x])=>[k,stable(x)])):v;
const equal=(a:unknown,b:unknown)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
function delta(a:unknown,b:unknown,path=''):string[]{
 if(equal(a,b))return [];
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return [path];
 const x=a as Record<string,unknown>,y=b as Record<string,unknown>;
 return [...new Set([...Object.keys(x),...Object.keys(y)])].sort().flatMap(k=>!Object.hasOwn(x,k)||!Object.hasOwn(y,k)?[path+'/'+k]:delta(x[k],y[k],path+'/'+k));
}
it('diagnoses native authored revision/view versus official neutral scene canonical exactly',()=>{
 expect(process.env.FP_DENSE_CANON_DIAGNOSTIC_OUT).toBe(O);
 expect(process.cwd()).toBe('/workspace/scratch/ccdb7c42ce26/plan-svg-dense-schedule-candidate-1242');
 expect(existsSync(O)).toBe(false);
 const raw=readFileSync('/tmp/cafe-east-court-v1.floorplan.json');
 const old=readFileSync('/tmp/cafe-east-court-native-proof-v1/canonical-native.json');
 expect(sha(raw)).toBe('a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c');
 expect(sha(old)).toBe('b480b2f91876006363c8f63d7dba8a4609c5b667fcc5d5ad8ba26cd94f66da3a');
 mkdirSync(O);
 const input=JSON.parse(raw.toString('utf8')),frozen=JSON.parse(old.toString('utf8'));
 const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('native parser rejected');
 const c=walkthroughSourceCanonicalV1(d);if(c===null)throw Error('official scene canonical rejected');
 writeFileSync(join(O,'actual-parsed.json'),JSON.stringify(stable(d),null,2)+'\n',{flag:'wx'});
 writeFileSync(join(O,'official-canonical.json'),c,{flag:'wx'});
 const paths=delta(d,frozen);
 const expected=['/updatedAt','/viewSettings/exposure','/viewSettings/layers/ceilings','/viewSettings/sectionBox/maxX','/viewSettings/sectionBox/maxY','/viewSettings/sectionBox/maxZ','/viewSettings/sectionBox/minX','/viewSettings/sectionBox/minY','/viewSettings/sectionBox/minZ'].sort();
 const checks={officialCanonicalExact:Buffer.from(c).equals(old),authoredRevisionExact:d.updatedAt===input.updatedAt&&d.updatedAt==='2026-12-27T09:45:08.024Z',authoredViewExact:equal(d.viewSettings,input.viewSettings),expectedOnlyViewAndTimestamp:JSON.stringify(paths.sort())===JSON.stringify(expected),rawParsedSemanticExact:equal(d,input)};
 const ok=Object.values(checks).every(Boolean);
 writeFileSync(join(O,'receipt.json'),JSON.stringify({terminal:ok?'PASS_EXACT_OFFICIAL_CANONICAL_REPRESENTATION_DIAGNOSTIC_ONLY':'HOLD_CANONICAL_REPRESENTATION_DIAGNOSTIC',checks,paths,expected,authoredRevision:d.updatedAt,frozenRevision:frozen.updatedAt,authoredView:d.viewSettings,frozenView:frozen.viewSettings,rawSha:sha(raw),frozenSha:sha(old),officialSha:sha(c),rawParsedDiff:delta(input,d)},null,2)+'\n',{flag:'wx'});
 expect(ok).toBe(true);
});
