import { ASSET_CATEGORY_LABELS, ASSET_CATEGORY_ORDER, resolveAssetRenderProfile, type AssetCategory, type FixtureAssetPreset } from '../data/fixtureAssets';
import { fixtureKindLabel } from '../data/fixtures';
import { builtinAssetForPreset, builtinManifestForPreset } from './builtinAssets';

export type CatalogModelFilter='all'|'builtin'|'generic';
export type CatalogCategoryFilter=AssetCategory|'all';

/** Only registered metadata tied to this exact current catalog envelope/profile.
 * This reads no GLB bytes and is not current-render/appearance/installation proof. */
export function catalogNativeManifest(preset:FixtureAssetPreset|undefined){
  if(!preset)return null;
  const native=builtinManifestForPreset(preset.id);
  const asset=builtinAssetForPreset(preset.id);
  // Match the effective mode in fixturePlacementMode for catalog-created fixtures,
  // including ordinary floor chairs that intentionally have no explicit render profile.
  const mode=resolveAssetRenderProfile(preset.id)?.placementMode??(preset.kind==='aircon'?'ceiling':'floor');
  return native&&asset&&native.presetId===preset.id&&native.lod==='near'
    &&native.fidelity.dimensions==='manufacturer-listing-verified'&&native.coordinateSystem.anchor==='support-plane-centered'
    &&native.placementMode===mode
    &&native.dimensionsMm.width===preset.widthMm&&native.dimensionsMm.depth===preset.depthMm&&native.dimensionsMm.height===preset.heightMm
    &&asset.mimeType==='model/gltf-binary'&&asset.byteLength===native.byteLength?native:null;
}

/** Search only, never changes the display or persisted identity. NFKC handles
 * full-width codes and half-width kana; Japanese long vowels remain intact. */
export function normalizeCatalogQuery(value:string):string {
  return value.normalize('NFKC').toLowerCase()
    .replace(/[‐‑‒–—−]/g,'-')
    .replace(/([a-z0-9])ー(?=[a-z0-9])/g,'$1-')
    .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60))
    .replace(/(\d)\s*[×x]\s*(?=\d)/g,'$1x')
    .replace(/\s+/g,' ').trim();
}
const compact=(value:string)=>value.replace(/[\s\-._/()・]/g,'');
interface CatalogSearchEntry {preset:FixtureAssetPreset;native:boolean;order:number;model:string;id:string;label:string;maker:string;visible:string[];compactVisible:string[];notes:string}
export function buildCatalogSearchIndex(presets:readonly FixtureAssetPreset[]):CatalogSearchEntry[] {
  return presets.map((preset,order)=>{
    const model=normalizeCatalogQuery(preset.model),id=normalizeCatalogQuery(preset.id),label=normalizeCatalogQuery(preset.label),maker=normalizeCatalogQuery(preset.manufacturer);
    const dims=normalizeCatalogQuery(`${preset.widthMm}×${preset.depthMm}×${preset.heightMm}`);
    return {preset,native:catalogNativeManifest(preset)!==null,order,model,id,label,maker,
      visible:[model,id,label,maker,dims,normalizeCatalogQuery(ASSET_CATEGORY_LABELS[preset.category]),normalizeCatalogQuery(fixtureKindLabel(preset.kind)),preset.kind],
      compactVisible:[model,id,label,maker].map(compact),notes:normalizeCatalogQuery(preset.sourceNote)};
  });
}
function relevance(entry:CatalogSearchEntry,query:string):number|null {
  if(!query)return 0;
  const exact=compact(query);
  if(exact&&[entry.model,entry.id].some(v=>compact(v)===exact))return 0;
  const tokens=query.split(' '),modelCode=compact(entry.model);
  const exactModel=modelCode.length>1&&((' '+query+' ').includes(' '+entry.model+' ')||tokens.some(token=>compact(token)===modelCode));
  let rank=0;
  for(const token of tokens){
    const code=compact(token);
    if(entry.model===token||entry.id===token||(code.length>=3&&code===modelCode))rank+=0;
    else if(entry.model.startsWith(token))rank+=1;
    else if(entry.visible.some(field=>field.includes(token)))rank+=2;
    else if(code.length>=3&&entry.compactVisible.some(field=>field.includes(code)))rank+=3;
    else if(entry.notes.includes(token))rank+=6;
    else return null;
  }
  return rank+(exactModel?1:5);
}
const matchesModel=(entry:CatalogSearchEntry,filter:CatalogModelFilter)=>filter==='all'||(filter==='builtin'?entry.native:!entry.native);
export function searchCatalog(entries:readonly CatalogSearchEntry[],query:string,category:CatalogCategoryFilter,modelFilter:CatalogModelFilter){
  const normalized=normalizeCatalogQuery(query);
  const matches=entries.flatMap(entry=>{
    const rank=relevance(entry,normalized);
    return rank===null?[]:[{entry,rank}];
  }).sort((a,b)=>a.rank-b.rank||a.entry.order-b.entry.order).map(item=>item.entry);
  const categoryMatches=matches.filter(entry=>matchesModel(entry,modelFilter));
  const modelMatches=matches.filter(entry=>category==='all'||entry.preset.category===category);
  const categoryCounts=Object.fromEntries(ASSET_CATEGORY_ORDER.map(key=>[key,categoryMatches.filter(entry=>entry.preset.category===key).length])) as Record<AssetCategory,number>;
  return {
    results:categoryMatches.filter(entry=>category==='all'||entry.preset.category===category),
    categoryCounts,categoryAll:categoryMatches.length,
    modelCounts:{all:modelMatches.length,builtin:modelMatches.filter(entry=>entry.native).length,generic:modelMatches.filter(entry=>!entry.native).length},
  };
}
