"""Read-only W5 V4 package -> exact one-frame work manifest; never runs a renderer."""
import argparse,json
from pathlib import Path
import walkthrough_private_v4_job as j
import walkthrough_private_v4_frame_observation_v1 as o
import walkthrough_frame_ledger_v1 as l

SCHEMA='floorplan-private-v4-frame-work-manifest-v1'
POLICY={'maxChildren':1,'minHostAvailableKiB':4194304,'hostReserveKiB':2097152,'groupRSSSoftKiB':2097152,'tmpReserveKiB':262144,'maxWallSeconds':1800}
def digest(x):return l.hashed(l.canonical(x))
def plan(validated,index,resources,observation=None,cancel=False,previous=None,previous_sha=None):
    """Internal: validated must be freshly returned by j.preflight. No plan-only capability."""
    l.need(validated['terminal']==o.PENDING and digest(validated['job'])==validated['jobFingerprintSha256'] and digest(validated['frames'])==validated['frameManifestSha256'],'fresh-job')
    job=validated['job'];frames=validated['frames'];l.need(l.int_ok(index,0,len(frames)-1),'selected-frame')
    l.need(l.shape(resources,'hostAvailableKiB tmpFreeKiB activeChildren') and all(l.int_ok(v)for v in resources.values()),'resource-observation')
    l.need(type(cancel)is bool,'cancel')
    fr=frames[index];l.need(fr['slot']['index']==index and digest(fr['pose'])==fr['poseSha256'] and digest({'jobFingerprintSha256':validated['jobFingerprintSha256'],'slot':fr['slot'],'poseSha256':fr['poseSha256']})==fr['frameIdentitySha256'],'selected-frame-identity')
    identity={'jobFingerprintSha256':validated['jobFingerprintSha256'],'frameManifestSha256':validated['frameManifestSha256'],'frameIdentitySha256':fr['frameIdentitySha256'],'source':job['source'],'archiveSha256':job['archiveSha256'],'nativeRawSha256':job['nativeRawSha256'],'sidecarSha256':job['sidecarSha256'],'sceneSha256':job['sceneSha256'],'frozenProducer':job['frozenProducer'],'settings':job['settings'],'slot':fr['slot'],'pose':fr['pose'],'poseSha256':fr['poseSha256']}
    l.need((previous is None)==(previous_sha is None),'previous-pair')
    old=None
    if previous is not None:
        l.need(type(previous)is bytes and l.sha_ok(previous_sha) and l.hashed(previous)==previous_sha,'previous-pin')
        old=l.strict_json(previous,'previous-json')
        l.need(old['schema']==SCHEMA and old['integritySha256']==digest({k:v for k,v in old.items() if k!='integritySha256'}) and l.same(old['identity'],identity),'previous-stale')
        l.need(old['state'] in ('DRY_RUN_PREVIEW_PENDING','RESOURCE_HOLD','STAGED_PREVIEW_ONLY','CANCELLED_PRESERVE'),'previous-state')
        l.need(old['state']!='CANCELLED_PRESERVE' or cancel,'cancel-terminal')
    observed=None
    if observation is not None:
        # The caller must supply fresh o.validate result using exact source receipts, never imported arbitrary observation.
        l.need(observation['terminal']=='PASS_PRIVATE_STAGED_FRAME_IDENTITY_AND_RESOURCE_OBSERVATION_ONLY' and observation['jobFingerprintSha256']==identity['jobFingerprintSha256'] and observation['frameManifestSha256']==identity['frameManifestSha256'] and observation['frameIdentitySha256']==identity['frameIdentitySha256'] and l.same(observation['source'],identity['source']) and observation['sceneSha256']==identity['sceneSha256'] and l.same(observation['settings'],identity['settings']) and l.same(observation['frameSlot'],identity['slot']),'observation-stale')
        l.need(observation['state']=='STAGED_PREVIEW_ONLY_VISUAL_HOLD_NO_DISPATCH' or (cancel and observation['state']=='CANCELLED_OBSERVATION_PRESERVED'),'observation-state')
        observed={'integritySha256':observation['observationIntegritySha256'],'inputPins':observation['inputs'],'configurationSha256':observation['configurationSha256'],'declaredOwnerWitness':observation['declaredOwnerWitness'],'png':observation['png'],'rawEXR':observation['rawEXR']}
    if old is not None and old['observation'] is not None:
        l.need(observed is not None and l.same(old['observation'],observed),'previous-observation-missing-or-mutated')
    passed=resources['hostAvailableKiB']>=POLICY['minHostAvailableKiB'] and resources['tmpFreeKiB']>=POLICY['tmpReserveKiB'] and resources['activeChildren']==0
    state='CANCELLED_PRESERVE' if cancel else 'STAGED_PREVIEW_ONLY' if observed else 'DRY_RUN_PREVIEW_PENDING' if passed else 'RESOURCE_HOLD'
    body={'schema':SCHEMA,'terminal':'PASS_PRIVATE_FRAME_WORK_MANIFEST_ONLY' if state!='RESOURCE_HOLD' else 'HOLD_PRIVATE_FRAME_WORK_RESOURCES','state':state,'identity':identity,'resources':resources,'resourcePolicy':POLICY,'resourceSnapshotPass':passed,'requiresFreshIndependentResourceGuard':True,'previousManifestSha256':previous_sha,'observation':observed,'remainingGates':validated['remainingGates'],'futureExecutionContract':{'scope':'exact single selected frame private benchmark only','required':['fresh package preflight','fresh source graph/BVH/collision/door/optical witness','exact pinned Blender binary and configuration','explicit external one-frame authorization bound to frame identity and configuration','independent resource guard and one-child enforcement','post-capture exact PNG/raw receipt and independent observation'],'authorizationIssued':False,'rendererCommand':None,'dispatchAllowed':False,'resumeDispatchAllowed':False,'frameAccepted':False,'automaticOIDN':False},'frameProgress':{'declaredSlots':len(frames),'stagedCandidatesForThisManifest':int(observed is not None),'acceptedFrames':None,'renderedFrames':None,'stationaryHoldReuseCredit':0},**o.FLAGS}
    return {**body,'integritySha256':digest(body)}
def build(inputs,pins,settings,index,resources,observation_inputs=None,observation_pins=None,cancel=False,previous=None,previous_sha=None):
    validated=j.preflight(inputs,pins,settings)
    l.need((observation_inputs is None)==(observation_pins is None),'observation-pair')
    observed=None
    if observation_inputs is not None:
        # Match the original job receipt semantically to a fresh package validation (exact byte pin still required).
        l.need(l.same(l.strict_json(observation_inputs['job'],'observed-job'),validated),'observed-job-not-fresh')
        observed=o.validate(observation_inputs,observation_pins)
    return plan(validated,index,resources,observed,cancel,previous,previous_sha)
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    for k in j.INPUTS:ap.add_argument('--'+k,type=Path,required=True);ap.add_argument('--expected-'+k,required=True)
    for k in ('width','height','samples','seed','index','host-available-kib','tmp-free-kib','active-children'):ap.add_argument('--'+k,type=int,required=True)
    for k in o.CAPS:ap.add_argument('--observed-'+k,type=Path);ap.add_argument('--expected-observed-'+k)
    ap.add_argument('--previous',type=Path);ap.add_argument('--expected-previous-sha');ap.add_argument('--cancel',action='store_true')
    a=ap.parse_args()
    try:
        inputs={k:l.safe_read(getattr(a,k),cap)for k,cap in j.INPUTS.items()};pins={k:getattr(a,'expected_'+k)for k in j.INPUTS}
        paths={k:getattr(a,'observed_'+k)for k in o.CAPS};op={k:getattr(a,'expected_observed_'+k)for k in o.CAPS}
        want=any(v is not None for v in (*paths.values(),*op.values()));l.need(not want or all(v is not None for v in (*paths.values(),*op.values())),'observation-all-or-none')
        oi={k:l.safe_read(v,o.CAPS[k])for k,v in paths.items()} if want else None
        out=build(inputs,pins,{'profile':j.PROFILE,**{k:getattr(a,k)for k in ('width','height','samples','seed')}},a.index,{'hostAvailableKiB':a.host_available_kib,'tmpFreeKiB':a.tmp_free_kib,'activeChildren':a.active_children},oi,op if want else None,a.cancel,l.safe_read(a.previous,2*1024*1024)if a.previous else None,a.expected_previous_sha)
        print(json.dumps(out,sort_keys=True,ensure_ascii=False,allow_nan=False,indent=2));return 2 if out['terminal'].startswith('HOLD') else 0
    except (l.Hold,j.p.Hold,j.c.Hold,OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError)as e:
        print(json.dumps({'terminal':'HOLD_PRIVATE_FRAME_WORK_MANIFEST','issue':str(e)if isinstance(e,l.Hold)else'malformed-or-unreadable-input',**o.FLAGS}));return 2
if __name__=='__main__':raise SystemExit(main())
