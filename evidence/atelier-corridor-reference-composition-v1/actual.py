"""Exact previous facility source import / proof + new SIGN1 scoped diagnostic.
No new app/native edits, no floor context, no real mall install/ownership claim."""
import pathlib,hashlib,ast,os
P=pathlib.Path;here=P(__file__).resolve().parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
old=P('/tmp/atelier-facility-raw-source/render-facility-same-camera.py')
assert H(old)==os.environ['ATELIER_SIGN1_BASE_SHA'] and H(here/'actual-extension.py')==os.environ['ATELIER_SIGN1_EXT_SHA']
s=old.read_text();marker='  for sh in proof:\n   cam.location=sh['
# Unique original render loop occurs after all source and rig checks.
assert s.count(marker)==1
i=s.index(marker);tail=s.index('\n except Exception',i);s=s[:i]+here.joinpath('actual-extension.py').read_text()+s[tail:];ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old)})
