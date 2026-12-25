// Disposable QA input only. Run with vitest in the staged scratch clone,
// not committed. Uses the app source to construct the exact default template.
import { it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createDefaultProject } from '../data/templates';
import { makeDocument, parseDocument } from './storage';
import { isDefaultEmptyProjectIdentityDraft } from './projectIdentityDraft';

it('writes exact default blank template for public browser import',()=>{
  const out=process.env.QA_IDENTITY_INPUT_DIR;
  if(!out)throw new Error('QA_IDENTITY_INPUT_DIR required');
  const project={...createDefaultProject('restaurant'),id:'qa-identity-default-empty'};
  const document=makeDocument(project,[],[],[]);
  expect(isDefaultEmptyProjectIdentityDraft(document)).toBe(true);
  const text=JSON.stringify({...document,updatedAt:'2026-12-25T13:35:00.000Z'},null,2);
  const parsed=parseDocument(text);
  expect(parsed).not.toBeNull();
  expect(isDefaultEmptyProjectIdentityDraft(parsed!)).toBe(true);
  mkdirSync(out,{recursive:true});
  writeFileSync(join(out,'default-empty.json'),text);
});
