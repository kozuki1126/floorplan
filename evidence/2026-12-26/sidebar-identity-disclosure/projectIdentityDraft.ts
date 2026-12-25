import { createDefaultLevel, DEFAULT_MATERIALS } from '../data/architecture';
import { STORE_TEMPLATES } from '../data/templates';
import type { FloorplanDocument, StoreProject } from '../types';
import { DEFAULT_FACADE_SPECIFICATION } from './facadeSettings';
import { migrateLegacyProjectFootprintV4 } from './projectFootprintV4';

type IdentityDraftInput=Pick<FloorplanDocument,'project'|'levels'|'verticalConnections'|'zones'|'walls'|'openings'|'ceilings'|'fixtures'|'fixtureTypes'|'obstacles'|'materials'|'assets'|'underlays'>;

// Compare serialized value trees, without key-order dependence or rounding.
// JSON-absent optional undefined values are equivalent to absence.
function exactTree(a:unknown,b:unknown):boolean {
  if(Object.is(a,b))return true;
  if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>exactTree(v,b[i]));
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
  const x=a as Record<string,unknown>,y=b as Record<string,unknown>;
  const keys=Object.keys(x).filter(k=>x[k]!==undefined).sort(),other=Object.keys(y).filter(k=>y[k]!==undefined).sort();
  return keys.length===other.length&&keys.every((k,i)=>k===other[i]&&exactTree(x[k],y[k]));
}

/**
 * Conservative UI hint, not provenance or a new-document detector.
 * Only an empty default template with its exact default shell/metadata opens
 * the identity editor initially. Anything authored or unknown starts closed.
 */
export function isDefaultEmptyProjectIdentityDraft(d:IdentityDraftInput):boolean {
  if([d.verticalConnections,d.zones,d.walls,d.openings,d.ceilings,d.fixtures,d.fixtureTypes,d.obstacles,d.assets,d.underlays].some(v=>!Array.isArray(v)||v.length!==0))return false;
  const p=d.project,template=STORE_TEMPLATES[p.storeType];
  if(!template||typeof p.id!=='string'||p.id.length===0||!Array.isArray(d.levels)||d.levels.length!==1)return false;
  const expected:StoreProject={
    id:p.id,name:`新規${template.label}プラン`,storeType:p.storeType,...template.defaults,
    floorElevation:0,floorFinish:'concrete',facade:{...DEFAULT_FACADE_SPECIFICATION},notes:'',
  };
  if(!exactTree(d.levels,[createDefaultLevel(expected)])||!exactTree(d.materials,DEFAULT_MATERIALS))return false;
  // Native-v4 storage supplies a deterministic migrated default footprint.
  // Require exact points/IDs, never a rounded geometry equivalence or a custom legacy shell.
  if(p.footprint!==undefined){
    const migrated=migrateLegacyProjectFootprintV4(expected,{knownLevelIds:d.levels.map(l=>l.id)});
    if(!migrated.ok)return false;
    expected.footprint=migrated.model;
  }
  return exactTree(p,expected);
}
