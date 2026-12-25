"""Static mobile left drawer natural-zone-list CSS candidate; default read-only dry-run.
Use --apply only in an independent clone. CRLF and all original bytes preserved."""
import argparse, hashlib, os
from pathlib import Path
a=argparse.ArgumentParser();a.add_argument('clone',type=Path);a.add_argument('--apply',action='store_true');args=a.parse_args()
root=args.clone.resolve();path=root/'src/styles.css'
assert path.resolve()==path and path.is_file()
before=path.read_bytes()
git=lambda x:hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()
assert git(before)=='40e031f0cf00459346545e3e9660664e67d63ae7'
anchor="  /* Fixed so it also dims the header and footer, which are inert while a\n     drawer is modal; a tap there closes the drawer instead of hitting a dead control. */".replace('\n','\r\n').encode('utf-8')
block="  /* Left modal only: one natural scrolling surface. A 41px nested zone list\n     could clip even one 48px row. The desktop list retains its bounded scroll. */\n  .sidebar[role=\"dialog\"] {\n    scroll-padding-block-start: 72px;\n    scroll-padding-block-end: 12px;\n  }\n\n  .sidebar[role=\"dialog\"] > .panel-block.grow {\n    flex: 0 0 auto;\n    min-height: 0;\n  }\n\n  .sidebar[role=\"dialog\"] > .panel-block.grow > .zone-list {\n    flex: 0 0 auto;\n    min-height: 0;\n    overflow: visible;\n  }\n\n  .sidebar[role=\"dialog\"] .zone-item {\n    scroll-margin-block: 4px;\n  }\n\n  .sidebar[role=\"dialog\"] .zone-item-name {\n    overflow-wrap: anywhere;\n  }\n\n".replace('\n','\r\n').encode('utf-8')
assert before.count(anchor)==1
after=before.replace(anchor,block+anchor,1)
assert git(after)=='89644b7ca632f9ec9cac83be71fdba040c144353'
assert after.replace(block,b'',1)==before
print('pre',len(before),git(before),hashlib.sha256(before).hexdigest())
print('post',len(after),git(after),hashlib.sha256(after).hexdigest())
if args.apply:
    tmp=path.with_name(path.name+'.zone-natural-candidate-tmp')
    assert not tmp.exists()
    with tmp.open('xb') as f:f.write(after)
    os.chmod(tmp,path.stat().st_mode&0o777)
    os.replace(tmp,path)
    assert path.read_bytes()==after
