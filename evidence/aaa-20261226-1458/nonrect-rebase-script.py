"""Exact source-only staged candidate. Fetch four approved immutable blobs into bundle basename files before running; no tests/build/browser."""
import argparse,hashlib,json,os,shutil
from pathlib import Path
P=argparse.ArgumentParser();P.add_argument('--base',type=Path,required=True);P.add_argument('--bundle',type=Path,required=True);P.add_argument('--target',type=Path,required=True);a=P.parse_args()
D=a.base.resolve();B=a.bundle.resolve();T=a.target.absolute();assert not T.exists()
PINS=json.loads("{\"src/lib/planPdfNonrectDimensions.ts\":[null,\"6b6fc3131ecc903e23b04ffab5a1bf1e7a84dae8\"],\"src/lib/planPdfNonrectDimensions.test.ts\":[null,\"0dd2110882b92ce584209dabc2e773e4eaa9a359\"],\"src/lib/planSvg.worker.ts\":[\"460d1f1879f2d1864b47bb8773b83ee7ad3ef72e\",\"55ad60a8c9dd7e834a9dc54d6580845ba65368e3\"],\"src/components/ExportPanel.tsx\":[\"8bab7a62c587a09727035cfd44d2af9d43dc9a93\",\"778b8ae070c239fd5a6ea474afbaf9a3f52da3c3\"]}")
BASES=json.loads("{\"fit-witness-left-export-rebase-current1002\":{\"name\":\"fit-witness-left-export-rebase-current1002\",\"counts\":1297,\"common\":\"78f4a31a8a041ececc5eb984185a1f69627467650e75b6bffda1699eee574266\",\"pre\":{\"src/components/ExportPanel.tsx\":\"8bab7a62c587a09727035cfd44d2af9d43dc9a93\",\"src/lib/planSvg.worker.ts\":\"460d1f1879f2d1864b47bb8773b83ee7ad3ef72e\",\"src/lib/planPdfNonrectDimensions.ts\":null,\"src/lib/planPdfNonrectDimensions.test.ts\":null},\"build\":\"7ba550e041658ce2c4e9c093e5de8488fa876da8fafb3c04a77dbb10e517c0d4\",\"fixture\":\"b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501\"},\"tempo-oak-fit-left-export-current1006\":{\"name\":\"tempo-oak-fit-left-export-current1006\",\"counts\":1301,\"common\":\"6ba3daa67952ab3869e1a831839c8ee0b982e7f4d5932b030a54529bc486f607\",\"pre\":{\"src/components/ExportPanel.tsx\":\"8bab7a62c587a09727035cfd44d2af9d43dc9a93\",\"src/lib/planSvg.worker.ts\":\"460d1f1879f2d1864b47bb8773b83ee7ad3ef72e\",\"src/lib/planPdfNonrectDimensions.ts\":null,\"src/lib/planPdfNonrectDimensions.test.ts\":null},\"build\":\"f57aa5b9ce1f2e5c6ec30603b23fcd7dc965f543173db8438c6ff504d812c584\",\"fixture\":\"b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501\"}}")
assert D.name in BASES
BASE=BASES[D.name];COMMON=BASE['common'];COUNT=BASE['counts']
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
git=lambda p:hashlib.sha1(b'blob '+str(len(b:=p.read_bytes())).encode()+b'\0'+b).hexdigest()
configs=('index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts')
def inventory(root):
 paths=[f for k in ('src','assets')for f in (root/k).rglob('*')if f.is_file()and not f.is_symlink()]
 paths.extend(root/n for n in configs if(root/n).is_file())
 return {str(p.relative_to(root)):git(p)for p in paths}
def common(inv):return hashlib.sha256(json.dumps({k:v for k,v in inv.items()if k not in PINS},sort_keys=True,separators=(',',':')).encode()).hexdigest()
before=inventory(D);assert len(before)==COUNT and common(before)==COMMON
assert sha(D/'dist/index.html')==BASE['build']
assert sha(D/'evidence/round14/fixtures/round14-34-zone.floorplan.json')=='b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501'
for k,(pre,post)in PINS.items():
 assert before.get(k)==pre and git(B/Path(k).name)==post,(k,before.get(k),pre)
tmp=T.with_name(T.name+'.staging');assert not tmp.exists()
def ignore(path,names):return {'dist'} if Path(path).resolve()==D else set()
shutil.copytree(D,tmp,symlinks=True,copy_function=os.link,ignore=ignore)
for k,(pre,post)in PINS.items():
 p=tmp/k
 if pre is not None:p.unlink()
 assert not p.exists();p.write_bytes((B/Path(k).name).read_bytes());assert git(p)==post
after=inventory(tmp);diff={k:[before.get(k),after.get(k)]for k in sorted(before.keys()|after.keys())if before.get(k)!=after.get(k)}
assert diff==PINS and len(after)==COUNT+2 and common(after)==COMMON and inventory(D)==before
assert sha(tmp/'evidence/round14/fixtures/round14-34-zone.floorplan.json')=='b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501'
tmp.rename(T)
r={'status':'exact static stage only; no build/test','base':str(D),'target':str(T),'sourceAssetConfigCounts':[COUNT,COUNT+2],'commonSourceSha':COMMON,'diff':PINS,'sourceUnchanged':True,'distNotCopied':True,'round14FixturePreserved':True}
print(json.dumps(r,indent=2))
