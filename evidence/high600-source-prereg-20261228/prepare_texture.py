"""Write exact preflighted original atlas PNGs in a new candidate-specific folder."""
import sys,pathlib,hashlib,json
P=pathlib.Path(__file__).resolve().parent;sys.path.insert(0,str(P))
assert hashlib.sha256((P/'texture.py').read_bytes()).hexdigest()=='316df6669a13e1794fdb27c4658b1d54ef56b0a3db4890a0d612fe499eff82ae'
from texture import atlas,stats
o=pathlib.Path(sys.argv[1]);assert len(sys.argv)==2 and not o.exists();o.mkdir()
s=stats();assert s['near']['sha256']=='39e1b6947aac3538b881b108c19f904e90d9c07208c87b3a66c127c42475fea9'and s['mid']['sha256']=='eaa5b5ffa74ceec472de0e60bc705fcb7c3c32af3ff3c4dabb1c01297901ab33'
for l in ('near','mid'):
 b=atlas(l);assert hashlib.sha256(b).hexdigest()==s[l]['sha256'];(o/(l+'.png')).write_bytes(b)
(o/'texture-receipt.json').write_text(json.dumps(s,indent=2)+'\n');print('PASS_ORIGINAL_TEXTURE_BYTES_NOT_BLENDER')
