#!/usr/bin/env python3
"""V2 only native JSON scalar conversion; V1 serialization HOLD and all analysis/gates retained."""
from pathlib import Path as P
import hashlib,ast
p=P('/tmp/localmart-close-adaptive96-audit-v1.py')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='733abbd9dee7c0615da944a800f718c5b9f696032cd33b75bb1df077f3b4fb7b'
s=p.read_text()
old="O.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\\n')"
new="O.write_text(json.dumps(report,ensure_ascii=False,indent=2,default=lambda x:x.item() if isinstance(x,np.generic) else (_ for _ in ()).throw(TypeError(type(x).__name__)))+'\\n')"
assert s.count(old)==1;s=s.replace(old,new)
ast.parse(s)
exec(compile(s,str(p),'exec'),{'__name__':'__main__','__file__':str(p)})
