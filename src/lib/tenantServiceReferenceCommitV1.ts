import type {StoreProject} from '../types';
import {
 prepareTenantServiceReferenceAuthoringSaveV1,type TenantServiceReferenceAuthoringStateV1,
 type TenantServiceReferenceAuthoringSessionV1,type TenantServiceReferenceAuthoringIssue,
} from './tenantServiceReferenceAuthoringV1';
import {
 sanitizeTenantServiceReferenceLinkV1,type TenantServiceReferenceLinkV1,
 type TenantServiceReferenceIssue,type TenantServiceReferenceReadout,
} from './tenantServiceReferenceCoordinationV1';
import {parseTenantServiceReferenceMetadataV1,type TenantServiceReferenceStorageIssue} from './tenantServiceReferenceMetadataV1';

/** P3g detached explicit reference-save preparation. Never dispatches, changes
 * geometry, approves a connection, recaptures an old row, or writes storage.
 * Caller supplies a fresh state from its exact current project and a previously
 * verified captured preview. UI state alone is never an admission authority.
 */
export type TenantServiceReferenceCommitFailureV1={
 ok:false;issue:TenantServiceReferenceAuthoringIssue|'preview-changed';
 referenceIssue?:TenantServiceReferenceIssue;readout?:TenantServiceReferenceReadout;
 storageIssue?:TenantServiceReferenceStorageIssue;
};
export type TenantServiceReferenceCommitResultV1=
 |{ok:true;projectPatch:{tenantServiceReferenceLinksV1:TenantServiceReferenceLinkV1[]};link:TenantServiceReferenceLinkV1}
 |TenantServiceReferenceCommitFailureV1;
/** Shared Panel/App callback contract; only a matching committed link ID is success. */
export type TenantServiceReferenceSaveResultV1={ok:true;linkId:string}|TenantServiceReferenceCommitFailureV1;
export type TenantServiceReferenceSaveCallbackV1=(session:TenantServiceReferenceAuthoringSessionV1,rawDraft:TenantServiceReferenceLinkV1,checkedLink:TenantServiceReferenceLinkV1)=>Promise<TenantServiceReferenceSaveResultV1>;
const fail=(issue:TenantServiceReferenceCommitFailureV1['issue']):TenantServiceReferenceCommitFailureV1=>({ok:false,issue});
const metadataFailure=(issue:TenantServiceReferenceStorageIssue):TenantServiceReferenceCommitFailureV1=>({
 ok:false,issue:issue==='complexity-limit'?'complexity-limit':issue==='duplicate-pair'?'duplicate-link':'invalid-collection',storageIssue:issue,
});
/** rawDraft must be an uncaptured draft (fingerprint=null); checkedLink must be
 * the exact previously displayed captured result. Recompute from current data
 * first, never trust the supplied preview as a replacement collection.
 */
export function prepareTenantServiceReferenceCommitV1(
 project:StoreProject,state:TenantServiceReferenceAuthoringStateV1,session:TenantServiceReferenceAuthoringSessionV1,
 rawDraft:unknown,checkedLink:unknown,
):TenantServiceReferenceCommitResultV1{
 if(state.readOnly)return fail('read-only');
 const x=state.scene;
 // All references are from the SAME live project snapshot, not a render's old
 // reconstructed project/context/collection. Do not compare only IDs.
 if(project.id!==x.projectId||project.tenantContext!==x.context||project.tenantServiceReferenceLinksV1!==state.links||
    project.tenantAirReturnHandoffReferencesV1!==x.airReturnHandoffs||project.ventilationMountReferencesV1!==x.ventilationMountReferences)
  return fail('stale-session');
 // Validate both optional fields atomically even for an unrelated utility link.
 // Explicit undefined/null are invalid; absent and [] are separate states.
 const before=parseTenantServiceReferenceMetadataV1(project);
 if(!before.ok)return metadataFailure(before.issue);
 const next=prepareTenantServiceReferenceAuthoringSaveV1(state,session,rawDraft);
 if(!next.ok)return next;
 const checked=sanitizeTenantServiceReferenceLinkV1(checkedLink);
 if(!checked||checked.fingerprint===null||JSON.stringify(checked)!==JSON.stringify(next.link))return fail('preview-changed');
 const old=project.tenantServiceReferenceLinksV1??[];
 // No replacement, normalization, recapture or deletion of existing records.
 // Existing sanitizer clones valid rows without reordering their keys.
 if(next.links.length!==old.length+1||!old.every((row,i)=>JSON.stringify(row)===JSON.stringify(next.links[i])))
  return fail('invalid-collection');
 const projectPatch={tenantServiceReferenceLinksV1:next.links};
 const checkedProject=parseTenantServiceReferenceMetadataV1({...project,...projectPatch});
 if(!checkedProject.ok)return metadataFailure(checkedProject.issue);
 // All rows (including old HOLD) are detached from input; the caller may merge
 // this one field into its fresh project in a single guarded history commit.
 return {ok:true,projectPatch,link:next.link};
}
