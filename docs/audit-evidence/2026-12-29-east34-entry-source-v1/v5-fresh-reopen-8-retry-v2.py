"""Fresh output-only retry after resource HOLD by 44KiB; original thresholds unchanged."""
from pathlib import Path as P
import hashlib,sys
p=P('/tmp/east34-entry-source-v1/v5-fresh-reopen-render-capped.py'); raw=p.read_bytes(); assert hashlib.sha256(raw).hexdigest()=='c5008fae8f5fef262d61b4daf2d915d6cd3bda88e7d37dcc95d15c30550f11b6'
assert sys.argv[sys.argv.index('--')+1:]==['8']; s=raw.decode(); old="out=V5_ROOT/('render-'+str(fi))"; new="out=V5_ROOT/('render-'+str(fi)+'-retry-v2')"; assert s.count(old)==1; t=s.replace(old,new); assert t.replace(new,old)==s; exec(compile(t,str(p),'exec'))
