#!/usr/bin/env python3
"""F0.5 private stage, exact base is F0 candidate. No builds or root writes."""
import argparse,hashlib,json,pathlib
a=argparse.ArgumentParser();a.add_argument('private_root',type=pathlib.Path);a.add_argument('--apply',action='store_true');args=a.parse_args()
root=args.private_root.resolve();here=pathlib.Path(__file__).resolve().parent
proof=json.loads((here/'source-proof.json').read_text())
edits=json.loads((here/'source-edits.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest()
mapping=lambda:{str(p.relative_to(root)):sha(p.read_bytes()) for p in (root/'src').rglob('*') if p.is_file()}
digest=lambda m:sha(json.dumps(m,separators=(',',':'),sort_keys=True).encode())
old=mapping()
assert (len(old),digest(old))==(proof['baseCount'],proof['baseSha256'])
assert not (root/'dist').exists(), 'stage only, no existing dist'
new=dict(old);payload={}
for name,spec in proof['files'].items():
 assert old.get(name)==spec['oldSha256']
 p=root/name
 if p.exists():
  assert p.is_file() and not p.is_symlink() and p.stat().st_nlink==1
  b=p.read_bytes()
  for a,z in edits[name]:
   a=a.replace('\n','\r\n').encode();z=z.replace('\n','\r\n').encode()
   assert b.count(a)==1,(name,a[:80])
   b=b.replace(a,z)
 else:
  assert name not in edits;b=(here/'payload'/name).read_bytes()
 assert len(b)==spec['bytes'] and sha(b)==spec['newSha256']
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==spec['gitBlob']
 new[name]=sha(b);payload[p]=b
assert (len(new),digest(new))==(proof['candidateCount'],proof['candidateSha256'])
if args.apply:
 for p,b in payload.items():p.write_bytes(b)
 assert mapping()==new
print('F0.5 private source','APPLIED' if args.apply else 'DRY-RUN',len(new),digest(new))
