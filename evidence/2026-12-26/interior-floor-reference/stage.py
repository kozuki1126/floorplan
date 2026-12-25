from pathlib import Path
import hashlib,json,shutil
w=Path('/workspace/scratch/ccdb7c42ce26');base=w/'catalog-adopted-mobile-toolbar-current';root=Path('/tmp/floorplan-20261223/repo');old=w/'catalog-adopted-m5-interior-passage-actual-current';static=w/'tenant-interior-floor-reference-static';d=w/'mobile-adopted-m6-interior-floor-actual-current'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(b):return {str(x.relative_to(b)):sha(x)for x in (b/'src').rglob('*')if x.is_file()}
assert not d.exists()
prereqs=['src/lib/tenantFrontageGeometry.ts','src/lib/tenantConceptCommonFloor.ts','src/lib/tenantFrontageFrame.ts','src/lib/tenantContextV1.ts','src/lib/tenantFrontageLayoutsV1.ts','src/lib/tenantFrontageLayout.ts','src/types.ts']
assert inventory(base)==inventory(root)
assert all(sha(base/f)==sha(old/f)for f in prereqs)
shutil.copytree(base,d,symlinks=True,ignore=shutil.ignore_patterns('dist','tmp','*.tsbuildinfo','actual-proof'))
pins={'src/lib/tenantConceptInteriorFloorReference.ts':'4429bd3a55ddecd9eabc2e83ed2fd253ad8c6a28648f9473936103dc438eac3c','src/lib/tenantConceptInteriorFloorReference.test.ts':'7fb456aee09fc17ad9940e9c71f2328bbe21786ccd9988ddebbec24b9d614b5c','actual-tools/interiorFloorNumericActual.test.ts':'531a946ba47a3ec6fd27d17dee740282c292459aac812c7ba821df52574b1445'}
changed={}
for p,v in pins.items():
 dest=d/'src/lib'/Path(p).name;assert not dest.exists()and dest.resolve()==dest and sha(static/p)==v;dest.write_bytes((static/p).read_bytes());changed[str(dest.relative_to(d))]=v
f='src/lib/tenantConceptInteriorPassage.ts';assert sha(old/f)=='9462278564e4a5c18cdb9c98bfe6adc431befed9a9bf2e16f77bd6d5097dfd22';p=d/f;assert not p.exists()and p.resolve()==p;p.write_bytes((old/f).read_bytes());changed[f]=sha(p)
assert sha(old/'actual-proof/actual-interior-passage.json')=='659f1f3a018ff0e6e9c01dbb0e90c5e46b3e49433c992a3927f6739f46f886d4'
oldsrc=inventory(base);new=inventory(d);assert len(new)==len(oldsrc)+4 and all(new[k]==v for k,v in oldsrc.items())
a=d/'actual-proof';a.mkdir();(a/'tmp').mkdir();(a/'stage-receipt.json').write_text(json.dumps({'scope':'disposable M6 CPU only, root/ref/normal app unchanged; M5 type prerequisite and test runner not M6 pure feature','base':str(base),'baseSrc':len(oldsrc),'stageSrc':len(new),'unchanged':len(oldsrc),'newSource':changed,'prerequisites':{k:sha(base/k)for k in prereqs},'exactM5Source':'659f1f3a018ff0e6e9c01dbb0e90c5e46b3e49433c992a3927f6739f46f886d4','rootBaseExact':True},indent=2)+'\n')
print(a)
