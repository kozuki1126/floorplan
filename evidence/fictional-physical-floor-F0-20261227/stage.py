#!/usr/bin/env python3
"""Strict F0 private source stage; no build/browser. Requires exact evidence tree files beside recipe."""
import argparse,hashlib,json,pathlib
a=argparse.ArgumentParser();a.add_argument('private_root',type=pathlib.Path);a.add_argument('--apply',action='store_true');args=a.parse_args()
root=args.private_root.resolve(); here=pathlib.Path(__file__).resolve().parent
proof=json.loads((here/'source-proof.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
mapping=lambda:{str(p.relative_to(root)):sha(p.read_bytes()) for p in (root/'src').rglob('*') if p.is_file()}
digest=lambda m:sha(json.dumps(m,separators=(',',':'),sort_keys=True).encode())
old=mapping()
assert (len(old),digest(old))==(proof['baseCount'],proof['baseSha256'])
assert not (root/'dist').exists(), 'must be private source-only stage, not runtime checkout'
new=dict(old); payload={}
for name,spec in proof['files'].items():
 assert old.get(name)==spec['oldSha256']
 target=root/name
 if target.exists(): assert target.is_file() and not target.is_symlink() and target.stat().st_nlink==1
 data=(here/'payload'/name).read_bytes()
 assert len(data)==spec['bytes'] and sha(data)==spec['newSha256']
 assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==spec['gitBlob']
 new[name]=sha(data);payload[target]=data
assert (len(new),digest(new))==(proof['candidateCount'],proof['candidateSha256'])
if args.apply:
 for target,data in payload.items(): target.write_bytes(data)
 assert mapping()==new
print('F0 exact private source', 'APPLIED' if args.apply else 'DRY-RUN',len(new),digest(new))
