#!/usr/bin/env python3
"""Conditional W900V4 + floor isolated incremental stage. Only private exact source. No build."""
import argparse,hashlib,json,pathlib
a=argparse.ArgumentParser();a.add_argument('private_root',type=pathlib.Path);a.add_argument('--stage',required=True,choices=['F0','F05','F1a']);a.add_argument('--apply',action='store_true');args=a.parse_args()
root=args.private_root.resolve();here=pathlib.Path(__file__).resolve().parent
proof=json.loads((here/(args.stage+'-source-proof.json')).read_text())
compat=json.loads((here/'w900-compatibility-proof.json').read_text())
edits=json.loads((here/'F05-source-edits.json').read_text()) if args.stage=='F05' else {}
sha=lambda b:hashlib.sha256(b).hexdigest()
mapping=lambda:{str(p.relative_to(root)):sha(p.read_bytes()) for p in (root/'src').rglob('*') if p.is_file()}
digest=lambda m:sha(json.dumps(m,separators=(',',':'),sort_keys=True).encode())
old=mapping();assert (len(old),digest(old))==(proof['baseCount'],proof['baseSha256'])
assert not (root/'dist').exists(), 'private source only; no active dist'
for path,v in compat['w900Delta'].items():
 if path not in ('src/types.ts','src/lib/storage.ts'): assert old[path]==v['w900']
new=dict(old);payload={}
for name,spec in proof['files'].items():
 target=root/name
 assert old.get(name)==spec['oldSha256']
 if target.exists(): assert target.is_file() and not target.is_symlink() and target.stat().st_nlink==1
 if name in edits:
  b=target.read_bytes()
  for x,y in edits[name]:
   x=x.replace('\n','\r\n').encode();y=y.replace('\n','\r\n').encode()
   assert b.count(x)==1,(name,x[:80]);b=b.replace(x,y)
 else: b=(here/'payload'/name).read_bytes()
 assert len(b)==spec['bytes'] and sha(b)==spec['newSha256']
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==spec['gitBlob']
 new[name]=sha(b);payload[target]=b
assert (len(new),digest(new))==(proof['candidateCount'],proof['candidateSha256'])
for path,v in compat['w900Delta'].items():
 if path not in ('src/types.ts','src/lib/storage.ts'): assert new[path]==v['w900']
storage=payload.get(root/'src/lib/storage.ts') or (root/'src/lib/storage.ts').read_bytes()
i=storage.index(b'// W900 is a new isolated v4 reference');j=storage.index(b'function normalizeLevelIds(',i)
assert sha(storage[i:j])==compat['rawGuard']['blockSha256']
assert storage.index(b'  if (hasInvalidW900RawPlacement(marker)) return null;')<storage.index(b'const sanitizedProject = sanitizeProject(body.project,')
if args.apply:
 for p,b in payload.items():p.write_bytes(b)
 assert mapping()==new
print('W900 conditional',args.stage,'APPLIED' if args.apply else 'DRY-RUN',len(new),digest(new))
