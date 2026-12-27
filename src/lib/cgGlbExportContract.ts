import type { Ceiling, CgGlbExportOptions, Level, MaterialDefinition, ViewSettings, Zone } from '../types';
import { polygonArea, zonePolygon } from './geometry';

/** Explicit CG-only artifact settings; all physical source layers, not a viewport cutaway. */
export function cgGlbArtifactSettings(source: ViewSettings, options: CgGlbExportOptions): ViewSettings {
  if (!options || (options.ceilingPolicy !== 'include-registered' && options.ceilingPolicy !== 'omit-cutaway')) throw new Error('CG用GLBの天井方針を確認してください');
  if (options.ceilingSurfacePolicy !== undefined && (options.ceilingSurfacePolicy !== 'passive-registered-white' || options.ceilingPolicy !== 'include-registered')) throw new Error('CG用GLBの標準白天井・補助発光除去は登録天井を含む場合のみ使用できます');
  return {
    ...source,
    template: 'work',
    layers: {...source.layers, spaces:true,walls:true,openings:true,fixtures:true,obstacles:true,ceilings:options.ceilingPolicy==='include-registered'},
    sectionBox:{...source.sectionBox,enabled:false},
  };
}

/** Source identity/envelope guard, not a construction, finish or clearance certification. */
export function assertCgGlbSource(levels: readonly Level[], zones: readonly Zone[], ceilings: readonly Ceiling[], materials: readonly MaterialDefinition[]): void {
  const unique = (rows: readonly {id:string}[]) => rows.every(row=>typeof row.id==='string'&&row.id.trim()&&row.id===row.id.trim()) && new Set(rows.map(row=>row.id)).size===rows.length;
  if(!levels.length||!unique(levels)||!unique(zones)||!unique(ceilings)||!unique(materials))throw new Error('CG用GLBの階・ゾーン・天井・材質IDを確認してください');
  const levelIds=new Set(levels.map(level=>level.id));
  if(levels.some(level=>!Number.isFinite(level.elevation)||!Number.isFinite(level.height)||level.height<=0))throw new Error('CG用GLBの階高を確認してください');
  const validPoints=(points:readonly {x:number;y:number}[])=>points.length>=3&&points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))&&polygonArea([...points])>0;
  for(const zone of zones)if(!levelIds.has(zone.levelId)||![zone.x,zone.y,zone.width,zone.depth].every(Number.isFinite)||zone.width<=0||zone.depth<=0||!validPoints(zonePolygon(zone)))throw new Error('CG用GLBのゾーン形状を確認してください');
  for(const ceiling of ceilings)if(!levelIds.has(ceiling.levelId)||![ceiling.x,ceiling.y,ceiling.width,ceiling.depth,ceiling.elevation,ceiling.thickness].every(Number.isFinite)||ceiling.width<=0||ceiling.depth<=0||ceiling.thickness<=0||(ceiling.polygon!==undefined&&!validPoints(ceiling.polygon))||(ceiling.materialId!==undefined&&!materials.some(material=>material.id===ceiling.materialId)))throw new Error('CG用GLBの登録天井形状・材質を確認してください');
}
