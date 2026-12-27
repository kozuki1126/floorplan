#!/usr/bin/env python3
"""Conditional combined W4a+VIEW base with door metadata + floor F1b source overlays. No build."""
import argparse,pathlib,json,hashlib
a=argparse.ArgumentParser();a.add_argument('private_root',type=pathlib.Path);a.add_argument('--apply',action='store_true');args=a.parse_args()
root=args.private_root.resolve();here=pathlib.Path(__file__).resolve().parent
proof=json.loads((here/'combined-source-proof.json').read_text());compat=json.loads((here/'compatibility-proof.json').read_text());hunks=json.loads((here/'overlap-hunks.json').read_text())
f05=json.loads((here/'F05-source-edits.json').read_text());f1b=json.loads((here/'ThreePreview-source-edits.json').read_text())
sha=lambda b:hashlib.sha256(b).hexdigest();mapping=lambda:{str(p.relative_to(root)):sha(p.read_bytes())for p in (root/'src').rglob('*')if p.is_file()}
digest=lambda m:sha(json.dumps(m,separators=(',',':'),sort_keys=True).encode())
old=mapping();assert(len(old),digest(old))==(proof['baseCount'],proof['baseSha256']);assert not(root/'dist').exists(),'private source only'
new=dict(old);payload={}
for name,spec in proof['files'].items():
 p=root/name;assert old.get(name)==spec['oldSha256']
 if p.exists():assert p.is_file()and not p.is_symlink()and p.stat().st_nlink==1
 if name in hunks:
  lines=p.read_bytes().splitlines(keepends=True)
  for h in hunks[name]:
   i,j=h['start'],h['end'];assert b''.join(lines[i:j])==h['old'].encode();lines[i:j]=h['new'].encode().splitlines(keepends=True)
  b=b''.join(lines)
 elif name=='src/components/Editor2D.tsx':
  b=p.read_bytes()
  for x,y in f05[name]:
   x=x.replace('\n','\r\n').encode();y=y.replace('\n','\r\n').encode();assert b.count(x)==1;b=b.replace(x,y)
 elif name=='src/components/ThreePreview.tsx':
  b=p.read_bytes()
  for x,y in f1b:
   x=x.encode();y=y.encode();assert b.count(x)==1;b=b.replace(x,y)
 else:b=(here/'payload'/name).read_bytes()
 assert len(b)==spec['bytes']and sha(b)==spec['newSha256']and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==spec['gitBlob']
 new[name]=sha(b);payload[p]=b
for path,v in compat['w4aDelta'].items():assert new[path]==v['new']
assert(len(new),digest(new))==(proof['candidateCount'],proof['candidateSha256'])
s=payload[root/'src/lib/storage.ts'];i=s.index(b'// W900 is a new isolated v4 reference');j=s.index(b'function normalizeLevelIds(',i)
assert sha(s[i:j])==compat['w900RawGuard']['blockSha256']
app=payload[root/'src/App.tsx'];assert b'                viewMode={viewMode}\r\n'in app
if args.apply:
 for p,b in payload.items():p.write_bytes(b)
 assert mapping()==new
print('conditional W4a+VIEW door metadata + floor', 'APPLIED'if args.apply else'DRY-RUN',len(new),digest(new))
