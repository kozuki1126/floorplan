import sys,json,hashlib
from pathlib import Path
assert len(sys.argv)==5
a,b,c=[Path(x) for x in sys.argv[1:4]];out=Path(sys.argv[4]);assert not out.exists()
r=[json.loads((p/'receipt.json').read_text()) for p in (a,b,c)]
outcome={'outcome':'HOLD','scope':'observer parity and attribution only; no actual optimization or production/hardware certification','errors':[]}
def canonical(p):return {k:v for k,v in json.loads((p/'loaded.json').read_text()).items() if k!='updatedAt'}
try:
 assert [x['lane'] for x in r]==['A0','B','A1']
 assert [x['outcome'] for x in r]==['STRICT_CONTROL_PASS','STRICT_DIAGNOSTIC_OBSERVATION_PASS','STRICT_CONTROL_PASS']
 for k in ['build','manifestSha','sourceSha','referenceSha','priorSha','overviewSha','canvasBounds','canvasPixels','cameraEvidence']:
  assert r[0][k]==r[1][k]==r[2][k],k
 assert (a/'overview.png').read_bytes()==(b/'overview.png').read_bytes()==(c/'overview.png').read_bytes(),'full viewport png not byte exact'
 assert canonical(a)==canonical(b)==canonical(c),'canonical document mismatch'
 assert all(x['documentByteInvariant'] for x in r)
 assert 'nativeSourceTimingDiagnostic' not in r[0]['dataset'] and 'nativeSourceTimingDiagnostic' not in r[2]['dataset']
 t=r[1]['timing'];total=r[1]['timingTotals'];ratio=r[1]['sourceWaitRatioOfPrepare']
 cold=sum(row['sourceWaitMs'] for row in t['rows'] if not row['cacheEntryHit'])
 outcome.update(outcome='STRICT_OBSERVATION_PASS_NOT_ADOPTION',fullViewportByteExact=True,timing=t,totals=total,coldSourceWaitMs=cold,sourceWaitRatioOfPrepare=ratio,hostObservationMs=[x['hostObservationMs'] for x in r],coreMs=[x['dataset']['candidateProgramStabilizationMs'] for x in r])
 # Opportunity filter only: observable cold cache-miss waiting >=100ms and >=20% of serial prepare.
 # Not enough to infer saving; one-lookahead may be infeasible if CPU contention.
 outcome['lookaheadCandidateEligible']=cold>=100 and cold>=.2*t['prepareWallMs'] and sum(not row['cacheEntryHit'] for row in t['rows'])>=2
except (AssertionError,KeyError,TypeError,ValueError) as e:outcome['errors'].append(str(e))
out.write_text(json.dumps(outcome,indent=2));print(outcome['outcome'],outcome.get('lookaheadCandidateEligible'),outcome['errors']);raise SystemExit(0 if outcome['outcome']!='HOLD' else 1)
