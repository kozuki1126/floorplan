"""One selected-zone non-colour notch CSS candidate. Default dry-run, isolated clone only."""
import argparse, hashlib, os
from pathlib import Path
a=argparse.ArgumentParser();a.add_argument('clone',type=Path);a.add_argument('--apply',action='store_true');args=a.parse_args()
path=args.clone.resolve()/'src/styles.css';assert path.is_file()and path.resolve()==path
b=path.read_bytes()
git=lambda x:hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()
assert git(b)=='25d1586abc81fd4fa23e88c6d4ddc6d96aa60733'
old=b'.zone-item {\r\n  display: flex;'
new=b'.zone-item {\r\n  position: relative;\r\n  display: flex;'
old2=b'.zone-item-name {\r\n  flex: 1;'
new2=b'''/* A geometric notch identifies the selected zone independently of the tint.
   Keep it inside the existing left padding; the separate focus ring is unchanged. */
.zone-item.active::before {
  content: '';
  position: absolute;
  inset-inline-start: 2px;
  top: 50%;
  width: 3px;
  height: 20px;
  transform: translateY(-50%);
  border-radius: 1px;
  background: currentColor;
  pointer-events: none;
}

.zone-item-name {
  flex: 1;'''.replace(b'\n',b'\r\n')
assert b.count(old)==b.count(old2)==1
n=b.replace(old,new,1).replace(old2,new2,1)
assert git(n)=='75fe0191ce7022f37073bb526066a32105bf9d64'
assert n.replace(new,old,1).replace(new2,old2,1)==b
print('pre',len(b),git(b));print('post',len(n),git(n))
if args.apply:
    tmp=path.with_name(path.name+'.zone-current-marker-tmp')
    assert not tmp.exists()
    with tmp.open('xb') as f:f.write(n)
    os.chmod(tmp,path.stat().st_mode&0o777);os.replace(tmp,path)
    assert path.read_bytes()==n
