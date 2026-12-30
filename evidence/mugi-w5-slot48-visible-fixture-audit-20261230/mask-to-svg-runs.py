"""Create SVG path segments from exact historic Slot48 owner-mask row runs.
No new rays/render; color categories only; exact row lengths.
"""
import base64,gzip,hashlib,io,json,struct,sys
from pathlib import Path
cap=Path('/tmp/w5-v4-frame-observation-1369-fixture/capture.json').read_bytes()
assert hashlib.sha256(cap).hexdigest()=='72e86372816e80fda0882cf3e9200c2c60cecce44a695939d7e19109f1b12986'
c=json.loads(cap);names=c['owner']['ownerNames'];W,H=1280,720
raw=base64.b64decode(''.join(sys.argv[1].split()),validate=True)
assert hashlib.sha256(raw).hexdigest()=='f785ab85ccec7c192e3b79a4e2ae8cb82333d53012b6d1d2ce5475ceba14164a'
categories={
 '__anonymous_architecture__':'architecture',
 'ceiling-fictional-bakery-mugi-reference-v1':'ceiling',
 'wall-fictional-bakery-mugi-20261227-partition':'partition',
 'world':'world',
 'fixture-fictional-bakery-mugi-20261227-bread-b':'bread-b',
 'fixture-fictional-bakery-mugi-20261227-bread-c':'bread-c',
 'fixture-fictional-bakery-mugi-20261227-cash':'cash'}
def cat(i):
 n=names[i]
 if n in categories:return categories[n]
 return 'other-fixture' if n.startswith('fixture-')else 'opening'
names_by_id=[cat(i)for i in range(len(names))]
paths={};counts={};h=hashlib.sha256()
with gzip.GzipFile(fileobj=io.BytesIO(raw))as f:
 for y in range(H):
  b=f.read(W*2);assert len(b)==W*2;h.update(b)
  ids=struct.unpack('<1280h',b);assert all(0<=i<len(names)for i in ids)
  prev=names_by_id[ids[0]];start=0
  for x in range(1,W+1):
   q=names_by_id[ids[x]]if x<W else None
   if q!=prev:
    d=x-start;paths.setdefault(prev,[]).append(f'M{start} {y}h{d}v1h{-d}Z');counts[prev]=counts.get(prev,0)+d
    prev=q;start=x
 assert not f.read(1)
assert h.hexdigest()=='afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59' and sum(counts.values())==W*H
print(json.dumps({'paths':{k:' '.join(v)for k,v in paths.items()},'counts':counts},sort_keys=True))
