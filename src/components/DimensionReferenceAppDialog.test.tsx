import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createInitialDocument,parseDocument} from '../lib/storage';
import {jsonBlob} from '../lib/exporters';
import {captureDimensionReferenceBase,dimensionReferenceSessionCurrent,DimensionReferenceAppDialog,type DimensionReferenceAppSession} from './DimensionReferenceAppDialog';
import {referenceDocumentMatches,referenceVersionForEntries,referenceVersionFromFile} from '../lib/dimensionReferenceWorkspaceState';
import {exportDimensionReferenceSidecar} from '../lib/dimensionReferenceSidecar';
const opener={} as HTMLButtonElement;
const makeSession=()=>{const document=createInitialDocument();return {document,levelId:document.levels[0].id,opener} satisfies DimensionReferenceAppSession;};
describe('separate actual App dialog source contract, native actual checks separate',()=>{
 it('captures exact canonical ordinary JSON and never modifies source',async()=>{
  const session=makeSession(),before=JSON.stringify(session.document),base=await captureDimensionReferenceBase(session.document);
  expect(base.raw).toBe(await jsonBlob(session.document).text());
  expect(referenceDocumentMatches(base.raw,base.document)).toBe(true);
  expect(base.document).not.toBe(session.document);
  expect(JSON.stringify(session.document)).toBe(before);
  expect(parseDocument(base.raw)).not.toBeNull();
 });
 it('strict current object+level ownership, no deep-match fallback',()=>{
  const s=makeSession();
  expect(dimensionReferenceSessionCurrent(s,s.document,s.levelId)).toBe(true);
  expect(dimensionReferenceSessionCurrent(s,structuredClone(s.document),s.levelId)).toBe(false);
  expect(dimensionReferenceSessionCurrent(s,s.document,'different')).toBe(false);
 });
 it('same live canonical session restores sidecar; new timestamp must fail closed',async()=>{
  const s=makeSession(),base=await captureDimensionReferenceBase(s.document),r=await referenceVersionForEntries(base.raw,base.document,[]);
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  const file=await exportDimensionReferenceSidecar(r.value.sidecar,base.raw,base.document);
  expect(file.ok).toBe(true);if(!file.ok)throw Error(file.reason);
  expect((await referenceVersionFromFile(file.value,base.raw,base.document)).ok).toBe(true);
  const changed=await captureDimensionReferenceBase({...s.document,updatedAt:'2099-01-01T00:00:00.000Z'});
  expect((await referenceVersionFromFile(file.value,changed.raw,changed.document)).ok).toBe(false);
  expect(parseDocument(file.value)).toBeNull();
 });
 it('shell begins as explicit loading dialog, no normal callbacks or controls',()=>{
  const s=makeSession(),out=renderToStaticMarkup(<DimensionReferenceAppDialog session={s} currentDocument={s.document} currentLevelId={s.levelId} onClose={()=>{}}/>);
  expect(out).toContain('class="dimension-reference-app-dialog"');
  expect(out).toContain('通常の図面・積算とは別');
  expect(out).toContain('同じ元図面の作業セッション内');
  expect(out).not.toContain('GLB 3Dモデル');
 });
});
