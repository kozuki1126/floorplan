"""V3 internal visual lip only. Preserve original source geometry and IDs."""
import sys,hashlib
from pathlib import Path
BASE=Path('/tmp/epson-tm303h621w-model');assert hashlib.sha256((BASE/'geometry.py').read_bytes()).hexdigest()=='2085254f4f5a50379e967f8af9181341374ef06abf305636ddf6e7fbfad9739a'
sys.path.insert(0,str(BASE))
from geometry import ASSET,SKU,TARGET,MATS,LODS,geometry as original,bounds
def geometry(lod):
 g=original(lod);r=g['recess'];p=next(x for x in r.parts if x['name']=='paper_exit_recess');assert p['boundsMm']==[[-49.,43.],[-49.1,-48.0],[123.01,123.35]]
 ix=range(p['vertexStart'],p['vertexStart']+p['vertexCount'])
 for i in ix:
  x,y,z=r.vertices[i];r.vertices[i]=(x,y,z+5.09)
 p['boundsMm']=bounds([r.vertices[i]for i in ix]);assert all(abs(a-b)<1e-9 for a,b in zip(p['boundsMm'][2],[128.10,128.44]))
 return g
