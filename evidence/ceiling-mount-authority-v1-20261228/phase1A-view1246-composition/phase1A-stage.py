#!/usr/bin/env python3
"""Source-only private phase1A/Inspector/FS63 stage. No runtime, tests or builds."""
import argparse, hashlib, json, pathlib, shutil
PINS=json.loads("{\"ingress\":[{\"path\":\"src/lib/ceilingMountIngressProtection.ts\",\"old\":null,\"new\":\"42a130ebfb5b0c58a1f4d1bbd43149ebd79c5b0a3f81b418a14143f101e60d39\",\"bytes\":2007,\"git\":\"3475b250f82e920329682b2de872e0aa9da1251f\"},{\"path\":\"src/lib/storage.ts\",\"old\":\"b3891161b4042d91d0678d9b6e706b1cba278faad0ff3956b415319a1b4e4ae5\",\"new\":\"8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62\",\"bytes\":60546,\"git\":\"001e327352eaea5f70a4947c83482ea4378b45bf\"},{\"path\":\"src/App.tsx\",\"old\":\"ad76a474c3cb3ebbc249398a3cde4162d785a7a7e7b957180cbfb1101c0e6b45\",\"new\":\"ae68a2f359519ef15590f9c01e889fc934bbf63c4d1efbc02f051361e232f55b\",\"bytes\":266142,\"git\":\"ad25ca2a427c7e5d9e12ffbe0163847f7ee4d241\"},{\"path\":\"src/components/ProtectedCeilingMountRecoveryPanel.tsx\",\"old\":null,\"new\":\"2659c664be7d3f2a1c0730db89c4168c1cbbab2877d704479497d962d2a6fbd4\",\"bytes\":1630,\"git\":\"b1f292aece2bc623672ec5700ee5133693bcae51\"},{\"path\":\"src/lib/ceilingMountIngressProtection.test.ts\",\"old\":null,\"new\":\"167ce42ff8428cc2d97919e00948d79333d1a3477eeb64005e50bb94b3eed182\",\"bytes\":8586,\"git\":\"4e33cd23fd8d808ebb8af7bb130d4eae8dc1e4ed\"},{\"path\":\"src/components/ProtectedCeilingMountRecoveryPanel.test.tsx\",\"old\":null,\"new\":\"4c71645bd99b8aa030bbe6b41280a0082c827d5f95db2d3393589adf13377201\",\"bytes\":1890,\"git\":\"d93ea843046dc61eb4582cfd8123ca0e3413ce3a\"},{\"path\":\"src/lib/storage.test.ts\",\"old\":\"1c93e59b286624633280c3b31af82a8897d4705a1a0cb2a6fe74814da81261a2\",\"new\":\"bb3068bc1663c20e92a55ebefc4095d47fce45bdfbd9b8173e5a480592bcad5b\",\"bytes\":62926,\"git\":\"ceaf0dbbb92755653430f54a2edc125d6704ee21\"}],\"inspector\":[{\"path\":\"src/components/Inspector.tsx\",\"old\":\"2c2d0b37b9db7c4bfa22915d9462fd20a9a0cd6c6c7ed394958e46b11eaf74fd\",\"new\":\"3f5bb606b87151a48689c69529deff40de4f34dceefcd65268dc86f3c30d7b47\",\"bytes\":213298,\"git\":\"ed34e3431d3327cd26dcfdd2f62ae2fc352c964d\"},{\"path\":\"src/components/InspectorDiagramMeasurementDisclosure.tsx\",\"old\":null,\"new\":\"050bc969e0c1f0e9d15a45a4b8b119cb37e53959097d5d3f0e986bb7cc2eef44\",\"bytes\":3746,\"git\":\"5e51ab185f69a40d2df71c7df2f28d8fb4b17aa9\"},{\"path\":\"src/components/InspectorDiagramMeasurementDisclosure.css\",\"old\":null,\"new\":\"18e064f514b89f4b3de2ca1c92fca3fffbb66ddd961c6f7a8e562d3fcb9146f5\",\"bytes\":976,\"git\":\"127b0b47d90f6b54d82c0792a859b0b5fbcc0f74\"},{\"path\":\"src/components/InspectorDiagramMeasurementDisclosure.test.tsx\",\"old\":null,\"new\":\"b89d03f9a17b8f76e2e7596728b47fcf6c26ba079025cf63c7e4233c59b21218\",\"bytes\":7049,\"git\":\"f84d5d3c2f02d93235b6b2ba9d412812be95b722\"}],\"fs63\":[{\"path\":\"src/lib/fs63FreezerComparison.ts\",\"old\":null,\"new\":\"a5d3c3fc0e4736e4f39fa113e1f2bd697783b4b54fcfb8b51a8dcc42fb7335a5\",\"bytes\":3860,\"git\":\"3a8e7b9812357d79a4f77c74d42903dd98f03439\"},{\"path\":\"src/lib/fs63FreezerComparison.test.tsx\",\"old\":null,\"new\":\"0d783a0eceb4e846ea8c3b697bf135e4ffc44b567e73350f2816718b5a76e32e\",\"bytes\":6750,\"git\":\"2290d9893dc6a2a180a0a5d2385f415ceee6a2f9\"},{\"path\":\"src/components/MrsHighReservationComparisonPanel.tsx\",\"old\":\"f299ecb05e1795ffbc7759880ca1d2276b618516c2d7d2a82c535eb29a24e13e\",\"new\":\"4e12cd2df8a13a40c3dd05ffb79b865e69277f793c96f16a600ab501d1eb7965\",\"bytes\":8768,\"git\":\"c3e3f2722e83c6c7479448ffa319cf9476efef15\"}]}")
COMBINATIONS=json.loads("{\"ingress\":[1250,\"60392d5fcd7d9a4d129c22ed8e274b2fabec2c8a528d17da770ba469963e6751\"],\"inspector\":[1249,\"f8789eb9a7ce48ba0de005284f41fd561912b68dfdde97db254c1046897cefaf\"],\"fs63\":[1248,\"d71a88d4fb7019ac936f931dfea5e4fa1e57284dad9bc42014dd5650761d791f\"],\"ingress+inspector\":[1253,\"3f34e6a212a6d70a3dfc1bf865f30f60005abbb7a90d60cd0dda9f3acef9f2c5\"],\"ingress+fs63\":[1252,\"7adec5e2bd2f9d355b8e80d83b949fa0207a7717e6e7d742fe10e6ee18109a10\"],\"inspector+fs63\":[1251,\"a71bac293f1abd77e6b05fefe929ce7672bc7eaff54716e517697b494902d1ec\"],\"ingress+inspector+fs63\":[1255,\"08b659b9ea7253d0d5eb585aa42c33987e243dcf60d618243585d3b46eb1d149\"]}")
BASE_PIN=[1246,"ab84a7273a5b8ab6354532a3bf6ef8faebf175bb61a0af5241925e3f7a07bc01"]
PAIR={"scripts/offline-cg/contract.mjs":"39fb31005206220e9ecaa91ce09f870694066c2c7111ca464fd6b9fb0e837b57","scripts/offline-cg/README.md":"ac2e1ff7aecae28b8ae99a4950b347c6200046d7970809345e0c7e47e73af6e7","package-lock.json":"2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d"}
DEPS={"src/lib/mrsHighReservationComparison.ts":"53601ebff6f0671b0a020534efb0a8da5174e0f2cfc7a782c0bc73dbc2e8fc42","src/components/PlanningReservationReference.tsx":"8a25dafdef271682aa5c6efae9b2abdd6ba1abd13662822c74b6aac20a522c99"}
def rec(p):
    assert p.is_file() and not p.is_symlink(),p
    return (p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
def inv(r):
    src=r/"src"; assert src.is_dir() and not src.is_symlink()
    return {p.relative_to(r).as_posix():rec(p) for p in src.rglob("*") if p.is_file()}
def digest(m):
    return [len(m),hashlib.sha256("".join(f"{p}\0{n}\0{h}\n" for p,(n,h) in sorted(m.items())).encode()).hexdigest()]
def guard_parents(root,p):
    for q in [p,*p.parents]:
        if q==root: break
        assert not q.is_symlink(),q
a=argparse.ArgumentParser()
a.add_argument("--base",type=pathlib.Path,required=True);a.add_argument("--adopted-root",type=pathlib.Path,required=True)
a.add_argument("--payload",type=pathlib.Path,required=True);a.add_argument("--out",type=pathlib.Path,required=True)
a.add_argument("--scope",choices=tuple(COMBINATIONS),required=True);a.add_argument("--apply",action="store_true")
r=a.parse_args();base,root,payload,out=map(lambda p:p.resolve(),(r.base,r.adopted_root,r.payload,r.out))
assert base!=out and root!=out and payload!=out and not out.exists()
assert out not in base.parents and base not in out.parents and root not in out.parents and payload not in out.parents
original=inv(base);assert digest(original)==BASE_PIN and original==inv(root)
for p,h in PAIR.items():assert rec(base/p)[1]==rec(root/p)[1]==h
for p,h in DEPS.items():assert original[p][1]==h
rows=[x for k in r.scope.split("+") for x in PINS[k]]
assert len({x["path"] for x in rows})==len(rows)
expected=dict(original)
for x in rows:
    p=x["path"];old=original.get(p)
    assert (old[1] if old else None)==x["old"],p
    guard_parents(payload,payload/p)
    assert rec(payload/p)==(x["bytes"],x["new"]),p
    expected[p]=(x["bytes"],x["new"])
assert digest(expected)==COMBINATIONS[r.scope]
if r.apply:
    shutil.copytree(base,out,symlinks=True,ignore=shutil.ignore_patterns("dist","floorplan-a3-audit.svg",".git"))
    for x in rows:
        p=x["path"];dest=out/p;guard_parents(out,dest)
        dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(payload/p,dest)
        assert rec(dest)==(x["bytes"],x["new"])
    assert not (out/"dist").exists() and not (out/".git").exists()
    assert inv(out)==expected
    for p,h in PAIR.items():assert rec(out/p)[1]==h
    for p in ("assets","artifacts","docs","evidence","node_modules","public"):
        assert (out/p).is_symlink() and (out/p).readlink()==(base/p).readlink()
assert inv(base)==inv(root)==original
print(json.dumps({"terminal":"SOURCE_ONLY_PHASE1A_SCOPE_STAGED_EXACT" if r.apply else "SOURCE_ONLY_PHASE1A_SCOPE_PREFLIGHT_EXACT","scope":r.scope,"base":BASE_PIN,"candidate":COMBINATIONS[r.scope],"paths":rows,"runtimeBuilt":False,"testsRun":False,"browserRun":False},indent=2))
