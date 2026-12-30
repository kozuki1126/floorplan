# Read-only reproduction. Supply previously fetched exact Git blob bytes and local actual output directory.
import hashlib,base64,tarfile,io,pathlib,json,sys
native,encoded,root=map(pathlib.Path,sys.argv[1:])
nb=native.read_bytes();a=encoded.read_bytes();raw=base64.b64decode(a)
git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\x00'+b).hexdigest()
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(nb)=='e900b88d2b555f2ff839643c12a481e1e00ec99c6b947d2743e66e7f58104b4d' and git(nb)=='fe08eb56a720ddb97fa7bbe515d69f192e2e5035'
assert nb==(root/'yoru-B-native.json').read_bytes() and len(nb)==49036
assert sha(raw)=='63263b244d718b4ff6c3f096d4f4bdf838cc9838472ee79b461c807481449a8e' and len(raw)==76140 and git(a)=='2618835871b22ab29eabe1aed54b0c5695dd98f3'
t=tarfile.open(fileobj=io.BytesIO(raw),mode='r:xz');ms=t.getmembers()
assert len(ms)==41 and len(set(m.name for m in ms))==41 and all(m.isfile() and '..' not in m.name.split('/') and not m.name.startswith('/') for m in ms)
digests=[];count=0
for m in ms:
 b=t.extractfile(m).read();assert len(b)==m.size
 digests.append({'path':m.name,'size':len(b),'sha256':sha(b)})
 if m.name.startswith('actual/output/'):
  assert b==(root/pathlib.Path(m.name).name).read_bytes();count+=1
assert count==25
r=json.loads(t.extractfile('actual/output/yoru-receipt.json').read());assert len(r['files'])==24
for k,v in r['files'].items():assert next(q for q in digests if q['path']=='actual/output/'+k)['sha256']==v['sha256']
print(json.dumps({'archiveSHA256':sha(raw),'archiveBytes':len(raw),'verifiedMembers':41,'remoteOutputByteExactLocal':count,'receiptSealedOutputFiles':24,'memberDigests':digests},separators=(',',':')))
