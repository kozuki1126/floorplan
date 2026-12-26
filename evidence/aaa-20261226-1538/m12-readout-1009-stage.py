"""Exact root-only M12 readout merge, after Validation1009 adoption; no test/build."""
from pathlib import Path
import argparse,hashlib,json,shutil,subprocess,os
p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--m12-base',type=Path,required=True);p.add_argument('--m12-post',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);old=a.m12_base.resolve(strict=True);new=a.m12_post.resolve(strict=True);out=a.out.resolve()
assert not out.exists() and out.name.startswith('m12-') and not any(out.is_relative_to(x) or x.is_relative_to(out) for x in (base,old,new))
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
pins=json.loads("{\"src/App.tsx\":{\"m12Base\":\"460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876\",\"m12Post\":\"703a50d154301d2b13e922ed66cb27f8cfb8ce6d0b545d980eb8736d04077c45\",\"unionBase\":\"460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876\",\"mergedPost\":\"703a50d154301d2b13e922ed66cb27f8cfb8ce6d0b545d980eb8736d04077c45\"},\"src/components/Inspector.tsx\":{\"m12Base\":\"c26961e99d26bf714906670bb668788bccc1ca34dbfe030999e5e6ec3b76b3f6\",\"m12Post\":\"fbb5e0a64cb2c1c9cc374df9ec2201452706df60a5b3f4c7a02d8c428d9426ca\",\"unionBase\":\"ee95050f45b088564d212d3ef8849e8abcefccba0fe66130f9a7f30006b92160\",\"mergedPost\":\"d2f549937d85243daf7b5f7b1693e6936ba8ee4c5cc41759ef0c2a5e572d74d0\"},\"src/components/TenantShellDimensionReadout.tsx\":{\"m12Base\":null,\"m12Post\":\"6e280c5c7ac667c0926225be5399862a8ba339dd73660660414ae6834cdbea26\",\"unionBase\":null,\"mergedPost\":\"6e280c5c7ac667c0926225be5399862a8ba339dd73660660414ae6834cdbea26\"},\"src/components/ThreePreview.tsx\":{\"m12Base\":\"66d7f05fd4ef0db2ecaebfb0a818697bea9ffe3bd79953621e99cd2652d2afd2\",\"m12Post\":\"91ed886edbf4b4ae8a5762d57fa23d7cf9a2ebb93d668254cde5a41bbc321ba7\",\"unionBase\":\"66d7f05fd4ef0db2ecaebfb0a818697bea9ffe3bd79953621e99cd2652d2afd2\",\"mergedPost\":\"91ed886edbf4b4ae8a5762d57fa23d7cf9a2ebb93d668254cde5a41bbc321ba7\"},\"src/lib/exteriorShellOwnership.ts\":{\"m12Base\":null,\"m12Post\":\"807ffd8f1b824920f8f8c41ad8a717b40549241e0de0dd933db1c3756b62261f\",\"unionBase\":null,\"mergedPost\":\"807ffd8f1b824920f8f8c41ad8a717b40549241e0de0dd933db1c3756b62261f\"},\"src/lib/tenantShellDimensionReadout.test.ts\":{\"m12Base\":null,\"m12Post\":\"0c01fc61019aa3624e54a4fdc8a024e005e61108e66e03dc91c918e62841d3b3\",\"unionBase\":null,\"mergedPost\":\"0c01fc61019aa3624e54a4fdc8a024e005e61108e66e03dc91c918e62841d3b3\"},\"src/lib/tenantShellDimensionReadout.ts\":{\"m12Base\":null,\"m12Post\":\"17d01b0ad551f7ee9ba314665eddace5253cc6460d869fe11afba268c895b7ec\",\"unionBase\":null,\"mergedPost\":\"17d01b0ad551f7ee9ba314665eddace5253cc6460d869fe11afba268c895b7ec\"}}")
assert base.name=='union-validation-rule-compact-current1009' and sha(base/'dist/index.html')=='e10e31f69036a2bad0d2703961927d3f49cc37d8abe2f8f461eab2202b91b0ab'
assert old.name=='fit-witness-left-export-rebase-current1002' and new.name=='m12-shell-readout-fit1002-current'
def inv(root):return {str(f.relative_to(root)):sha(f) for f in (root/'src').rglob('*') if f.is_file()}
A,B,C=map(inv,(old,new,base));assert len(A)==1002 and len(B)==1006 and len(C)==1009
assert {k for k in A.keys()|B.keys() if A.get(k)!=B.get(k)}==set(pins)
for k,v in pins.items():assert A.get(k)==v['m12Base'] and B.get(k)==v['m12Post'] and C.get(k)==v['unionBase'],k
i='src/components/Inspector.tsx'
r=subprocess.run(['git','merge-file','-p',str(base/i),str(old/i),str(new/i)],capture_output=True,check=True)
assert hashlib.sha256(r.stdout).hexdigest()==pins[i]['mergedPost']
shutil.copytree(base,out,copy_function=shutil.copy2,symlinks=True,ignore=lambda directory,names:[n for n in names if Path(directory).resolve()==base and n in {'dist','node_modules','.git'}])
assert inv(out)==C
for k,v in pins.items():
 f=out/k;assert not f.is_symlink()
 if f.exists():assert not os.path.samefile(f,base/k)
 if k==i:f.write_bytes(r.stdout)
 else:f.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(new/k,f)
 assert sha(f)==v['mergedPost'],k
D=inv(out);assert len(D)==1013 and {k for k in C.keys()|D.keys() if C.get(k)!=D.get(k)}==set(pins)
assert inv(base)==C and inv(old)==A and inv(new)==B
os.symlink('/workspace/scratch/ccdb7c42ce26/restore-deps/node_modules',out/'node_modules')
print(json.dumps({'state':'EXACT_STAGE_NOT_TESTED','base':str(base),'stage':str(out),'sourceCount':len(D),'changed':pins,'unchangedSourceCount':len(C)-3},indent=2))
