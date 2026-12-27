import {describe,expect,it} from 'vitest';
import {cgGlbArtifactSettings,assertCgGlbSource} from './cgGlbExportContract';
import {DEFAULT_MATERIALS,DEFAULT_VIEW_SETTINGS} from '../data/architecture';
import type {Ceiling,Level,Zone} from '../types';

describe('CG GLB explicit artifact settings',()=>{
  const level:Level={id:'ground',name:'1F',elevation:0,height:3,locked:false};
  const zone:Zone={id:'z',name:'kitchen',kind:'kitchen',levelId:'ground',x:1,y:1,width:2,depth:3,color:'#d8ab73',locked:false,required:true,notes:''};
  const ceiling:Ceiling={id:'c',name:'ceiling',levelId:'ground',x:0,y:0,width:4,depth:5,elevation:2.74,thickness:.06,materialId:'mat_ceiling_white',locked:false};
  it.each(['include-registered','omit-cutaway'] as const)('includes every physical source layer except explicit ceiling policy %s without mutating settings',ceilingPolicy=>{
    const input={...DEFAULT_VIEW_SETTINGS,template:'walkthrough' as const,layers:{...DEFAULT_VIEW_SETTINGS.layers,spaces:false,walls:false,openings:false,fixtures:false,obstacles:false,ceilings:ceilingPolicy==='omit-cutaway'},sectionBox:{...DEFAULT_VIEW_SETTINGS.sectionBox,enabled:true}};
    const original=JSON.stringify(input),next=cgGlbArtifactSettings(input,{ceilingPolicy});
    expect(next.template).toBe('work');expect(next.sectionBox.enabled).toBe(false);expect(next.layers).toMatchObject({spaces:true,walls:true,openings:true,fixtures:true,obstacles:true,ceilings:ceilingPolicy==='include-registered'});expect(JSON.stringify(input)).toBe(original);expect(next.layers).not.toBe(input.layers);expect(next.sectionBox).not.toBe(input.sectionBox);
  });
  it('rejects missing policy, while no authored ceiling creates no inferred record',()=>{
    expect(()=>cgGlbArtifactSettings(DEFAULT_VIEW_SETTINGS,{} as never)).toThrow('天井方針');
    expect(()=>assertCgGlbSource([level],[zone],[],DEFAULT_MATERIALS)).not.toThrow();
    expect(()=>assertCgGlbSource([level],[zone],[ceiling],DEFAULT_MATERIALS)).not.toThrow();
  });
  it('admits explicit passive white only with included ceilings; leaves original settings exactly unchanged',()=>{
    const legacy=cgGlbArtifactSettings(DEFAULT_VIEW_SETTINGS,{ceilingPolicy:'include-registered'});
    expect(cgGlbArtifactSettings(DEFAULT_VIEW_SETTINGS,{ceilingPolicy:'include-registered',ceilingSurfacePolicy:'passive-registered-white'})).toEqual(legacy);
    expect(()=>cgGlbArtifactSettings(DEFAULT_VIEW_SETTINGS,{ceilingPolicy:'omit-cutaway',ceilingSurfacePolicy:'passive-registered-white'})).toThrow('補助発光除去');
    expect(()=>cgGlbArtifactSettings(DEFAULT_VIEW_SETTINGS,{ceilingPolicy:'include-registered',ceilingSurfacePolicy:'unknown'} as never)).toThrow('補助発光除去');
  });
  it('fails closed for duplicate IDs, missing level, invalid geometry or missing authored material',()=>{
    expect(()=>assertCgGlbSource([level,level],[zone],[ceiling],DEFAULT_MATERIALS)).toThrow();
    expect(()=>assertCgGlbSource([level],[zone,zone],[ceiling],DEFAULT_MATERIALS)).toThrow();
    expect(()=>assertCgGlbSource([level],[zone],[ceiling,ceiling],DEFAULT_MATERIALS)).toThrow();
    expect(()=>assertCgGlbSource([level],[{...zone,levelId:'unknown'}],[ceiling],DEFAULT_MATERIALS)).toThrow();
    expect(()=>assertCgGlbSource([level],[zone],[{...ceiling,thickness:0}],DEFAULT_MATERIALS)).toThrow();
    expect(()=>assertCgGlbSource([level],[zone],[{...ceiling,materialId:'absent'}],DEFAULT_MATERIALS)).toThrow();
  });
});
