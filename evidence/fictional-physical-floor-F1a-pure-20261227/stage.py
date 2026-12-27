#!/usr/bin/env python3
"""F1a pure-source stage atop exact F0.5 candidate. No build/render."""
import argparse,hashlib,json,pathlib
a=argparse.ArgumentParser();a.add_argument('private_root',type=pathlib.Path);a.add_argument('--apply',action='store_true');args=a.parse_args()
root=args.private_root.resolve();here=pathlib.Path(__file__).resolve().parent
proof=json.loads((here/'source-proof.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
mapping=lambda:{str(p.relative_to(root)):sha(p.read_bytes()) for p in (root/'src').rglob('*') if p.is_file()}
digest=lambda m:sha(json.dumps(m,separators=(',',':'),sort_keys=True).encode())
old=mapping()
assert (len(old),digest(old))==(proof['baseCount'],proof['baseSha256'])
assert not (root/'dist').exists(), 'private source stage only'
new=dict(old);payload={}
for name,spec in proof['files'].items():
 p=root/name
 assert old.get(name)==spec['oldSha256'] is None and not p.exists() and not p.is_symlink()
 b=(here/'payload'/name).read_bytes()
 assert len(b)==spec['bytes'] and sha(b)==spec['newSha256']
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==spec['gitBlob']
 new[name]=sha(b);payload[p]=b
assert (len(new),digest(new))==(proof['candidateCount'],proof['candidateSha256'])
if args.apply:
 for p,b in payload.items():p.write_bytes(b)
 assert mapping()==new
print('F1a exact private source','APPLIED' if args.apply else 'DRY-RUN',len(new),digest(new))
