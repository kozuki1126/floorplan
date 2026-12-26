"""Exact source-only conditional union, no build/tests/ref. Run only after selected base adopted."""
import argparse,pathlib,hashlib,json,os,shutil
P=argparse.ArgumentParser();P.add_argument('--base',type=pathlib.Path,required=True);P.add_argument('--m12',type=pathlib.Path,required=True);P.add_argument('--old',type=pathlib.Path,required=True);P.add_argument('--out',type=pathlib.Path,required=True);P.add_argument('--adopted-base-confirmed',action='store_true',required=True);a=P.parse_args()
b=a.base.resolve(strict=True);m=a.m12.resolve(strict=True);o=a.old.resolve(strict=True);out=a.out.resolve()
assert not out.exists() and out.name.startswith('m12-') and not any(out.is_relative_to(x)or x.is_relative_to(out)for x in (b,m,o))
H=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def inv(x):return {f.relative_to(x).as_posix():H(f)for f in (x/'src').rglob('*')if f.is_file()}
known={'union-validation-repair-disclosure-current1010':(1010,'7b854ffa27b34e1c26f948fa11322bf477c3ab4730aaebc82860c1a37796d869'),'m12-a3-repeat-cache-repair1010-current1012':(1012,'f46f79653d78c5db82662c51cca61c9a92e9203ef5857ba0d3504b471601d1c3')}
assert b.name in known and H(b/'dist/index.html')==known[b.name][1]
assert m.name=='m12-readout-validation1009-current1013' and H(m/'dist/index.html')=='32a2a2f75ffe19381e39b85647655914b2153124389abb25c2774398c251c892'
assert o.name=='union-validation-rule-compact-current1009' and H(o/'dist/index.html')=='e10e31f69036a2bad0d2703961927d3f49cc37d8abe2f8f461eab2202b91b0ab'
B,M,O=map(inv,(b,m,o));assert len(B)==known[b.name][0]and len(M)==1013 and len(O)==1009
pins=json.loads("{\"src/App.tsx\":{\"m12Base\":\"460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876\",\"m12Post\":\"703a50d154301d2b13e922ed66cb27f8cfb8ce6d0b545d980eb8736d04077c45\",\"unionBase\":\"460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876\",\"mergedPost\":\"703a50d154301d2b13e922ed66cb27f8cfb8ce6d0b545d980eb8736d04077c45\"},\"src/components/Inspector.tsx\":{\"m12Base\":\"c26961e99d26bf714906670bb668788bccc1ca34dbfe030999e5e6ec3b76b3f6\",\"m12Post\":\"fbb5e0a64cb2c1c9cc374df9ec2201452706df60a5b3f4c7a02d8c428d9426ca\",\"unionBase\":\"ee95050f45b088564d212d3ef8849e8abcefccba0fe66130f9a7f30006b92160\",\"mergedPost\":\"d2f549937d85243daf7b5f7b1693e6936ba8ee4c5cc41759ef0c2a5e572d74d0\"},\"src/components/TenantShellDimensionReadout.tsx\":{\"m12Base\":null,\"m12Post\":\"6e280c5c7ac667c0926225be5399862a8ba339dd73660660414ae6834cdbea26\",\"unionBase\":null,\"mergedPost\":\"6e280c5c7ac667c0926225be5399862a8ba339dd73660660414ae6834cdbea26\"},\"src/components/ThreePreview.tsx\":{\"m12Base\":\"66d7f05fd4ef0db2ecaebfb0a818697bea9ffe3bd79953621e99cd2652d2afd2\",\"m12Post\":\"91ed886edbf4b4ae8a5762d57fa23d7cf9a2ebb93d668254cde5a41bbc321ba7\",\"unionBase\":\"66d7f05fd4ef0db2ecaebfb0a818697bea9ffe3bd79953621e99cd2652d2afd2\",\"mergedPost\":\"91ed886edbf4b4ae8a5762d57fa23d7cf9a2ebb93d668254cde5a41bbc321ba7\"},\"src/lib/exteriorShellOwnership.ts\":{\"m12Base\":null,\"m12Post\":\"807ffd8f1b824920f8f8c41ad8a717b40549241e0de0dd933db1c3756b62261f\",\"unionBase\":null,\"mergedPost\":\"807ffd8f1b824920f8f8c41ad8a717b40549241e0de0dd933db1c3756b62261f\"},\"src/lib/tenantShellDimensionReadout.test.ts\":{\"m12Base\":null,\"m12Post\":\"0c01fc61019aa3624e54a4fdc8a024e005e61108e66e03dc91c918e62841d3b3\",\"unionBase\":null,\"mergedPost\":\"0c01fc61019aa3624e54a4fdc8a024e005e61108e66e03dc91c918e62841d3b3\"},\"src/lib/tenantShellDimensionReadout.ts\":{\"m12Base\":null,\"m12Post\":\"17d01b0ad551f7ee9ba314665eddace5253cc6460d869fe11afba268c895b7ec\",\"unionBase\":null,\"mergedPost\":\"17d01b0ad551f7ee9ba314665eddace5253cc6460d869fe11afba268c895b7ec\"}}")
delta=lambda x,y:{k for k in x.keys()|y.keys()if x.get(k)!=y.get(k)}
assert delta(O,M)==set(pins)and not (delta(O,B)&set(pins))
for k,v in pins.items():assert O.get(k)==B.get(k)==v['unionBase']and M.get(k)==v['mergedPost'],k
skip={'dist','node_modules','.git'}
shutil.copytree(b,out,copy_function=shutil.copy2,symlinks=True,ignore=lambda d,n:[v for v in n if pathlib.Path(d).resolve()==b and v in skip])
assert inv(out)==B
for k,v in pins.items():
 p=out/k;assert not p.is_symlink()
 if p.exists():assert not os.path.samefile(p,b/k)
 p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(m/k,p);assert H(p)==v['mergedPost']
C=inv(out);assert len(C)==len(B)+4 and delta(B,C)==set(pins)
assert inv(b)==B and inv(m)==M and inv(o)==O
os.symlink('/workspace/scratch/ccdb7c42ce26/restore-deps/node_modules',out/'node_modules')
print(json.dumps({'state':'EXACT_CONDITIONAL_STAGE_NOT_TESTED','base':str(b),'buildSha':known[b.name][1],'count':len(C),'m12Paths':pins,'unmodifiedSourceCount':len(B)-3,'independentBasePaths':sorted(delta(O,B))},indent=2))
