import { describe, expect, it } from 'vitest';
import { createDefaultProject, generateZones } from '../data/templates';
import { createFixture } from '../data/fixtures';
import { createWall } from '../data/architecture';
import type { TenantContextV1 } from '../types';
import { makeDocument, parseDocument } from './storage';
import { isDefaultEmptyProjectIdentityDraft } from './projectIdentityDraft';

describe('identity editor initial default-empty template only',()=>{
  const p=createDefaultProject('retail');
  const d=makeDocument(p,[],[],[]);
  it('opens exact default empty draft in direct normalized and parsed storage forms only',()=>{
    const before=JSON.stringify(d);
    expect(isDefaultEmptyProjectIdentityDraft(d)).toBe(true);
    const parsed=parseDocument(JSON.stringify(d));
    expect(parsed).not.toBeNull();
    expect(isDefaultEmptyProjectIdentityDraft(parsed!)).toBe(true);
    expect(JSON.stringify(d)).toBe(before);
  });
  it('rejects no-zone authored fixtures, walls, other levels and any authored geometry metadata',()=>{
    expect(isDefaultEmptyProjectIdentityDraft({...d,fixtures:[createFixture('table4',1,1)]})).toBe(false);
    expect(isDefaultEmptyProjectIdentityDraft({...d,walls:[createWall(p,{x:0,y:0},{x:1,y:0})]})).toBe(false);
    expect(isDefaultEmptyProjectIdentityDraft({...d,levels:[...d.levels,{...d.levels[0],id:'upper',name:'2階',elevation:3}]})).toBe(false);
    expect(isDefaultEmptyProjectIdentityDraft({...d,zones:generateZones(p)})).toBe(false);
    const edited=structuredClone(d);edited.project.footprint!.base.regions[0].outer.points[0].x+=.0001;
    expect(isDefaultEmptyProjectIdentityDraft(edited)).toBe(false);
    expect(isDefaultEmptyProjectIdentityDraft({...d,project:{...d.project,name:'既存区画'}})).toBe(false);
    expect(isDefaultEmptyProjectIdentityDraft({...d,project:{...d.project,notes:'既存条件'}})).toBe(false);
  });
  it('rejects tenant-only and explicit optional metadata, unknown project fields and custom defaults',()=>{
    const vertices=[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}].map((v,i)=>({...v,id:'v'+i}));
    const unknown={state:'unknown'} as const;
    const tenant:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-only',levelId:'level_ground',facilityName:'商業施設',unitName:'A',evidence:unknown,vertices,
      edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:'unknown',owner:'unknown',evidence:unknown})),primaryFrontEdgeId:null,commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
    expect(isDefaultEmptyProjectIdentityDraft({...d,project:{...d.project,tenantContext:tenant}})).toBe(false);
    expect(isDefaultEmptyProjectIdentityDraft({...d,project:{...d.project,ventilationMountReferencesV1:[]}})).toBe(false);
    const unknownProject={...d.project,futureAuthoredMetadata:{source:'test'}};
    expect(isDefaultEmptyProjectIdentityDraft({...d,project:unknownProject})).toBe(false);
    expect(isDefaultEmptyProjectIdentityDraft({...d,project:{...d.project,budgetYen:d.project.budgetYen+1}})).toBe(false);
    expect(isDefaultEmptyProjectIdentityDraft({...d,materials:[...d.materials,{...d.materials[0],id:'custom-material'}]})).toBe(false);
  });
});
