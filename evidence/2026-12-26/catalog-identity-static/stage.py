"""Disposable catalog UI pilot staging; run only in root's writable environment.
No build/test/ref. Fetch exact three blobs before invoking."""
import argparse,hashlib,json,shutil
from pathlib import Path
a=argparse.ArgumentParser();a.add_argument('--base',type=Path,default=Path('/workspace/scratch/ccdb7c42ce26/inspector-adopted-proxy-budget-badge-current'));a.add_argument('--dest',type=Path,default=Path('/workspace/scratch/ccdb7c42ce26/badge-adopted-catalog-identity-current'));a.add_argument('--manifest',type=Path,required=True);a.add_argument('--component',type=Path,required=True);a.add_argument('--test',type=Path,required=True);a.add_argument('--receipt',type=Path,required=True);v=a.parse_args()
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
m=json.loads(v.manifest.read_text());assert git(v.manifest.read_bytes())=='530f20ca11720a145ac989deb01b9c232ec56527';assert not v.dest.exists() and not v.receipt.exists()
assert sha((v.base/'dist/index.html').read_bytes())=='ae3ff628ea42417d98800b625092abd2ad5ff77eea3cb312189936d88367065b'
assert git((v.base/'src/styles.css').read_bytes())=='958e1fd2099828f4fa0e359fcdf2a66b23015ae5'
def inv(p):return {str(x.relative_to(p)):git(x.read_bytes())for x in(p/'src').rglob('*')if x.is_file()}
before=inv(v.base);assert before[m['patch']['path']]==m['patch']['pre']
for z,local in zip(m['newPaths'],[v.component,v.test]):assert z['path']not in before and git(local.read_bytes())==z['post']
# Isolated clone, source only; old dist excluded so no accidental runtime claim.
shutil.copytree(v.base,v.dest,symlinks=True,ignore=shutil.ignore_patterns('dist','.git'))
p=v.dest/m['patch']['path'];b=p.read_bytes()
for x in m['patch']['replacements']:
 old,new=x['old'].encode(),x['new'].encode();assert b.count(old)==1;b=b.replace(old,new)
assert git(b)==m['patch']['post'];p.write_bytes(b)
for z,local in zip(m['newPaths'],[v.component,v.test]):(v.dest/z['path']).write_bytes(local.read_bytes())
after=inv(v.dest);expected=dict(before);expected[m['patch']['path']]=m['patch']['post'];expected.update({x['path']:x['post']for x in m['newPaths']});assert after==expected and inv(v.base)==before
v.receipt.write_text(json.dumps({'status':'stage only, no target/build/actual','baseline':str(v.base),'candidate':str(v.dest),'beforeSrcCount':len(before),'afterSrcCount':len(after),'changed':{k:{'before':before.get(k),'after':after[k]}for k in after if before.get(k)!=after[k]},'baselinePreserved':True,'baseBuildSha256':'ae3ff628ea42417d98800b625092abd2ad5ff77eea3cb312189936d88367065b'},ensure_ascii=False,indent=2)+'\n')
print(v.receipt)
