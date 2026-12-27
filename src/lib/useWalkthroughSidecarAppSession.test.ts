import {describe,expect,it} from 'vitest';
import type {FloorplanDocument} from '../types';
import {walkthroughAppLeaseIsCurrent,type WalkthroughAppLease} from './useWalkthroughSidecarAppSession';
const document={} as FloorplanDocument;
const issue=(replacementEpoch=2,eligible=true):WalkthroughAppLease=>({owner:{projectId:'a',replacementEpoch},document,eligible,generation:1});
describe('committed walkthrough app lease',()=>{
 it('requires exactly the committed lease and eligible scope',()=>{
  const a=issue();expect(walkthroughAppLeaseIsCurrent(a,a,2)).toBe(true);
  expect(walkthroughAppLeaseIsCurrent(a,{...a},2)).toBe(false);
  const hidden=issue(2,false);expect(walkthroughAppLeaseIsCurrent(hidden,hidden,2)).toBe(false);
  expect(walkthroughAppLeaseIsCurrent(a,null,2)).toBe(false);
 });
 it('invalidates an accepted same-ID replacement before the new document renders',()=>{
  const a=issue();expect(walkthroughAppLeaseIsCurrent(a,a,3)).toBe(false);
  const b=issue(3);expect(walkthroughAppLeaseIsCurrent(a,b,3)).toBe(false);
  expect(walkthroughAppLeaseIsCurrent(b,b,3)).toBe(true);
 });
 it('rejects hidden→visible ABA and source edit→Undo ABA even if source pointer returns',()=>{
  const original=issue();const hidden={...original,eligible:false,generation:2};
  const visibleAgain={...original,generation:3};expect(walkthroughAppLeaseIsCurrent(original,hidden,2)).toBe(false);
  expect(walkthroughAppLeaseIsCurrent(original,visibleAgain,2)).toBe(false);
  const edited={...visibleAgain,document:{} as FloorplanDocument,generation:4};
  const undo={...visibleAgain,generation:5};expect(walkthroughAppLeaseIsCurrent(visibleAgain,edited,2)).toBe(false);
  expect(walkthroughAppLeaseIsCurrent(visibleAgain,undo,2)).toBe(false);
 });
});
