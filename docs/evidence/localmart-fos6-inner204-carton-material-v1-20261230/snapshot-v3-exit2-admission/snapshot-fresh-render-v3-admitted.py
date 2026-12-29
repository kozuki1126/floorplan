"""Root-only exact V3 fresh renderer gated by read-only exit2 materialization admission; no exit-code relabeling."""
from pathlib import Path as P
import hashlib,json,os
D=P('/tmp/fos6-inner204-material-v1');root=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/materialized-scene')
def H(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  for x in iter(lambda:f.read(1048576),b''):h.update(x)
 return h.hexdigest()
admission=D/'snapshot-v3-exit2-admission.json';assert H(admission)=='b8eacd0bd1552a04888317b7e7053110dbff04187549bf6c9da080e62565b72d'
a=json.loads(admission.read_bytes());assert a['terminal']=='PROCESS_EXIT2_PRESERVED_ARTIFACT_CONTRACT_ELIGIBLE_FOR_FRESH_REOPEN_ONLY' and a['rootReportedProcessExitCode']==a['inheritedExitPredicateComputedCode']==2 and a['processStatusHoldPreserved'] and a['snapshotArtifactReadbackExact'] and a['savedSnapshotStillRequiresActualFreshReopenVerification'] and a['noActualRender']
assert H(root/'receipt.json')==a['materializationReceiptSHA']==os.environ.get('FOS6_CARTON_MATERIALIZATION_SHA') and H(root/'fos6-204-carton-B-reference.blend')==a['snapshot']['sha256']
p=D/'snapshot-fresh-render-v3.py';raw=p.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='712bb0d30f4e24e76eca27d65dc5d6fd0ab8a842'
# Exact existing V3 renderer body, same resource/scene/geometry/owner/mask/camera gates.
exec(compile(raw,str(p),'exec'))
