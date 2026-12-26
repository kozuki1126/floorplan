"""Create a real, distinct isolated directory tree; apply changes by atomic replacement.
Generated historical evidence can be hard-linked only as immutable input. Never write
in-place to any files copied by hardlink mode. Requires an exact resolved source and
new destination under the authorized workspace.
"""
from pathlib import Path
import argparse, hashlib, json, os, shutil, stat

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(d):return {str(p.relative_to(d)):sha(p)for p in d.rglob('*')if p.is_file()}
def regular_dirs(path, root):
 for p in (path, *path.parents):
  if p==root.parent:break
  if p.is_symlink() or not p.is_dir():raise ValueError(f'non-regular directory: {p}')
 if not path.resolve().is_relative_to(root.resolve()):raise ValueError('outside stage')
def new_stage(src,dst,dirs,hardlink=False):
 src=src.resolve(strict=True);dst=dst.absolute()
 if dst.exists() or dst.is_symlink():raise ValueError('destination exists')
 if not dst.parent.resolve(strict=True).is_relative_to(src.parent.resolve()):raise ValueError('destination outside workspace parent')
 dst.mkdir();assert not dst.is_symlink()
 for name in dirs:
  a=src/name; b=dst/name
  if not a.is_dir():raise ValueError(f'missing source directory {name}')
  # Follow source links only for reading. Destination always regular dirs/files.
  shutil.copytree(a,b,symlinks=False,copy_function=os.link if hardlink else shutil.copy2)
  regular_dirs(b,dst)
  for x in b.rglob('*'):
   if x.is_symlink():raise ValueError(f'linked target in stage: {x}')
  assert inventory(a)==inventory(b),f'copy mismatch {name}'
 return dst
def atomic_patch(stage,rel,expected,source):
 stage=stage.resolve(strict=True); rel=Path(rel)
 if rel.is_absolute() or '..' in rel.parts:raise ValueError('invalid path')
 p=stage/rel
 if p.parent.is_symlink() or not p.parent.resolve().is_relative_to(stage):raise ValueError('unsafe target')
 p.parent.mkdir(parents=True,exist_ok=True);regular_dirs(p.parent,stage)
 if p.is_symlink():raise ValueError('linked target')
 if (sha(p) if p.exists() else None)!=expected:raise ValueError('preimage mismatch')
 temp=p.with_name(p.name+'.stage-new')
 if temp.exists() or temp.is_symlink():raise ValueError('temp exists')
 shutil.copy2(source,temp);assert sha(temp)==sha(source)
 os.replace(temp,p)
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source',type=Path,required=True);p.add_argument('--dest',type=Path,required=True);p.add_argument('--dirs',nargs='+',required=True);p.add_argument('--hardlink-immutable',action='store_true');q=p.parse_args()
 d=new_stage(q.source,q.dest,q.dirs,q.hardlink_immutable)
 print(json.dumps({'stage':str(d),'directories':q.dirs,'copyMode':'immutable hardlink; patch by atomic replacement only' if q.hardlink_immutable else 'detached copy','allTargetDirectoriesRegular':True},indent=2))
if __name__=='__main__':main()
