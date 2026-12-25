from pathlib import Path
import hashlib,shutil,json
w=Path('/workspace/scratch/ccdb7c42ce26');base=w/'catalog-adopted-mobile-toolbar-current';pure=w/'catalog-adopted-m5-interior-passage-actual-current';old=w/'tenant-corridor-viewpoint-v2-webgl-current';static=Path(__file__).resolve().parent;d=w/'mobile-adopted-m5-interior-depth-webgl-current'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert not d.exists()
# Exact previously proven isolated source allocator and pure helpers;
# replaces existing builder only in disposable clone, never root/current app.
pins={'tenantConceptThreeScene.ts':'fde6e335d5e79ddc7a8484406a06c54193d201cecb3c11a40265b65724c3210b','tenantConceptCorridorCameraV1.ts':'6f68484705d26105407a02bd3277d0137a542b40962fd0b094b6cbf276fd7c8d','tenantConceptCorridorViewpointV2.ts':'99b0658623c5e329d2a4ab6f32d1ae387ffe03f405ae46d8cdfa07d3c26b1733','tenantConceptCorridorVisibilityProofV2Isolated.ts':'dc1708e28a57bf34412970ec60f79d75e255c1d22c81065d79100f80465cc951'}
for f,v in pins.items():assert sha(old/'src/lib'/f)==v,(f,sha(old/'src/lib'/f))
assert sha(pure/'src/lib/tenantConceptInteriorPassage.ts')=='9462278564e4a5c18cdb9c98bfe6adc431befed9a9bf2e16f77bd6d5097dfd22'
raw=pure/'actual-proof/actual-interior-passage.json';assert sha(raw)=='659f1f3a018ff0e6e9c01dbb0e90c5e46b3e49433c992a3927f6739f46f886d4'
shutil.copytree(base,d,symlinks=True,ignore=shutil.ignore_patterns('dist','tmp','*.tsbuildinfo','actual-proof'))
changed={}
# Pure M5 exact source/tests only, not the disposable CPU runner.
for f,v in {'tenantConceptInteriorPassage.ts':'9462278564e4a5c18cdb9c98bfe6adc431befed9a9bf2e16f77bd6d5097dfd22','tenantConceptInteriorPassage.test.ts':'ba93484390269a7e31cc8cd7ac148b4d99504a75dd5938ba2c39c706a13e0fa0'}.items():
 p=d/'src/lib'/f;assert not p.exists()and p.resolve()==p and sha(pure/'src/lib'/f)==v;p.write_bytes((pure/'src/lib'/f).read_bytes());changed[str(p.relative_to(d))]={'pre':None,'post':v}
# Exact prerequisite geometry and current (badge/mobile) proof helper policy.
prereqs=['src/lib/tenantFrontageGeometry.ts','src/lib/tenantConceptCommonFloor.ts','src/lib/tenantFrontageFrame.ts','src/lib/tenantContextV1.ts','src/lib/tenantFrontageLayoutsV1.ts','src/lib/tenantFrontageLayout.ts','src/types.ts']
assert all(sha(base/f)==sha(pure/f)==sha(old/f)for f in prereqs)
assert sha(base/'src/components/ThreePreview.tsx')=='8798c285997083b123904a990ef920ee9b01c262701b2425731b8131eb152f35'
root=Path('/tmp/floorplan-20261223/repo')
def inventory(b):return {str(x.relative_to(b)):sha(x)for x in (b/'src').rglob('*')if x.is_file()}
assert inventory(base)==inventory(root)

for f,v in pins.items():
 p=d/'src/lib'/f;assert p.resolve()==p;before=sha(p)if p.exists()else None;p.write_bytes((old/'src/lib'/f).read_bytes());assert sha(p)==v;changed[str(p.relative_to(d))]={'pre':before,'post':v}
for f in ('m5-proof.ts','m5-proof.html','tsconfig.m5-proof.json','run_m5_isolated.py'):
 p=d/f;assert not p.exists()and p.resolve()==p;p.write_bytes((static/f).read_bytes());changed[f]={'pre':None,'post':sha(p)}
(d/'m5-proof-input.json').write_bytes(raw.read_bytes());changed['m5-proof-input.json']={'pre':None,'post':sha(raw)}
a=d/'actual-proof';a.mkdir();(a/'tmp').mkdir();(a/'stage-receipt.json').write_text(json.dumps({'scope':'disposable software WebGL source-only stage; existing app/ref untouched','base':str(base),'prerequisites':{f:sha(base/f) for f in prereqs},'normalThreePreview':sha(base/'src/components/ThreePreview.tsx'),'rootBaseSrcExact':True,'exactChanges':changed,'sourceCpuProof':'069e846d8cd12f06af7ae0e3286270ff82b34c1b','oldCorridorProof':'9ed4d14620a1f3db0bebce6c4de2fad95aad635e'},indent=2)+'\n')
print(a)
