"""Append-only V3 raw4 repin; exact old V2 runner proof retained, never run it directly for V3."""
from pathlib import Path as P
import hashlib,ast
p=P('/tmp/floorpoint-projected-raw4.py');b=p.read_bytes()
assert hashlib.sha256(b).hexdigest()=='ea4f35c003490c22280c53eb9aa5cfc2e6caae73c7d095e976780d50df35830b'
assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='4f1edaeb0cba63194747c109eb80a5d19724d896'
v=b.decode()
edits=[
 ('7ae3bca1eca9e040b35afdf223d2a33308995a6cd8805d91506fefa160df7eeb','7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795'),
 ('8191ee5c3dbd2f05846cbd9a9e0af42874b2af98838a1435cf01f6ffbe35cd74','9fdc91709de699e6046da402bb586a35e2ff4eb5dee11e7bfa591302ca735b44'),
 ('31d7906a13c69e2d25786fd27664b3b2bd9b7e16a1c0d8aca8e76795d87331f8','57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354'),
 ('4fade1d00a477d0c3c9725b6df9d02734fe3f2585a6fb6d47fc8c0b7bbec8de7','2890fe6388a33285f2410270e7c7c74a5468c5d95d24967747f922139b64d435'),
 ('5b88af55a7f5f19e24c8dfd21dadb41a220c43bf','d958f60a86a790b4c8276eaa7df3f17a3e7eb64a'),
 ("parser.add_argument('candidate',choices=M)","parser.add_argument('candidate',choices=['1315'])"),
 ("prefix='/tmp/floorpoint-projected-'+a.candidate","prefix='/tmp/floorpoint-projected-'+a.candidate+'-v3'")]
for a,z in edits:
 assert v.count(a)==1,(a,v.count(a));v=v.replace(a,z,1)
ast.parse(v)
# Same exact original runner, only seven pre-registered literal pin/prefix changes.
# No conditional execution before V3 adoption: original proof check now uses exact V3 source.
print('V3_RAW4_RUNNER_EFFECTIVE_SHA256='+hashlib.sha256(v.encode()).hexdigest(),flush=True)
exec(compile(v,str(p)+'@V3_PIN_ONLY','exec'))
