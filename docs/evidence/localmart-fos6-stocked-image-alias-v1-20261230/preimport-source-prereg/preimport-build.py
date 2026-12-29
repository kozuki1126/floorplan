"""Root-only pure exact known FOS6 alias private GLB derivative, no Blender and no source write."""
import json,hashlib,sys
from pathlib import Path as P
D=P('/tmp/fos6-stocked-alias-snapshot-v1');S=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored/scripts');sys.path.insert(0,str(S));import walkthrough_renderer_image_alias_v1 as rimg
H=lambda b:hashlib.sha256(b).hexdigest();assert H(P(rimg.__file__).read_bytes())=='c6542bbd38dc2427d8dd1e9fe31b69e7f45c45c2ec79fb04235b6faf4b470239'
proofs={'prior-fos6-raw-alias-proof.json':('d8c043184e088f373738c5615ba04ae167c5a281bc4dbe1145967d5cbe39360c','PRIVATE_IMAGE_ALIAS_EXACT_IMPORT_DERIVATIVE_PASS_ONLY'),'prior-bare-fos6-memory-v2.json':('91224e271645c4eddbd70d1acdc9b1c31c9ffe7a3989341c2563bab7f512d58c','MEMORY_INDEPENDENT_KERNEL_AND_PROC_METRIC_REDUCTION_PASS_ONLY'),'prior-bare-fos6-memory-v1-HOLD.json':('661b909de077dbc65545ef83b07deff95146fd5bb88ac8fc1ab38836d586b819','HOLD_MEMORY_EXPERIMENT')}
for p,(h,t)in proofs.items():
 b=(D/p).read_bytes();assert H(b)==h and json.loads(b)['terminal']==t
G=P('/tmp/localmart-fos-outer-link-v1/restore/localmart-fos6-raw-v1/B/offline-diagnostic.glb');raw=G.read_bytes();assert H(raw)=='e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d'
b,r=rimg._analyze_exact(raw);assert H(b)=='3e54001211a2c0619f4c8a7239581e9a116f186cfb05dff602ba5e2d1367a125'and r['originalImageRows']==345 and r['candidateImageRows']==16 and r['textureWrapperCount']==351 and r['materialCount']==243 and r['sourceBINExact'] and r['nonImageJSONExact'] and r['materialSlotWrapperSamplerUVUnchanged']
assert H(G.read_bytes())==r['sourceSHA']
out=D/'preimport-raw-candidate';assert len(sys.argv)==2 and sys.argv[1]=='write-exact-private' and not out.exists();out.mkdir()
with (out/'private-import-only.glb').open('xb')as f:f.write(b)
assert H((out/'private-import-only.glb').read_bytes())==r['candidateSHA']
r.update(terminal='PASS_FOS6_PREIMPORT_EXACT_PRIVATE_DERIVATIVE_ONLY',priorProofPins=proofs,underlyingSourceUnchanged=True,nativeMutation=False,rendererAdmission=False)
(out/'receipt.json').write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n');print(r['terminal'])
