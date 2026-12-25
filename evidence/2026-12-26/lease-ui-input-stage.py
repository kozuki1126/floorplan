from pathlib import Path
import argparse,hashlib,shutil,json
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('scratch',type=Path);a=p.parse_args();src=a.source.resolve();d=a.scratch.absolute();assert d.parent.resolve()==Path('/workspace/scratch/ccdb7c42ce26') and d.name=='tenant-lease-reference-ui-input-actual-current' and not d.exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();pure={'src/lib/tenantLeaseReferenceSvg.ts':'6dc5af936f99defab9e14abee28770d4ef2d41301ad3f7b01a710df166a3d31f','src/lib/tenantLeaseReferenceSvg.test.ts':'8cc19f436b79ca8fb57a9222c2620bd737f8bbe6a11f856c840d637b6ca4a9c9'}
for k,v in pure.items():assert sha(src/k)==v
shutil.copytree(src,d,symlinks=True,ignore=shutil.ignore_patterns('dist','tmp'));f=Path(__file__).with_name('leaseUiInputActual.test.ts');t=d/'src/lib/leaseUiInputActual.test.ts';assert t.resolve()==t and not t.exists();t.write_bytes(f.read_bytes());o=d/'inputs';o.mkdir();(o/'tmp').mkdir();(o/'stage.json').write_text(json.dumps({'scope':'disposable input generator only, not app source','pureHashes':pure,'generatorSha256':sha(t),'source':str(src)},indent=2));print(o)
