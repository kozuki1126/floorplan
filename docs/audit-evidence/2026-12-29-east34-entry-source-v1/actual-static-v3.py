"""Resource HOLD-preserving fresh V3 actual static output path; exact V2 binding fix and gates."""
from pathlib import Path as P
import hashlib
src=P('/tmp/east34-entry-source-v1/actual-static-v2.py');raw=src.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='f7dc0ff4fcd5747f4e6f547409cad2df997b13a419a7532c64257f25521c3c6d'
s=raw.decode();old="out=S/'actual-static-v2'";new="out=S/'actual-static-v3'";assert s.count(old)==1
s=s.replace(old,new);assert s.replace(new,old)==raw.decode()
compile(s,str(src),'exec');exec(compile(s,str(src),'exec'))
