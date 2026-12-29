import {describe,it,expect} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderToStaticMarkup} from 'react-dom/server';
import {historyStateFromDocument} from '../App';
import {parseDocument} from './storage';
import {planningGeometryKey,planningReferenceStatus} from './planningReservationReference';
import {ArchiveGeneratedReferencePanelControllerV1} from '../components/ArchiveGeneratedReferencePanelV1';
import {ArchiveBL031PlanComparisonCardV1,ArchiveBL031PlanComparisonReadoutV1} from '../components/ArchiveBL031PlanComparisonCardV1';
import {issueBL031PlanComparison} from './archiveBL031PlanComparisonV1';
import {ARCHIVE_BL031_LEGACY_PANEL_EDITS_V1,ARCHIVE_BL031_LEGACY_PANEL_SHA_V1,transformArchiveBL031PrivateLegacyV1} from './archiveBL031PrivateLegacyTransformV1';
import {resolveArchiveGeneratedPrivateBuildV1,ARCHIVE_GENERATED_PRIVATE_FLAG_V1} from './archiveGeneratedPrivateBuildTransformV1';
import {resolveArchiveGeneratedPrivateBuildV2,ARCHIVE_GENERATED_PRIVATE_FLAG_V2} from './archiveGeneratedPrivateBuildTransformV2';
import {resolveArchiveGeneratedPrivateBuildV3,ARCHIVE_GENERATED_PRIVATE_FLAG_V3} from './archiveGeneratedPrivateBuildTransformV3';
import type {ArchiveReadScope,ArchiveInput} from './archiveGeneratedReferenceSourceV1';
import type {ArchiveReservation} from './generatedArchiveReferenceCatalogV1.mjs';
const hash=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
const input=(id:ArchiveReservation):ArchiveInput=>({descriptor:Uint8Array.from(readFileSync(new URL('./__fixtures__/archive-reference-'+id.toLowerCase()+'-descriptor.json',import.meta.url))),archive:Uint8Array.from(readFileSync(new URL('../../assets/pilots/'+(id==='BL031'?'sdrs-tsr-b090xb-rear-slide-closed-reference-v0.1.0-visual-HOLD.zip':'cleansui-mp02-2-external-reference-v0.1.2-visual-HOLD.zip'),import.meta.url)))});
const read=(p:string)=>readFileSync(new URL(p,import.meta.url),'utf8');
describe('exact V3-only BL031 legacy module seam',()=>{
 it('physically transforms exact existing V1 panel once and reverses exactly, leaving viewer/controller intact',()=>{
  const s=read('../components/ArchiveGeneratedReferencePanelV1.tsx'),h=hash(s);expect(h).toBe(ARCHIVE_BL031_LEGACY_PANEL_SHA_V1);
  const t=transformArchiveBL031PrivateLegacyV1(s,h);expect(t).toContain("v.lease&&v.receipt.reservation==='BL031'&&<ArchiveBL031PlanComparisonCardV1 scope={scope} readScope={readScope} lease={v.lease}/>");
  expect(t.match(/<ArchiveBL031PlanComparisonCardV1 /g)).toHaveLength(1);
  let reverse=t;for(const e of [...ARCHIVE_BL031_LEGACY_PANEL_EDITS_V1].reverse())reverse=reverse.replace(e.after,e.before);expect(reverse).toBe(s);
  expect(()=>transformArchiveBL031PrivateLegacyV1(s+'\n',hash(s+'\n'))).toThrow();
  expect(()=>transformArchiveBL031PrivateLegacyV1(t,hash(t))).toThrow();
  expect(()=>transformArchiveBL031PrivateLegacyV1(s.replace(ARCHIVE_BL031_LEGACY_PANEL_EDITS_V1[0].before,''),h)).toThrow();
 });
 it('existing V1/V2 flags do not enable the V3-only seam; incompatible modes remain rejected',()=>{
  const one={[ARCHIVE_GENERATED_PRIVATE_FLAG_V1]:'1'},two={...one,[ARCHIVE_GENERATED_PRIVATE_FLAG_V2]:'1'},three={...two,[ARCHIVE_GENERATED_PRIVATE_FLAG_V3]:'1'};
  expect(resolveArchiveGeneratedPrivateBuildV1({})).toBe(false);expect(resolveArchiveGeneratedPrivateBuildV1(one)).toBe(true);
  expect(resolveArchiveGeneratedPrivateBuildV2(two)).toBe(true);expect(resolveArchiveGeneratedPrivateBuildV3(one)).toBe(false);expect(resolveArchiveGeneratedPrivateBuildV3(two)).toBe(false);expect(resolveArchiveGeneratedPrivateBuildV3(three)).toBe(true);
  expect(()=>resolveArchiveGeneratedPrivateBuildV3({[ARCHIVE_GENERATED_PRIVATE_FLAG_V3]:'1'})).toThrow();
  expect(()=>resolveArchiveGeneratedPrivateBuildV3({...three,VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE:'1'})).toThrow();
  const cfg=read('../../vite.config.ts');expect(cfg.match(/if\(archiveGeneratedV3Private&&path===archiveBL031LegacyPanelPath\)/g)).toHaveLength(1);
  expect(cfg).toContain("new URL('./src/components/ArchiveGeneratedReferencePanelV1.tsx',import.meta.url)");
 });
 it('actual normal import/history owner and selected original lease issue exact comparison, actual SSR markup and stale/switch hide',async()=>{
  const raw=read('../../assets/samples/fictional-projects/east-court.floorplan.json'),doc=parseDocument(raw);expect(doc).not.toBeNull();if(!doc)throw Error('exact sample import HOLD');
  const present=historyStateFromDocument(doc);
  expect(planningReferenceStatus(present)).toBe('edited-layout');
  const owner={present};let scope:ArchiveReadScope={owner,present,levelId:'level_ground',replacementEpoch:1,levelGeneration:1,modeGeneration:1,mode:'viewing',enabled:true};
  const readScope=()=>scope,controller=new ArchiveGeneratedReferencePanelControllerV1(()=>{}),loadSource=async(id:ArchiveReservation)=>input(id);
  controller.bind(scope,readScope,loadSource);controller.toggle(scope,true);await controller.select(scope,'BL031',()=>true);
  const lease=controller.view(scope).lease;expect(lease).not.toBeNull();if(!lease)throw Error('original selection lease HOLD');
  const before=JSON.stringify(present),q=await issueBL031PlanComparison(scope,readScope,lease);
  // Diagnostic source key for separately reviewing any normalizer mismatch; no fit assertion or pin relaxation.
  if(!q)throw Error('Normalized app history comparison HOLD geometrySHA='+hash(planningGeometryKey(present)));
  const html=renderToStaticMarkup(<ArchiveBL031PlanComparisonReadoutV1 scope={scope} readScope={readScope} lease={lease} comparison={q} onClose={()=>{}}/>);
  expect(html).toContain('未配置の設計参考（編集後）');expect(html).toContain('W900 × D493 × H1000 mm');expect(html).toContain('X300／Y4500／W1000／D650');expect(html).toContain('X300／Y3850／W1000／D650');expect(html).toContain('外観・設置・作業動線 HOLD');expect(html).toContain('設置余裕ではありません');expect(html).not.toContain('正本へ配置');
  const initial=renderToStaticMarkup(<ArchiveBL031PlanComparisonCardV1 scope={scope} readScope={readScope} lease={lease}/>);expect(initial).toContain('旧予約と閉鎖外形を比較（参考）');expect(initial).not.toContain('1283.5');
  const out=process.env.BL031_CARD_SSR_OUT;if(out){expect(out.startsWith('/tmp/bl031-v3-private-seam-1495-work/')).toBe(true);writeFileSync(out,html,{flag:'wx'});}
  const s=scope;scope={...s,replacementEpoch:2};expect(renderToStaticMarkup(<ArchiveBL031PlanComparisonReadoutV1 scope={s} readScope={readScope} lease={lease} comparison={q} onClose={()=>{}}/>)).toBe('');
  scope=s;expect(JSON.stringify(present)).toBe(before);await controller.select(scope,'BL032',()=>true);
  expect(controller.view(scope).receipt?.reservation).toBe('BL032');expect(renderToStaticMarkup(<ArchiveBL031PlanComparisonReadoutV1 scope={scope} readScope={readScope} lease={lease} comparison={q} onClose={()=>{}}/>)).toBe('');
  controller.toggle(scope,false);expect(controller.view(scope).lease).toBeNull();
 });
});
