"""Materialize fresh private stage, never write through hard links."""
from pathlib import Path
import hashlib,json,os,shutil,sys
D=Path(__file__).resolve().parent;M=json.loads((D/'manifest.json').read_text());B=Path(M['base']);G=D/'generated'
S=Path('/tmp/w5-default-off-1303-private-stage');assert len(sys.argv)==1 and not S.exists() and not S.is_symlink()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root):
 fs=sorted((root/'src').rglob('*'));fs=[p for p in fs if p.is_file()];h=hashlib.sha256()
 for p in fs:assert not p.is_symlink();h.update(f'{p.relative_to(root)}\0{p.stat().st_size}\0{H(p)}\n'.encode())
 return [len(fs),h.hexdigest()]
assert inv(B)==M['sourceBefore']
for n,v in M['patches'].items():
 p=B/n;q=G/n;assert (H(p) if p.is_file()else None)==v['before'] and H(q)==v['after']
S.mkdir()
shutil.copytree(B/'src',S/'src',copy_function=os.link)
for n in ['README.md','index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts']:
 shutil.copy2(B/n,S/n)
for n in ['assets','artifacts','docs','evidence','node_modules','public','scripts']:
 (S/n).symlink_to((B/n).resolve(),target_is_directory=True)
for n,v in M['patches'].items():
 p=S/n;q=G/n
 if p.exists():assert H(p)==v['before'];p.unlink()
 else:assert v['before']is None
 shutil.copy2(q,p);assert H(p)==v['after']
assert inv(B)==M['sourceBefore'] and inv(S)==M['sourceAfter']
assert H(S/'vite.config.ts')==M['patches']['vite.config.ts']['after']
print(json.dumps({'terminal':'W5_PRIVATE_1303_STAGE_SOURCE_EXACT_ONLY','stage':str(S),'source':inv(S),'viteConfigSHA':H(S/'vite.config.ts'),'sourceBaseUnchanged':True,'actualTests':False},indent=2))
